import { renderEmailFooterText } from './shared/footer.ts';
import {
  renderEmailHeading,
  renderEmailLayout,
  renderEmailParagraph,
  renderInfoNotice,
  renderPrimaryButton,
  type RenderedEmail,
} from './shared/layout.ts';
import { escapeHtml, resolveSafeAppUrl } from './shared/styles.ts';

export interface SubscriptionNotificationEmailInput {
  recipientName?: string | null;
  status: 'planned' | 'storage-update';
  currentQuotaMb?: number;
}

export function buildSubscriptionNotificationEmail(
  input: SubscriptionNotificationEmailInput
): RenderedEmail {
  const safeName = input.recipientName?.trim()
    ? `Hello ${escapeHtml(input.recipientName.trim())},`
    : 'Hello,';
  const profileUrl = resolveSafeAppUrl('/?section=profile');
  const quotaText =
    typeof input.currentQuotaMb === 'number'
      ? `Your current personal storage allocation is ${input.currentQuotaMb} MB.`
      : 'Your current personal storage allocation remains unchanged.';

  const subject =
    input.status === 'storage-update'
      ? 'CHESSIUM Storage & Upcoming Plan Information'
      : 'CHESSIUM Premium Storage — Planned Feature Notice';

  const bodyHtml = `
    ${renderEmailHeading('Personal Storage & Upcoming Plans')}
    ${renderEmailParagraph(safeName)}
    ${renderEmailParagraph(`${escapeHtml(quotaText)} Expanded personal storage and CHESSIUM Premium subscription plans are planned for a future update and are not active yet.`)}
    ${renderInfoNotice('No Billing Active', 'No payment method is required and no subscription charges are currently active on your account.')}
    ${renderPrimaryButton('View Storage Usage', profileUrl)}
  `;

  const text = [
    subject,
    '',
    input.recipientName?.trim() ? `Hello ${input.recipientName.trim()},` : 'Hello,',
    '',
    `${quotaText} Expanded personal storage and CHESSIUM Premium subscription plans are planned for a future update and are not active yet.`,
    '',
    `View storage usage: ${profileUrl}`,
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Information about CHESSIUM personal storage and upcoming plans.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
