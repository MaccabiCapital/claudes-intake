import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../lib/db/client";
import {
  packageLibrary,
  prompts,
  users,
} from "../lib/db/schema";

type PackageSeedRow = {
  category: "branding" | "web" | "care" | "ghl" | "consulting";
  name: string;
  short_description: string;
  full_description: string;
  default_price: number;
};

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@tcg.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "changeme";
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    console.log(`✓ admin user already exists: ${email}`);
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  await db.insert(users).values({
    email,
    passwordHash: hash,
    name: "Admin",
    role: "admin",
  });
  console.log(`✓ created admin user ${email} (password: ${password}) — change in prod`);
}

async function seedPackages() {
  const path = resolve(process.cwd(), "config/packages-seed.json");
  const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, PackageSeedRow>;
  let inserted = 0;
  for (const [code, row] of Object.entries(raw)) {
    await db
      .insert(packageLibrary)
      .values({
        code,
        category: row.category,
        name: row.name,
        shortDescription: row.short_description,
        fullDescription: row.full_description,
        defaultPrice: String(row.default_price),
      })
      .onConflictDoNothing();
    inserted++;
  }
  console.log(`✓ seeded ${inserted} package codes (insert-or-skip)`);
}

async function seedPrompt() {
  const existing = await db.select().from(prompts).limit(1);
  if (existing.length) {
    console.log(`✓ prompt already seeded (${existing.length} rows)`);
    return;
  }
  const path = resolve(process.cwd(), "config/prompt-seed.md");
  const tpl = readFileSync(path, "utf8");
  await db.insert(prompts).values({
    templateMarkdown: tpl,
    notes: "Initial seed",
    isActive: true,
  });
  console.log("✓ seeded initial prompt template");
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required to seed.");
    process.exit(1);
  }
  await seedAdmin();
  await seedPackages();
  await seedPrompt();
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
