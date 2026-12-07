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

export interface AccountCompletionEmailInput {
  recipientName?: string | null;
  onboardingPath?: string;
}

export function buildAccountCompletionEmail(
  input: AccountCompletionEmailInput = {}
): RenderedEmail {
  const safeName = input.recipientName?.trim()
    ? `Hello ${escapeHtml(input.recipientName.trim())},`
    : 'Hello,';
  const onboardingUrl = resolveSafeAppUrl(input.onboardingPath || '/onboarding');

  const subject = 'Finish Setting Up Your CHESSIUM Account';
  const bodyHtml = `
    ${renderEmailHeading('Complete Your Account Setup')}
    ${renderEmailParagraph(safeName)}
    ${renderEmailParagraph('Your CHESSIUM account has been created, but your profile setup is still incomplete. Finishing your onboarding takes less than a minute and unlocks direct access to My Library.')}
    ${renderInfoNotice('Remaining Steps', 'Choose your display name and username, optionally add a short chess bio, and set an account password if you signed up with Google.')}
    ${renderPrimaryButton('Complete Profile Setup', onboardingUrl)}
  `;

  const text = [
    subject,
    '',
    input.recipientName?.trim() ? `Hello ${input.recipientName.trim()},` : 'Hello,',
    '',
    'Your CHESSIUM account setup is still incomplete. Choose your display name and username, and set an account password if needed.',
    '',
    `Complete setup: ${onboardingUrl}`,
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Complete your CHESSIUM profile details to enter My Library.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
