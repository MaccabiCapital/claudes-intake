"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Copy, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export interface ProposalActionsProps {
  proposalId: string;
  docUrl: string | null;
}

export function ProposalActions({ proposalId, docUrl }: ProposalActionsProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <>
      {docUrl ? (
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(docUrl);
            toast.success("Link copied");
          }}
        >
          <Copy className="h-4 w-4" /> Copy link
        </Button>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button size="sm" variant="outline">
            <RefreshCw className="h-4 w-4" /> Regenerate
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Regenerate this proposal?</DialogTitle>
            <DialogDescription>
              Re-runs the LLM with the current intake. A new Google Doc is created
              and the previous one is unlinked from this proposal (the file itself
              stays in Drive).
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="brand"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const res = await fetch(`/api/proposals/${proposalId}/regenerate`, {
                    method: "POST",
                  });
                  if (!res.ok) {
                    const body = await res.json().catch(() => ({}));
                    toast.error(body?.error ?? "Regeneration failed");
                    return;
                  }
                  toast.success("Regenerated");
                  setOpen(false);
                  router.refresh();
                });
              }}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Regenerate
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
