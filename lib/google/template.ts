import { getGoogleClients } from "./client";
import type { GeneratedContent } from "@/lib/ai/schema";
import type { Intake } from "@/lib/validation";

export interface DocResult {
  docId: string;
  docUrl: string;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function formatDate(d: Date): string {
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;
}

function buildPaymentTerms(intake: Intake): string {
  if (intake.paymentSplit === "custom") {
    return intake.paymentSplitCustom || "Custom (TBD)";
  }
  return intake.paymentSplit;
}

export function buildPlaceholderMap(args: {
  proposalRef: string;
  intake: Intake;
  content: GeneratedContent;
}): Record<string, string> {
  const { proposalRef, intake, content } = args;
  const formatCurrency = (n: number) =>
    `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

  return {
    "{{client_name}}": intake.companyName,
    "{{contact_name}}": intake.contactName,
    "{{proposal_date}}": formatDate(new Date()),
    "{{proposal_ref}}": proposalRef,
    "{{problem_statement}}": content.problem_statement,
    "{{solution_summary}}": content.solution_summary,
    "{{package_bullet_1}}": content.package_bullets[0] ?? "",
    "{{package_bullet_2}}": content.package_bullets[1] ?? "",
    "{{package_bullet_3}}": content.package_bullets[2] ?? "",
    "{{package_bullet_4}}": content.package_bullets[3] ?? "",
    "{{package_bullet_5}}": content.package_bullets[4] ?? "",
    "{{scope_in_1}}": content.scope_in_polished[0] ?? "",
    "{{scope_in_2}}": content.scope_in_polished[1] ?? "",
    "{{scope_in_3}}": content.scope_in_polished[2] ?? "",
    "{{scope_out_1}}": content.scope_out_polished[0] ?? "",
    "{{scope_out_2}}": content.scope_out_polished[1] ?? "",
    "{{total_upfront}}": formatCurrency(intake.totalUpfront),
    "{{monthly_recurring}}": formatCurrency(intake.monthlyRecurring),
    "{{payment_terms}}": buildPaymentTerms(intake),
    "{{milestone_1_desc}}": intake.milestone1.description ?? "",
    "{{milestone_1_date}}": intake.milestone1.date ?? "",
    "{{milestone_2_desc}}": intake.milestone2.description ?? "",
    "{{milestone_2_date}}": intake.milestone2.date ?? "",
    "{{milestone_3_desc}}": intake.milestone3.description ?? "",
    "{{milestone_3_date}}": intake.milestone3.date ?? "",
    "{{next_steps}}": content.next_steps,
    "{{timeline_narrative}}": content.timeline_narrative,
  };
}

export async function generateBrandedDoc(args: {
  proposalRef: string;
  clientName: string;
  placeholders: Record<string, string>;
}): Promise<DocResult> {
  const clients = getGoogleClients();
  const templateId = process.env.GOOGLE_TEMPLATE_DOC_ID;
  if (!clients || !templateId) {
    throw new Error("Google service account or template doc id not configured");
  }
  const folderId = process.env.GOOGLE_DRIVE_OUTPUT_FOLDER_ID;
  const { docs, drive } = clients;

  const copy = await drive.files.copy({
    fileId: templateId,
    requestBody: {
      name: `Proposal — ${args.clientName} — ${args.proposalRef}`,
      ...(folderId ? { parents: [folderId] } : {}),
    },
    fields: "id, webViewLink",
  });

  const docId = copy.data.id;
  if (!docId) throw new Error("Drive copy returned no file id");

  const requests = Object.entries(args.placeholders).map(([find, replace]) => ({
    replaceAllText: {
      containsText: { text: find, matchCase: true },
      replaceText: replace ?? "",
    },
  }));

  await docs.documents.batchUpdate({
    documentId: docId,
    requestBody: { requests },
  });

  // v1: anyone with the link can view. Tighten in v1.1.
  await drive.permissions.create({
    fileId: docId,
    requestBody: { role: "reader", type: "anyone" },
  });

  return {
    docId,
    docUrl:
      copy.data.webViewLink ??
      `https://docs.google.com/document/d/${docId}/edit`,
  };
}

export async function exportDocAsPdf(docId: string): Promise<Buffer> {
  const clients = getGoogleClients();
  if (!clients) throw new Error("Google not configured");
  const res = await clients.drive.files.export(
    { fileId: docId, mimeType: "application/pdf" },
    { responseType: "arraybuffer" }
  );
  return Buffer.from(res.data as ArrayBuffer);
}
