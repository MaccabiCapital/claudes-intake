import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { packageLibrary } from "@/lib/db/schema";

const updateSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.enum(["branding", "web", "care", "ghl", "consulting"]),
  shortDescription: z.string().max(500).default(""),
  fullDescription: z.string().max(5000).default(""),
  defaultPrice: z.number().min(0),
  isActive: z.boolean(),
});

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const session = await auth();
  if (session?.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { code } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const [row] = await db
    .update(packageLibrary)
    .set({
      name: parsed.data.name,
      category: parsed.data.category,
      shortDescription: parsed.data.shortDescription,
      fullDescription: parsed.data.fullDescription,
      defaultPrice: String(parsed.data.defaultPrice),
      isActive: parsed.data.isActive,
      updatedAt: new Date(),
      updatedByUserId: session.user.id,
    })
    .where(eq(packageLibrary.code, code))
    .returning();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ row });
}
