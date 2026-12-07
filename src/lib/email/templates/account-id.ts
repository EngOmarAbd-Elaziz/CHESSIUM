import { renderEmailFooterText } from './shared/footer.ts';
import {
  renderAccountIdBox,
  renderEmailHeading,
  renderEmailLayout,
  renderEmailParagraph,
  renderPrimaryButton,
  renderSecurityNotice,
  type RenderedEmail,
} from './shared/layout.ts';
import { escapeHtml, resolveSafeAppUrl } from './shared/styles.ts';

export interface AccountIdEmailInput {
  accountId: string;
  recipientName?: string | null;
  onboardingPath?: string;
}

export function buildAccountIdEmail(input: AccountIdEmailInput): RenderedEmail {
  const safeName = input.recipientName?.trim()
    ? `Hello ${escapeHtml(input.recipientName.trim())},`
    : 'Hello,';
  const onboardingUrl = resolveSafeAppUrl(input.onboardingPath || '/onboarding');

  const subject = 'Your Private CHESSIUM Account ID';
  const bodyHtml = `
    ${renderEmailHeading('Your CHESSIUM Account ID')}
    ${renderEmailParagraph(safeName)}
    ${renderEmailParagraph('Welcome to CHESSIUM. Below is your private Account ID. You will need this identifier as an additional identity check whenever you request an email address change or password update.')}
    ${renderAccountIdBox(input.accountId)}
    ${renderSecurityNotice('Keep your Account ID strictly private. It is never displayed on your public profile or anywhere in the CHESSIUM interface.')}
    ${renderPrimaryButton('Complete Your Account Setup', onboardingUrl)}
    ${renderEmailParagraph('If you have already completed your profile setup, you can safely keep this message for future reference.')}
  `;

  const text = [
    subject,
    '',
    input.recipientName?.trim() ? `Hello ${input.recipientName.trim()},` : 'Hello,',
    '',
    'Welcome to CHESSIUM. Below is your private Account ID. You will need it as an extra identity check when changing your email address or password.',
    '',
    `Private Account ID: ${input.accountId}`,
    '',
    'Keep this Account ID private. It is never displayed on your public profile.',
    `Complete your account setup: ${onboardingUrl}`,
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Your private CHESSIUM Account ID for account security.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
