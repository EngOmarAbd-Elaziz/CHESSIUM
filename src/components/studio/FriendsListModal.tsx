'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Search, UserCheck, Users, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { PublicFriendEntry } from '@/lib/friendsPrivacy';
import { Locale } from '@/types/studio';

interface FriendsListModalProps {
  locale: Locale;
  isOpen: boolean;
  targetUsername: string;
  targetDisplayName: string;
  isOwner: boolean;
  showFriendsList: boolean;
  localFriends: PublicFriendEntry[];
  onClose: () => void;
  onSelectFriend?: (usernameOrId: string) => void;
}

const PAGE_SIZE = 20;

export function FriendsListModal({
  locale,
  isOpen,
  targetUsername,
  targetDisplayName,
  isOwner,
  showFriendsList,
  localFriends,
  onClose,
  onSelectFriend,
}: FriendsListModalProps) {
  const isAr = locale === 'ar';
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverVisible, setServerVisible] = useState(true);
  const [remoteFriends, setRemoteFriends] = useState<PublicFriendEntry[] | null>(
    null
  );

  useOverlayLock('chessium-friends-modal', isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => closeBtnRef.current?.focus(), 20);
    let active = true;
    const params = new URLSearchParams({
      user: targetUsername,
      limit: '50',
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError('');
    void fetch(`/api/friends?${params.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load friends.');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setServerVisible(Boolean(data.visible));
        if (Array.isArray(data.friends)) {
          setRemoteFriends(data.friends as PublicFriendEntry[]);
        }
      })
      .catch(() => {
        if (!active) return;
        // Fall back to local friends only when allowed by privacy
        setServerVisible(isOwner || showFriendsList);
        setRemoteFriends(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, targetUsername, isOwner, showFriendsList]);

  const effectiveAllowed = (isOwner || showFriendsList) && serverVisible;

  const mergedFriends = useMemo(() => {
    if (!effectiveAllowed) return [];
    const base =
      remoteFriends && remoteFriends.length > 0 ? remoteFriends : localFriends;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q)
    );
  }, [effectiveAllowed, remoteFriends, localFriends, query]);

  const displayedFriends = mergedFriends.slice(0, visibleCount);
  const hasMore = displayedFriends.length < mergedFriends.length;

  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div
        className="no-print chessium-modal-overlay fixed inset-0 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs"
        role="presentation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="friends-modal-title"
          className="chessium-modal-panel flex max-h-[min(88dvh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b studio-border px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#355E4B]/15 text-[#355E4B]">
                <Users className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="friends-modal-title"
                  className="truncate font-serif text-base font-semibold"
                >
                  {isAr
                    ? `أصدقاء ${targetDisplayName}`
                    : `${targetDisplayName}'s Friends`}
                </h2>
                <p className="truncate text-[11px] studio-text-muted">
                  @{targetUsername}
                </p>
              </div>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {!effectiveAllowed ? (
              <div className="rounded-2xl border studio-border studio-surface-muted p-6 text-center space-y-2">
                <Lock className="mx-auto h-7 w-7 text-[#C59B43]" />
                <p className="text-sm font-semibold">
                  {isAr ? 'قائمة الأصدقاء خاصة' : 'Friends List is Private'}
                </p>
                <p className="text-xs studio-text-muted">
                  {isAr
                    ? 'اختار صاحب الحساب إخفاء قائمة أصدقائه عن الزوار.'
                    : 'This user has chosen to keep their friends list private.'}
                </p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 studio-text-muted" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    placeholder={
                      isAr ? 'ابحث عن صديق…' : 'Search friends by name or username…'
                    }
                    className="w-full rounded-xl border ps-9 pe-3 py-2 text-xs"
                  />
                </div>

                {loading && (
                  <p className="py-4 text-center text-xs studio-text-muted">
                    {isAr ? 'جارٍ تحميل قائمة الأصدقاء…' : 'Loading friends…'}
                  </p>
                )}

                {error && (
                  <p role="alert" className="text-xs text-[#B84A39]">
                    {error}
                  </p>
                )}

                {!loading && displayedFriends.length === 0 ? (
                  <div className="rounded-xl border border-dashed studio-border p-6 text-center text-xs studio-text-muted">
                    {query
                      ? isAr
                        ? 'لا توجد نتائج مطابقة للبحث.'
                        : 'No friends match your search.'
                      : isAr
                        ? 'لا يوجد أصدقاء مضافون بعد.'
                        : 'No friends added yet.'}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {displayedFriends.map((friend) => (
                      <li key={friend.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectFriend?.(friend.username || friend.id);
                          }}
                          className="chessium-interactive flex w-full items-center justify-between gap-3 rounded-xl border studio-border studio-surface-muted p-3 text-start hover:border-[#C59B43]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C59B43]/40 bg-[#1C221E] font-serif text-sm font-bold text-[#D4AF61]">
                              {friend.avatarUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={friend.avatarUrl}
                                  alt={friend.displayName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                friend.displayName.slice(0, 1).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold">
                                {friend.displayName}
                              </div>
                              <div className="truncate text-[11px] studio-text-muted">
                                @{friend.username}
                              </div>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-lg border studio-border px-2.5 py-1 text-[11px] font-medium text-[#C59B43]">
                            <UserCheck className="h-3 w-3" />
                            <span>{isAr ? 'فتح' : 'View'}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {hasMore && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      className="rounded-xl border studio-border px-4 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                    >
                      {isAr ? 'عرض المزيد' : 'Load more'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </ModalPortal>
  );
}
