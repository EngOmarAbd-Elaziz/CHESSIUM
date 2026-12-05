'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  Crown,
  Edit3,
  GraduationCap,
  HardDrive,
  Trophy,
  Users,
} from 'lucide-react';
import { ProfileImageEditorModal } from '@/components/studio/ProfileImageEditorModal';
import { SecuritySettings } from '@/components/studio/SecuritySettings';
import { AuthProfile } from '@/components/auth/AuthProvider';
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
}: ProfileWorkspaceProps) {
  const isAr = locale === 'ar';
  const [editing, setEditing] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const totalGames = eloRecord.wins + eloRecord.losses + eloRecord.draws;
  const usedMb = (storageBreakdown.totalUsedBytes / (1024 * 1024)).toFixed(2);
  const quotaPct = Math.min(
    100,
    Math.round(
      (storageBreakdown.totalUsedBytes / Math.max(1, storageBreakdown.quotaBytes)) * 100
    )
  );
  const featuredBooks = profile.featuredBookIds ?? [];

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

  const toggleFeaturedBook = (bookId: string) => {
    const exists = featuredBooks.includes(bookId);
    const next = exists
      ? featuredBooks.filter((id) => id !== bookId)
      : featuredBooks.length < 2
        ? [...featuredBooks, bookId]
        : [featuredBooks[1], bookId];
    onSaveProfile({
      ...profile,
      featuredBookIds: next,
    });
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* 1. Profile Overview */}
      <section className="rounded-2xl border studio-border studio-surface p-6 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C59B43]/60 bg-[#1C221E]">
              {profile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-serif text-2xl font-bold text-[#D4AF61]">
                  {profile.displayName.slice(0, 1)}
                </div>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl font-semibold">
                  {profile.displayName}
                </h1>
                <span className="rounded-full bg-[#C59B43]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C59B43]">
                  {authProfile?.role === 'owner' ? (isAr ? 'المالك' : 'Owner') : (isAr ? 'عضو' : 'Member')}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs studio-text-muted">
                <span>@{profile.username}</span>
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
                    className="rounded p-0.5 hover:bg-black/10"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-[#355E4B]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </span>
              </div>
              <p className="mt-2 max-w-xl text-xs leading-relaxed studio-text-muted">
                {profile.bio}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border studio-border px-4 py-2 text-xs font-medium hover:border-[#C59B43]"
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

        {/* 2. Profile Editing Form */}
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
                className="mt-1 w-full rounded-lg border px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium">
              {isAr ? 'اسم المستخدم' : 'Username'}
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium sm:col-span-2">
              {isAr ? 'نبذة مختصرة' : 'Biography'}
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 w-full rounded-lg border p-2 text-xs"
              />
            </label>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowImageEditor(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
              >
                <Camera className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{isAr ? 'محرر الصورة الشخصية (قص وتكبير)' : 'Edit & Crop Profile Photo'}</span>
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border studio-border px-3.5 py-1.5 text-xs"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#355E4B] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  {isAr ? 'حفظ التغييرات' : 'Save Profile'}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* 3. Learning, Chess Stats (Bot Elo vs Personal AI Elo) & Friends */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Learning Overview */}
        <div className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <GraduationCap className="h-4 w-4 text-[#355E4B]" />
            <span>{isAr ? 'ملخص التعلم' : 'Learning Overview'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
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
          <div className="text-xs studio-text-muted flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#C59B43]" />
            <span>
              {featuredBooks.length}/2{' '}
              {isAr ? 'كتب معروضة في الملف العام' : 'books featured on public profile'}
            </span>
          </div>
        </div>

        {/* Verified Chess Statistics (Separate Bot Elo vs Personal AI Elo) */}
        <div className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <Trophy className="h-4 w-4 text-[#C59B43]" />
            <span>{isAr ? 'إحصائيات الشطرنج' : 'Chess Statistics'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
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
        </div>

        {/* Creator & Friends */}
        <div className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <Users className="h-4 w-4 text-[#355E4B]" />
            <span>{isAr ? 'الأصدقاء والمجتمع' : 'Friends & Community'}</span>
          </div>
          <div className="rounded-xl studio-surface-muted border studio-border p-3 text-center">
            <div className="font-serif text-2xl font-bold">{profile.friends.length}</div>
            <div className="studio-text-muted text-xs">
              {isAr ? 'الأصدقاء' : 'Mutual Friends'}
            </div>
          </div>
          <a
            href={`/?section=public-profile&user=${encodeURIComponent(profile.username)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center rounded-lg border studio-border py-1.5 text-xs font-medium hover:border-[#C59B43]"
          >
            {isAr ? 'فتح ملفي العام في صفحة جديدة' : 'Open Public Profile in New Tab'}
          </a>
          <div className="text-[11px] studio-text-muted">
            {isAr
              ? 'بيانات الحساب الخاصة والجلسات لا تظهر في الملف العام.'
              : 'Private account and session details are not shown on the public profile.'}
          </div>
        </div>
      </div>

      {/* 3b. Featured Public Books Selector (Up to 2 books) */}
      <section className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <BookOpen className="h-4 w-4 text-[#C59B43]" />
            <span>
              {isAr
                ? 'الكتب المعروضة في الملف العام (بحد أقصى كتابين)'
                : 'Public Profile Book Previews (Select up to 2)'}
            </span>
          </div>
          <span className="text-xs studio-text-muted">
            {featuredBooks.length} / 2 {isAr ? 'محدد' : 'selected'}
          </span>
        </div>
        {books.length === 0 ? (
          <p className="text-xs studio-text-muted">
            {isAr ? 'أنشئ كتاباً من المكتبة لعرضه هنا.' : 'Create a personal book in Library to feature it.'}
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((b) => {
              const selected = featuredBooks.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleFeaturedBook(b.id)}
                  className={`flex items-center justify-between rounded-xl border p-3 text-start text-xs transition-colors ${
                    selected
                      ? 'border-[#C59B43] bg-[#C59B43]/12'
                      : 'studio-border hover:border-[#C59B43]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{b.title}</div>
                    <div className="text-[11px] studio-text-muted">
                      {b.pages.length} {isAr ? 'صفحة' : 'pages'}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selected
                        ? 'bg-[#C59B43] text-[#121614]'
                        : 'border studio-border studio-text-muted'
                    }`}
                  >
                    {selected
                      ? isAr
                        ? 'معروض'
                        : 'Featured'
                      : isAr
                        ? 'عرض'
                        : 'Feature'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Storage Breakdown & Security & Login */}
      <section className="grid gap-5 md:grid-cols-2">
        {/* Storage Breakdown */}
        <div className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-serif text-base font-semibold">
              <HardDrive className="h-4 w-4 text-[#C59B43]" />
              <span>{isAr ? 'التخزين الشخصي الفعلي' : 'Personal Storage Usage'}</span>
            </div>
            <span className="font-mono text-xs">
              {usedMb} MB / {storageQuotaMb} MB ({quotaPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className="h-full rounded-full bg-[#355E4B]"
              style={{ width: `${quotaPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg border studio-border p-2">
              <span className="studio-text-muted">{isAr ? 'الصورة الشخصية:' : 'Profile Images:'}</span>{' '}
              <span className="font-mono">{(storageBreakdown.profileImagesBytes / 1024).toFixed(1)} KB</span>
            </div>
            <div className="rounded-lg border studio-border p-2">
              <span className="studio-text-muted">{isAr ? 'الكتب الشخصية:' : 'Personal Books:'}</span>{' '}
              <span className="font-mono">{(storageBreakdown.personalBooksBytes / 1024).toFixed(1)} KB</span>
            </div>
            <div className="rounded-lg border studio-border p-2">
              <span className="studio-text-muted">{isAr ? 'محادثات الذكاء:' : 'Personal AI:'}</span>{' '}
              <span className="font-mono">{(storageBreakdown.personalAiBytes / 1024).toFixed(1)} KB</span>
            </div>
            <div className="rounded-lg border studio-border p-2">
              <span className="studio-text-muted">{isAr ? 'سجل المباريات:' : 'Game Records:'}</span>{' '}
              <span className="font-mono">{(storageBreakdown.gameRecordsBytes / 1024).toFixed(1)} KB</span>
            </div>
          </div>
          <p className="text-[11px] studio-text-muted">
            {isAr
              ? 'محتوى التعلم ودليل الشطرنج المملوك للمنصة لا يستهلك من مساحتك الشخصية.'
              : 'Platform-owned Learning & Chess Directory content does not consume your personal storage.'}
          </p>
          {books.length >= storageBreakdown.maxPersonalBooks && (
            <div className="rounded-xl border border-[#C59B43]/40 bg-[#C59B43]/10 p-2.5 text-[11px] flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#C59B43] shrink-0" />
              <span>
                {isAr
                  ? 'بلغت الحد الأقصى للكتب الشخصية. خطط CHESSIUM Premium ستتوفر في تحديث قادم.'
                  : 'Personal book limit reached. CHESSIUM Premium upgrades will be available in a future update.'}
              </span>
            </div>
          )}
        </div>

        <SecuritySettings
          locale={locale}
          email={authEmail}
          emailVerified={authEmailVerified}
          profile={authProfile}
          onRefreshProfile={onRefreshAuthProfile}
          onOpenThemeEditor={onOpenThemeEditor}
        />
      </section>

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
            if (!response.ok || !result.publicUrl) throw new Error(result.error || 'Profile image upload failed.');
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
    </main>
  );
}
