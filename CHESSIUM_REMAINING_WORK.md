# CHESSIUM — Current implementation status

This status reflects the current repository. The app has a Next.js frontend, Supabase Auth/Storage integration, and a PostgreSQL schema. The Supabase Dashboard and live user flows were not accessed or changed during this code review.

## Implemented in the repository

| Area | Current implementation | Verification boundary |
| --- | --- | --- |
| Supabase clients | Browser, cookie-backed server, and server-only admin clients; secret key is not exposed to client code. | Local build/type checks only. |
| Auth | Email/password sign-in and signup, Google OAuth redirect, PKCE callback, email confirmation callback, session sync, logout, password reset/update, safe internal redirects. | Requires the configured Supabase project and a manual browser test. |
| MFA and roles | Supabase TOTP enrollment/verification/removal; verified MFA is required at AAL2 for protected API/storage flows. Owner role comes from the protected `User.role` row. | Requires database migrations and test accounts. |
| AccountID | The UI does not reveal it. A server-only RPC reserves a 30-day request and sends only after Gmail SMTP accepts the email. | Needs `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, migration 0003, and a test email. Supabase Auth SMTP settings remain separate. |
| Audio | Private upload, signed playback URLs, replacement, and deletion in `personal-assets`, with row ownership checks and safe replacement ordering. | Needs migration 0003, the bucket policies, and a manual two-user access test. |
| Avatars | Cropped JPEG upload to public `avatars`; server updates the user path before deleting the previous owned image. | Needs migration 0004 and a manual upload/replacement test. |
| Auth email templates | Bilingual HTML files for signup, invite, magic link, reset, email change, and reauthentication. | Hosted Dashboard templates must be applied manually. Magic-link and email-reauth templates are prepared but those flows are not currently used by the app. |
| Studio content | Books, lessons, profile details, community, and settings remain largely in browser `localStorage`; schema/RLS are prepared but these screens do not sync all content to PostgreSQL. | Multi-device persistence and server-side public profile lookup remain future work. |
| OAuth, email, Storage | Configuration is described from the setup details supplied by the project owner. | Credentials/configuration and sender values in Supabase/Google Cloud were not independently inspected or changed. |

## Exact remaining actions

1. Apply `supabase/migrations/0004_profile_avatars.sql` after the migrations already applied. Do not run Prisma migrations against the manually managed SQL history.
2. In Supabase Authentication → Email Templates, apply the six files listed in `supabase/templates/README.md` and set the listed subjects.
3. In Supabase Authentication → URL Configuration, allow the local and intended app-origin `/auth/callback` URLs. Keep the Supabase callback already configured in Google Cloud.
4. Confirm the SMTP sender name/address in Supabase Dashboard. This repo cannot read those Dashboard values.
5. Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` locally if AccountID, onboarding, and security OTP email delivery should be tested. Supabase Auth's built-in SMTP remains separately configured in the Dashboard.
6. Manually test signup/confirmation, password recovery/update, Google sign-in/cancellation, MFA, account email change, avatar replacement, private audio access, and cross-user denial using test accounts.

## Intentionally postponed

- AI Models APIs: no new provider setup, API calls, model selection, or credit usage in this task.
- Vercel: no project, deployment, production variables, or domain configuration changes.

