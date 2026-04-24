import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import {
  generationLogs,
  packageLibrary,
  prompts as promptsTable,
  proposals,
} from "@/lib/db/schema";
import { intakeSchema, selectedPackageCodes } from "@/lib/validation";
import { computeMargin } from "@/lib/margin";
import { buildPrompt } from "@/lib/ai/prompt";
import { generateProposalContent } from "@/lib/ai/generate";
import {
  buildPlaceholderMap,
  generateBrandedDoc,
} from "@/lib/google/template";
import { isGoogleConfigured } from "@/lib/google/client";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(proposals)
    .orderBy(desc(proposals.createdAt));

  return NextResponse.json({ proposals: rows });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = intakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const intake = parsed.data;
  const codes = selectedPackageCodes(intake);

  // Fetch only selected packages for prompt context, plus pricing for all selected for margin
  const selectedPackages = codes.length
    ? await db
        .select()
        .from(packageLibrary)
        .where(inArray(packageLibrary.code, codes))
    : [];

  const packagePrices = Object.fromEntries(
    selectedPackages.map((p) => [p.code, Number(p.defaultPrice)])
  );

  const margin = computeMargin({
    selectedCodes: codes,
    packagePrices,
    totalUpfront: intake.totalUpfront,
    monthlyRecurring: intake.monthlyRecurring,
    markupPct: intake.markupPct,
  });

  // Persist draft up front so we have an id even if generation fails
  const [created] = await db
    .insert(proposals)
    .values({
      createdByUserId: session.user.id,
      clientName: intake.companyName,
      contactName: intake.contactName,
      contactEmail: intake.contactEmail,
      intakeJson: intake,
      marginPct: String(margin.marginPct),
      marginFlagged: margin.flagged,
      status: "draft",
    })
    .returning();

  // Generate content
  try {
    const activePrompt = await db
      .select()
      .from(promptsTable)
      .where(eq(promptsTable.isActive, true))
      .limit(1);
    const tpl = activePrompt[0]?.templateMarkdown;
    if (!tpl) throw new Error("No active prompt template configured");

    const built = buildPrompt({ template: tpl, intake, packages: selectedPackages });

    const llmStart = Date.now();
    const result = await generateProposalContent(built);
    await db.insert(generationLogs).values({
      proposalId: created.id,
      stage: "llm_call",
      status: "ok",
      durationMs: Date.now() - llmStart,
      payloadJson: { attempts: result.attempts, usage: result.usage },
    });

    let docId: string | null = null;
    let docUrl: string | null = null;

    if (isGoogleConfigured()) {
      const docStart = Date.now();
      try {
        const placeholders = buildPlaceholderMap({
          proposalRef: created.id.slice(0, 8).toUpperCase(),
          intake,
          content: result.content,
        });
        const doc = await generateBrandedDoc({
          proposalRef: created.id.slice(0, 8).toUpperCase(),
          clientName: intake.companyName,
          placeholders,
        });
        docId = doc.docId;
        docUrl = doc.docUrl;
        await db.insert(generationLogs).values({
          proposalId: created.id,
          stage: "google_doc",
          status: "ok",
          durationMs: Date.now() - docStart,
          payloadJson: { docId },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        await db.insert(generationLogs).values({
          proposalId: created.id,
          stage: "google_doc",
          status: "error",
          durationMs: Date.now() - docStart,
          errorMessage: msg,
        });
        // Non-fatal: proposal still has generated content; we just don't have a doc.
      }
    }

    const [updated] = await db
      .update(proposals)
      .set({
        generatedContentJson: result.content,
        googleDocId: docId,
        googleDocUrl: docUrl,
        llmInputTokens: result.usage.inputTokens,
        llmOutputTokens: result.usage.outputTokens,
        llmCostUsd: String(result.usage.costUsd),
        status: "generated",
        updatedAt: new Date(),
      })
      .where(eq(proposals.id, created.id))
      .returning();

    return NextResponse.json({ id: updated.id, proposal: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db.insert(generationLogs).values({
      proposalId: created.id,
      stage: "llm_call",
      status: "error",
      errorMessage: msg,
    });
    return NextResponse.json(
      { id: created.id, error: msg },
      { status: 500 }
    );
  }
}
