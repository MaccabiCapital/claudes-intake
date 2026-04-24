import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { proposals } from "@/lib/db/schema";
import { exportDocAsPdf } from "@/lib/google/template";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { id } = await context.params;
  const [row] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, id))
    .limit(1);
  if (!row?.googleDocId) {
    return new Response("Doc not generated yet", { status: 404 });
  }
  const pdf = await exportDocAsPdf(row.googleDocId);
  return new Response(pdf, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="proposal-${row.clientName}-${id.slice(0, 8)}.pdf"`,
    },
  });
}
