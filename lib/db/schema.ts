import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", ["admin", "user"]);
export const proposalStatusEnum = pgEnum("proposal_status", [
  "draft",
  "generated",
  "sent",
  "signed",
  "paid",
]);
export const packageCategoryEnum = pgEnum("package_category", [
  "branding",
  "web",
  "care",
  "ghl",
  "consulting",
]);
export const generationStageEnum = pgEnum("generation_stage", [
  "prompt_build",
  "llm_call",
  "google_doc",
]);
export const generationStatusEnum = pgEnum("generation_status", [
  "ok",
  "error",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  role: userRoleEnum("role").notNull().default("user"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const proposals = pgTable("proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdByUserId: uuid("created_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  clientName: varchar("client_name", { length: 300 }).notNull(),
  contactName: varchar("contact_name", { length: 300 }).notNull(),
  contactEmail: varchar("contact_email", { length: 320 }).notNull(),
  intakeJson: jsonb("intake_json").notNull(),
  generatedContentJson: jsonb("generated_content_json"),
  googleDocId: varchar("google_doc_id", { length: 200 }),
  googleDocUrl: text("google_doc_url"),
  marginPct: numeric("margin_pct", { precision: 6, scale: 3 }),
  marginFlagged: boolean("margin_flagged").notNull().default(false),
  status: proposalStatusEnum("status").notNull().default("draft"),
  llmInputTokens: integer("llm_input_tokens").notNull().default(0),
  llmOutputTokens: integer("llm_output_tokens").notNull().default(0),
  llmCostUsd: numeric("llm_cost_usd", { precision: 10, scale: 4 })
    .notNull()
    .default("0"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const packageLibrary = pgTable("package_library", {
  code: varchar("code", { length: 16 }).primaryKey(),
  category: packageCategoryEnum("category").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  shortDescription: text("short_description").notNull().default(""),
  fullDescription: text("full_description").notNull().default(""),
  defaultPrice: numeric("default_price", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
});

export const prompts = pgTable("prompts", {
  id: uuid("id").primaryKey().defaultRandom(),
  version: serial("version").notNull(),
  templateMarkdown: text("template_markdown").notNull(),
  notes: text("notes").notNull().default(""),
  isActive: boolean("is_active").notNull().default(false),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const generationLogs = pgTable("generation_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  proposalId: uuid("proposal_id")
    .notNull()
    .references(() => proposals.id, { onDelete: "cascade" }),
  stage: generationStageEnum("stage").notNull(),
  status: generationStatusEnum("status").notNull(),
  durationMs: integer("duration_ms").notNull().default(0),
  errorMessage: text("error_message"),
  payloadJson: jsonb("payload_json"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const proposalsRelations = relations(proposals, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [proposals.createdByUserId],
    references: [users.id],
  }),
  logs: many(generationLogs),
}));

export const generationLogsRelations = relations(generationLogs, ({ one }) => ({
  proposal: one(proposals, {
    fields: [generationLogs.proposalId],
    references: [proposals.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Proposal = typeof proposals.$inferSelect;
export type NewProposal = typeof proposals.$inferInsert;
export type PackageLibraryRow = typeof packageLibrary.$inferSelect;
export type Prompt = typeof prompts.$inferSelect;
export type GenerationLog = typeof generationLogs.$inferSelect;
