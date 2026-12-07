import { renderEmailFooterText } from './shared/footer.ts';
import {
  renderEmailHeading,
  renderEmailLayout,
  renderEmailParagraph,
  renderOtpBox,
  renderSecurityNotice,
  type RenderedEmail,
} from './shared/layout.ts';

export interface EmailChangeOtpEmailInput {
  otp: string;
  expiresMinutes?: number;
}

export function buildEmailChangeOtpEmail(
  input: EmailChangeOtpEmailInput
): RenderedEmail {
  const expiresMinutes = input.expiresMinutes ?? 10;
  const subject = 'CHESSIUM Security — Verify Your New Email Address';

  const bodyHtml = `
    ${renderEmailHeading('Verify Your New Email Address')}
    ${renderEmailParagraph('A request was made to update a CHESSIUM account to this email address. Enter the verification code below in CHESSIUM to confirm the change.')}
    ${renderOtpBox(
      input.otp,
      'Email Verification Code',
      `This code expires in ${expiresMinutes} minutes and can only be used once.`
    )}
    ${renderSecurityNotice('Never share this verification code with anyone. If you did not request this email change, ignore this message—no changes will be made without verification.')}
  `;

  const text = [
    subject,
    '',
    'A request was made to update a CHESSIUM account to this email address.',
    '',
    `Verification Code: ${input.otp}`,
    `Expires in: ${expiresMinutes} minutes (single use).`,
    '',
    'Never share this code with anyone. If you did not request this change, you can safely ignore this email.',
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Your CHESSIUM email verification code.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
