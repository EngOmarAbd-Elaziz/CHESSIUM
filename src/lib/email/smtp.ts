import nodemailer, { type Transporter } from 'nodemailer';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export type SmtpConfigResult =
  | { ok: true; config: SmtpConfig }
  | { ok: false; missing: string[] };

export function validateSmtpConfig(): SmtpConfigResult {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const portRaw = (process.env.SMTP_PORT || '587').trim();
  const port = Number(portRaw);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const fromEnv = (process.env.EMAIL_FROM || '').trim();

  const missing: string[] = [];
  if (!host) missing.push('SMTP_HOST');
  if (!Number.isFinite(port) || port <= 0) missing.push('SMTP_PORT');
  if (!user) missing.push('SMTP_USER');
  if (!pass) missing.push('SMTP_PASS');

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  const from = fromEnv || `CHESSIUM <${user}>`;
  return {
    ok: true,
    config: {
      host,
      port,
      secure,
      user,
      pass,
      from,
    },
  };
}

export function createSmtpTransporter(config: SmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

export async function verifySmtpConnection(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const cfg = validateSmtpConfig();
  if (!cfg.ok) {
    return {
      ok: false,
      error: `Missing SMTP configuration: ${cfg.missing.join(', ')}`,
    };
  }

  const transporter = createSmtpTransporter(cfg.config);
  try {
    await transporter.verify();
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to connect to Gmail SMTP server. Check SMTP credentials and port settings.',
    };
  } finally {
    transporter.close();
  }
}
