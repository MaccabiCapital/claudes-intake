import type { Intake } from "@/lib/validation";
import type { PackageLibraryRow } from "@/lib/db/schema";

export interface BuiltPrompt {
  system: string;
  user: string;
}

const FENCE = "```";

export function buildPrompt(args: {
  template: string;
  intake: Intake;
  packages: PackageLibraryRow[];
}): BuiltPrompt {
  const { template, intake, packages } = args;

  const packageContext = packages.length
    ? packages
        .map(
          (p) =>
            `[${p.code}] ${p.name} (${p.category}) — ${p.fullDescription || p.shortDescription}`
        )
        .join("\n\n")
    : "No packages selected.";

  // Strip internalNotes before sending to model
  const safeIntake: Record<string, unknown> = { ...intake };
  delete safeIntake.internalNotes;

  // Split template into [SYSTEM] block vs. rest. The seed file uses [SYSTEM] / [CONTEXT] / [INTAKE] / [INSTRUCTION] markers.
  const [systemBlock, ...rest] = template.split(/\[CONTEXT\]/i);
  const userBody = rest.join("[CONTEXT]") || template;

  const system = systemBlock
    .replace(/^\[SYSTEM\]\s*/i, "")
    .trim();

  const user = userBody
    .replace("{{packageContext}}", packageContext)
    .replace("{{intakeJson}}", `${FENCE}json\n${JSON.stringify(safeIntake, null, 2)}\n${FENCE}`)
    .trim();

  return { system, user };
}
