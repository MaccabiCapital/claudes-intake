import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { prompts } from "@/lib/db/schema";
import { PromptEditor } from "@/components/admin/prompt-editor";

export const dynamic = "force-dynamic";

export default async function PromptAdminPage() {
  const session = await auth();
  if (session?.user.role !== "admin") redirect("/history");

  const versions = await db
    .select()
    .from(prompts)
    .orderBy(desc(prompts.version));

  const active = versions.find((v) => v.isActive) ?? versions[0] ?? null;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Prompt template</h1>
        <p className="text-sm text-muted-foreground">
          Saving creates a new version. The newest version becomes the active one.
        </p>
      </header>
      <PromptEditor
        active={active}
        history={versions.map((v) => ({
          id: v.id,
          version: v.version,
          notes: v.notes,
          isActive: v.isActive,
          createdAt: v.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
