import { NextRequest, NextResponse } from 'next/server';
import { sendChessiumEmail } from '@/lib/email/send-email';
import { buildWelcomeEmail } from '@/lib/email/templates/welcome';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { ensureUserProfileForAuthUser } from '@/lib/supabase/sync-user-server';

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    displayName?: string;
    username?: string;
    bio?: string;
    passwordSet?: boolean;
  } | null;

  const displayName = body?.displayName?.trim() ?? '';
  const username = (body?.username?.trim() ?? '').replace(/\s+/g, '_');
  const bio = body?.bio?.trim() ?? '';

  if (displayName.length < 2 || username.length < 3) {
    return NextResponse.json(
      { error: 'Display name (min 2 chars) and username (min 3 chars) are required.' },
      { status: 400 }
    );
  }

  await ensureUserProfileForAuthUser(auth.user).catch(() => null);

  const admin = getSupabaseAdminClient();
  const { data: existing } = await admin
    .from('User')
    .select('onboardingCompleted')
    .eq('authUserId', auth.user.id)
    .maybeSingle();

  const wasCompleted = Boolean(existing?.onboardingCompleted);
  const nowIso = new Date().toISOString();
  const { error } = await admin
    .from('User')
    .update({
      name: displayName,
      displayName,
      username,
      bio,
      passwordSet: Boolean(body?.passwordSet),
      onboardingCompleted: true,
      updatedAt: nowIso,
    })
    .eq('authUserId', auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: 'Could not save onboarding profile.' },
      { status: 500 }
    );
  }

  if (!wasCompleted && auth.user.email) {
    const welcome = buildWelcomeEmail({ recipientName: displayName });
    void sendChessiumEmail({
      to: auth.user.email,
      subject: welcome.subject,
      html: welcome.html,
      text: welcome.text,
    }).catch(() => undefined);
  }

  return NextResponse.json({ ok: true, onboardingCompleted: true });
}
