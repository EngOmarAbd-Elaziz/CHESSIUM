# CHESSIUM Supabase Auth email templates

These six bilingual HTML templates use inline styles and Supabase Auth's documented Go template variables. The hosted Supabase Dashboard does not read this folder automatically; paste each file into the matching Authentication → Email Templates entry.

| Dashboard template | File | Suggested subject |
| --- | --- | --- |
| Confirm signup | `confirm-signup.html` | Confirm your CHESSIUM account · تأكيد حساب CHESSIUM |
| Invite user | `invite-user.html` | You are invited to CHESSIUM · دعوة إلى CHESSIUM |
| Magic link | `magic-link.html` | Your CHESSIUM sign-in link · رابط الدخول إلى CHESSIUM |
| Reset password | `reset-password.html` | Reset your CHESSIUM password · استعادة كلمة مرور CHESSIUM |
| Change email address | `change-email.html` | Confirm your new CHESSIUM email · تأكيد بريد CHESSIUM الجديد |
| Reauthentication | `reauthentication.html` | Your CHESSIUM verification code · رمز التحقق من CHESSIUM |

The templates use only documented variables:

- `{{ .ConfirmationURL }}` for confirmation, invite, magic-link, recovery, and email-change links.
- `{{ .Email }}` for the invite recipient.
- `{{ .NewEmail }}` for the new address in the email-change template.
- `{{ .Token }}` for the one-time reauthentication code.

## Apply in Supabase

1. Open the Supabase project Dashboard → Authentication → Email Templates.
2. Select each template above, paste the matching HTML from this folder, and copy the suggested subject.
3. Save each template. No code here can confirm Dashboard state without project-management access.
4. In Authentication → URL Configuration, set Site URL to the real app origin and add its `/auth/callback` URL to Redirect URLs. Add the localhost callback for local development if you use it.
5. In Authentication → SMTP Settings, confirm the sender name is `CHESSIUM` and the sender address is the dedicated CHESSIUM Gmail address. Keep email link tracking disabled so Supabase action URLs remain intact.
6. Use Supabase's template preview/test-email controls to inspect both English and Arabic. Test signup, password recovery, email change, and MFA reauthentication using a test account.

The application calls Supabase Auth directly for these emails. Custom application transactional emails (Account ID, welcome, onboarding, and security OTPs) use the separate Gmail SMTP configuration (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) in `.env.local`; Supabase Auth's Dashboard SMTP setting remains separate.
