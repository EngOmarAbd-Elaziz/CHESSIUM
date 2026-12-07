'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Search,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { Locale, UserProfile } from '@/types/studio';

interface CommunityWorkspaceProps {
  locale: Locale;
  profile: UserProfile;
  isAdminOwner?: boolean;
  registeredProfiles: UserProfile[];
  onOpenPublicProfile: (usernameOrId: string) => void;
  onUpdateProfile: (next: UserProfile) => void;
}

export function CommunityWorkspace({
  locale,
  profile,
  isAdminOwner = false,
  registeredProfiles,
  onOpenPublicProfile,
  onUpdateProfile,
}: CommunityWorkspaceProps) {
  const isAr = locale === 'ar';
  const [query, setQuery] = useState('');
  const [sentRequests, setSentRequests] = useState<string[]>([]);
  const [inviteLink, setInviteLink] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Search strictly by public username, display name, or public UserID (never AccountID)
    if (!q) return registeredProfiles;
    return registeredProfiles.filter(
      (m) =>
        m.username.toLowerCase().includes(q) ||
        m.publicUserId.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q)
    );
  }, [query, registeredProfiles]);

  const removeFriend = (userId: string) => {
    onUpdateProfile({
      ...profile,
      friends: profile.friends.filter((id) => id !== userId),
    });
  };

  const generateInvite = () => {
    const token = Math.random().toString(36).slice(2, 10);
    const expires = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    setInviteLink(
      `${window.location.origin}/?invite=${token}&from=${profile.publicUserId}&exp=${expires}`
    );
  };

  return (
    <main className="mx-auto w-full max-w-6xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#355E4B]/12 px-3 py-1 text-[11px] font-semibold text-[#355E4B]">
            <Users className="h-3.5 w-3.5" />
            <span>{isAr ? 'المجتمع والأصدقاء' : 'Community & Friends'}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'البحث عن الأصدقاء والملفات العامة' : 'Find Friends & Public Profiles'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted">
            {isAr
              ? 'ابحث بالاسم أو UserID العام، وافتح ملف أي عضو في صفحة مستقلة لإضافته كصديق.'
              : 'Search registered members by @username or public UserID, open their profile in a dedicated page, and send friend requests.'}
          </p>
        </div>

        <button
          type="button"
          onClick={generateInvite}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
        >
          <Link2 className="h-3.5 w-3.5 text-[#D4AF61]" />
          <span>{isAr ? 'إنشاء رابط دعوة' : 'Create Invite Link'}</span>
        </button>
      </div>

      {inviteLink && (
        <div className="rounded-xl border border-[#C59B43] studio-surface p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono truncate max-w-xl">{inviteLink}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(inviteLink);
              setCopiedInvite(true);
              setTimeout(() => setCopiedInvite(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#355E4B] px-3 py-1 text-white font-medium"
          >
            {copiedInvite ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copiedInvite ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="rounded-xl border studio-border studio-surface p-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 studio-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث بـ @username أو UserID العام…'
                : 'Search by @username or public UserID…'
            }
            className="w-full rounded-lg border py-2 ps-9 pe-3 text-xs"
          />
        </div>
      </div>

      {/* Real Registered Accounts Grid */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border studio-border studio-surface p-10 text-center text-xs studio-text-muted">
          {isAr
            ? 'لا توجد حسابات مطابقة لبحثك.'
            : 'No registered accounts matched your search.'}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {filteredMembers.map((member) => {
            const isSelf = member.publicUserId === profile.publicUserId;
            const isFriend = profile.friends.includes(member.publicUserId);
            const isSent = sentRequests.includes(member.publicUserId);

            return (
              <article
                key={member.publicUserId}
                className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-5 space-y-4 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPublicProfile(member.username)}
                      className="font-serif text-base font-semibold hover:text-[#355E4B] text-start"
                    >
                      {member.displayName}
                    </button>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] studio-text-muted">
                      <span>{member.publicUserId}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(member.publicUserId);
                          setCopiedUserId(member.publicUserId);
                          setTimeout(() => setCopiedUserId(null), 1500);
                        }}
                        title={isAr ? 'نسخ المعرف العام' : 'Copy Public UserID'}
                        className="rounded p-0.5 hover:bg-black/10"
                      >
                        {copiedUserId === member.publicUserId ? (
                          <Check className="h-3 w-3 text-[#355E4B]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </span>
                  </div>
                  <div className="text-xs text-[#C59B43]">@{member.username}</div>
                  <p className="mt-2 text-xs leading-relaxed studio-text-muted">
                    {member.bio}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 border-t studio-border pt-3">
                  {isAdminOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenPublicProfile(member.username)}
                        className="flex-1 rounded-lg border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                      >
                        {isAr ? 'فتح الملف' : 'View Profile'}
                      </button>

                      <a
                        href={`/?section=public-profile&user=${encodeURIComponent(member.username)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={isAr ? 'فتح في تبويب جديد' : 'Open in new tab'}
                        className="inline-flex items-center justify-center rounded-lg border studio-border px-2.5 py-1.5 text-xs hover:border-[#C59B43]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </>
                  )}

                  {!isSelf &&
                    (isFriend ? (
                      <button
                        type="button"
                        onClick={() => removeFriend(member.publicUserId)}
                        className="inline-flex items-center gap-1 rounded-lg border studio-border px-3 py-1.5 text-xs text-red-600 hover:bg-red-500/10"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إزالة صديق' : 'Unfriend'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setSentRequests((prev) =>
                            prev.includes(member.publicUserId)
                              ? prev.filter((id) => id !== member.publicUserId)
                              : [...prev, member.publicUserId]
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#355E4B] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>
                          {isSent
                            ? isAr
                              ? 'تم الإرسال'
                              : 'Requested'
                            : isAr
                              ? 'إضافة صديق'
                              : 'Add Friend'}
                        </span>
                      </button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {registeredProfiles.length <= 1 && (
        <div className="rounded-2xl border border-dashed studio-border p-6 text-center text-xs studio-text-muted">
          {isAr
            ? 'لا توجد حسابات أخرى مسجلة حاليًا — شارك رابط الدعوة لإضافة أصدقاء عند تفعيل قاعدة البيانات.'
            : 'No other registered accounts yet — share an invite link to connect with friends once multi-user database auth is enabled.'}
        </div>
      )}
    </main>
  );
}
