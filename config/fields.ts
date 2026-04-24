export type FieldType =
  | "text"
  | "textarea"
  | "email"
  | "tel"
  | "url"
  | "number"
  | "date"
  | "select"
  | "multiselect"
  | "milestone"
  | "scope-in"
  | "scope-out";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: FieldOption[];
  placeholder?: string;
  helpText?: string;
  min?: number;
  max?: number;
  // dotted condition path, e.g. "paymentSplit === 'custom'"
  showWhen?: { field: string; equals: string };
}

export interface SectionDef {
  id: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

export const PACKAGE_OPTIONS = {
  core: [
    { value: "B1", label: "B1 — Brand Foundation" },
    { value: "B2", label: "B2 — Brand Refresh" },
    { value: "B3", label: "B3 — Brand Guidelines" },
    { value: "W1", label: "W1 — Landing Page" },
    { value: "W2", label: "W2 — Marketing Site" },
    { value: "W3", label: "W3 — E-commerce Build" },
    { value: "W4", label: "W4 — Web App" },
    { value: "M1", label: "M1 — Care Lite" },
    { value: "M2", label: "M2 — Care Standard" },
    { value: "M3", label: "M3 — Care Plus" },
  ],
  ghl: [
    { value: "G1", label: "G1 — GHL Setup" },
    { value: "G2", label: "G2 — GHL Funnels" },
    { value: "G3", label: "G3 — GHL Migration" },
    { value: "GM1", label: "GM1 — GHL Mgmt Lite" },
    { value: "GM2", label: "GM2 — GHL Mgmt Standard" },
    { value: "GM3", label: "GM3 — GHL Mgmt Plus" },
  ],
  consulting: [
    { value: "C1", label: "C1 — Strategy Sprint" },
    { value: "C2", label: "C2 — Fractional Operator" },
    { value: "C3", label: "C3 — Advisory" },
  ],
} as const;

export const SECTIONS: SectionDef[] = [
  {
    id: "client",
    title: "Client Basics",
    description: "Who is this for?",
    fields: [
      { id: "companyName", label: "Company name", type: "text", required: true },
      { id: "contactName", label: "Primary contact", type: "text", required: true },
      { id: "contactEmail", label: "Contact email", type: "email", required: true },
      { id: "contactPhone", label: "Contact phone", type: "tel" },
      { id: "contactTitle", label: "Contact title", type: "text" },
      { id: "industry", label: "Industry", type: "text" },
      { id: "websiteUrl", label: "Website URL", type: "url" },
    ],
  },
  {
    id: "problem",
    title: "Problem Capture",
    description: "Why are they here?",
    fields: [
      {
        id: "painPoint",
        label: "Pain point",
        type: "textarea",
        required: true,
        helpText: "1–2 sentences. What is actually broken for them right now?",
      },
      {
        id: "priorAttempts",
        label: "Prior attempts",
        type: "textarea",
        helpText: "What have they tried? Why did it fail?",
      },
      {
        id: "urgencyTrigger",
        label: "Urgency trigger",
        type: "textarea",
        helpText: "Why now? What forced the conversation?",
      },
    ],
  },
  {
    id: "solution",
    title: "Recommended Solution",
    description: "What we're proposing.",
    fields: [
      {
        id: "packagesCore",
        label: "Core packages",
        type: "multiselect",
        options: [...PACKAGE_OPTIONS.core],
      },
      {
        id: "packagesGHL",
        label: "GHL packages",
        type: "multiselect",
        options: [...PACKAGE_OPTIONS.ghl],
      },
      {
        id: "packagesConsulting",
        label: "Consulting packages",
        type: "multiselect",
        options: [...PACKAGE_OPTIONS.consulting],
      },
      {
        id: "markupPct",
        label: "Markup %",
        type: "select",
        options: [
          { value: "0", label: "0%" },
          { value: "20", label: "20%" },
          { value: "30", label: "30%" },
          { value: "40", label: "40%" },
        ],
      },
      {
        id: "scopeIn",
        label: "What IS included beyond defaults",
        type: "scope-in",
      },
      {
        id: "scopeOut",
        label: "What is NOT included",
        type: "scope-out",
      },
    ],
  },
  {
    id: "commercial",
    title: "Commercial",
    description: "Money and terms.",
    fields: [
      {
        id: "totalUpfront",
        label: "Total upfront ($)",
        type: "number",
        min: 0,
      },
      {
        id: "monthlyRecurring",
        label: "Monthly recurring ($)",
        type: "number",
        min: 0,
      },
      {
        id: "paymentSplit",
        label: "Payment split",
        type: "select",
        options: [
          { value: "50/50", label: "50 / 50" },
          { value: "40/30/30", label: "40 / 30 / 30" },
          { value: "milestone", label: "By milestone" },
          { value: "custom", label: "Custom" },
        ],
      },
      {
        id: "paymentSplitCustom",
        label: "Custom split",
        type: "text",
        showWhen: { field: "paymentSplit", equals: "custom" },
      },
      { id: "startDate", label: "Start date", type: "date" },
    ],
  },
  {
    id: "timeline",
    title: "Timeline",
    description: "Up to 3 milestones.",
    fields: [
      { id: "milestone1", label: "Milestone 1", type: "milestone" },
      { id: "milestone2", label: "Milestone 2", type: "milestone" },
      { id: "milestone3", label: "Milestone 3", type: "milestone" },
    ],
  },
  {
    id: "internal",
    title: "Internal Routing",
    description: "Never sent to AI or shown to client.",
    fields: [
      {
        id: "salesOwner",
        label: "Sales owner",
        type: "select",
        options: [
          { value: "Rish", label: "Rish" },
          { value: "Raviv", label: "Raviv" },
          { value: "Franky", label: "Franky" },
        ],
      },
      {
        id: "deliveryLead",
        label: "Delivery lead",
        type: "select",
        options: [
          { value: "Rems", label: "Rems" },
          { value: "Dev", label: "Dev" },
          { value: "Jade", label: "Jade" },
        ],
      },
      {
        id: "internalNotes",
        label: "Internal notes",
        type: "textarea",
        helpText: "Never sent to LLM, never appears in output.",
      },
    ],
  },
];
