import { NextResponse } from 'next/server';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { ensureUserProfileForAuthUser } from '@/lib/supabase/sync-user-server';

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const profile = await ensureUserProfileForAuthUser(auth.user);
  if (!profile) {
    return NextResponse.json(
      { error: 'Could not provision or load user profile.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    profile: {
      id: profile.id,
      role: profile.role,
      accountIdLastSentAt: profile.accountIdLastSentAt,
      accountIdInitialSentAt: profile.accountIdInitialSentAt,
      onboardingCompleted: profile.onboardingCompleted,
      displayName: profile.displayName,
      username: profile.username,
      bio: profile.bio,
      passwordSet: profile.passwordSet,
    },
  });
}
