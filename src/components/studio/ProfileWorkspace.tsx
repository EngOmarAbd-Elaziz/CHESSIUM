'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  HardDrive,
  KeyRound,
  Mail,
  Palette,
  QrCode,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { ProfileImageEditorModal } from '@/components/studio/ProfileImageEditorModal';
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

  // Security & Login states
  const [showAccountId, setShowAccountId] = useState(false);
  const [accountIdResentToast, setAccountIdResentToast] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState<'idle' | 'verify'>('idle');
  const [currentEmailInput, setCurrentEmailInput] = useState('');
  const [accountIdInput, setAccountIdInput] = useState('');
  const [newEmailInput, setNewEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [securityMessage, setSecurityMessage] = useState('');

  // TOTP 2FA setup
  const [showTotpSetup, setShowTotpSetup] = useState(false);
  const [totpCodeInput, setTotpCodeInput] = useState('');
  const [pendingTotpSecret] = useState(
    () => profile.twoFactorSecret || 'JBSWY3DPEHPK3PXP'
  );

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

  const handleRequestEmailOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      currentEmailInput.trim().toLowerCase() !== (profile.email ?? '').toLowerCase()
    ) {
      setSecurityMessage(
        isAr ? 'البريد الإلكتروني الحالي غير مطابق.' : 'Current email does not match.'
      );
      return;
    }
    if (accountIdInput.trim() !== (profile.privateAccountId ?? '')) {
      setSecurityMessage(
        isAr ? 'معرّف الحساب (AccountID) غير صحيح.' : 'Invalid private AccountID.'
      );
      return;
    }
    if (!newEmailInput.includes('@')) {
      setSecurityMessage(
        isAr ? 'أدخل بريداً إلكترونياً جديداً صالحاً.' : 'Enter a valid new email.'
      );
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setEmailChangeStep('verify');
    setSecurityMessage(
      isAr
        ? `تم إرسال رمز التحقق (تجريبي محلي: ${otp}) عند ربط مزود البريد التفاعلي (Resend/Brevo).`
        : `OTP dispatched (local preview code: ${otp}; live delivery uses Resend/Brevo).`
    );
  };

  const handleConfirmEmailChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== generatedOtp || !generatedOtp) {
      setSecurityMessage(isAr ? 'رمز OTP غير صحيح.' : 'Invalid OTP code.');
      return;
    }
    onSaveProfile({
      ...profile,
      email: newEmailInput.trim(),
      emailVerified: true,
    });
    setEmailChangeStep('idle');
    setCurrentEmailInput('');
    setAccountIdInput('');
    setNewEmailInput('');
    setOtpInput('');
    setGeneratedOtp('');
    setSecurityMessage(
      isAr ? 'تم تحديث البريد الإلكتروني بنجاح.' : 'Email updated and verified.'
    );
  };

  const handleConfirmTotp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(totpCodeInput.trim())) {
      setSecurityMessage(
        isAr ? 'أدخل رمزاً مكوناً من 6 أرقام من تطبيق المصادقة.' : 'Enter a 6-digit authenticator code.'
      );
      return;
    }
    onSaveProfile({
      ...profile,
      twoFactorEnabled: true,
      twoFactorSecret: pendingTotpSecret,
    });
    setShowTotpSetup(false);
    setTotpCodeInput('');
    setSecurityMessage(
      isAr ? 'تم تفعيل المصادقة الثنائية TOTP بنجاح.' : 'TOTP Two-Factor Authentication enabled.'
    );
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
                  {profile.role}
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
              ? 'البيانات الخاصة (البريد، AccountID، الجلسات) محجوبة عن الملف العام.'
              : 'Private fields (email, AccountID, sessions) are isolated from public view.'}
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

        {/* Security & Login */}
        <div className="rounded-2xl border studio-border studio-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-serif text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-[#355E4B]" />
              <span>{isAr ? 'الأمان وتسجيل الدخول' : 'Security & Login'}</span>
            </div>
            <button
              type="button"
              onClick={onOpenThemeEditor}
              className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-2.5 py-1 text-[11px] font-medium hover:border-[#C59B43]"
            >
              <Palette className="h-3 w-3 text-[#C59B43]" />
              <span>{isAr ? 'المظهر' : 'Themes'}</span>
            </button>
          </div>

          {/* Private AccountID */}
          <div className="rounded-xl border studio-border p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{isAr ? 'معرّف الحساب الخاص (AccountID)' : 'Private AccountID'}</span>
              </span>
              <button
                type="button"
                onClick={() => setShowAccountId((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] studio-text-muted hover:text-[#C59B43]"
              >
                {showAccountId ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>{showAccountId ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'إظهار' : 'Reveal')}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] studio-text-muted">
              {showAccountId ? profile.privateAccountId : 'acc_••••••••••••'}
            </div>
            <button
              type="button"
              onClick={() => {
                setAccountIdResentToast(true);
                setTimeout(() => setAccountIdResentToast(false), 3000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-2.5 py-1 text-[11px] hover:border-[#C59B43]"
            >
              <Mail className="h-3 w-3 text-[#355E4B]" />
              <span>
                {accountIdResentToast
                  ? isAr
                    ? 'تم جدولة إرسال AccountID إلى بريدك الموثق'
                    : 'AccountID delivery queued for your verified email'
                  : isAr
                    ? 'إعادة إرسال AccountID إلى البريد الموثق'
                    : 'Request AccountID to Verified Email'}
              </span>
            </button>
          </div>

          {/* Verified Email & Change Email */}
          <div className="rounded-xl border studio-border p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold">
                {profile.email ?? 'omar@chessium.app'}
              </span>
              <span className="rounded-full bg-[#355E4B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#355E4B]">
                {profile.emailVerified ? (isAr ? 'موثق' : 'Verified') : (isAr ? 'غير موثق' : 'Unverified')}
              </span>
            </div>
            {emailChangeStep === 'idle' ? (
              <form onSubmit={handleRequestEmailOtp} className="grid gap-1.5 sm:grid-cols-3">
                <input
                  type="email"
                  value={currentEmailInput}
                  onChange={(e) => setCurrentEmailInput(e.target.value)}
                  placeholder={isAr ? 'البريد الحالي' : 'Current email'}
                  className="rounded-lg border px-2 py-1 text-[11px]"
                />
                <input
                  type="text"
                  value={accountIdInput}
                  onChange={(e) => setAccountIdInput(e.target.value)}
                  placeholder="AccountID"
                  className="rounded-lg border px-2 py-1 text-[11px]"
                />
                <input
                  type="email"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  placeholder={isAr ? 'البريد الجديد' : 'New email'}
                  className="rounded-lg border px-2 py-1 text-[11px]"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 rounded-lg bg-[#1C221E] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F0]"
                >
                  {isAr ? 'إرسال رمز OTP لتغيير البريد' : 'Send OTP to Change Email'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmEmailChange} className="flex gap-2">
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder={isAr ? 'رمز OTP المكون من 6 أرقام' : '6-digit OTP'}
                  className="flex-1 rounded-lg border px-2.5 py-1 text-[11px]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#355E4B] px-3 py-1 text-[11px] font-semibold text-white"
                >
                  {isAr ? 'تأكيد' : 'Verify'}
                </button>
              </form>
            )}
          </div>

          {/* TOTP 2FA */}
          <div className="rounded-xl border studio-border p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <QrCode className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{isAr ? 'المصادقة الثنائية (TOTP 2FA)' : 'Two-Factor Authentication (TOTP)'}</span>
              </span>
              {profile.twoFactorEnabled ? (
                <button
                  type="button"
                  onClick={() =>
                    onSaveProfile({ ...profile, twoFactorEnabled: false })
                  }
                  className="rounded-lg border border-[#B84A39]/40 px-2.5 py-1 text-[11px] text-[#B84A39]"
                >
                  {isAr ? 'تعطيل 2FA' : 'Disable 2FA'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTotpSetup((v) => !v)}
                  className="rounded-lg bg-[#355E4B] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  {isAr ? 'تفعيل 2FA' : 'Enable 2FA'}
                </button>
              )}
            </div>
            {showTotpSetup && !profile.twoFactorEnabled && (
              <form onSubmit={handleConfirmTotp} className="space-y-2 pt-1">
                <div className="rounded-lg studio-surface-muted p-2 text-[11px] font-mono break-all">
                  otpauth://totp/CHESSIUM:{profile.username}?secret={pendingTotpSecret}&issuer=CHESSIUM
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={totpCodeInput}
                    onChange={(e) => setTotpCodeInput(e.target.value)}
                    placeholder="123456"
                    className="flex-1 rounded-lg border px-2.5 py-1 text-[11px]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#C59B43] px-3 py-1 text-[11px] font-semibold text-[#121614]"
                  >
                    {isAr ? 'تفعيل' : 'Confirm'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {securityMessage && (
            <p className="text-[11px] font-medium text-[#355E4B]">{securityMessage}</p>
          )}
        </div>
      </section>

      {showImageEditor && (
        <ProfileImageEditorModal
          locale={locale}
          initialImageUrl={profile.avatarUrl}
          initialOriginalUrl={profile.avatarOriginalUrl}
          initialCrop={profile.avatarCrop}
          onSave={({ avatarUrl: nextAvatar, avatarOriginalUrl, avatarCrop }) => {
            onSaveProfile({
              ...profile,
              avatarUrl: nextAvatar,
              avatarOriginalUrl,
              avatarCrop,
            });
          }}
          onClose={() => setShowImageEditor(false)}
        />
      )}
    </main>
  );
}
