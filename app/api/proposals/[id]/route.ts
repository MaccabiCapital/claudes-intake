import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { proposals, generationLogs } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const [row] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, id))
    .limit(1);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const logs = await db
    .select()
    .from(generationLogs)
    .where(eq(generationLogs.proposalId, id));

  return NextResponse.json({ proposal: row, logs });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const allowed: Partial<typeof proposals.$inferInsert> = {};
  if (typeof body.status === "string") allowed.status = body.status;
  if (Object.keys(allowed).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }
  const [row] = await db
    .update(proposals)
    .set({ ...allowed, updatedAt: new Date() })
    .where(eq(proposals.id, id))
    .returning();
  return NextResponse.json({ proposal: row });
}
