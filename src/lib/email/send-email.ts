import { createSmtpTransporter, validateSmtpConfig } from './smtp.ts';

export interface EmailSendInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  ok: boolean;
  unconfigured?: boolean;
  messageId?: string;
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isTransientSmtpError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  return ['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'ESOCKET', 'EAI_AGAIN'].includes(code);
}

export async function sendChessiumEmail(
  input: EmailSendInput
): Promise<EmailSendResult> {
  const recipient = input.to.trim();
  if (!EMAIL_RE.test(recipient)) {
    return { ok: false, error: 'Invalid recipient email address.' };
  }

  const cfg = validateSmtpConfig();
  if (!cfg.ok) {
    return {
      ok: false,
      unconfigured: true,
      error: `Gmail SMTP is not configured on the server (${cfg.missing.join(', ')}).`,
    };
  }

  const transporter = createSmtpTransporter(cfg.config);

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const info = await transporter.sendMail({
          from: cfg.config.from,
          to: recipient,
          subject: input.subject,
          text: input.text,
          html: input.html,
        });

        const accepted = Array.isArray(info.accepted) && info.accepted.length > 0;
        if (!accepted) {
          return {
            ok: false,
            error: 'Email was not accepted by the SMTP server.',
          };
        }

        return {
          ok: true,
          messageId: info.messageId,
        };
      } catch (err) {
        if (attempt === 0 && isTransientSmtpError(err)) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        return {
          ok: false,
          error: 'Email delivery failed via Gmail SMTP. Please try again.',
        };
      }
    }

    return { ok: false, error: 'Email delivery failed.' };
  } finally {
    transporter.close();
  }
}
