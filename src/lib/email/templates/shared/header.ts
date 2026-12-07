import { EMAIL_COLORS, EMAIL_FONTS, getAppOrigin } from './styles.ts';

export function renderEmailHeader(): string {
  const origin = getAppOrigin();
  const isHttpsPublic = origin.startsWith('https://');
  const logoHtml = isHttpsPublic
    ? `<img src="${origin}/assets/brand/chessium/app-icons/chessium-app-icon-192.png" alt="CHESSIUM" width="40" height="40" style="display:inline-block;vertical-align:middle;border-radius:10px;margin-right:12px;border:1px solid ${EMAIL_COLORS.gold};" />`
    : `<span style="display:inline-block;vertical-align:middle;width:36px;height:36px;line-height:36px;text-align:center;border-radius:10px;background-color:${EMAIL_COLORS.bgDarkBox};border:1px solid ${EMAIL_COLORS.gold};color:${EMAIL_COLORS.goldLight};font-size:20px;margin-right:12px;">&#9822;</span>`;

  return `
    <tr>
      <td style="height:4px;background:linear-gradient(90deg, ${EMAIL_COLORS.gold} 0%, ${EMAIL_COLORS.goldLight} 50%, ${EMAIL_COLORS.emerald} 100%);background-color:${EMAIL_COLORS.gold};border-radius:16px 16px 0 0;font-size:0;line-height:0;">&nbsp;</td>
    </tr>
    <tr>
      <td style="padding:24px 36px 20px 36px;background-color:${EMAIL_COLORS.bgCard};border-bottom:1px solid ${EMAIL_COLORS.borderDark};">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td align="left" style="vertical-align:middle;">
              ${logoHtml}
              <span style="display:inline-block;vertical-align:middle;font-family:${EMAIL_FONTS.serif};font-size:21px;font-weight:700;letter-spacing:2px;color:${EMAIL_COLORS.textLight};">
                CHESSIUM
              </span>
            </td>
            <td align="right" style="vertical-align:middle;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:rgba(197,155,67,0.14);border:1px solid rgba(197,155,67,0.35);font-family:${EMAIL_FONTS.sans};font-size:10px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${EMAIL_COLORS.goldLight};">
                Learn &middot; Author &middot; Analyze
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}
