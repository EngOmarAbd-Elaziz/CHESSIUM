# CHESSIUM — Production Deployment Readiness Guide

CHESSIUM runs directly against hosted **Supabase** (Auth, Postgres, RLS, Storage) and **Gmail SMTP** (`nodemailer`), with **zero runtime dependency on a local database server** (`@prisma/client` and SQLite are not used in `src/`).

## 1. Required Environment Variables (Names Only)

Configure these in your hosting provider (never commit `.env.local` or secret values):

- **Supabase**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SECRET_KEY` (server-only)
  - `DATABASE_URL` (optional; only needed if running external Postgres tooling)
- **App Origin**
  - `NEXT_PUBLIC_APP_URL` (HTTPS production URL for email links and logos)
- **Transactional Email (Gmail SMTP)**
  - `SMTP_HOST` (default `smtp.gmail.com`)
  - `SMTP_PORT` (default `587`)
  - `SMTP_SECURE` (`false` for STARTTLS on 587)
  - `SMTP_USER`
  - `SMTP_PASS`
  - `EMAIL_FROM`
- **Server-Side AI Gateway**
  - `CLOUDFLARE_ACCOUNT_ID`
  - `CLOUDFLARE_AI_TOKEN`
  - `GEMINI_API_KEY`

## 2. Supabase Migrations (Run in Exact Order)

Execute in **Supabase Dashboard → SQL Editor** in numeric order:

1. `supabase/migrations/0001_initial_prisma_schema.sql`
2. `supabase/migrations/0002_storage_policies.sql`
3. `supabase/migrations/0003_auth_audio_security.sql`
4. `supabase/migrations/0004_profile_avatars.sql`
5. `supabase/migrations/0005_onboarding_and_security_otp.sql`
6. `supabase/migrations/0006_friends_privacy.sql`
7. `supabase/migrations/0007_initial_admin_bootstrap.sql`
8. `supabase/migrations/0008_repair_auth_user_sync_and_admin_bootstrap.sql`

## 3. Supabase Dashboard Configuration

- **Authentication → Providers → Google**: Enable Google OAuth and add `<YOUR_HTTPS_ORIGIN>/auth/callback` to Authorized Redirect URLs.
- **Authentication → URL Configuration**: Set Site URL to your production HTTPS origin and add `<YOUR_HTTPS_ORIGIN>/auth/callback` & `<YOUR_HTTPS_ORIGIN>/update-password`.
- **Authentication → Multi-Factor**: Ensure TOTP MFA is enabled.

## 4. Build & Verification Commands

```bash
npm ci
npm test
npm run lint
npm run build
npm start
```
