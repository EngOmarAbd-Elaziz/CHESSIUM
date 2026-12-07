import { NextRequest, NextResponse } from 'next/server';
import { withEmailIdempotency } from '@/lib/email/idempotency';
import { sendChessiumEmail } from '@/lib/email/send-email';
import { buildPasswordResetOtpEmail } from '@/lib/email/templates/password-reset-otp';
import { buildSecurityNotificationEmail } from '@/lib/email/templates/security-notification';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  generateSixDigitOtp,
  hashOtp,
  signResetToken,
  verifyOtpHash,
  verifyResetToken,
} from '@/lib/supabase/security-otp';

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth || !auth.user.email) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    action?: 'send-otp' | 'verify-otp' | 'reset-password';
    otp?: string;
    resetToken?: string;
    newPassword?: string;
    confirmPassword?: string;
  } | null;

  const admin = getSupabaseAdminClient();
  const action = body?.action;

  if (action === 'send-otp') {
    const { value: opResult } = await withEmailIdempotency(
      `forgot-password-otp:${auth.user.id}`,
      async () => {
        const dedupWindow = new Date(Date.now() - 15_000).toISOString();
        const { data: recentOtp } = await admin
          .from('SecurityOtp')
          .select('id')
          .eq('authUserId', auth.user.id)
          .eq('purpose', 'forgot-password')
          .is('consumedAt', null)
          .gte('createdAt', dedupWindow)
          .limit(1)
          .maybeSingle();

        if (recentOtp) {
          return { status: 200, body: { otpSent: true, deduplicated: true } };
        }

        const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        const { count } = await admin
          .from('SecurityOtp')
          .select('id', { count: 'exact', head: true })
          .eq('authUserId', auth.user.id)
          .eq('purpose', 'forgot-password')
          .gte('createdAt', windowStart);

        if ((count ?? 0) >= 5) {
          return {
            status: 429,
            body: { error: 'Too many recovery requests. Please wait 15 minutes and try again.' },
          };
        }

        const otp = generateSixDigitOtp();
        const codeHash = hashOtp(otp, auth.user.id, 'forgot-password');
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        await admin
          .from('SecurityOtp')
          .update({ consumedAt: new Date().toISOString() })
          .eq('authUserId', auth.user.id)
          .eq('purpose', 'forgot-password')
          .is('consumedAt', null);

        const { error: insertErr } = await admin.from('SecurityOtp').insert({
          authUserId: auth.user.id,
          purpose: 'forgot-password',
          targetEmail: auth.user.email!.toLowerCase(),
          codeHash,
          expiresAt,
        });

        if (insertErr) {
          return {
            status: 500,
            body: { error: 'Could not create recovery challenge.' },
          };
        }

        const rendered = buildPasswordResetOtpEmail({ otp, expiresMinutes: 10 });
        const delivery = await sendChessiumEmail({
          to: auth.user.email!,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          operationTag: 'forgot-password-otp',
        });

        if (delivery.unconfigured) {
          return {
            status: 503,
            body: { error: 'OTP email delivery is not configured on this server (SMTP_USER / SMTP_PASS).' },
          };
        }
        if (!delivery.ok) {
          return {
            status: 502,
            body: { error: 'Failed to send password recovery code.' },
          };
        }

        return { status: 200, body: { otpSent: true } };
      },
      15_000
    );

    return NextResponse.json(opResult.body, { status: opResult.status });
  }

  if (action === 'verify-otp') {
    const otp = body?.otp?.trim() ?? '';
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: 'Enter the 6-digit verification code.', code: 'INVALID_OTP' },
        { status: 400 }
      );
    }

    const { data: otpRow } = await admin
      .from('SecurityOtp')
      .select('id, codeHash, attempts, maxAttempts, expiresAt, consumedAt')
      .eq('authUserId', auth.user.id)
      .eq('purpose', 'forgot-password')
      .is('consumedAt', null)
      .order('createdAt', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!otpRow) {
      return NextResponse.json(
        { error: 'Invalid or expired verification code.', code: 'INVALID_OTP' },
        { status: 400 }
      );
    }

    if (new Date(otpRow.expiresAt as string).getTime() < Date.now()) {
      await admin
        .from('SecurityOtp')
        .update({ consumedAt: new Date().toISOString() })
        .eq('id', otpRow.id);
      return NextResponse.json(
        { error: 'Verification code expired. Request a new code.', code: 'EXPIRED_OTP' },
        { status: 400 }
      );
    }

    if ((otpRow.attempts as number) >= (otpRow.maxAttempts as number)) {
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Request a new code.', code: 'MAX_ATTEMPTS' },
        { status: 429 }
      );
    }

    const valid = verifyOtpHash(otp, auth.user.id, 'forgot-password', otpRow.codeHash as string);
    if (!valid) {
      await admin
        .from('SecurityOtp')
        .update({ attempts: (otpRow.attempts as number) + 1 })
        .eq('id', otpRow.id);
      return NextResponse.json(
        { error: 'Invalid verification code.', code: 'INVALID_OTP' },
        { status: 400 }
      );
    }

    await admin
      .from('SecurityOtp')
      .update({ consumedAt: new Date().toISOString() })
      .eq('id', otpRow.id);

    const resetToken = signResetToken(auth.user.id, otpRow.id as string);
    return NextResponse.json({ verified: true, resetToken });
  }

  if (action === 'reset-password') {
    const resetToken = body?.resetToken ?? '';
    const newPassword = body?.newPassword ?? '';
    const confirmPassword = body?.confirmPassword ?? '';

    if (!resetToken || !verifyResetToken(resetToken, auth.user.id)) {
      return NextResponse.json(
        { error: 'Verification session expired. Please request a new code.' },
        { status: 403 }
      );
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'The passwords do not match.' },
        { status: 400 }
      );
    }

    const { error: updateErr } = await admin.auth.admin.updateUserById(auth.user.id, {
      password: newPassword,
    });
    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || 'Could not reset password.' },
        { status: 400 }
      );
    }

    const { error: reSignErr } = await auth.supabase.auth.signInWithPassword({
      email: auth.user.email,
      password: newPassword,
    });

    await admin
      .from('User')
      .update({ passwordSet: true, updatedAt: new Date().toISOString() })
      .eq('authUserId', auth.user.id);

    const notice = buildSecurityNotificationEmail({ event: 'password-changed' });
    void sendChessiumEmail({
      to: auth.user.email,
      subject: notice.subject,
      html: notice.html,
      text: notice.text,
      operationTag: 'password-reset-notice',
    }).catch(() => undefined);

    return NextResponse.json({
      passwordReset: true,
      sessionPreserved: !reSignErr,
    });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
