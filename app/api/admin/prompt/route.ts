import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { prompts } from "@/lib/db/schema";

const createSchema = z.object({
  templateMarkdown: z.string().min(20),
  notes: z.string().max(500).default(""),
});

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await auth();
  if (session?.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  await db
    .update(prompts)
    .set({ isActive: false })
    .where(eq(prompts.isActive, true));
  const [created] = await db
    .insert(prompts)
    .values({
      templateMarkdown: parsed.data.templateMarkdown,
      notes: parsed.data.notes,
      isActive: true,
      createdByUserId: session.user.id,
    })
    .returning();
  return NextResponse.json({ prompt: created });
}
