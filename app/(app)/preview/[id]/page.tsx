import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Pencil } from "lucide-react";
import { db } from "@/lib/db/client";
import { generationLogs, proposals } from "@/lib/db/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { formatPct } from "@/lib/margin";
import { ProposalActions } from "@/components/proposal/proposal-actions";
import { isGoogleConfigured } from "@/lib/google/client";

export const dynamic = "force-dynamic";

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [row] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, id))
    .limit(1);
  if (!row) notFound();

  const logs = await db
    .select()
    .from(generationLogs)
    .where(eq(generationLogs.proposalId, id));

  const intake = row.intakeJson as Record<string, unknown>;
  const generated = row.generatedContentJson as Record<string, unknown> | null;
  const hasDoc = Boolean(row.googleDocId);
  const googleConfigured = isGoogleConfigured();

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1fr_360px]">
      <div className="border-b lg:border-b-0 lg:border-r">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/history"
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="truncate font-semibold">{row.clientName}</div>
              <div className="truncate text-xs text-muted-foreground">
                {row.contactName} · {row.contactEmail}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={row.status === "generated" ? "success" : "secondary"}>
              {row.status}
            </Badge>
            {hasDoc ? (
              <>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                >
                  <a href={row.googleDocUrl ?? "#"} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" /> Open in Google Docs
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a href={`/api/proposals/${id}/pdf`}>
                    <Download className="h-4 w-4" /> PDF
                  </a>
                </Button>
              </>
            ) : null}
            <ProposalActions proposalId={id} docUrl={row.googleDocUrl} />
            <Button asChild size="sm" variant="ghost">
              <Link href={`/new?from=${id}`}>
                <Pencil className="h-4 w-4" /> Edit intake
              </Link>
            </Button>
          </div>
        </header>

        <div className="px-6 py-6">
          {hasDoc ? (
            <iframe
              title="Proposal preview"
              src={`https://docs.google.com/document/d/${row.googleDocId}/preview`}
              className="h-[80vh] w-full rounded-md border bg-white"
            />
          ) : (
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-base">No Google Doc yet</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                {googleConfigured ? (
                  <p>
                    Generation completed without producing a doc — check the generation log on the right.
                  </p>
                ) : (
                  <p>
                    Google service account credentials are not configured. Generated AI content
                    is shown below; once <code>GOOGLE_SERVICE_ACCOUNT_JSON</code> and{" "}
                    <code>GOOGLE_TEMPLATE_DOC_ID</code> are set, regenerate to produce a branded doc.
                  </p>
                )}
                {generated ? (
                  <pre className="overflow-auto rounded-md border bg-card p-4 text-xs">
                    {JSON.stringify(generated, null, 2)}
                  </pre>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <aside className="space-y-4 p-6">
        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Created" value={formatDate(row.createdAt)} />
            <Row label="Margin" value={row.marginPct ? formatPct(Number(row.marginPct)) : "—"} flag={row.marginFlagged} />
            <Row label="LLM cost" value={`$${row.llmCostUsd}`} />
            <Row
              label="Tokens"
              value={`${row.llmInputTokens} in · ${row.llmOutputTokens} out`}
            />
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-base">Intake</CardTitle>
          </CardHeader>
          <CardContent>
            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                Show full intake JSON
              </summary>
              <pre className="mt-2 max-h-96 overflow-auto rounded-md border bg-card p-3 text-xs">
                {JSON.stringify(intake, null, 2)}
              </pre>
            </details>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-base">Generation log</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No log entries.</p>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border bg-card/50 p-2 text-xs"
                >
                  <span className="font-mono text-muted-foreground">
                    {l.stage}
                  </span>
                  <Badge variant={l.status === "ok" ? "success" : "destructive"}>
                    {l.status}
                  </Badge>
                  {l.errorMessage ? (
                    <span className="basis-full text-destructive">
                      {l.errorMessage}
                    </span>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function Row({
  label,
  value,
  flag,
}: {
  label: string;
  value: string;
  flag?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={flag ? "text-destructive font-medium" : ""}>{value}</span>
    </div>
  );
}
