import { renderEmailFooterText } from './shared/footer.ts';
import {
  renderEmailHeading,
  renderEmailLayout,
  renderEmailParagraph,
  renderPrimaryButton,
  renderSecurityNotice,
  type RenderedEmail,
} from './shared/layout.ts';
import { EMAIL_COLORS, EMAIL_FONTS, escapeHtml, resolveSafeAppUrl } from './shared/styles.ts';

export type SecurityEventKind = 'password-changed' | 'email-changed' | 'mfa-updated';

export interface SecurityNotificationEmailInput {
  event: SecurityEventKind;
  occurredAt?: string;
}

const EVENT_COPY: Record<
  SecurityEventKind,
  { subject: string; heading: string; description: string }
> = {
  'password-changed': {
    subject: 'CHESSIUM Security Alert — Your Password Was Changed',
    heading: 'Your Password Was Updated',
    description:
      'The password for your CHESSIUM account was successfully changed.',
  },
  'email-changed': {
    subject: 'CHESSIUM Security Alert — Your Account Email Was Changed',
    heading: 'Your Account Email Was Updated',
    description:
      'The registered email address for your CHESSIUM account was successfully updated.',
  },
  'mfa-updated': {
    subject: 'CHESSIUM Security Alert — Two-Factor Authentication Updated',
    heading: 'Two-Factor Authentication Updated',
    description:
      'Your CHESSIUM two-factor authentication settings were updated.',
  },
};

export function buildSecurityNotificationEmail(
  input: SecurityNotificationEmailInput
): RenderedEmail {
  const copy = EVENT_COPY[input.event];
  const timestamp = input.occurredAt || new Date().toUTCString();
  const securityUrl = resolveSafeAppUrl('/?section=profile');

  const bodyHtml = `
    ${renderEmailHeading(copy.heading)}
    ${renderEmailParagraph(escapeHtml(copy.description))}
    <p style="margin:0 0 16px 0;font-size:12px;font-family:${EMAIL_FONTS.mono};color:${EMAIL_COLORS.emerald};font-weight:700;">
      Timestamp: ${escapeHtml(timestamp)}
    </p>
    ${renderSecurityNotice('If you made this change, no further action is needed. If you did not authorize this activity, reset your password immediately and review your security settings.')}
    ${renderPrimaryButton('Review Security Settings', securityUrl)}
  `;

  const text = [
    copy.subject,
    '',
    copy.description,
    `Time: ${timestamp}`,
    '',
    'If you did not authorize this change, reset your password immediately and review your security settings:',
    securityUrl,
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject: copy.subject,
    html: renderEmailLayout({
      preheader: copy.description,
      title: copy.subject,
      bodyHtml,
    }),
    text,
  };
}
