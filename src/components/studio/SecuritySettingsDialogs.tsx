'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Locale } from '@/types/studio';

function DialogFrame({ id, title, onClose, children, isAr }: { id: string; title: string; onClose: () => void; children: React.ReactNode; isAr: boolean }) {
  useOverlayLock(id, true, onClose);
  return (
    <div className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} className="flex max-h-[min(90dvh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl">
        <header className="flex shrink-0 items-center justify-between border-b studio-border px-4 py-3.5 sm:px-5">
          <h2 id={`${id}-title`} className="font-serif text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={isAr ? 'إغلاق' : 'Close'} className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"><X className="h-4 w-4" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </section>
    </div>
  );
}

export function EmailChangeDialog({ locale, currentEmail, onClose }: { locale: Locale; currentEmail: string; onClose: () => void }) {
  const isAr = locale === 'ar';
  const [newEmail, setNewEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setMessage('');
    setError('');
    try {
      const supabase = getSupabaseBrowserClient();
      const callback = new URL('/auth/callback', window.location.origin);
      callback.searchParams.set('next', '/?section=profile');
      const { error: updateError } = await supabase.auth.updateUser(
        { email: newEmail.trim() },
        { emailRedirectTo: callback.toString() },
      );
      if (updateError) throw updateError;
      setMessage(isAr
        ? 'راجع رسائل التأكيد التي يرسلها Supabase. سيظل بريدك الحالي ظاهراً حتى يكتمل التحقق.'
        : 'Check the confirmation email sent by Supabase. Your current email stays active until verification is complete.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to request an email change.');
    } finally {
      setPending(false);
    }
  };

  return (
    <DialogFrame id="email-change" isAr={isAr} title={isAr ? 'تغيير البريد الإلكتروني' : 'Change email address'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl studio-surface-muted p-3 text-sm"><span className="block text-xs studio-text-muted">{isAr ? 'البريد الحالي' : 'Current email'}</span><strong className="mt-1 block break-all">{currentEmail || '—'}</strong></div>
        <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'البريد الجديد' : 'New email'}</span><input required type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
        <p className="text-xs leading-relaxed studio-text-muted">{isAr ? 'قد يطلب Supabase تأكيد البريد الجديد أو البريدين معاً حسب إعدادات المشروع. مش هيتغير البريد المعروض قبل اكتمال تأكيد Supabase.' : 'Supabase may ask you to confirm the new address, or both addresses, based on project settings. CHESSIUM will show the new email only after Supabase confirms it.'}</p>
        {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
        {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-lg border studio-border px-3.5 py-2 text-sm">{isAr ? 'إغلاق' : 'Close'}</button><button disabled={pending} type="submit" className="rounded-lg bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ الإرسال…' : 'Sending…') : (isAr ? 'طلب التغيير' : 'Request change')}</button></div>
      </form>
    </DialogFrame>
  );
}

export function PasswordChangeDialog({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const isAr = locale === 'ar';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError(isAr ? 'استخدم كلمة مرور من 8 أحرف على الأقل.' : 'Use a password with at least 8 characters.');
      return;
    }
    if (password !== confirmation) {
      setError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'The passwords do not match.');
      return;
    }
    setPending(true);
    try {
      const { error: updateError } = await getSupabaseBrowserClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword('');
      setConfirmation('');
      setMessage(isAr ? 'تم تحديث كلمة المرور.' : 'Your password was updated.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : isAr ? 'تعذر تحديث كلمة المرور.' : 'Could not update your password.');
    } finally {
      setPending(false);
    }
  };

  return (
    <DialogFrame id="password-change" isAr={isAr} title={isAr ? 'تغيير كلمة المرور' : 'Change password'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</span><input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
        <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</span><input required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
        <p className="text-xs studio-text-muted">{isAr ? 'قد يطلب Supabase تحققًا إضافيًا لو كان التحقق بخطوتين مفعّلًا.' : 'Supabase may require additional verification when two-factor authentication is enabled.'}</p>
        {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
        {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-lg border studio-border px-3.5 py-2 text-sm">{isAr ? 'إغلاق' : 'Close'}</button><button disabled={pending} type="submit" className="rounded-lg bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'تحديث كلمة المرور' : 'Update password')}</button></div>
      </form>
    </DialogFrame>
  );
}

export function MfaSettingsDialog({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const isAr = locale === 'ar';
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [factors, setFactors] = useState<{ id: string; friendly_name?: string; status: string }[]>([]);
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = async () => {
    const { data, error: factorError } = await getSupabaseBrowserClient().auth.mfa.listFactors();
    if (factorError) throw factorError;
    setFactors(data.totp);
  };

  useEffect(() => {
    // Fetch the current Auth MFA factors when the dialog mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to read MFA status.')).finally(() => setLoading(false));
  }, []);

  const verified = factors.find((factor) => factor.status === 'verified');

  const beginEnrollment = async () => {
    setPending(true);
    setError('');
    setMessage('');
    try {
      const { data, error: enrollError } = await getSupabaseBrowserClient().auth.mfa.enroll({ factorType: 'totp', friendlyName: 'CHESSIUM authenticator' });
      if (enrollError) throw enrollError;
      setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start TOTP setup.');
    } finally {
      setPending(false);
    }
  };

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) { setError(isAr ? 'أدخل رمزاً من 6 أرقام.' : 'Enter a 6-digit code.'); return; }
    setPending(true);
    setError('');
    try {
      const supabase = getSupabaseBrowserClient();
      if (setup) {
        const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: setup.id });
        if (challengeError) throw challengeError;
        const { error: verifyError } = await supabase.auth.mfa.verify({ factorId: setup.id, challengeId: challenge.id, code });
        if (verifyError) throw verifyError;
        setSetup(null);
        setMessage(isAr ? 'تم التحقق من المصادقة الثنائية وتفعيلها.' : 'The authenticator was verified and MFA is enabled.');
      } else if (verified) {
        const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: verified.id, code });
        if (verifyError) throw verifyError;
        const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: verified.id });
        if (removeError) throw removeError;
        setMessage(isAr ? 'تم تعطيل المصادقة الثنائية.' : 'Two-factor authentication was disabled.');
      }
      setCode('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'MFA verification failed.');
    } finally {
      setPending(false);
    }
  };

  const qrSource = setup?.qr.startsWith('data:') ? setup.qr : setup?.qr.startsWith('<svg') ? `data:image/svg+xml,${encodeURIComponent(setup.qr)}` : setup?.qr;

  return (
    <DialogFrame id="mfa-settings" isAr={isAr} title={isAr ? 'المصادقة الثنائية' : 'Two-factor authentication'} onClose={onClose}>
      {loading ? <p className="text-sm studio-text-muted">{isAr ? 'جارٍ قراءة الحالة…' : 'Checking provider status…'}</p> : (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed studio-text-muted">{isAr ? 'إعداد TOTP يتم والتحقق منه مباشرة عبر Supabase Auth.' : 'TOTP enrollment and verification are handled by Supabase Auth.'}</p>
          {verified ? (
            <>
              <p className="rounded-xl bg-[#355E4B]/10 p-3 text-sm text-[#355E4B]">{isAr ? 'المصادقة الثنائية مفعّلة ومتحقَّق منها.' : 'A verified authenticator is enabled.'}</p>
              <form onSubmit={confirm} className="space-y-3">
                <label className="block space-y-1.5 text-sm"><span>{isAr ? 'أدخل الرمز لتأكيد التعطيل' : 'Enter a code to confirm disabling'}</span><input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
                <button type="submit" disabled={pending} className="rounded-lg border border-[#B84A39]/40 px-3.5 py-2 text-sm font-semibold text-[#B84A39] disabled:opacity-60">{pending ? (isAr ? 'جارٍ التحقق…' : 'Verifying…') : (isAr ? 'تحقق وعطّل 2FA' : 'Verify and disable 2FA')}</button>
              </form>
            </>
          ) : setup ? (
            <form onSubmit={confirm} className="space-y-3">
              {qrSource && <img src={qrSource} alt={isAr ? 'رمز QR للمصادقة' : 'Authenticator QR code'} className="mx-auto h-44 w-44 rounded-lg border bg-white p-2" />}
              <p className="break-all rounded-lg studio-surface-muted p-3 font-mono text-xs">{setup.secret}</p>
              <label className="block space-y-1.5 text-sm"><span>{isAr ? 'أدخل الرمز من تطبيق المصادقة' : 'Enter the code from your authenticator app'}</span><input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
              <button type="submit" disabled={pending} className="rounded-lg bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ التحقق…' : 'Verifying…') : (isAr ? 'تحقق وفعّل' : 'Verify and enable')}</button>
            </form>
          ) : (
            <button type="button" onClick={() => void beginEnrollment()} disabled={pending} className="rounded-lg bg-[#355E4B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ الإعداد…' : 'Starting…') : (isAr ? 'إعداد تطبيق المصادقة' : 'Set up an authenticator app')}</button>
          )}
          {message && <p role="status" className="text-xs text-[#355E4B]">{message}</p>}
          {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
        </div>
      )}
    </DialogFrame>
  );
}
