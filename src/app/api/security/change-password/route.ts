import { NextRequest, NextResponse } from 'next/server';
import { sendChessiumEmail } from '@/lib/email/send-email';
import { buildSecurityNotificationEmail } from '@/lib/email/templates/security-notification';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { verifyCurrentPassword } from '@/lib/supabase/security-otp';

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth || !auth.user.email) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
    accountId?: string;
  } | null;

  const currentPassword = body?.currentPassword ?? '';
  const newPassword = body?.newPassword ?? '';
  const confirmPassword = body?.confirmPassword ?? '';
  const accountId = body?.accountId?.trim() ?? '';

  if (!currentPassword || !accountId) {
    return NextResponse.json(
      { error: 'Current password and Account ID are required.' },
      { status: 400 }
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
      { error: 'New password and confirmation do not match.' },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdminClient();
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

  // Prefer the user's own SSR session update so refresh tokens remain valid;
  // fall back to admin update + password re-sign-in if session AAL requires it.
  let sessionPreserved = false;
  const { error: selfUpdateErr } = await auth.supabase.auth.updateUser({
    password: newPassword,
  });

  if (!selfUpdateErr) {
    sessionPreserved = true;
  } else {
    const { error: updateErr } = await admin.auth.admin.updateUserById(auth.user.id, {
      password: newPassword,
    });

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || 'Could not update password.' },
        { status: 400 }
      );
    }

    const { error: reSignErr } = await auth.supabase.auth.signInWithPassword({
      email: auth.user.email,
      password: newPassword,
    });
    sessionPreserved = !reSignErr;
  }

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
    operationTag: 'password-changed-notice',
  }).catch(() => undefined);

  return NextResponse.json({ passwordUpdated: true, sessionPreserved });
}
