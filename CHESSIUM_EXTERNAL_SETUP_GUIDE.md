# CHESSIUM — External services and pre-deployment status

This guide reflects the implementation in the repository and the setup status supplied by the project owner. It does not claim independent access to Supabase, Google Cloud, Gmail, or production accounts.

## Services and configuration

| Service | Repository integration | Configuration boundary |
| --- | --- | --- |
| Supabase Auth | Email/password signup and sign-in, Google OAuth redirect, callback/session exchange (`src/proxy.ts` + `/auth/callback`), password recovery/update (`/update-password`), email change, and TOTP MFA. | Google provider credentials and Auth email SMTP are stored in Supabase Dashboard, not `.env.local`. Callback URLs must be allowed in Supabase Auth URL Configuration. |
| Supabase PostgreSQL | Version-controlled SQL migrations and trusted Auth-to-`User` bridge. Studio content is still mostly stored in browser `localStorage`. | Apply migrations in order as documented in `supabase/README.md`; this project does not use Prisma migrations against the manually managed history. |
| Supabase Storage | Public `avatars` upload/replacement and private `personal-assets` audio upload/signed playback. | Buckets must exist with the owner-folder policies. Avatar upload also needs migration 0004. |
| Supabase Auth SMTP | Used by Supabase for authentication messages. | Per supplied status, Gmail SMTP was configured and a test invite was received. Confirm sender name/address and apply templates in `supabase/templates/README.md`. |
| Gmail SMTP (App) | Server-side Nodemailer delivery (`src/lib/email/`) for Account ID, welcome, onboarding, OTP verification, and security alerts. | Requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `.env.local`. Separate from Supabase Auth SMTP. |
| AI providers | `src/lib/aiGateway.ts` and `src/app/api/ai/chat/route.ts` implement the server-side Personal AI gateway using Cloudflare Workers AI (`@cf/openai/gpt-oss-20b`, `@cf/zai-org/glm-4.7-flash`, `@cf/ibm-granite/granite-4.0-h-micro`, `@cf/meta/llama-4-scout-17b-16e-instruct`, `@cf/mistralai/mistral-small-3.1-24b-instruct`, plus `@cf/google/embeddinggemma-2` 768-dim embedding config) and Gemini API (`gemini-3.5-flash-lite`). | AI keys (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `GEMINI_API_KEY`) are configured in `.env.local` (server-side only). |
| Vercel | No deployment work performed. | Production environment variables and deployment remain postponed. |

## Local environment

`.env.local` is ignored by Git. `.env.example` contains variable names and placeholders only.

Required for the current code paths (`.env.local` status checked by key presence only):

- `NEXT_PUBLIC_SUPABASE_URL` — set in `.env.local`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — set in `.env.local` (confirm it matches the current unrotated publishable key in Supabase Dashboard)
- `SUPABASE_SECRET_KEY` — set in `.env.local` (server only; never use a `NEXT_PUBLIC_` prefix)
- `DATABASE_URL` — set in `.env.local` (only for Prisma tooling if deliberately introduced later; do not run Prisma migrations against this SQL history)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` — **not set** in `.env.local` (required for Account ID, onboarding, and security OTP emails via Gmail SMTP)
- `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `GEMINI_API_KEY` — **not set** in `.env.local` (postponed; needed only for live Personal AI responses)

Google OAuth Client ID/Secret are configured in Supabase Authentication → Providers → Google. Do not add them to the frontend environment.

## Supabase Dashboard actions still needed

1. Apply `supabase/migrations/0004_profile_avatars.sql` after the earlier migrations.
2. Paste the six email templates from `supabase/templates/` into the corresponding Authentication → Email Templates forms.
3. In Authentication → URL Configuration, allow the local app origin and the intended app origin at `/auth/callback`; keep Site URL set to the intended app origin.
4. Confirm SMTP sender name/address and use Supabase's preview/test controls to inspect Arabic and English layouts.
5. Review Storage policies for other permissive policies before relying on the named owner-folder policies; PostgreSQL permissive policies combine with OR.

## Live behavior that still needs manual browser verification

Use test accounts to verify signup and confirmation, Google success/cancel, password reset and update, email change, TOTP enrollment and sign-in, avatar replacement, private audio playback, and cross-user access denial. A local build cannot prove Dashboard settings or live service behavior.

## Postponed by request

- AI Models APIs and provider setup.
- Vercel project/deployment and production domain or environment configuration.
