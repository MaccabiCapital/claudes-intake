"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";

export interface PackageRow {
  code: string;
  category: "branding" | "web" | "care" | "ghl" | "consulting";
  name: string;
  shortDescription: string;
  fullDescription: string;
  defaultPrice: number;
  isActive: boolean;
}

const CATEGORIES = [
  { value: "branding", label: "Branding" },
  { value: "web", label: "Web" },
  { value: "care", label: "Care" },
  { value: "ghl", label: "GHL" },
  { value: "consulting", label: "Consulting" },
] as const;

export function PackageLibraryEditor({ rows }: { rows: PackageRow[] }) {
  const [editing, setEditing] = useState<PackageRow | null>(null);
  return (
    <>
      <Card className="glass">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.code}>
                  <TableCell className="font-mono text-sm">{r.code}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{r.category}</Badge>
                  </TableCell>
                  <TableCell>${r.defaultPrice.toLocaleString()}</TableCell>
                  <TableCell>
                    {r.isActive ? (
                      <Badge variant="success">on</Badge>
                    ) : (
                      <Badge variant="outline">off</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(r)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null);
        }}
      >
        <SheetContent>
          {editing ? (
            <PackageEditForm row={editing} onClose={() => setEditing(null)} />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function PackageEditForm({
  row,
  onClose,
}: {
  row: PackageRow;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<PackageRow>(row);
  const router = useRouter();

  const update = <K extends keyof PackageRow>(k: K, v: PackageRow[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  return (
    <form
      className="flex h-full flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await fetch(`/api/admin/package-library/${row.code}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(draft),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            toast.error(body?.error ?? "Save failed");
            return;
          }
          toast.success(`Saved ${row.code}`);
          onClose();
          router.refresh();
        });
      }}
    >
      <SheetHeader>
        <SheetTitle>Edit {row.code}</SheetTitle>
        <SheetDescription>{row.name}</SheetDescription>
      </SheetHeader>

      <div className="space-y-4 overflow-y-auto pr-1">
        <div className="space-y-2">
          <Label>Name</Label>
          <Input
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={draft.category}
              onValueChange={(v) => update("category", v as PackageRow["category"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Default price ($)</Label>
            <Input
              type="number"
              min={0}
              value={draft.defaultPrice}
              onChange={(e) => update("defaultPrice", Number(e.target.value))}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Short description</Label>
          <Input
            value={draft.shortDescription}
            onChange={(e) => update("shortDescription", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Full description</Label>
          <Textarea
            rows={10}
            value={draft.fullDescription}
            onChange={(e) => update("fullDescription", e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            This text is what the LLM sees as package context. Keep it concrete and
            scope-specific.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="isActive"
            type="checkbox"
            checked={draft.isActive}
            onChange={(e) => update("isActive", e.target.checked)}
          />
          <Label htmlFor="isActive">Active</Label>
        </div>
      </div>

      <div className="mt-auto flex justify-end gap-2 pt-4">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="brand" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save
        </Button>
      </div>
    </form>
  );
}
