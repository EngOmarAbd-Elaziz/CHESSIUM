import { NextRequest, NextResponse } from 'next/server';
import { withEmailIdempotency } from '@/lib/email/idempotency';
import { sendChessiumEmail } from '@/lib/email/send-email';
import { buildEmailChangeOtpEmail } from '@/lib/email/templates/email-change-otp';
import { buildSecurityNotificationEmail } from '@/lib/email/templates/security-notification';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  generateSixDigitOtp,
  hashOtp,
  verifyCurrentPassword,
  verifyOtpHash,
} from '@/lib/supabase/security-otp';

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth || !auth.user.email) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    action?: 'request-otp' | 'verify-otp';
    currentPassword?: string;
    accountId?: string;
    newEmail?: string;
    otp?: string;
  } | null;

  const admin = getSupabaseAdminClient();
  const action = body?.action;

  if (action === 'request-otp') {
    const currentPassword = body?.currentPassword ?? '';
    const accountId = body?.accountId?.trim() ?? '';
    const newEmail = body?.newEmail?.trim().toLowerCase() ?? '';

    if (!currentPassword || !accountId || !newEmail || !newEmail.includes('@')) {
      return NextResponse.json(
        { error: 'Current password, Account ID, and a valid new email are required.' },
        { status: 400 }
      );
    }
    if (newEmail === auth.user.email.toLowerCase()) {
      return NextResponse.json(
        { error: 'New email must differ from your current email.' },
        { status: 400 }
      );
    }

    // Rate limit: max 5 OTP requests in 15 minutes
    const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await admin
      .from('SecurityOtp')
      .select('id', { count: 'exact', head: true })
      .eq('authUserId', auth.user.id)
      .eq('purpose', 'change-email')
      .gte('createdAt', windowStart);

    if ((count ?? 0) >= 5) {
      return NextResponse.json(
        { error: 'Too many verification requests. Please wait 15 minutes and try again.' },
        { status: 429 }
      );
    }

    const [passwordOk, userRowRes] = await Promise.all([
      verifyCurrentPassword(auth.user.email, currentPassword),
      admin
        .from('User')
        .select('privateAccountId')
        .eq('authUserId', auth.user.id)
        .maybeSingle(),
    ]);

    const expectedAccountId = userRowRes.data?.privateAccountId as string | undefined;
    if (!passwordOk || !expectedAccountId || expectedAccountId !== accountId) {
      return NextResponse.json(
        { error: 'Identity verification failed. Check your current password and Account ID.' },
        { status: 403 }
      );
    }

    const { value: opResult } = await withEmailIdempotency(
      `change-email-otp:${auth.user.id}:${newEmail}`,
      async () => {
        const dedupWindow = new Date(Date.now() - 15_000).toISOString();
        const { data: recentOtp } = await admin
          .from('SecurityOtp')
          .select('id')
          .eq('authUserId', auth.user.id)
          .eq('purpose', 'change-email')
          .eq('targetEmail', newEmail)
          .is('consumedAt', null)
          .gte('createdAt', dedupWindow)
          .limit(1)
          .maybeSingle();

        if (recentOtp) {
          return {
            status: 200,
            body: { otpSent: true, deduplicated: true, targetEmail: newEmail },
          };
        }

        const otp = generateSixDigitOtp();
        const codeHash = hashOtp(otp, auth.user.id, 'change-email');
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        // Invalidate previous unconsumed OTPs for this purpose
        await admin
          .from('SecurityOtp')
          .update({ consumedAt: new Date().toISOString() })
          .eq('authUserId', auth.user.id)
          .eq('purpose', 'change-email')
          .is('consumedAt', null);

        const { error: insertErr } = await admin.from('SecurityOtp').insert({
          authUserId: auth.user.id,
          purpose: 'change-email',
          targetEmail: newEmail,
          codeHash,
          expiresAt,
        });

        if (insertErr) {
          return {
            status: 500,
            body: { error: 'Could not create verification challenge.' },
          };
        }

        const rendered = buildEmailChangeOtpEmail({ otp, expiresMinutes: 10 });
        const delivery = await sendChessiumEmail({
          to: newEmail,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          operationTag: 'change-email-otp',
        });

        if (delivery.unconfigured) {
          return {
            status: 503,
            body: { error: 'Email OTP delivery is not configured on this server (SMTP_USER / SMTP_PASS).' },
          };
        }
        if (!delivery.ok) {
          return {
            status: 502,
            body: { error: 'Failed to send verification code to the new email address.' },
          };
        }

        return { status: 200, body: { otpSent: true, targetEmail: newEmail } };
      },
      15_000
    );

    return NextResponse.json(opResult.body, { status: opResult.status });
  }

  if (action === 'verify-otp') {
    const otp = body?.otp?.trim() ?? '';
    const newEmail = body?.newEmail?.trim().toLowerCase() ?? '';
    if (!/^\d{6}$/.test(otp) || !newEmail) {
      return NextResponse.json(
        { error: 'Enter the 6-digit verification code.', code: 'INVALID_OTP' },
        { status: 400 }
      );
    }

    const { data: otpRow } = await admin
      .from('SecurityOtp')
      .select('id, targetEmail, codeHash, attempts, maxAttempts, expiresAt, consumedAt')
      .eq('authUserId', auth.user.id)
      .eq('purpose', 'change-email')
      .is('consumedAt', null)
      .order('createdAt', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!otpRow || otpRow.targetEmail !== newEmail) {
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
        { error: 'This verification code has expired. Request a new code.', code: 'EXPIRED_OTP' },
        { status: 400 }
      );
    }

    if ((otpRow.attempts as number) >= (otpRow.maxAttempts as number)) {
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Request a new code.', code: 'MAX_ATTEMPTS' },
        { status: 429 }
      );
    }

    const valid = verifyOtpHash(otp, auth.user.id, 'change-email', otpRow.codeHash as string);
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

    // Consume OTP before applying change
    await admin
      .from('SecurityOtp')
      .update({ consumedAt: new Date().toISOString() })
      .eq('id', otpRow.id);

    const { error: updateAuthErr } = await admin.auth.admin.updateUserById(auth.user.id, {
      email: newEmail,
      email_confirm: true,
    });

    if (updateAuthErr) {
      return NextResponse.json(
        { error: updateAuthErr.message || 'Could not update account email.' },
        { status: 409 }
      );
    }

    await admin
      .from('User')
      .update({ email: newEmail, updatedAt: new Date().toISOString() })
      .eq('authUserId', auth.user.id);

    const { error: refreshErr } = await auth.supabase.auth.refreshSession();

    const notice = buildSecurityNotificationEmail({ event: 'email-changed' });
    void sendChessiumEmail({
      to: newEmail,
      subject: notice.subject,
      html: notice.html,
      text: notice.text,
      operationTag: 'email-changed-notice',
    }).catch(() => undefined);

    return NextResponse.json({
      emailChanged: true,
      newEmail,
      sessionPreserved: !refreshErr,
    });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
