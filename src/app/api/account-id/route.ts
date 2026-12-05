import { NextResponse } from 'next/server';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { data, error } = await auth.supabase
    .from('User')
    .select('accountIdLastSentAt')
    .eq('authUserId', auth.user.id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Account profile is unavailable.' }, { status: 409 });
  const lastSentAt = data.accountIdLastSentAt as string | null;
  const nextAvailableAt = lastSentAt
    ? new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
    : null;
  return NextResponse.json({ lastSentAt, nextAvailableAt });
}

export async function POST() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!auth.user.email_confirmed_at) {
    return NextResponse.json({ error: 'Verify your registered email before requesting the Account ID.' }, { status: 403 });
  }
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!resendKey || !from) {
    return NextResponse.json({ error: 'Account ID email delivery is not configured yet.' }, { status: 503 });
  }

  const admin = getSupabaseAdminClient();
  const { data: reserved, error: reserveError } = await admin.rpc(
    'chessium_begin_account_id_email',
    { p_auth_user_id: auth.user.id },
  );
  const reservation = Array.isArray(reserved) ? reserved[0] : reserved;
  if (reserveError) return NextResponse.json({ error: 'Account ID delivery is temporarily unavailable.' }, { status: 503 });
  if (!reservation?.account_email || !reservation.account_id) {
    const { data } = await auth.supabase.from('User').select('accountIdLastSentAt').eq('authUserId', auth.user.id).maybeSingle();
    const lastSentAt = data?.accountIdLastSentAt as string | null | undefined;
    const nextAvailableAt = lastSentAt
      ? new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;
    return NextResponse.json({ error: 'Your Account ID was already sent recently.', nextAvailableAt }, { status: 429 });
  }

  let delivered = false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [reservation.account_email],
        subject: 'Your CHESSIUM Account ID',
        text: `Your CHESSIUM Account ID is: ${reservation.account_id}`,
        html: `<p>Your CHESSIUM Account ID is:</p><p><strong>${reservation.account_id}</strong></p>`,
      }),
    });
    delivered = response.ok;
  } catch {
    delivered = false;
  }

  const { data: savedAt, error: finishError } = await admin.rpc(
    'chessium_finish_account_id_email',
    { p_auth_user_id: auth.user.id, p_sent: delivered },
  );
  if (!delivered) {
    return NextResponse.json({ error: 'The email could not be delivered. You can try again.' }, { status: 502 });
  }
  if (finishError) {
    const fallbackAt = new Date().toISOString();
    const { data: fallback, error: fallbackError } = await admin.from('User')
      .update({ accountIdLastSentAt: fallbackAt, accountIdRequestPendingUntil: null })
      .eq('authUserId', auth.user.id)
      .select('accountIdLastSentAt')
      .maybeSingle();
    if (fallbackError || !fallback) {
      return NextResponse.json({ success: true, cooldownRecorded: false }, { status: 202 });
    }
    const lastSentAt = fallback.accountIdLastSentAt as string;
    return NextResponse.json({ success: true, lastSentAt, nextAvailableAt: new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString() });
  }
  const lastSentAt = typeof savedAt === 'string' ? savedAt : new Date().toISOString();
  return NextResponse.json({ success: true, lastSentAt, nextAvailableAt: new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString() });
}
