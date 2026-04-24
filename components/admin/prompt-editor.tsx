"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ActivePrompt {
  id: string;
  version: number;
  templateMarkdown: string;
  notes: string;
  isActive: boolean;
}

export interface HistoryRow {
  id: string;
  version: number;
  notes: string;
  isActive: boolean;
  createdAt: string;
}

export function PromptEditor({
  active,
  history,
}: {
  active: ActivePrompt | null;
  history: HistoryRow[];
}) {
  const [draft, setDraft] = useState(active?.templateMarkdown ?? "");
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="glass">
        <CardHeader>
          <CardTitle>
            Template{" "}
            {active ? (
              <Badge variant="success" className="ml-2">
                v{active.version} active
              </Badge>
            ) : (
              <Badge variant="outline">no active version</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Use <code>{"{{packageContext}}"}</code> and <code>{"{{intakeJson}}"}</code> as the two placeholders. The first <code>[SYSTEM]</code> block is sent as the system prompt; everything after <code>[CONTEXT]</code> is the user message.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={28}
            className="font-mono text-xs"
          />
          <div className="space-y-2">
            <Label>Save notes (what changed?)</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tightened solution_summary length, etc."
            />
          </div>
          <Button
            variant="brand"
            disabled={pending || !draft.trim()}
            onClick={() => {
              startTransition(async () => {
                const res = await fetch("/api/admin/prompt", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ templateMarkdown: draft, notes }),
                });
                if (!res.ok) {
                  const body = await res.json().catch(() => ({}));
                  toast.error(body?.error ?? "Save failed");
                  return;
                }
                toast.success("Saved as new active version");
                setNotes("");
                router.refresh();
              });
            }}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save as new version
          </Button>
        </CardContent>
      </Card>

      <Card className="glass h-fit">
        <CardHeader>
          <CardTitle className="text-base">History</CardTitle>
          <CardDescription>{history.length} versions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {history.map((h) => (
            <div
              key={h.id}
              className="flex flex-col gap-1 rounded-md border bg-card/50 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm">v{h.version}</span>
                {h.isActive ? (
                  <Badge variant="success">active</Badge>
                ) : null}
              </div>
              <div className="text-xs text-muted-foreground">
                {new Date(h.createdAt).toLocaleString()}
              </div>
              {h.notes ? (
                <div className="text-xs">{h.notes}</div>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
