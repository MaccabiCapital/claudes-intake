import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { packageLibrary } from "@/lib/db/schema";
import { PackageLibraryEditor } from "@/components/admin/package-library-editor";

export const dynamic = "force-dynamic";

export default async function PackageLibraryAdminPage() {
  const session = await auth();
  if (session?.user.role !== "admin") redirect("/history");

  const rows = await db.select().from(packageLibrary);
  rows.sort((a, b) => a.code.localeCompare(b.code));

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Package library</h1>
        <p className="text-sm text-muted-foreground">
          Source of truth for what each code means. Updates apply to new proposals immediately.
        </p>
      </header>
      <PackageLibraryEditor
        rows={rows.map((r) => ({
          code: r.code,
          category: r.category,
          name: r.name,
          shortDescription: r.shortDescription,
          fullDescription: r.fullDescription,
          defaultPrice: Number(r.defaultPrice),
          isActive: r.isActive,
        }))}
      />
    </div>
  );
}
