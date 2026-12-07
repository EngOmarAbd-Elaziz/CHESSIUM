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

export interface WelcomeEmailInput {
  recipientName?: string | null;
  explorePath?: string;
}

export function buildWelcomeEmail(input: WelcomeEmailInput = {}): RenderedEmail {
  const greeting = input.recipientName?.trim()
    ? `Welcome to CHESSIUM, ${escapeHtml(input.recipientName.trim())}`
    : 'Welcome to CHESSIUM';
  const exploreUrl = resolveSafeAppUrl(input.explorePath || '/?section=library');

  const subject = 'Welcome to CHESSIUM — Your Chess Learning & Knowledge Studio';
  const bodyHtml = `
    ${renderEmailHeading(greeting)}
    ${renderEmailParagraph('Your CHESSIUM account is ready. CHESSIUM brings together structured interactive chess lessons, personal A4 chess book authoring, Elo-calibrated bots, post-game analysis, and your Personal Chess AI studio in one focused platform.')}
    ${renderInfoNotice('What You Can Explore Next', 'Start an interactive stage in the Learning Map, author your first A4 chess book in My Library, or test your skills against our 7 chess bots.')}
    ${renderPrimaryButton('Explore CHESSIUM', exploreUrl)}
    ${renderEmailParagraph('We look forward to supporting your chess study and mastery.')}
  `;

  const text = [
    greeting,
    '',
    'Your CHESSIUM account is ready. Explore interactive chess lessons, personal A4 chess book authoring, Elo-calibrated bots, post-game analysis, and your Personal Chess AI studio.',
    '',
    `Explore CHESSIUM: ${exploreUrl}`,
    '',
    renderEmailFooterText(),
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Welcome to CHESSIUM — start learning, authoring, and analyzing chess.',
      title: subject,
      bodyHtml,
    }),
    text,
  };
}
