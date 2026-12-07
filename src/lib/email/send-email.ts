import { createSmtpTransporter, validateSmtpConfig } from './smtp.ts';

export interface EmailSendInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  operationTag?: string;
}

export interface EmailSendResult {
  ok: boolean;
  unconfigured?: boolean;
  messageId?: string;
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    // Single-attempt send: never auto-retry sendMail after socket timeout/reset,
    // because SMTP servers often already accepted DATA before closing the socket.
    const info = await transporter.sendMail({
      from: cfg.config.from,
      to: recipient,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    const accepted = Array.isArray(info.accepted) && info.accepted.length > 0;
    if (!accepted) {
      console.warn('[CHESSIUM][email] SMTP rejected recipient', {
        tag: input.operationTag ?? 'transactional',
      });
      return {
        ok: false,
        error: 'Email was not accepted by the SMTP server.',
      };
    }

    console.info('[CHESSIUM][email] SMTP accepted', {
      tag: input.operationTag ?? 'transactional',
      messageId: info.messageId,
    });
    return {
      ok: true,
      messageId: info.messageId,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? 'SMTP_ERROR';
    console.warn('[CHESSIUM][email] SMTP send failed', {
      tag: input.operationTag ?? 'transactional',
      code,
    });
    return {
      ok: false,
      error: 'Email delivery failed via Gmail SMTP. Please try again.',
    };
  } finally {
    transporter.close();
  }
}
