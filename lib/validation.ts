import { z } from "zod";

export const milestoneSchema = z.object({
  description: z.string().trim().max(300).optional().default(""),
  date: z.string().trim().optional().default(""),
});

export const intakeSchema = z.object({
  // Section 1
  companyName: z.string().trim().min(1, "Company name is required").max(300),
  contactName: z.string().trim().min(1, "Contact name is required").max(300),
  contactEmail: z.string().trim().email("Valid email required").max(320),
  contactPhone: z.string().trim().max(50).optional().default(""),
  contactTitle: z.string().trim().max(200).optional().default(""),
  industry: z.string().trim().max(200).optional().default(""),
  websiteUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => !v || /^https?:\/\//i.test(v) || /^[\w-]+\./i.test(v), {
      message: "Looks like an invalid URL",
    }),

  // Section 2
  painPoint: z.string().trim().min(1, "Pain point is required").max(2000),
  priorAttempts: z.string().trim().max(2000).optional().default(""),
  urgencyTrigger: z.string().trim().max(2000).optional().default(""),

  // Section 3
  packagesCore: z.array(z.string()).default([]),
  packagesGHL: z.array(z.string()).default([]),
  packagesConsulting: z.array(z.string()).default([]),
  markupPct: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v ?? 0))
    .default(0),
  scopeIn: z.array(z.string().trim().max(500)).length(3).default(["", "", ""]),
  scopeOut: z.array(z.string().trim().max(500)).length(2).default(["", ""]),

  // Section 4
  totalUpfront: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v ?? 0))
    .default(0),
  monthlyRecurring: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v ?? 0))
    .default(0),
  paymentSplit: z
    .enum(["50/50", "40/30/30", "milestone", "custom"])
    .default("50/50"),
  paymentSplitCustom: z.string().trim().max(300).optional().default(""),
  startDate: z.string().trim().optional().default(""),

  // Section 5
  milestone1: milestoneSchema.default({ description: "", date: "" }),
  milestone2: milestoneSchema.default({ description: "", date: "" }),
  milestone3: milestoneSchema.default({ description: "", date: "" }),

  // Section 6
  salesOwner: z.enum(["Rish", "Raviv", "Franky"]).optional(),
  deliveryLead: z.enum(["Rems", "Dev", "Jade"]).optional(),
  internalNotes: z.string().trim().max(5000).optional().default(""),
});

export type IntakeInput = z.input<typeof intakeSchema>;
export type Intake = z.output<typeof intakeSchema>;

export function selectedPackageCodes(intake: Intake): string[] {
  return [
    ...intake.packagesCore,
    ...intake.packagesGHL,
    ...intake.packagesConsulting,
  ];
}
