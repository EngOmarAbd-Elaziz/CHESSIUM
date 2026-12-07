import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { sendChessiumEmail } from '@/lib/email/send-email';

function getSigningSecret(): string {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error('Server signing secret is not configured.');
  }
  return secret;
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(otp: string, authUserId: string, purpose: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${authUserId}:${purpose}:${otp.trim()}`)
    .digest('hex');
}

export function verifyOtpHash(
  otp: string,
  authUserId: string,
  purpose: string,
  expectedHash: string
): boolean {
  const actual = Buffer.from(hashOtp(otp, authUserId, purpose), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function signResetToken(authUserId: string, otpId: string): string {
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = `${authUserId}.${otpId}.${exp}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyResetToken(token: string, authUserId: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 4) return false;
  const [tokenUserId, otpId, expStr, sig] = parts;
  if (tokenUserId !== authUserId) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${tokenUserId}.${otpId}.${expStr}`)
    .digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyCurrentPassword(
  email: string,
  password: string
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !email || !password) return false;

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  return !error;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ ok: boolean; unconfigured?: boolean }> {
  const result = await sendChessiumEmail({
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
  return { ok: result.ok, unconfigured: result.unconfigured };
}
