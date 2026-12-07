import { renderEmailFooter } from './footer.ts';
import { renderEmailHeader } from './header.ts';
import { EMAIL_COLORS, EMAIL_FONTS, escapeHtml, resolveSafeAppUrl } from './styles.ts';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function renderEmailLayout(params: {
  preheader: string;
  title: string;
  bodyHtml: string;
}): string {
  const safePreheader = escapeHtml(params.preheader);
  const safeTitle = escapeHtml(params.title);

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:${EMAIL_COLORS.bgOuter};font-family:${EMAIL_FONTS.sans};color:${EMAIL_COLORS.textDark};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${safePreheader}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${EMAIL_COLORS.bgOuter};padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:${EMAIL_COLORS.bgSurfaceLight};border:1px solid ${EMAIL_COLORS.borderDark};border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,0.32);">
          ${renderEmailHeader()}
          <tr>
            <td style="padding:36px 36px 32px 36px;background-color:${EMAIL_COLORS.bgSurfaceLight};color:${EMAIL_COLORS.textDark};">
              ${params.bodyHtml}
            </td>
          </tr>
          ${renderEmailFooter()}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailHeading(text: string): string {
  return `<h1 style="margin:0 0 14px 0;font-family:${EMAIL_FONTS.serif};font-size:24px;font-weight:700;line-height:1.25;color:${EMAIL_COLORS.textDark};">${escapeHtml(text)}</h1>`;
}

export function renderEmailParagraph(htmlContent: string): string {
  return `<p style="margin:0 0 14px 0;font-family:${EMAIL_FONTS.sans};font-size:15px;line-height:1.65;color:#3E4741;">${htmlContent}</p>`;
}

export function renderPrimaryButton(label: string, href: string): string {
  const safeLabel = escapeHtml(label);
  const safeHref = escapeHtml(resolveSafeAppUrl(href));
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 18px 0;">
      <tr>
        <td align="center" bgcolor="${EMAIL_COLORS.bgOuter}" style="border-radius:10px;background-color:${EMAIL_COLORS.bgOuter};">
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;background-color:${EMAIL_COLORS.bgOuter};border:1px solid ${EMAIL_COLORS.gold};border-radius:10px;font-family:${EMAIL_FONTS.sans};font-size:14px;font-weight:700;line-height:20px;color:${EMAIL_COLORS.goldLight};text-align:center;text-decoration:none;box-sizing:border-box;max-width:100%;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `;
}

export function renderOtpBox(otp: string, label: string, expiresText: string): string {
  return `
    <div style="margin:22px 0;padding:22px 20px;background-color:${EMAIL_COLORS.bgOuter};border:1.5px solid ${EMAIL_COLORS.gold};border-radius:12px;text-align:center;">
      <div style="font-family:${EMAIL_FONTS.sans};font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${EMAIL_COLORS.goldLight};margin-bottom:10px;">
        ${escapeHtml(label)}
      </div>
      <div style="font-family:${EMAIL_FONTS.mono};font-size:32px;font-weight:700;letter-spacing:7px;color:${EMAIL_COLORS.textLight};">
        ${escapeHtml(otp)}
      </div>
      <div style="font-family:${EMAIL_FONTS.sans};font-size:12px;color:${EMAIL_COLORS.textMutedLight};margin-top:10px;">
        ${escapeHtml(expiresText)}
      </div>
    </div>
  `;
}

export function renderAccountIdBox(accountId: string): string {
  return `
    <div style="margin:22px 0;padding:18px 20px;background-color:${EMAIL_COLORS.bgOuter};border:1.5px solid ${EMAIL_COLORS.gold};border-radius:12px;">
      <div style="font-family:${EMAIL_FONTS.sans};font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${EMAIL_COLORS.goldLight};margin-bottom:8px;">
        Private Account ID
      </div>
      <div style="font-family:${EMAIL_FONTS.mono};font-size:17px;font-weight:700;color:${EMAIL_COLORS.textLight};word-break:break-all;">
        ${escapeHtml(accountId)}
      </div>
    </div>
  `;
}

export function renderSecurityNotice(text: string): string {
  return `
    <div style="margin:18px 0;padding:14px 16px;background-color:#FDF2F0;border:1px solid #F0C6BF;border-left:4px solid ${EMAIL_COLORS.crimson};border-radius:8px;">
      <p style="margin:0;font-family:${EMAIL_FONTS.sans};font-size:13px;line-height:1.6;color:#5B2219;">
        ${escapeHtml(text)}
      </p>
    </div>
  `;
}

export function renderInfoNotice(title: string, text: string): string {
  return `
    <div style="margin:18px 0;padding:14px 16px;background-color:#F4F8F6;border:1px solid #C8DDD2;border-left:4px solid ${EMAIL_COLORS.emerald};border-radius:8px;">
      <div style="font-family:${EMAIL_FONTS.sans};font-size:12px;font-weight:700;color:${EMAIL_COLORS.emerald};margin-bottom:4px;">
        ${escapeHtml(title)}
      </div>
      <p style="margin:0;font-family:${EMAIL_FONTS.sans};font-size:13px;line-height:1.6;color:#2E3A33;">
        ${escapeHtml(text)}
      </p>
    </div>
  `;
}
