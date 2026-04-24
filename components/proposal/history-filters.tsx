"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

export function HistoryFilters({
  defaults,
}: {
  defaults: { q?: string; status?: string; owner?: string };
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const set = (key: string, value: string) => {
    const params = new URLSearchParams(sp.toString());
    if (!value || value === "all") params.delete(key);
    else params.set(key, value);
    router.push(`/history?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[220px]">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          defaultValue={defaults.q ?? ""}
          placeholder="Search client or contact email…"
          className="pl-9"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              set("q", (e.target as HTMLInputElement).value);
            }
          }}
        />
      </div>
      <Select
        defaultValue={defaults.status ?? "all"}
        onValueChange={(v) => set("status", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          <SelectItem value="draft">Draft</SelectItem>
          <SelectItem value="generated">Generated</SelectItem>
          <SelectItem value="sent">Sent</SelectItem>
          <SelectItem value="signed">Signed</SelectItem>
          <SelectItem value="paid">Paid</SelectItem>
        </SelectContent>
      </Select>
      <Select
        defaultValue={defaults.owner ?? "all"}
        onValueChange={(v) => set("owner", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Sales owner" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All owners</SelectItem>
          <SelectItem value="Rish">Rish</SelectItem>
          <SelectItem value="Raviv">Raviv</SelectItem>
          <SelectItem value="Franky">Franky</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
