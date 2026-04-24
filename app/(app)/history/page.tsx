import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db/client";
import { proposals } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { formatPct, formatCurrency } from "@/lib/margin";
import { HistoryFilters } from "@/components/proposal/history-filters";

export const dynamic = "force-dynamic";

interface SearchParams {
  q?: string;
  status?: string;
  owner?: string;
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const all = await db
    .select()
    .from(proposals)
    .orderBy(desc(proposals.createdAt));

  const filtered = all.filter((p) => {
    if (sp.status && sp.status !== "all" && p.status !== sp.status) return false;
    if (sp.owner && sp.owner !== "all") {
      const intake = (p.intakeJson ?? {}) as { salesOwner?: string };
      if (intake.salesOwner !== sp.owner) return false;
    }
    if (sp.q) {
      const q = sp.q.toLowerCase();
      const hay = `${p.clientName} ${p.contactName} ${p.contactEmail}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="text-sm text-muted-foreground">
            {all.length} proposals · {all.filter((p) => p.status === "generated").length} generated
          </p>
        </div>
        <Button asChild variant="brand">
          <Link href="/new">
            <Plus className="h-4 w-4" /> New proposal
          </Link>
        </Button>
      </header>

      <HistoryFilters defaults={sp} />

      <Card className="mt-4 glass">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Margin</TableHead>
                <TableHead>Upfront</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    {all.length === 0 ? (
                      <>
                        No proposals yet. <Link href="/new" className="text-brand-orange underline">Create the first one.</Link>
                      </>
                    ) : (
                      "No proposals match those filters."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((p) => {
                  const intake = (p.intakeJson ?? {}) as {
                    salesOwner?: string;
                    totalUpfront?: number;
                  };
                  return (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <Link href={`/preview/${p.id}`} className="block">
                          <div className="font-medium">{p.clientName}</div>
                          <div className="text-xs text-muted-foreground">{p.contactEmail}</div>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.status === "generated" ? "success" : "secondary"}>
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {p.marginPct ? (
                          <Badge variant={p.marginFlagged ? "destructive" : "outline"}>
                            {formatPct(Number(p.marginPct))}
                          </Badge>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        {intake.totalUpfront ? formatCurrency(Number(intake.totalUpfront)) : "—"}
                      </TableCell>
                      <TableCell>{intake.salesOwner ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(p.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
