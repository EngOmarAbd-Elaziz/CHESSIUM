'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { EmailSentModal, EmailSentModalState } from '@/components/ui/EmailSentModal';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { unenrollUnverifiedTotpFactors } from '@/lib/supabase/mfa-lifecycle';
import { Locale } from '@/types/studio';

function DialogFrame({
  id,
  title,
  onClose,
  children,
  isAr,
  nested = false,
}: {
  id: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  isAr: boolean;
  nested?: boolean;
}) {
  useOverlayLock(id, true, onClose);
  return (
    <ModalPortal>
      <div
        className={`no-print ${nested ? 'chessium-modal-nested' : 'chessium-modal-overlay'} fixed inset-0 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs`}
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          className="chessium-modal-panel flex max-h-[min(90dvh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl"
        >
          <header className="flex shrink-0 items-center justify-between border-b studio-border px-4 py-3.5 sm:px-5">
            <h2 id={`${id}-title`} className="font-serif text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
            >
              <X className="h-4 w-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        </section>
      </div>
    </ModalPortal>
  );
}

/**
 * Shared Forgot-Password OTP Recovery modal used from both Change Email and Change Password.
 * Never asks for current password or a new email address.
 */
function ForgotPasswordOtpModal({
  locale,
  registeredEmail,
  onClose,
}: {
  locale: Locale;
  registeredEmail: string;
  onClose: () => void;
}) {
  const isAr = locale === 'ar';
  const [step, setStep] = useState<'send' | 'otp' | 'new-password' | 'done'>('send');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailModal, setEmailModal] = useState<EmailSentModalState>({
    open: false,
    status: 'success',
  });

  const sendOtp = async () => {
    setPending(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/security/forgot-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send-otp' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send verification code.');
      setStep('otp');
      setNotice(
        isAr
          ? 'تم إرسال رمز التحقق إلى بريدك المسجل.'
          : 'Verification code sent to your registered email.'
      );
      setEmailModal({
        open: true,
        status: 'success',
        recipientEmail: registeredEmail,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to send OTP.';
      setError(errMsg);
      setEmailModal({
        open: true,
        status: 'error',
        recipientEmail: registeredEmail,
        errorMessage: errMsg,
      });
    } finally {
      setPending(false);
    }
  };

  const verifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/security/forgot-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-otp', otp }),
      });
      const data = await res.json();
      if (!res.ok || !data.resetToken) {
        throw new Error(data.error || 'Invalid or expired OTP.');
      }
      setResetToken(data.resetToken);
      setStep('new-password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setPending(false);
    }
  };

  const saveNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError(isAr ? 'استخدم 8 أحرف على الأقل.' : 'Use at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'The passwords do not match.');
      return;
    }
    setPending(true);
    try {
      const res = await fetch('/api/security/forgot-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset-password',
          resetToken,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save new password.');
      setNewPassword('');
      setConfirmPassword('');
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save new password.');
    } finally {
      setPending(false);
    }
  };

  return (
    <DialogFrame
      id="forgot-password-otp"
      nested
      isAr={isAr}
      title={
        step === 'new-password'
          ? isAr ? 'تعيين كلمة مرور جديدة' : 'Set New Password'
          : isAr ? 'استعادة كلمة المرور عبر OTP' : 'Forgot Password Recovery'
      }
      onClose={onClose}
    >
      {step === 'send' && (
        <div className="space-y-4 text-sm">
          <p className="studio-text-muted leading-relaxed">
            {isAr
              ? `سنرسل رمز تحقق من 6 أرقام إلى بريدك المسجل (${registeredEmail || '—'}) لتعيين كلمة مرور جديدة.`
              : `We will send a 6-digit verification code to your registered email (${registeredEmail || '—'}) so you can set a new password.`}
          </p>
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border studio-border px-4 py-2 text-xs">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void sendOtp()}
              className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {pending ? (isAr ? 'جارٍ الإرسال…' : 'Sending…') : (isAr ? 'إرسال رمز OTP' : 'Send OTP Code')}
            </button>
          </div>
        </div>
      )}

      {step === 'otp' && (
        <form onSubmit={verifyOtp} className="space-y-4">
          <p className="text-xs studio-text-muted">
            {isAr ? 'أدخل رمز التحقق المكون من 6 أرقام.' : 'Enter the 6-digit verification code sent to your email.'}
          </p>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'رمز التحقق (OTP)' : 'Verification Code (OTP)'}</span>
            <input
              required
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              className="w-full rounded-xl border px-3 py-2.5 font-mono tracking-widest"
            />
          </label>
          {notice && <p role="status" className="text-xs text-[#355E4B]">{notice}</p>}
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => void sendOtp()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C59B43] hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{isAr ? 'إعادة إرسال الرمز' : 'Resend OTP'}</span>
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="rounded-xl border studio-border px-3.5 py-2 text-xs">
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={pending}
                className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {pending ? (isAr ? 'جارٍ التحقق…' : 'Verifying…') : (isAr ? 'تحقق' : 'Verify OTP')}
              </button>
            </div>
          </div>
        </form>
      )}

      {step === 'new-password' && (
        <form onSubmit={saveNewPassword} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</span>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5"
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}</span>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5"
            />
          </label>
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={pending}
              className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {pending ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'حفظ كلمة المرور' : 'Save New Password')}
            </button>
          </div>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-2 rounded-xl bg-[#355E4B]/10 p-3.5 text-[#355E4B]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>
              {isAr ? 'تم تحديث كلمة المرور بنجاح.' : 'Your password has been updated securely.'}
            </span>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-white">
              {isAr ? 'تم' : 'Done'}
            </button>
          </div>
        </div>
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
          void sendOtp();
        }}
      />
    </DialogFrame>
  );
}

