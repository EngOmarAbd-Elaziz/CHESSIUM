import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendChessiumEmail } from '@/lib/email/send-email';
import { buildAccountIdEmail } from '@/lib/email/templates/account-id';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function POST() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const email = auth.user.email;
  if (!email) {
    return NextResponse.json(
      { error: 'No registered email is associated with this account.' },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdminClient();
  const { data: userRow, error: readErr } = await admin
    .from('User')
    .select('id, privateAccountId, accountIdInitialSentAt, onboardingCompleted')
    .eq('authUserId', auth.user.id)
    .maybeSingle();

  if (readErr || !userRow) {
    return NextResponse.json(
      { error: 'Account record could not be loaded.' },
      { status: 409 }
    );
  }

  // Prevent duplicate welcome emails
  if (userRow.accountIdInitialSentAt) {
    return NextResponse.json({
      sent: true,
      alreadySent: true,
      onboardingCompleted: Boolean(userRow.onboardingCompleted),
    });
  }

  let accountId = userRow.privateAccountId as string | null;
  if (!accountId) {
    accountId = `acc_${crypto.randomUUID().replace(/-/g, '')}`;
    const { error: assignErr } = await admin
      .from('User')
      .update({ privateAccountId: accountId, updatedAt: new Date().toISOString() })
      .eq('authUserId', auth.user.id);
    if (assignErr) {
      return NextResponse.json(
        { error: 'Unable to prepare Account ID.' },
        { status: 500 }
      );
    }
  }

  const rendered = buildAccountIdEmail({
    accountId,
    recipientName:
      (auth.user.user_metadata?.full_name as string | undefined) ||
      (auth.user.user_metadata?.name as string | undefined) ||
      null,
    onboardingPath: '/onboarding',
  });

  const delivery = await sendChessiumEmail({
    to: email,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
  });

  if (delivery.unconfigured) {
    return NextResponse.json(
      {
        error: 'Account ID email delivery is not configured yet (SMTP_USER / SMTP_PASS).',
        retryable: true,
      },
      { status: 503 }
    );
  }

  if (!delivery.ok) {
    return NextResponse.json(
      {
        error: 'Failed to deliver your Account ID email. Please retry.',
        retryable: true,
      },
      { status: 502 }
    );
  }

  const nowIso = new Date().toISOString();
  await admin
    .from('User')
    .update({
      accountIdInitialSentAt: nowIso,
      accountIdLastSentAt: nowIso,
      updatedAt: nowIso,
    })
    .eq('authUserId', auth.user.id);

  return NextResponse.json({
    sent: true,
    alreadySent: false,
    onboardingCompleted: Boolean(userRow.onboardingCompleted),
  });
}
