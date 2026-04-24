import { db } from "@/lib/db/client";
import { packageLibrary } from "@/lib/db/schema";
import { IntakeForm } from "@/components/intake/intake-form";

export const dynamic = "force-dynamic";

export default async function NewProposalPage() {
  const rows = await db.select().from(packageLibrary);
  const packagePrices: Record<string, number> = {};
  const packageNames: Record<string, string> = {};
  for (const r of rows) {
    packagePrices[r.code] = Number(r.defaultPrice);
    packageNames[r.code] = r.name;
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">New proposal</h1>
        <p className="text-sm text-muted-foreground">
          Five minutes to fill. The Doc lands in under a minute after submit.
        </p>
      </header>
      <IntakeForm packagePrices={packagePrices} packageNames={packageNames} />
    </div>
  );
}