export function EmailChangeDialog({
  locale,
  currentEmail,
  onClose,
}: {
  locale: Locale;
  currentEmail: string;
  onClose: () => void;
}) {
  const isAr = locale === 'ar';
  const [step, setStep] = useState<'form' | 'otp' | 'done'>('form');
  const [currentPassword, setCurrentPassword] = useState('');
  const [accountId, setAccountId] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [emailModal, setEmailModal] = useState<EmailSentModalState>({
    open: false,
    status: 'success',
  });

  const requestOtp = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setPending(true);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/security/change-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request-otp',
          currentPassword,
          accountId,
          newEmail: newEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to send verification OTP.');
      setStep('otp');
      setMessage(
        isAr
          ? `تم إرسال رمز التحقق (OTP) إلى ${data.targetEmail}.`
          : `Verification OTP sent to ${data.targetEmail}.`
      );
      setEmailModal({
        open: true,
        status: 'success',
        recipientEmail: data.targetEmail ?? newEmail.trim(),
      });
    } catch (reason) {
      const errMsg =
        reason instanceof Error ? reason.message : 'Unable to request an email change.';
      setError(errMsg);
      setEmailModal({
        open: true,
        status: 'error',
        recipientEmail: newEmail.trim() || currentEmail,
        errorMessage: errMsg,
      });
    } finally {
      setPending(false);
    }
  };

  const verifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/security/change-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify-otp',
          otp,
          newEmail: newEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OTP verification failed.');
      await getSupabaseBrowserClient().auth.refreshSession().catch(() => undefined);
      setStep('done');
      window.setTimeout(() => {
        onClose();
      }, 900);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'OTP verification failed.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <DialogFrame
        id="email-change"
        isAr={isAr}
        title={isAr ? 'تغيير البريد الإلكتروني' : 'Change email address'}
        onClose={onClose}
      >
        {step === 'form' && (
          <form onSubmit={requestOtp} className="space-y-4">
            <div className="rounded-xl studio-surface-muted p-3 text-sm">
              <span className="block text-xs studio-text-muted">
                {isAr ? 'البريد الحالي' : 'Current email'}
              </span>
              <strong className="mt-1 block break-all">{currentEmail || '—'}</strong>
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>{isAr ? 'كلمة المرور الحالية' : 'Current password'}</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{isAr ? 'معرّف الحساب (Account ID)' : 'Account ID'}</span>
              </span>
              <input
                required
                type="text"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                placeholder="acc_..."
                className="w-full rounded-xl border px-3 py-2.5 font-mono text-xs"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>{isAr ? 'البريد الإلكتروني الجديد' : 'New email address'}</span>
              <input
                required
                type="email"
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5"
              />
            </label>

            {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-xs font-medium text-[#C59B43] hover:underline"
              >
                {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border studio-border px-3.5 py-2 text-xs"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  disabled={pending}
                  type="submit"
                  className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {pending
                    ? isAr ? 'جارٍ الإرسال…' : 'Sending OTP…'
                    : isAr ? 'إرسال رمز التحقق' : 'Send Verification OTP'}
                </button>
              </div>
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl studio-surface-muted border studio-border p-3 text-xs">
              <Mail className="h-4 w-4 shrink-0 text-[#C59B43]" />
              <span>
                {isAr
                  ? `أدخل رمز التحقق المرسل إلى ${newEmail}`
                  : `Enter the 6-digit OTP sent to ${newEmail}`}
              </span>
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>{isAr ? 'رمز التحقق (OTP)' : 'Verification Code (OTP)'}</span>
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border px-3 py-2.5 font-mono tracking-widest"
              />
            </label>

            {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
            {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => void requestOtp()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C59B43] hover:underline"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{isAr ? 'إعادة إرسال الرمز' : 'Resend OTP'}</span>
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="rounded-xl border studio-border px-3.5 py-2 text-xs"
                >
                  {isAr ? 'رجوع' : 'Back'}
                </button>
                <button
                  disabled={pending}
                  type="submit"
                  className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {pending
                    ? isAr ? 'جارٍ التأكيد…' : 'Confirming…'
                    : isAr ? 'تأكيد تغيير البريد' : 'Confirm Email Change'}
                </button>
              </div>
            </div>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2 rounded-xl bg-[#355E4B]/10 p-3.5 text-[#355E4B]">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              <span>
                {isAr
                  ? `تم تغيير بريدك الإلكتروني بنجاح إلى ${newEmail}.`
                  : `Your account email has been updated to ${newEmail}.`}
              </span>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-white"
              >
                {isAr ? 'إغلاق' : 'Done'}
              </button>
            </div>
          </div>
        )}
      </DialogFrame>

      {showForgotPassword && (
        <ForgotPasswordOtpModal
          locale={locale}
          registeredEmail={currentEmail}
          onClose={() => setShowForgotPassword(false)}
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
          void requestOtp();
        }}
      />
    </>
  );
}

export function PasswordChangeDialog({
  locale,
  currentEmail = '',
  onClose,
}: {
  locale: Locale;
  currentEmail?: string;
  onClose: () => void;
}) {
  const isAr = locale === 'ar';
  const [currentPassword, setCurrentPassword] = useState('');
  const [accountId, setAccountId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError(
        isAr
          ? 'استخدم كلمة مرور من 8 أحرف على الأقل.'
          : 'Use a password with at least 8 characters.'
      );
      return;
    }
    if (password !== confirmation) {
      setError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'The passwords do not match.');
      return;
    }
    setPending(true);
    try {
      const res = await fetch('/api/security/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword: password,
          confirmPassword: confirmation,
          accountId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update your password.');
      await getSupabaseBrowserClient().auth.refreshSession().catch(() => undefined);
      setCurrentPassword('');
      setAccountId('');
      setPassword('');
      setConfirmation('');
      setMessage(isAr ? 'تم تحديث كلمة المرور بنجاح.' : 'Your password was updated.');
      window.setTimeout(() => {
        onClose();
      }, 900);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : isAr
            ? 'تعذر تحديث كلمة المرور.'
            : 'Could not update your password.'
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <DialogFrame
        id="password-change"
        isAr={isAr}
        title={isAr ? 'تغيير كلمة المرور' : 'Change password'}
        onClose={onClose}
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'كلمة المرور الحالية' : 'Current password'}</span>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5"
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#C59B43]" />
              <span>{isAr ? 'معرّف الحساب (Account ID)' : 'Account ID'}</span>
            </span>
            <input
              required
              type="text"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              placeholder="acc_..."
              className="w-full rounded-xl border px-3 py-2.5 font-mono text-xs"
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</span>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5"
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium">
            <span>{isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}</span>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5"
            />
          </label>

          {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              className="text-xs font-medium text-[#C59B43] hover:underline"
            >
              {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border studio-border px-3.5 py-2 text-xs"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                disabled={pending}
                type="submit"
                className="chessium-interactive rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {pending
                  ? isAr ? 'جارٍ الحفظ…' : 'Saving…'
                  : isAr ? 'تحديث كلمة المرور' : 'Update password'}
              </button>
            </div>
          </div>
        </form>
      </DialogFrame>

      {showForgotPassword && (
        <ForgotPasswordOtpModal
          locale={locale}
          registeredEmail={currentEmail}
          onClose={() => setShowForgotPassword(false)}
        />
      )}
    </>
  );
}

export function MfaSettingsDialog({
  locale,
  onClose,
}: {
  locale: Locale;
  onClose: () => void;
}) {
  const isAr = locale === 'ar';
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [factors, setFactors] = useState<
    { id: string; friendly_name?: string; status: string }[]
  >([]);
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(
    null
  );
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = async () => {
    const { data, error: factorError } = await getSupabaseBrowserClient().auth.mfa.listFactors();
    if (factorError) throw factorError;
    setFactors(data.totp);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh()
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : 'Unable to read MFA status.')
      )
      .finally(() => setLoading(false));
  }, []);

  const verified = factors.find((factor) => factor.status === 'verified');

  const beginEnrollment = async () => {
    setPending(true);
    setError('');
    setMessage('');
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: existingData } = await supabase.auth.mfa.listFactors();
      if (existingData?.totp?.length) {
        await unenrollUnverifiedTotpFactors(existingData.totp, async (factorId) => {
          await supabase.auth.mfa.unenroll({ factorId });
        });
      }
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'CHESSIUM authenticator',
      });
      if (enrollError) throw enrollError;
      setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start TOTP setup.');
    } finally {
      setPending(false);
    }
  };

  const abandonPendingEnrollment = async () => {
    const pendingId = setup?.id;
    setSetup(null);
    setCode('');
    if (pendingId) {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.mfa.unenroll({ factorId: pendingId }).catch(() => undefined);
      await refresh().catch(() => undefined);
    }
  };

  const handleCloseMfaDialog = () => {
    if (setup?.id) {
      const pendingId = setup.id;
      setSetup(null);
      setCode('');
      void getSupabaseBrowserClient().auth.mfa.unenroll({ factorId: pendingId }).catch(() => undefined);
    }
    onClose();
  };

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError(isAr ? 'أدخل رمزاً من 6 أرقام.' : 'Enter a 6-digit code.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const supabase = getSupabaseBrowserClient();
      if (setup) {
        const { data: challenge, error: challengeError } =
          await supabase.auth.mfa.challenge({ factorId: setup.id });
        if (challengeError) throw challengeError;
        const { error: verifyError } = await supabase.auth.mfa.verify({
          factorId: setup.id,
          challengeId: challenge.id,
          code,
        });
        if (verifyError) throw verifyError;
        setSetup(null);
        setMessage(
          isAr
            ? 'تم التحقق من المصادقة الثنائية وتفعيلها.'
            : 'The authenticator was verified and MFA is enabled.'
        );
      } else if (verified) {
        const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
          factorId: verified.id,
          code,
        });
        if (verifyError) throw verifyError;
        const { error: removeError } = await supabase.auth.mfa.unenroll({
          factorId: verified.id,
        });
        if (removeError) throw removeError;
        setMessage(
          isAr ? 'تم تعطيل المصادقة الثنائية.' : 'Two-factor authentication was disabled.'
        );
      }
      setCode('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'MFA verification failed.');
    } finally {
      setPending(false);
    }
  };

  const qrSource = setup?.qr.startsWith('data:')
    ? setup.qr
    : setup?.qr.startsWith('<svg')
      ? `data:image/svg+xml,${encodeURIComponent(setup.qr)}`
      : setup?.qr;

  return (
    <DialogFrame
      id="mfa-settings"
      isAr={isAr}
      title={isAr ? 'المصادقة الثنائية' : 'Two-factor authentication'}
      onClose={handleCloseMfaDialog}
    >
      {loading ? (
        <p className="text-sm studio-text-muted">
          {isAr ? 'جارٍ قراءة الحالة…' : 'Checking provider status…'}
        </p>
      ) : (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed studio-text-muted">
            {isAr
              ? 'إعداد TOTP يتم والتحقق منه مباشرة عبر Supabase Auth.'
              : 'TOTP enrollment and verification are handled by Supabase Auth.'}
          </p>
          {verified ? (
            <>
              <p className="rounded-xl bg-[#355E4B]/10 p-3 text-sm text-[#355E4B]">
                {isAr
                  ? 'المصادقة الثنائية مفعّلة ومتحقَّق منها.'
                  : 'A verified authenticator is enabled.'}
              </p>
              <form onSubmit={confirm} className="space-y-3">
                <label className="block space-y-1.5 text-sm">
                  <span>
                    {isAr ? 'أدخل الرمز لتأكيد التعطيل' : 'Enter a code to confirm disabling'}
                  </span>
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    className="w-full rounded-xl border px-3 py-2.5"
                  />
                </label>
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-xl border border-[#B84A39]/40 px-3.5 py-2 text-sm font-semibold text-[#B84A39] disabled:opacity-60"
                >
                  {pending
                    ? isAr ? 'جارٍ التحقق…' : 'Verifying…'
                    : isAr ? 'تحقق وعطّل 2FA' : 'Verify and disable 2FA'}
                </button>
              </form>
            </>
          ) : setup ? (
            <form onSubmit={confirm} className="space-y-3">
              {qrSource && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrSource}
                  alt={isAr ? 'رمز QR للمصادقة' : 'Authenticator QR code'}
                  className="mx-auto h-44 w-44 rounded-lg border bg-white p-2"
                />
              )}
              <p className="break-all rounded-lg studio-surface-muted p-3 font-mono text-xs">
                {setup.secret}
              </p>
              <label className="block space-y-1.5 text-sm">
                <span>
                  {isAr
                    ? 'أدخل الرمز من تطبيق المصادقة'
                    : 'Enter the code from your authenticator app'}
                </span>
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-xl bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {pending
                    ? isAr ? 'جارٍ التحقق…' : 'Verifying…'
                    : isAr ? 'تحقق وفعّل' : 'Verify and enable'}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void abandonPendingEnrollment()}
                  className="rounded-xl border studio-border px-3.5 py-2 text-sm font-medium studio-text-muted hover:border-[#C59B43]"
                >
                  {isAr ? 'إلغاء الإعداد' : 'Cancel setup'}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => void beginEnrollment()}
              disabled={pending}
              className="rounded-xl bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {pending
                ? isAr ? 'جارٍ الإعداد…' : 'Starting…'
                : isAr ? 'إعداد تطبيق المصادقة' : 'Set up an authenticator app'}
            </button>
          )}
          {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
        </div>
      )}
    </DialogFrame>
  );
}
