# Claude's Intake

Internal proposal-automation tool for Talkerstein Consulting Group (TCG).
Intake form → Anthropic Claude → branded Google Doc.

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind v3 + shadcn-style primitives + Lucide
- Postgres on Neon, Drizzle ORM
- NextAuth v5 (credentials, JWT sessions)
- Anthropic SDK (`claude-sonnet-4-5`)
- Google Docs + Drive APIs via service account
- Vercel deploy target

## v1 scope

Built (this branch):
- Auth + sidebar shell
- Multi-section intake form (RHF + zod), conditional fields, live margin calc with 55% floor flag
- LLM generation: active prompt template + selected-package context, JSON output, one-shot retry on bad JSON, token + cost tracking, `generation_logs` audit trail
- Google Docs: service account, copy branded template, `batchUpdate` placeholder replacement, "anyone with link" view permission, PDF export endpoint
- Preview page with embedded Google Doc iframe, regenerate flow, download PDF, copy share link
- History list with status / sales-owner filters, search by client name or contact email
- Admin: package library editor (Sheet form, Markdown full descriptions), prompt template editor with version history, user management

Out of scope (parked for v1.1 — explicit in the brief):
- GHL Documents & Contracts integration
- Stripe deposit collection
- Native e-sign flow
- Client email/SMS delivery
- Post-sign Drive folder + Slack automations
- MSA + Module Sheet attachment

## Setup

```sh
pnpm install
cp .env.example .env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, ANTHROPIC_API_KEY, and
# (when Rishon delivers the template) GOOGLE_* vars.
pnpm db:push
pnpm db:seed
pnpm dev
```

The seed creates an admin user from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`
(defaults: `admin@tcg.local` / `changeme` — change before prod), seeds 19 package
codes (placeholder copy until Rishon delivers real content), and seeds the initial
prompt template.

## Environment variables

| Var | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string |
| `NEXTAUTH_SECRET` / `AUTH_SECRET` | Session signing |
| `NEXTAUTH_URL` / `AUTH_URL` | Base URL (Vercel sets this automatically in prod) |
| `ANTHROPIC_API_KEY` | Anthropic key |
| `ANTHROPIC_MODEL` | Defaults to `claude-sonnet-4-5` |
| `ANTHROPIC_PRICE_INPUT_PER_MTOK` / `OUTPUT_PER_MTOK` | Cost calc, updateable without code changes |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Base64-encoded service-account JSON |
| `GOOGLE_TEMPLATE_DOC_ID` | Branded template doc id (Drive) |
| `GOOGLE_DRIVE_OUTPUT_FOLDER_ID` | Optional: folder where new docs land |

## Deployment notes

1. Provision a Neon Postgres database, paste connection string.
2. Generate `NEXTAUTH_SECRET` (`openssl rand -base64 32`), set `AUTH_SECRET` to the same value.
3. Service account: enable Google Docs API + Drive API in GCP, create service account, share the branded template doc and the output folder with the service-account email (Editor role).
4. `GOOGLE_SERVICE_ACCOUNT_JSON` should be `base64 -w0 sa.json` (or single-line raw JSON also works).
5. `pnpm db:push` once before first deploy. `pnpm db:seed` once.
6. Vercel: API routes that hit Anthropic + Google Docs run on Node runtime (already declared via `export const runtime = "nodejs"`); generation completes well under the Pro 300s timeout.

## Architecture

```
/app
  /(auth)/login       — sign in
  /(app)
    /new              — intake form
    /preview/[id]     — generated doc + actions
    /history          — table
    /admin            — package library, prompt, users
  /api
    /auth/[...nextauth]
    /proposals        — POST creates + generates + persists doc
    /proposals/[id]   — GET, PATCH (status)
    /proposals/[id]/regenerate
    /proposals/[id]/pdf
    /admin/package-library/[code]
    /admin/prompt
    /admin/users{,/[id]}
/components
  /ui                 — primitives
  /intake/intake-form
  /proposal/{proposal-actions,history-filters}
  /admin/{package-library-editor,prompt-editor,users-admin}
/lib
  /db                 — drizzle schema, neon-http client
  /ai                 — Anthropic client + prompt builder + JSON validation
  /google              — service-account auth, copy + batchUpdate + PDF export
  margin.ts            — 55% floor calc
  validation.ts        — intake zod schema
  auth.ts              — NextAuth v5 config
/config
  fields.ts            — typed intake field definitions (source of truth)
  packages-seed.json   — placeholder package content
  prompt-seed.md       — initial prompt template
/scripts/seed.ts
```

## Pending from Rishon (block on these for go-live)

1. Branded Google Docs template with `{{placeholder}}` tokens (see `lib/google/template.ts` for the placeholder set used).
2. Real `full_description` per package code — placeholders currently noted as `PLACEHOLDER — awaiting Rishon's content`.
3. 5 sample past proposals for prompt eval.
4. TCG logo files + brand reference for the template.
