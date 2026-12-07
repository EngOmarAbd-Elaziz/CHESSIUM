import { NextRequest, NextResponse } from 'next/server';
import {
  PublicFriendEntry,
  sanitizeFriendsResponse,
} from '@/lib/friendsPrivacy';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const targetParam = req.nextUrl.searchParams.get('user')?.trim() ?? '';
  const query = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const page = Number(req.nextUrl.searchParams.get('page') ?? '1') || 1;
  const limit = Number(req.nextUrl.searchParams.get('limit') ?? '20') || 20;

  const admin = getSupabaseAdminClient();

  let targetQuery = admin
    .from('User')
    .select('id, authUserId, username, displayName, name, showFriendsList');

  if (targetParam) {
    targetQuery = targetQuery.or(
      `id.eq.${targetParam},username.eq.${targetParam}`
    );
  } else {
    targetQuery = targetQuery.eq('authUserId', auth.user.id);
  }

  const { data: targetUser, error: targetErr } = await targetQuery.maybeSingle();

  if (targetErr || !targetUser) {
    return NextResponse.json(
      sanitizeFriendsResponse({
        viewerAuthId: auth.user.id,
        targetAuthId: auth.user.id,
        showFriendsList: true,
        friends: [],
        page,
        limit,
        query,
      })
    );
  }

  const isOwner = targetUser.authUserId === auth.user.id;
  if (!isOwner && targetUser.showFriendsList === false) {
    return NextResponse.json({
      visible: false,
      friends: [],
      totalCount: null,
      page: 1,
      hasMore: false,
    });
  }

  const { data: rows, error: friendsErr } = await admin
    .from('Friendship')
    .select('friendUserId')
    .eq('userId', targetUser.id);

  if (friendsErr) {
    return NextResponse.json(
      { error: 'Unable to load friends list.' },
      { status: 500 }
    );
  }

  const friendIds = (rows ?? []).map((r) => r.friendUserId as string);
  let entries: PublicFriendEntry[] = [];

  if (friendIds.length > 0) {
    const { data: friendUsers } = await admin
      .from('User')
      .select('id, username, displayName, name, avatarStoragePath')
      .in('id', friendIds);

    entries = (friendUsers ?? []).map((u) => ({
      id: u.id as string,
      username: (u.username as string | null) || (u.id as string),
      displayName:
        (u.displayName as string | null) ||
        (u.name as string | null) ||
        (u.username as string | null) ||
        'CHESSIUM Player',
    }));
  }

  return NextResponse.json(
    sanitizeFriendsResponse({
      viewerAuthId: auth.user.id,
      targetAuthId: targetUser.authUserId as string | null,
      showFriendsList: targetUser.showFriendsList as boolean | null,
      friends: entries,
      page,
      limit,
      query,
    })
  );
}
