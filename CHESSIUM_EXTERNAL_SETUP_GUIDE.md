# CHESSIUM — External services and pre-deployment status

This guide reflects the implementation in the repository and the setup status supplied by the project owner. It does not claim independent access to Supabase, Google Cloud, Gmail, or production accounts.

## Services and configuration

| Service | Repository integration | Configuration boundary |
| --- | --- | --- |
| Supabase Auth | Email/password signup and sign-in, Google OAuth redirect, callback/session exchange, password recovery/update, email change, and TOTP MFA. | Google provider credentials and Auth email SMTP are stored in Supabase Dashboard, not `.env.local`. Callback URLs must be allowed in Supabase Auth URL Configuration. |
| Supabase PostgreSQL | Version-controlled SQL migrations and trusted Auth-to-`User` bridge. Studio content is still mostly stored in browser `localStorage`. | Apply migrations in order as documented in `supabase/README.md`; this project does not use Prisma migrations against the manually managed history. |
| Supabase Storage | Public `avatars` upload/replacement and private `personal-assets` audio upload/signed playback. | Buckets must exist with the owner-folder policies. Avatar upload also needs migration 0004. |
| Supabase Auth SMTP | Used by Supabase for authentication messages. | Per supplied status, Gmail SMTP was configured and a test invite was received. Confirm sender name/address and apply templates in `supabase/templates/README.md`. |
| Resend | Optional server-side delivery for AccountID requests. | The app route needs `RESEND_API_KEY` and `EMAIL_FROM`. Supabase Auth SMTP credentials are not exposed to application code and cannot be reused by this route. |
| AI providers | Existing AI code is outside this task's scope. | No AI APIs, keys, or credits were added or used in this work. |
| Vercel | No deployment work performed. | Production environment variables and deployment remain postponed. |

## Local environment

`.env.local` is ignored by Git. `.env.example` contains variable names and placeholders only.

Required for the current code paths:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server only; never use a `NEXT_PUBLIC_` prefix)
- `DATABASE_URL` only for Prisma tooling that is deliberately introduced later; do not run Prisma migrations against this SQL history
- `RESEND_API_KEY` and `EMAIL_FROM` only for AccountID delivery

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
