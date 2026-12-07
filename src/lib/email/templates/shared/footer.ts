import { EMAIL_COLORS, EMAIL_FONTS, getAppOrigin } from './styles.ts';

export const VERIFIED_SOCIAL_LINKS = [
  {
    label: 'Platform',
    href: () => getAppOrigin(),
  },
  {
    label: 'Portfolio',
    href: () => 'https://engomarabd-elaziz.github.io/My-Portofolio/',
  },
  {
    label: 'LinkedIn',
    href: () => 'https://linkedin.com/in/omar-abdelaziz-gamedev/',
  },
  {
    label: 'GitHub',
    href: () => 'https://github.com/EngOmarAbd-Elaziz',
  },
] as const;

export function renderEmailFooter(): string {
  const linksHtml = VERIFIED_SOCIAL_LINKS.map(
    (item) =>
      `<a href="${item.href()}" target="_blank" rel="noopener noreferrer" style="color:${EMAIL_COLORS.goldLight};text-decoration:none;font-weight:600;">${item.label}</a>`
  ).join(' &nbsp;&middot;&nbsp; ');

  return `
    <tr>
      <td style="padding:22px 32px 28px 32px;background-color:${EMAIL_COLORS.bgDarkBox};border-top:1px solid ${EMAIL_COLORS.borderDark};border-radius:0 0 16px 16px;">
        <p style="margin:0 0 10px 0;font-family:${EMAIL_FONTS.sans};font-size:12px;line-height:1.6;color:${EMAIL_COLORS.textMutedLight};">
          This is an automated security and account message from <strong style="color:${EMAIL_COLORS.textLight};">CHESSIUM</strong>. Please do not share verification codes or your private Account ID with anyone.
        </p>
        <p style="margin:0 0 8px 0;font-family:${EMAIL_FONTS.sans};font-size:12px;line-height:1.6;">
          ${linksHtml}
        </p>
        <p style="margin:0;font-family:${EMAIL_FONTS.sans};font-size:11px;color:#8A96A6;">
          &copy; ${new Date().getFullYear()} CHESSIUM &mdash; Created by Omar Abdelaziz Ali.
        </p>
      </td>
    </tr>
  `;
}

export function renderEmailFooterText(): string {
  return [
    '---',
    'CHESSIUM — Learn · Author · Analyze',
    `Platform: ${getAppOrigin()}`,
    'Portfolio: https://engomarabd-elaziz.github.io/My-Portofolio/',
    'LinkedIn: https://linkedin.com/in/omar-abdelaziz-gamedev/',
    'GitHub: https://github.com/EngOmarAbd-Elaziz',
  ].join('\n');
}
