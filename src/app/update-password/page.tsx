'use client';

import React, { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

function UpdatePasswordForm() {
  const searchParams = useSearchParams();
  const { user, loading, mfaRequired } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isAr = searchParams.get('lang') === 'ar';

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
      setMessage(isAr ? 'تم تحديث كلمة المرور. تقدر تسجل الدخول بكلمة المرور الجديدة.' : 'Password updated. You can now sign in with your new password.');
      window.setTimeout(() => window.location.replace('/login'), 1800);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : isAr ? 'تعذر تحديث كلمة المرور.' : 'Could not update the password.');
    } finally {
      setPending(false);
    }
  };

  return (
    <main dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-[#F4F1EA] px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-[#E2DCCF] bg-[#FFFDFA] p-7 shadow-xl sm:p-9">
        <Link href="/" className="mb-8 inline-flex text-sm font-semibold text-[#355E4B]">CHESSIUM</Link>
        <h1 className="font-serif text-2xl font-semibold text-[#1C221E]">{isAr ? 'تعيين كلمة مرور جديدة' : 'Set a new password'}</h1>
        {loading ? <p className="mt-5 text-sm text-[#5A635D]">{isAr ? 'جارٍ التحقق من الجلسة…' : 'Checking your secure session…'}</p>
          : !user ? <div className="mt-5 space-y-3 text-sm text-[#5A635D]"><p>{isAr ? 'رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.' : 'This recovery link is invalid or has expired. Request a new one.'}</p><Link className="inline-block text-[#355E4B] underline" href="/login">{isAr ? 'العودة لتسجيل الدخول' : 'Return to sign in'}</Link></div>
            : mfaRequired ? <div className="mt-5 space-y-3 text-sm text-[#5A635D]"><p>{isAr ? 'الحساب يتطلب التحقق بخطوتين قبل تعديل كلمة المرور.' : 'This account requires two-factor verification before changing its password.'}</p><Link className="inline-block text-[#355E4B] underline" href={`/login?next=${encodeURIComponent('/update-password')}`}>{isAr ? 'التحقق والمتابعة' : 'Verify and continue'}</Link></div>
              : <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</span><input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
                <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</span><input required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
                {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
                {message && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</p>}
                <button disabled={pending} className="w-full rounded-xl bg-[#1C221E] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'تحديث كلمة المرور' : 'Update password')}</button>
              </form>}
      </section>
    </main>
  );
}

export default function UpdatePasswordPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#F4F1EA]" />}><UpdatePasswordForm /></Suspense>;
}
