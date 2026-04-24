"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { intakeSchema, type IntakeInput } from "@/lib/validation";
import { SECTIONS, type FieldDef } from "@/config/fields";
import { computeMargin, formatCurrency, formatPct, MARGIN_FLOOR } from "@/lib/margin";

export interface IntakeFormProps {
  packagePrices: Record<string, number>;
  packageNames: Record<string, string>;
  initialValues?: Partial<IntakeInput>;
  proposalId?: string;
}

const DEFAULTS: IntakeInput = {
  companyName: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  contactTitle: "",
  industry: "",
  websiteUrl: "",
  painPoint: "",
  priorAttempts: "",
  urgencyTrigger: "",
  packagesCore: [],
  packagesGHL: [],
  packagesConsulting: [],
  markupPct: 0,
  scopeIn: ["", "", ""],
  scopeOut: ["", ""],
  totalUpfront: 0,
  monthlyRecurring: 0,
  paymentSplit: "50/50",
  paymentSplitCustom: "",
  startDate: "",
  milestone1: { description: "", date: "" },
  milestone2: { description: "", date: "" },
  milestone3: { description: "", date: "" },
  salesOwner: undefined,
  deliveryLead: undefined,
  internalNotes: "",
};

export function IntakeForm({
  packagePrices,
  packageNames,
  initialValues,
  proposalId,
}: IntakeFormProps) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<IntakeInput>({
    resolver: zodResolver(intakeSchema),
    defaultValues: { ...DEFAULTS, ...initialValues },
    mode: "onBlur",
  });

  const watchAll = form.watch();
  const selectedCodes = useMemo(
    () => [
      ...(watchAll.packagesCore ?? []),
      ...(watchAll.packagesGHL ?? []),
      ...(watchAll.packagesConsulting ?? []),
    ],
    [watchAll.packagesCore, watchAll.packagesGHL, watchAll.packagesConsulting]
  );

  const margin = useMemo(
    () =>
      computeMargin({
        selectedCodes,
        packagePrices,
        totalUpfront: Number(watchAll.totalUpfront ?? 0),
        monthlyRecurring: Number(watchAll.monthlyRecurring ?? 0),
        markupPct: Number(watchAll.markupPct ?? 0),
      }),
    [
      selectedCodes,
      packagePrices,
      watchAll.totalUpfront,
      watchAll.monthlyRecurring,
      watchAll.markupPct,
    ]
  );

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const url = proposalId ? `/api/proposals/${proposalId}` : "/api/proposals";
      const method = proposalId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error(body?.error ?? "Failed to save proposal");
        return;
      }
      const data = (await res.json()) as { id: string };
      toast.success("Proposal generated");
      router.push(`/preview/${data.id}`);
    });
  });

  const noPackagesSelected = selectedCodes.length === 0;

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        {SECTIONS.map((section) => (
          <Card key={section.id} className="glass">
            <CardHeader>
              <CardTitle>{section.title}</CardTitle>
              {section.description ? (
                <CardDescription>{section.description}</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-5">
              {section.fields.map((f) => (
                <FieldRow
                  key={f.id}
                  field={f}
                  form={form}
                  packageNames={packageNames}
                />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <aside className="lg:sticky lg:top-6 h-fit space-y-4">
        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-base">Margin</CardTitle>
            <CardDescription>Live calc — flags below {Math.round(MARGIN_FLOOR * 100)}%</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Base cost</span>
              <span className="font-medium">{formatCurrency(margin.baseCost)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Revenue (annualized)</span>
              <span className="font-medium">{formatCurrency(margin.revenue)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">After markup</span>
              <span className="font-medium">{formatCurrency(margin.markupRevenue)}</span>
            </div>
            <div className="border-t pt-3 flex items-center justify-between">
              <span className="text-sm">Margin</span>
              <Badge variant={margin.flagged ? "destructive" : "success"}>
                {formatPct(margin.marginPct)}
              </Badge>
            </div>
            {margin.flagged ? (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Below {Math.round(MARGIN_FLOOR * 100)}% floor. Review with Rish before sending.
                </span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {noPackagesSelected ? (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="pt-4 text-xs text-amber-400">
              No packages selected. Are you sure?
            </CardContent>
          </Card>
        ) : null}

        <Button
          type="submit"
          variant="brand"
          size="lg"
          className="w-full"
          disabled={pending}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {proposalId ? "Save & regenerate" : "Generate proposal"}
        </Button>
      </aside>
    </form>
  );
}

interface FieldRowProps {
  field: FieldDef;
  form: ReturnType<typeof useForm<IntakeInput>>;
  packageNames: Record<string, string>;
}

function FieldRow({ field, form, packageNames }: FieldRowProps) {
  const error = (form.formState.errors as Record<string, { message?: string } | undefined>)[field.id];

  if (field.showWhen) {
    const watched = form.watch(field.showWhen.field as keyof IntakeInput);
    if (watched !== field.showWhen.equals) return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label htmlFor={field.id}>
          {field.label}
          {field.required ? <span className="text-destructive ml-1">*</span> : null}
        </Label>
        {field.helpText ? (
          <span className="text-xs text-muted-foreground">{field.helpText}</span>
        ) : null}
      </div>
      <FieldInput field={field} form={form} packageNames={packageNames} />
      {error?.message ? (
        <p className="text-xs text-destructive">{error.message}</p>
      ) : null}
    </div>
  );
}

function FieldInput({ field, form, packageNames }: FieldRowProps) {
  const { register, control } = form;

  switch (field.type) {
    case "textarea":
      return <Textarea id={field.id} {...register(field.id as keyof IntakeInput)} />;
    case "number":
      return (
        <Input
          id={field.id}
          type="number"
          min={field.min}
          {...register(field.id as keyof IntakeInput, { valueAsNumber: true })}
        />
      );
    case "date":
      return <Input id={field.id} type="date" {...register(field.id as keyof IntakeInput)} />;
    case "email":
      return <Input id={field.id} type="email" {...register(field.id as keyof IntakeInput)} />;
    case "tel":
      return <Input id={field.id} type="tel" {...register(field.id as keyof IntakeInput)} />;
    case "url":
      return <Input id={field.id} type="url" {...register(field.id as keyof IntakeInput)} />;
    case "select":
      return (
        <Controller
          control={control}
          name={field.id as keyof IntakeInput}
          render={({ field: ctrl }) => (
            <Select
              value={(ctrl.value as string | undefined) ?? ""}
              onValueChange={(v) => ctrl.onChange(v)}
            >
              <SelectTrigger id={field.id}>
                <SelectValue placeholder="Select…" />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      );
    case "multiselect":
      return (
        <Controller
          control={control}
          name={field.id as keyof IntakeInput}
          render={({ field: ctrl }) => {
            const value = (ctrl.value as string[] | undefined) ?? [];
            return (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {field.options?.map((opt) => {
                  const checked = value.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border bg-background/40 px-3 py-2 text-sm transition-colors hover:bg-accent/40 ${
                        checked ? "border-brand-orange/60 bg-brand-orange/5" : ""
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(c) => {
                          const next = c
                            ? [...value, opt.value]
                            : value.filter((v) => v !== opt.value);
                          ctrl.onChange(next);
                        }}
                      />
                      <span className="leading-tight">{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            );
          }}
        />
      );
    case "milestone":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px]">
          <Input
            placeholder="Description"
            {...register(`${field.id}.description` as `milestone1.description`)}
          />
          <Input
            type="date"
            {...register(`${field.id}.date` as `milestone1.date`)}
          />
        </div>
      );
    case "scope-in":
      return (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Input
              key={i}
              placeholder={`Bullet ${i + 1}`}
              {...register(`scopeIn.${i}` as const)}
            />
          ))}
        </div>
      );
    case "scope-out":
      return (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <Input
              key={i}
              placeholder={`Bullet ${i + 1}`}
              {...register(`scopeOut.${i}` as const)}
            />
          ))}
        </div>
      );
    default:
      return <Input id={field.id} {...register(field.id as keyof IntakeInput)} />;
  }
}

