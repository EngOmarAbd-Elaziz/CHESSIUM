export interface PublicFriendEntry {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

export function canViewFriendsList(params: {
  viewerAuthId: string | null | undefined;
  targetAuthId: string | null | undefined;
  showFriendsList: boolean | null | undefined;
}): boolean {
  const isOwner =
    Boolean(params.viewerAuthId) &&
    Boolean(params.targetAuthId) &&
    params.viewerAuthId === params.targetAuthId;
  if (isOwner) return true;
  // Default preserves public visibility unless explicitly disabled
  return params.showFriendsList !== false;
}

export function sanitizeFriendsResponse(params: {
  viewerAuthId: string | null | undefined;
  targetAuthId: string | null | undefined;
  showFriendsList: boolean | null | undefined;
  friends: PublicFriendEntry[];
  page: number;
  limit: number;
  query?: string;
}): {
  visible: boolean;
  friends: PublicFriendEntry[];
  totalCount: number | null;
  page: number;
  hasMore: boolean;
} {
  const allowed = canViewFriendsList({
    viewerAuthId: params.viewerAuthId,
    targetAuthId: params.targetAuthId,
    showFriendsList: params.showFriendsList,
  });

  if (!allowed) {
    // Never expose hidden friends or counts to visitors
    return {
      visible: false,
      friends: [],
      totalCount: null,
      page: 1,
      hasMore: false,
    };
  }

  const q = (params.query ?? '').trim().toLowerCase();
  const filtered = q
    ? params.friends.filter(
        (f) =>
          f.displayName.toLowerCase().includes(q) ||
          f.username.toLowerCase().includes(q) ||
          f.id.toLowerCase().includes(q)
      )
    : params.friends;

  const safePage = Math.max(1, params.page);
  const safeLimit = Math.max(1, Math.min(50, params.limit));
  const start = (safePage - 1) * safeLimit;
  const sliced = filtered.slice(start, start + safeLimit);

  return {
    visible: true,
    friends: sliced,
    totalCount: filtered.length,
    page: safePage,
    hasMore: start + sliced.length < filtered.length,
  };
}
