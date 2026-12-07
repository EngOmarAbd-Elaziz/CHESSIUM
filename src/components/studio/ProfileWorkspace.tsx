'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookPlus,
  Camera,
  Check,
  Copy,
  Crown,
  Edit3,
  ExternalLink,
  GraduationCap,
  HardDrive,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ProfileImageEditorModal } from '@/components/studio/ProfileImageEditorModal';
import { SecuritySettings } from '@/components/studio/SecuritySettings';
import { FriendsListModal } from '@/components/studio/FriendsListModal';
import { AuthProfile } from '@/components/auth/AuthProvider';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { EloRecord } from '@/lib/chessAi';
import {
  Book,
  LearningSection,
  Locale,
  StorageCategoryBreakdown,
  UserProfile,
} from '@/types/studio';

interface ProfileWorkspaceProps {
  locale: Locale;
  profile: UserProfile;
  eloRecord: EloRecord;
  books: Book[];
  completedLessonsCount: number;
  totalLessonsCount: number;
  learningSections: LearningSection[];
  storageBreakdown: StorageCategoryBreakdown;
  storageQuotaMb: number;
  authEmail: string;
  authEmailVerified: boolean;
  authProfile: AuthProfile | null;
  onRefreshAuthProfile: () => Promise<void>;
  onSaveProfile: (next: UserProfile) => void;
  onOpenThemeEditor: () => void;
  onOpenBook: (bookId: string) => void;
  onOpenLibrary: () => void;
  onOpenPublicProfile?: (usernameOrId: string) => void;
}

