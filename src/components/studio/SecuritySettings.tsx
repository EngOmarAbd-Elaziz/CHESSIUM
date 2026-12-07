'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  Mail,
  Palette,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  EmailChangeDialog,
  MfaSettingsDialog,
  PasswordChangeDialog,
} from '@/components/studio/SecuritySettingsDialogs';
import { AuthProfile } from '@/components/auth/AuthProvider';
import { EmailSentModal, EmailSentModalState } from '@/components/ui/EmailSentModal';
import { Locale } from '@/types/studio';

interface SecuritySettingsProps {
  locale: Locale;
  email: string;
  emailVerified: boolean;
  profile: AuthProfile | null;
  onRefreshProfile: () => Promise<void>;
  onOpenThemeEditor: () => void;
}

export function SecuritySettings({
  locale,
  email,
  emailVerified,
  profile,
  onRefreshProfile,
  onOpenThemeEditor,
}: SecuritySettingsProps) {
  const isAr = locale === 'ar';
  const [emailDialog, setEmailDialog] = useState(false);
  const [mfaDialog, setMfaDialog] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState(false);
  const [emailModal, setEmailModal] = useState<EmailSentModalState>({
    open: false,
    status: 'success',
  });
  const [lastSentAt, setLastSentAt] = useState<string | null>(
    profile?.accountIdLastSentAt ?? null
  );
  const [now, setNow] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    void fetch('/api/account-id', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json();
        setLastSentAt(result.lastSentAt ?? null);
      })
      .catch(() => undefined);
  }, [profile?.id, profile?.accountIdLastSentAt]);

  const availableAt = lastSentAt
    ? new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000)
    : null;
  const coolingDown = Boolean(availableAt && availableAt.getTime() > now);
  const canRequest = now > 0 && !coolingDown;

  const requestAccountId = async () => {
    setRequesting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/account-id', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) {
        if (result.nextAvailableAt) {
          setLastSentAt(
            new Date(
              new Date(result.nextAvailableAt).getTime() - 30 * 24 * 60 * 60 * 1000
            ).toISOString()
          );
        }
        throw new Error(result.error || 'Account ID email request failed.');
      }
      setLastSentAt(result.lastSentAt ?? new Date().toISOString());
      setMessage(
        isAr
          ? 'تم إرسال Account ID إلى بريدك الإلكتروني المسجل بنجاح.'
          : 'Your Account ID was sent to your registered email.'
      );
      setEmailModal({
        open: true,
        status: 'success',
        recipientEmail: email,
      });
      await onRefreshProfile();
    } catch (reason) {
      const errMsg =
        reason instanceof Error
          ? reason.message
          : 'Account ID email request failed.';
      setError(errMsg);
      setEmailModal({
        open: true,
        status: 'error',
        recipientEmail: email,
        errorMessage: errMsg,
      });
    } finally {
      setRequesting(false);
    }
  };

  const dateLabel = availableAt?.toLocaleString(isAr ? 'ar-EG' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <>
      <section className="rounded-2xl border studio-border studio-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b studio-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-serif text-lg font-semibold">
              <ShieldCheck className="h-5 w-5 text-[#355E4B]" />
              <span>{isAr ? 'الأمان وتسجيل الدخول' : 'Security & Login'}</span>
            </div>
            <p className="text-xs studio-text-muted">
              {isAr
                ? 'إدارة معرّف الحساب الخاص، البريد الإلكتروني، التحقق بخطوتين، وكلمة المرور.'
                : 'Manage your private Account ID, registered email, two-factor authentication, and password.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenThemeEditor}
            className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
          >
            <Palette className="h-3.5 w-3.5 text-[#C59B43]" />
            <span>{isAr ? 'تخصيص المظهر' : 'Themes'}</span>
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* 1. Private Account ID */}
          <div className="flex flex-col justify-between rounded-2xl border studio-border studio-surface-muted p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <KeyRound className="h-4 w-4 text-[#C59B43]" />
                  <span>{isAr ? 'معرّف الحساب الخاص (Account ID)' : 'Private Account ID'}</span>
                </div>
                <span className="rounded-full bg-[#C59B43]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#C59B43]">
                  {isAr ? 'سري' : 'Private'}
                </span>
              </div>
              <p className="text-xs leading-relaxed studio-text-muted">
                {isAr
                  ? 'معرّف الحساب سري ولا يُعرض على الشاشة أو في الملف العام. يُستخدم كحقل تحقق إضافي عند تغيير البريد أو كلمة المرور.'
                  : 'Your Account ID is never displayed on screen or on your public profile. It is required as an extra identity check when changing your email or password.'}
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => void requestAccountId()}
                disabled={!emailVerified || !canRequest || requesting}
                className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {requesting
                  ? isAr ? 'جارٍ الإرسال…' : 'Sending…'
                  : coolingDown
                    ? isAr ? 'متاح لاحقاً (فترة انتظار 30 يوم)' : 'On 30-day cooldown'
                    : isAr ? 'إرسال Account ID إلى بريدي' : 'Email my Account ID'}
              </button>
              {coolingDown && dateLabel && (
                <p className="text-[11px] studio-text-muted">
                  {isAr ? `الطلب التالي متاح بعد ${dateLabel}` : `Next request available after ${dateLabel}`}
                </p>
              )}
              {!emailVerified && (
                <p className="text-[11px] text-[#B84A39]">
                  {isAr ? 'يرجى توثيق بريدك الإلكتروني أولاً.' : 'Verify your registered email first.'}
                </p>
              )}
            </div>
          </div>

          {/* 2. Registered Email */}
          <div className="flex flex-col justify-between rounded-2xl border studio-border studio-surface-muted p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Mail className="h-4 w-4 text-[#355E4B]" />
                  <span>{isAr ? 'البريد الإلكتروني المسجل' : 'Registered Email'}</span>
                </div>
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#355E4B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#355E4B]">
                    <CheckCircle2 className="h-3 w-3" />
                    {isAr ? 'موثّق' : 'Verified'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B84A39]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#B84A39]">
                    <ShieldAlert className="h-3 w-3" />
                    {isAr ? 'غير موثّق' : 'Unverified'}
                  </span>
                )}
              </div>
              <p className="break-all text-xs font-mono font-medium">
                {email || (isAr ? 'غير متاح' : 'Unavailable')}
              </p>
              <p className="text-xs leading-relaxed studio-text-muted">
                {isAr
                  ? 'يتطلب تغيير البريد الإلكتروني كلمة المرور الحالية ومعرّف الحساب والتحقق عبر رمز OTP.'
                  : 'Changing your email requires your current password, Account ID, and verification via OTP.'}
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setEmailDialog(true)}
                className="chessium-interactive rounded-xl border studio-border studio-surface px-4 py-2 text-xs font-medium hover:border-[#C59B43]"
              >
                {isAr ? 'تغيير البريد الإلكتروني' : 'Change Email'}
              </button>
            </div>
          </div>

          {/* 3. Two-Factor Authentication */}
          <div className="flex flex-col justify-between rounded-2xl border studio-border studio-surface-muted p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <QrCode className="h-4 w-4 text-[#C59B43]" />
                <span>{isAr ? 'التحقق بخطوتين (TOTP 2FA)' : 'Two-Factor Authentication (2FA)'}</span>
              </div>
              <p className="text-xs leading-relaxed studio-text-muted">
                {isAr
                  ? 'أضف طبقة حماية إضافية عبر تطبيق رموز التحقق (TOTP) المعتمدة من Supabase Auth.'
                  : 'Protect your account with an authenticator app using Supabase Auth TOTP verification.'}
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setMfaDialog(true)}
                className="chessium-interactive rounded-xl border studio-border studio-surface px-4 py-2 text-xs font-medium hover:border-[#C59B43]"
              >
                {isAr ? 'إدارة التحقق بخطوتين' : 'Manage 2FA'}
              </button>
            </div>
          </div>

          {/* 4. Password Management */}
          <div className="flex flex-col justify-between rounded-2xl border studio-border studio-surface-muted p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <LockKeyhole className="h-4 w-4 text-[#355E4B]" />
                <span>{isAr ? 'إدارة كلمة المرور' : 'Password Management'}</span>
              </div>
              <p className="text-xs leading-relaxed studio-text-muted">
                {isAr
                  ? 'حدّث كلمة المرور باستخدام كلمة المرور الحالية ومعرّف الحساب، أو استعدها عبر رمز OTP إذا نسيتها.'
                  : 'Update your password with your current password and Account ID, or recover via OTP if forgotten.'}
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setPasswordDialog(true)}
                className="chessium-interactive rounded-xl border studio-border studio-surface px-4 py-2 text-xs font-medium hover:border-[#C59B43]"
              >
                {isAr ? 'تغيير كلمة المرور' : 'Change Password'}
              </button>
            </div>
          </div>
        </div>

        {message && (
          <p role="status" className="rounded-xl border border-[#355E4B]/30 bg-[#355E4B]/10 px-3.5 py-2.5 text-xs text-[#355E4B]">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-[#B84A39]/30 bg-[#B84A39]/10 px-3.5 py-2.5 text-xs text-[#B84A39]">
            {error}
          </p>
        )}
      </section>

      {emailDialog && (
        <EmailChangeDialog
          locale={locale}
          currentEmail={email}
          onClose={() => setEmailDialog(false)}
        />
      )}
      {mfaDialog && (
        <MfaSettingsDialog
          locale={locale}
          onClose={() => setMfaDialog(false)}
        />
      )}
      {passwordDialog && (
        <PasswordChangeDialog
          locale={locale}
          currentEmail={email}
          onClose={() => setPasswordDialog(false)}
        />
      )}
      <EmailSentModal
        open={emailModal.open}
        locale={locale}
        status={emailModal.status}
        recipientEmail={emailModal.recipientEmail}
        errorMessage={emailModal.errorMessage}
        onClose={() => setEmailModal((prev) => ({ ...prev, open: false }))}
        onRetry={() => {
          setEmailModal((prev) => ({ ...prev, open: false }));
          void requestAccountId();
        }}
      />
    </>
  );
}
