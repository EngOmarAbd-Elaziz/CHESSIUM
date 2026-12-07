import { renderEmailFooterText } from './shared/footer.ts';
import {
  renderEmailHeading,
  renderEmailLayout,
  renderEmailParagraph,
  renderOtpBox,
  renderSecurityNotice,
  type RenderedEmail,
} from './shared/layout.ts';

export interface PasswordResetOtpEmailInput {
  otp: string;
  expiresMinutes?: number;
}

export function buildPasswordResetOtpEmail(
  input: PasswordResetOtpEmailInput
): RenderedEmail {
  const expiresMinutes = input.expiresMinutes ?? 10;
  const subject = 'CHESSIUM Security — Password Reset Verification Code';

  const bodyHtml = `
    ${renderEmailHeading('Password Reset Verification')}
    ${renderEmailParagraph('We received a request to reset the password for your CHESSIUM account. Enter the one-time verification code below to continue setting a new password.')}
    ${renderOtpBox(
      input.otp,
      'Password Reset Code',
      `This code expires in ${expiresMinutes} minutes and can only be used once.`
    )}
    ${renderSecurityNotice('CHESSIUM will never send your password by email or ask you for this code. If you did not request a password reset, ignore this email and review your account security settings.')}
  `;

  const text = [
    subject,
    '',
    'We received a request to reset the password for your CHESSIUM account.',
    '',
    `Password Reset Code: ${input.otp}`,
    `Expires in: ${expiresMinutes} minutes (single use).`,
    '',
    'Never share this code with anyone. If you did not request a password reset, ignore this email.',
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Your CHESSIUM password reset verification code.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