export function ProfileWorkspace({
  locale,
  profile,
  eloRecord,
  books,
  completedLessonsCount,
  totalLessonsCount,
  storageBreakdown,
  storageQuotaMb,
  authEmail,
  authEmailVerified,
  authProfile,
  onRefreshAuthProfile,
  onSaveProfile,
  onOpenThemeEditor,
  onOpenBook,
  onOpenLibrary,
  onOpenPublicProfile,
}: ProfileWorkspaceProps) {
  const isAr = locale === 'ar';
  const [editing, setEditing] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useOverlayLock('profile-subscription-modal', showSubscriptionModal, () =>
    setShowSubscriptionModal(false)
  );

  const totalGames = eloRecord.wins + eloRecord.losses + eloRecord.draws;
  const usedMb = (storageBreakdown.totalUsedBytes / (1024 * 1024)).toFixed(2);
  const quotaPct = Math.min(
    100,
    Math.round(
      (storageBreakdown.totalUsedBytes / Math.max(1, storageBreakdown.quotaBytes)) * 100
    )
  );
  const learningPct =
    totalLessonsCount > 0
      ? Math.min(100, Math.round((completedLessonsCount / totalLessonsCount) * 100))
      : 0;

  // Automatically select the owner's latest 4 books sorted by updatedAt (fallback createdAt)
  const latestBooks = useMemo(() => {
    return [...books]
      .sort((a, b) => {
        const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return tb - ta;
      })
      .slice(0, 4);
  }, [books]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...profile,
      displayName: displayName.trim() || profile.displayName,
      username: username.trim().replace(/\s+/g, '_') || profile.username,
      bio: bio.trim(),
    });
    setEditing(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <main className="mx-auto w-full max-w-6xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      {/* 1. Profile Header */}
      <section className="rounded-3xl border studio-border studio-surface p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="relative h-22 w-22 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C59B43]/70 bg-[#1C221E] shadow-md">
              {profile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold text-[#D4AF61]">
                  {profile.displayName.slice(0, 1)}
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                  {profile.displayName}
                </h1>
                <span className="rounded-full bg-[#C59B43]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C59B43]">
                  {authProfile?.role === 'owner'
                    ? isAr ? 'المالك' : 'Owner'
                    : isAr ? 'عضو' : 'Member'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs studio-text-muted">
                <span className="font-medium">@{profile.username}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <span>{profile.publicUserId}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(profile.publicUserId);
                      setCopiedId(true);
                      setTimeout(() => setCopiedId(false), 1500);
                    }}
                    title={isAr ? 'نسخ المعرف العام' : 'Copy Public UserID'}
                    className="rounded p-1 hover:bg-[#C59B43]/15"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-[#355E4B]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </span>
              </div>

              {profile.bio && (
                <p className="max-w-2xl text-xs sm:text-sm leading-relaxed studio-text-muted pt-0.5">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {authProfile?.role === 'owner' && (
              <a
                href={`/?section=public-profile&user=${encodeURIComponent(profile.username)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border studio-surface-muted px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#355E4B]" />
                <span>{isAr ? 'الملف العام' : 'Public Profile'}</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border px-4 py-2 text-xs font-medium hover:border-[#C59B43]"
            >
              {savedToast ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#355E4B]" />
                  <span>{isAr ? 'تم الحفظ' : 'Saved'}</span>
                </>
              ) : (
                <>
                  <Edit3 className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span>{isAr ? 'تعديل الملف' : 'Edit Profile'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Profile Editing Form */}
        {editing && (
          <form
            onSubmit={handleSave}
            className="mt-6 border-t studio-border pt-6 grid gap-4 sm:grid-cols-2"
          >
            <label className="text-xs font-medium">
              {isAr ? 'الاسم المعروض' : 'Display Name'}
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-medium">
              {isAr ? 'اسم المستخدم' : 'Username'}
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-medium sm:col-span-2">
              {isAr ? 'نبذة مختصرة' : 'Biography'}
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1.5 w-full rounded-xl border p-2.5 text-xs"
              />
            </label>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowImageEditor(true)}
                className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
              >
                <Camera className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>
                  {isAr ? 'محرر الصورة الشخصية (قص وتكبير)' : 'Edit & Crop Profile Photo'}
                </span>
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-xl border studio-border px-4 py-2 text-xs"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="chessium-interactive rounded-xl bg-[#355E4B] px-5 py-2 text-xs font-semibold text-white"
                >
                  {isAr ? 'حفظ التغييرات' : 'Save Profile'}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* 2. Learning, Chess Stats (Bot Elo vs Personal AI Elo) & Friends */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Learning Overview */}
        <section className="rounded-2xl border studio-border studio-surface p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-serif text-base font-semibold">
              <GraduationCap className="h-4 w-4 text-[#355E4B]" />
              <span>{isAr ? 'ملخص التعلم' : 'Learning Overview'}</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#C59B43]">
              {learningPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className="h-full rounded-full bg-[#C59B43] transition-all duration-300"
              style={{ width: `${learningPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl studio-surface-muted border studio-border p-3">
              <div className="font-serif text-xl font-bold">
                {completedLessonsCount}/{totalLessonsCount}
              </div>
              <div className="studio-text-muted">
                {isAr ? 'دروس مكتملة' : 'Lessons Done'}
              </div>
            </div>
            <div className="rounded-xl studio-surface-muted border studio-border p-3">
              <div className="font-serif text-xl font-bold">
                {books.length}/{storageBreakdown.maxPersonalBooks}
              </div>
              <div className="studio-text-muted">
                {isAr ? 'الكتب الشخصية' : 'Personal Books'}
              </div>
            </div>
          </div>
        </section>

        {/* Verified Chess Statistics (Separate Bot Elo vs Personal AI Elo) */}
        <section className="rounded-2xl border studio-border studio-surface p-5 space-y-3.5">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <Trophy className="h-4 w-4 text-[#C59B43]" />
            <span>{isAr ? 'إحصائيات الشطرنج' : 'Chess Statistics'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl studio-surface-muted border studio-border p-3">
              <div className="font-serif text-xl font-bold">{eloRecord.rating}</div>
              <div className="studio-text-muted">
                {isAr ? 'تقييم البوتات' : 'Bot Elo'}
              </div>
            </div>
            <div className="rounded-xl studio-surface-muted border studio-border p-3">
              <div className="font-serif text-xl font-bold">
                {profile.personalAiElo ?? 1200}
              </div>
              <div className="studio-text-muted">
                {isAr ? 'تقييم الذكاء الشخصي' : 'Personal AI Elo'}
              </div>
            </div>
          </div>
          <div className="text-xs studio-text-muted">
            {totalGames} {isAr ? 'مباراة ضد البوتات' : 'Bot matches'} · {eloRecord.wins}W · {eloRecord.draws}D · {eloRecord.losses}L
          </div>
        </section>

        {/* Friends & Community + Privacy Setting */}
        <section className="rounded-2xl border studio-border studio-surface p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-serif text-base font-semibold">
              <Users className="h-4 w-4 text-[#355E4B]" />
              <span>{isAr ? 'الأصدقاء والمجتمع' : 'Friends & Community'}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowFriendsModal(true)}
              className="rounded-lg border studio-border px-2.5 py-1 text-[11px] font-medium hover:border-[#C59B43]"
            >
              {isAr ? 'عرض القائمة' : 'View List'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFriendsModal(true)}
            className="chessium-interactive w-full rounded-xl studio-surface-muted border studio-border p-3.5 flex items-center justify-between text-start hover:border-[#C59B43]"
          >
            <span className="studio-text-muted text-xs">
              {isAr ? 'الأصدقاء المتبادلون' : 'Mutual Friends'}
            </span>
            <span className="font-serif text-2xl font-bold">{profile.friends.length}</span>
          </button>

          <label className="flex items-center justify-between gap-3 rounded-xl border studio-border studio-surface-muted px-3 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">
              {isAr
                ? 'إظهار قائمة الأصدقاء في الملف العام'
                : 'Show friends list on public profile'}
            </span>
            <input
              type="checkbox"
              disabled={savingPrivacy}
              checked={profile.showFriendsList !== false}
              onChange={async (e) => {
                const nextVal = e.target.checked;
                setSavingPrivacy(true);
                onSaveProfile({ ...profile, showFriendsList: nextVal });
                try {
                  await fetch('/api/profile/privacy', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ showFriendsList: nextVal }),
                  });
                } finally {
                  setSavingPrivacy(false);
                }
              }}
              className="h-4 w-4 accent-[#355E4B]"
            />
          </label>

          <p className="text-[11px] leading-relaxed studio-text-muted">
            {isAr
              ? 'بيانات الحساب الخاصة (مثل Account ID والبريد) لا تظهر أبداً في الملف العام.'
              : 'Private account details (Account ID, email, and sessions) are never shown on your public profile.'}
          </p>
        </section>
      </div>

      {/* 3. Latest Books Preview (Automatic latest 4 books) */}
      <section className="rounded-2xl border studio-border studio-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-serif text-lg font-semibold">
            <BookOpen className="h-4 w-4 text-[#C59B43]" />
            <span>
              {isAr ? 'أحدث كتبك الشخصية' : 'Latest Personal Books'}
            </span>
          </div>
          {books.length > 0 && (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
            >
              <span>{isAr ? 'فتح المكتبة' : 'Open My Library'}</span>
              <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {latestBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed studio-border studio-surface-muted px-6 py-10 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C59B43]/15 text-[#C59B43]">
              <BookPlus className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif text-base font-semibold">
                {isAr ? 'مكتبتك بانتظار كتابك الأول' : 'Your Library Awaits Its First Book'}
              </h3>
              <p className="max-w-md text-xs studio-text-muted">
                {isAr
                  ? 'أنشئ كتاب شطرنج شخصي من المكتبة وسيتاح هنا تلقائياً لفتحه ومشاركته.'
                  : 'Create a personal chess book in My Library and your latest 4 books will automatically appear here.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="chessium-interactive inline-flex items-center gap-2 rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0]"
            >
              <BookPlus className="h-3.5 w-3.5 text-[#D4AF61]" />
              <span>{isAr ? 'الانتقال إلى مكتبتي' : 'Go to My Library'}</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {latestBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => onOpenBook(book.id)}
                className="chessium-interactive group flex flex-col justify-between rounded-2xl border studio-border studio-surface-muted p-4 text-start hover:border-[#C59B43] hover:shadow-md"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: book.coverColor || '#1C221E',
                        color: book.coverAccent || '#D4AF61',
                      }}
                    >
                      {book.pages.length} {isAr ? 'صفحة' : 'pages'}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 studio-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-[#C59B43] ${
                        isAr ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                      }`}
                    />
                  </div>
                  <h3 className="font-serif text-sm font-semibold line-clamp-2 group-hover:text-[#C59B43]">
                    {book.title}
                  </h3>
                  {book.description && (
                    <p className="text-[11px] studio-text-muted line-clamp-2">
                      {book.description}
                    </p>
                  )}
                </div>
                <div className="mt-3 border-t studio-border pt-2 text-[10px] studio-text-muted">
                  {isAr ? 'فتح في مكتبتي' : 'Open in My Library'}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Personal Storage Usage */}
      <section className="rounded-2xl border studio-border studio-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-serif text-lg font-semibold">
            <HardDrive className="h-4 w-4 text-[#C59B43]" />
            <span>{isAr ? 'التخزين الشخصي الفعلي' : 'Personal Storage Usage'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs">
              {usedMb} MB / {storageQuotaMb} MB ({quotaPct}%)
            </span>
            <button
              type="button"
              onClick={() => setShowSubscriptionModal(true)}
              className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl bg-[#C59B43] px-3.5 py-1.5 text-xs font-semibold text-[#141815] shadow-2xs"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{isAr ? 'زيادة السعة' : 'Increase Storage'}</span>
            </button>
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10">
          <div
            className="h-full rounded-full bg-[#355E4B] transition-all duration-300"
            style={{ width: `${quotaPct}%` }}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl border studio-border studio-surface-muted p-3">
            <div className="studio-text-muted text-[11px]">
              {isAr ? 'الصورة الشخصية' : 'Profile Images'}
            </div>
            <div className="mt-1 font-mono font-semibold">
              {(storageBreakdown.profileImagesBytes / 1024).toFixed(1)} KB
            </div>
          </div>
          <div className="rounded-xl border studio-border studio-surface-muted p-3">
            <div className="studio-text-muted text-[11px]">
              {isAr ? 'الكتب الشخصية' : 'Personal Books'}
            </div>
            <div className="mt-1 font-mono font-semibold">
              {(storageBreakdown.personalBooksBytes / 1024).toFixed(1)} KB
            </div>
          </div>
          <div className="rounded-xl border studio-border studio-surface-muted p-3">
            <div className="studio-text-muted text-[11px]">
              {isAr ? 'محادثات الذكاء' : 'Personal AI'}
            </div>
            <div className="mt-1 font-mono font-semibold">
              {(storageBreakdown.personalAiBytes / 1024).toFixed(1)} KB
            </div>
          </div>
          <div className="rounded-xl border studio-border studio-surface-muted p-3">
            <div className="studio-text-muted text-[11px]">
              {isAr ? 'سجل المباريات' : 'Game Records'}
            </div>
            <div className="mt-1 font-mono font-semibold">
              {(storageBreakdown.gameRecordsBytes / 1024).toFixed(1)} KB
            </div>
          </div>
        </div>

        <p className="text-[11px] studio-text-muted">
          {isAr
            ? 'محتوى التعلم ودليل الشطرنج المملوك للمنصة لا يستهلك من مساحتك الشخصية.'
            : 'Platform-owned Learning & Chess Directory content does not consume your personal storage.'}
        </p>
      </section>

      {/* 5. Security & Login (Full-width spacious section) */}
      <SecuritySettings
        locale={locale}
        email={authEmail}
        emailVerified={authEmailVerified}
        profile={authProfile}
        onRefreshProfile={onRefreshAuthProfile}
        onOpenThemeEditor={onOpenThemeEditor}
      />

      <FriendsListModal
        locale={locale}
        isOpen={showFriendsModal}
        targetUsername={profile.username}
        targetDisplayName={profile.displayName}
        isOwner
        showFriendsList={profile.showFriendsList !== false}
        localFriends={profile.friends.map((fid) => ({
          id: fid,
          username: fid,
          displayName: fid,
        }))}
        onClose={() => setShowFriendsModal(false)}
        onSelectFriend={onOpenPublicProfile}
      />

      {showImageEditor && (
        <ProfileImageEditorModal
          locale={locale}
          initialImageUrl={profile.avatarUrl}
          initialOriginalUrl={profile.avatarOriginalUrl}
          initialCrop={profile.avatarCrop}
          onSave={async ({ avatarUrl: croppedDataUrl }) => {
            const blob = await (await fetch(croppedDataUrl)).blob();
            const formData = new FormData();
            formData.set('file', blob, 'profile.jpg');
            const response = await fetch('/api/avatar', { method: 'POST', body: formData });
            const result = await response.json();
            if (!response.ok || !result.publicUrl) {
              throw new Error(result.error || 'Profile image upload failed.');
            }
            const nextAvatar = result.publicUrl as string;
            onSaveProfile({
              ...profile,
              avatarUrl: nextAvatar,
              avatarOriginalUrl: nextAvatar,
              avatarCrop: { x: 0, y: 0, zoom: 1 },
            });
          }}
          onClose={() => setShowImageEditor(false)}
        />
      )}

      {showSubscriptionModal && (
        <ModalPortal>
          <div
            className="no-print chessium-modal-overlay fixed inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowSubscriptionModal(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="chessium-subscription-title"
              className="chessium-modal-panel w-full max-w-md rounded-2xl border studio-border studio-surface p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C59B43]/15 text-[#C59B43]">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 id="chessium-subscription-title" className="font-serif text-lg font-semibold">
                      {isAr ? 'زيادة السعة التخزينية' : 'Increase Personal Storage'}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#355E4B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#355E4B]">
                      <Sparkles className="h-3 w-3" />
                      {isAr ? 'قريباً في تحديث قادم' : 'Planned for a Future Update'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubscriptionModal(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm leading-relaxed studio-text-muted">
                {isAr
                  ? 'ستتوفر سعة تخزين إضافية للكتب والملفات الصوتية والمشاريع ضمن باقة اشتراك CHESSIUM Premium في تحديث قادم. الاشتراكات والمدفوعات غير مفعلة حالياً.'
                  : 'Additional personal storage for chess books, audio assets, and projects will be available through a CHESSIUM Premium subscription in a future update. Subscriptions and payments are not active yet.'}
              </p>

              <div className="rounded-xl border studio-border studio-surface-muted p-3.5 text-xs space-y-1.5">
                <div className="font-semibold">
                  {isAr ? 'الاستخدام الحالي:' : 'Current Allocation:'}
                </div>
                <div className="studio-text-muted">
                  {usedMb} MB / {storageQuotaMb} MB · {books.length}/{storageBreakdown.maxPersonalBooks}{' '}
                  {isAr ? 'كتب شخصية' : 'personal books'}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowSubscriptionModal(false)}
                  className="chessium-interactive rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0]"
                >
                  {isAr ? 'فهمت' : 'Got it'}
                </button>
              </div>
            </section>
          </div>
        </ModalPortal>
      )}
    </main>
  );
}
