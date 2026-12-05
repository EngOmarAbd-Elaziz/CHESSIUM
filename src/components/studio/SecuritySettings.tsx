'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, LockKeyhole, Mail, Palette, QrCode, ShieldCheck } from 'lucide-react';
import { EmailChangeDialog, MfaSettingsDialog, PasswordChangeDialog } from '@/components/studio/SecuritySettingsDialogs';
import { AuthProfile } from '@/components/auth/AuthProvider';
import { Locale } from '@/types/studio';

interface SecuritySettingsProps {
  locale: Locale;
  email: string;
  emailVerified: boolean;
  profile: AuthProfile | null;
  onRefreshProfile: () => Promise<void>;
  onOpenThemeEditor: () => void;
}

export function SecuritySettings({ locale, email, emailVerified, profile, onRefreshProfile, onOpenThemeEditor }: SecuritySettingsProps) {
  const isAr = locale === 'ar';
  const [emailDialog, setEmailDialog] = useState(false);
  const [mfaDialog, setMfaDialog] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState(false);
  const [lastSentAt, setLastSentAt] = useState<string | null>(profile?.accountIdLastSentAt ?? null);
  const [now, setNow] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // Start the cooldown clock and refresh it once per minute.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    void fetch('/api/account-id', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) return;
      const result = await response.json();
      setLastSentAt(result.lastSentAt ?? null);
    }).catch(() => undefined);
  }, [profile?.id, profile?.accountIdLastSentAt]);

  const availableAt = lastSentAt ? new Date(new Date(lastSentAt).getTime() + 30 * 24 * 60 * 60 * 1000) : null;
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
        if (result.nextAvailableAt) setLastSentAt(new Date(new Date(result.nextAvailableAt).getTime() - 30 * 24 * 60 * 60 * 1000).toISOString());
        throw new Error(result.error || 'Account ID email request failed.');
      }
      setLastSentAt(result.lastSentAt ?? new Date().toISOString());
      setMessage(isAr ? 'لو الإرسال نجح، هيوصلك AccountID على بريدك المسجل.' : 'Your Account ID was sent to your registered email.');
      await onRefreshProfile();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Account ID email request failed.');
    } finally {
      setRequesting(false);
    }
  };

  const dateLabel = availableAt?.toLocaleString(isAr ? 'ar-EG' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <>
      <section className="rounded-2xl border studio-border studio-surface p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-serif text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#355E4B]" />
            <span>{isAr ? 'الأمان وتسجيل الدخول' : 'Security & Login'}</span>
          </div>
          <button type="button" onClick={onOpenThemeEditor} className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-2.5 py-1 text-[11px] font-medium hover:border-[#C59B43]">
            <Palette className="h-3 w-3 text-[#C59B43]" />
            <span>{isAr ? 'المظهر' : 'Themes'}</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border studio-border p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="h-4 w-4 text-[#C59B43]" />AccountID</div>
            <p className="text-xs leading-relaxed studio-text-muted">{isAr ? 'مش هنعرض المعرّف هنا. تقدر تطلب إرساله لبريدك المسجل مرة كل 30 يوم.' : 'The ID is never shown here. Request delivery to your registered email once every 30 days.'}</p>
            <button type="button" onClick={() => void requestAccountId()} disabled={!emailVerified || !canRequest || requesting} className="rounded-lg bg-[#355E4B] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {requesting ? (isAr ? 'جارٍ الإرسال…' : 'Sending…') : coolingDown ? (isAr ? 'متاح لاحقاً' : 'On cooldown') : (isAr ? 'إرسال إلى بريدي' : 'Email my Account ID')}
            </button>
            {coolingDown && dateLabel && <p className="text-[11px] studio-text-muted">{isAr ? `المتاح بعد ${dateLabel}` : `Available after ${dateLabel}`}</p>}
            {!emailVerified && <p className="text-[11px] text-[#B84A39]">{isAr ? 'وثّق بريدك أولاً.' : 'Verify your email first.'}</p>}
          </div>

          <div className="rounded-xl border studio-border p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold"><Mail className="h-4 w-4 text-[#355E4B]" />{isAr ? 'البريد الإلكتروني' : 'Email address'}</div>
            <p className="break-all text-xs font-medium">{email || (isAr ? 'غير متاح' : 'Unavailable')}</p>
            <p className="text-[11px] studio-text-muted">{emailVerified ? (isAr ? 'موثّق' : 'Verified') : (isAr ? 'غير موثّق' : 'Not verified')}</p>
            <button type="button" onClick={() => setEmailDialog(true)} className="rounded-lg border studio-border px-3 py-2 text-xs font-medium hover:border-[#C59B43]">{isAr ? 'تغيير البريد' : 'Change email'}</button>
          </div>

          <div className="rounded-xl border studio-border p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold"><QrCode className="h-4 w-4 text-[#C59B43]" />{isAr ? 'التحقق بخطوتين' : 'Two-factor authentication'}</div>
            <p className="text-xs leading-relaxed studio-text-muted">{isAr ? 'إعداد موثّق من Supabase Auth باستخدام تطبيق رموز TOTP.' : 'Verified Supabase Auth TOTP using an authenticator app.'}</p>
            <button type="button" onClick={() => setMfaDialog(true)} className="rounded-lg border studio-border px-3 py-2 text-xs font-medium hover:border-[#C59B43]">{isAr ? 'إعداد 2FA' : 'Manage 2FA'}</button>
          </div>

          <div className="rounded-xl border studio-border p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole className="h-4 w-4 text-[#355E4B]" />{isAr ? 'كلمة المرور' : 'Password'}</div>
            <p className="text-xs leading-relaxed studio-text-muted">{isAr ? 'حدّث كلمة مرور حسابك الحالي بأمان.' : 'Update the password for your signed-in account.'}</p>
            <button type="button" onClick={() => setPasswordDialog(true)} className="rounded-lg border studio-border px-3 py-2 text-xs font-medium hover:border-[#C59B43]">{isAr ? 'تغيير كلمة المرور' : 'Change password'}</button>
          </div>
        </div>

        {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
        {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
      </section>

      {emailDialog && <EmailChangeDialog locale={locale} currentEmail={email} onClose={() => setEmailDialog(false)} />}
      {mfaDialog && <MfaSettingsDialog locale={locale} onClose={() => setMfaDialog(false)} />}
      {passwordDialog && <PasswordChangeDialog locale={locale} onClose={() => setPasswordDialog(false)} />}
    </>
  );
}
