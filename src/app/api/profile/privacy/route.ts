import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const { data, error } = await auth.supabase
    .from('User')
    .select('showFriendsList')
    .eq('authUserId', auth.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: 'Unable to load privacy settings.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    showFriendsList: data?.showFriendsList !== false,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    showFriendsList?: unknown;
  } | null;

  if (typeof body?.showFriendsList !== 'boolean') {
    return NextResponse.json(
      { error: 'showFriendsList boolean is required.' },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdminClient();
  const { error } = await admin
    .from('User')
    .update({
      showFriendsList: body.showFriendsList,
      updatedAt: new Date().toISOString(),
    })
    .eq('authUserId', auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: 'Unable to update privacy setting.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ showFriendsList: body.showFriendsList });
}
