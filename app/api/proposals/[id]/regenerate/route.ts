import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import {
  generationLogs,
  packageLibrary,
  prompts as promptsTable,
  proposals,
} from "@/lib/db/schema";
import { intakeSchema, selectedPackageCodes } from "@/lib/validation";
import { buildPrompt } from "@/lib/ai/prompt";
import { generateProposalContent } from "@/lib/ai/generate";
import {
  buildPlaceholderMap,
  generateBrandedDoc,
} from "@/lib/google/template";
import { isGoogleConfigured } from "@/lib/google/client";

export const runtime = "nodejs";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const [existing] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, id))
    .limit(1);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const intake = intakeSchema.parse(existing.intakeJson);
  const codes = selectedPackageCodes(intake);
  const selectedPackages = codes.length
    ? await db
        .select()
        .from(packageLibrary)
        .where(inArray(packageLibrary.code, codes))
    : [];

  const activePrompt = await db
    .select()
    .from(promptsTable)
    .where(eq(promptsTable.isActive, true))
    .limit(1);
  const tpl = activePrompt[0]?.templateMarkdown;
  if (!tpl) {
    return NextResponse.json({ error: "No active prompt template" }, { status: 500 });
  }

  const built = buildPrompt({ template: tpl, intake, packages: selectedPackages });

  try {
    const llmStart = Date.now();
    const result = await generateProposalContent(built);
    await db.insert(generationLogs).values({
      proposalId: id,
      stage: "llm_call",
      status: "ok",
      durationMs: Date.now() - llmStart,
      payloadJson: { attempts: result.attempts, usage: result.usage, regeneration: true },
    });

    let docId = existing.googleDocId;
    let docUrl = existing.googleDocUrl;

    if (isGoogleConfigured()) {
      const placeholders = buildPlaceholderMap({
        proposalRef: id.slice(0, 8).toUpperCase(),
        intake,
        content: result.content,
      });
      const doc = await generateBrandedDoc({
        proposalRef: id.slice(0, 8).toUpperCase(),
        clientName: intake.companyName,
        placeholders,
      });
      docId = doc.docId;
      docUrl = doc.docUrl;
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
      .where(eq(proposals.id, id))
      .returning();

    return NextResponse.json({ proposal: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db.insert(generationLogs).values({
      proposalId: id,
      stage: "llm_call",
      status: "error",
      errorMessage: msg,
    });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
