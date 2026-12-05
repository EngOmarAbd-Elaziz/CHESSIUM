'use client';

import React, { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChessKnight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { safeAuthRedirect } from '@/lib/auth/redirect';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

type AuthMode = 'signin' | 'signup' | 'reset';

function LoginForm() {
  const searchParams = useSearchParams();
  const { user, loading, mfaRequired } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const next = safeAuthRedirect(searchParams.get('next'));
  const isAr = searchParams.get('lang') === 'ar';

  useEffect(() => {
    if (!loading && user && !mfaRequired) window.location.replace(next);
  }, [loading, user, mfaRequired, next]);

  const displayedError = error || (searchParams.get('authError') === 'callback'
    ? (isAr ? 'تعذر إكمال تسجيل الدخول. جرّب مرة أخرى.' : 'Sign-in could not be completed. Please try again.')
    : '');

  const prepareMfaChallenge = async () => {
    const supabase = getSupabaseBrowserClient();
    const { data: levels, error: levelError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (levelError) throw levelError;
    if (levels.nextLevel !== 'aal2' || levels.currentLevel === 'aal2') return false;
    const { data, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;
    const factor = data.totp.find((candidate: { id: string; status: string }) => candidate.status === 'verified');
    if (!factor) return false;
    setMfaFactorId(factor.id);
    return true;
  };

  useEffect(() => {
    if (mfaRequired && !mfaFactorId) {
      // The challenge is an external Auth request that updates state on completion.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void prepareMfaChallenge().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'MFA verification is required.'));
    }
  // Authenticated users with an enrolled factor must finish MFA before redirect.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mfaRequired]);

  const resetForm = (newMode: AuthMode) => {
    setMode(newMode);
    setError('');
    setNotice('');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    setNotice('');
    const supabase = getSupabaseBrowserClient();
    const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    try {
      if (mode === 'reset') {
        const recoveryPath = isAr ? '/update-password?lang=ar' : '/update-password';
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(recoveryPath)}`,
        });
        if (resetError) throw resetError;
        setNotice(isAr ? 'لو البريد مسجل، هيوصلك رابط آمن لإعادة تعيين كلمة المرور.' : 'If that email is registered, a secure password reset link is on its way.');
        return;
      }

      if (mode === 'signup') {
        if (password.length < 8) throw new Error(isAr ? 'كلمة المرور لازم تكون 8 أحرف على الأقل.' : 'Use a password with at least 8 characters.');
        if (password !== confirmPassword) throw new Error(isAr ? 'كلمتا المرور غير متطابقتين.' : 'The passwords do not match.');
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: callbackUrl },
        });
        if (signupError) throw signupError;
        if (data.session && await prepareMfaChallenge()) return;
        setNotice(isAr ? 'راجع بريدك لتأكيد الحساب قبل تسجيل الدخول.' : 'Check your email to confirm your account before signing in.');
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
      if (await prepareMfaChallenge()) return;
      window.location.assign(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : isAr ? 'تعذر إكمال الطلب.' : 'The request could not be completed.');
    } finally {
      setPending(false);
    }
  };

  const signInWithGoogle = async () => {
    setPending(true);
    setError('');
    try {
      const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error: oauthError } = await getSupabaseBrowserClient().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: callback },
      });
      if (oauthError) throw oauthError;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : isAr ? 'تعذر بدء تسجيل الدخول باستخدام Google.' : 'Could not start Google sign-in.');
      setPending(false);
    }
  };

  const verifyMfa = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { error: verifyError } = await getSupabaseBrowserClient().auth.mfa.challengeAndVerify({ factorId: mfaFactorId, code: mfaCode.trim() });
      if (verifyError) throw verifyError;
      window.location.assign(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (isAr ? 'تعذر التحقق من الرمز.' : 'MFA verification failed.'));
      setPending(false);
    }
  };

  const title = mode === 'signup' ? (isAr ? 'إنشاء حساب' : 'Create your account')
    : mode === 'reset' ? (isAr ? 'استعادة كلمة المرور' : 'Reset your password')
      : (isAr ? 'تسجيل الدخول' : 'Sign in to CHESSIUM');

  return (
    <main dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-[#F4F1EA] px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-[#E2DCCF] bg-[#FFFDFA] p-7 shadow-xl sm:p-9">
        <Link href="/" className="mb-8 flex items-center gap-2 text-sm font-semibold text-[#355E4B]"><ChessKnight className="h-5 w-5 text-[#C59B43]" /> CHESSIUM</Link>
        <h1 className="font-serif text-2xl font-semibold text-[#1C221E]">{title}</h1>
        <p className="mt-2 text-sm text-[#5A635D]">
          {isAr ? 'الصفحة الرئيسية متاحة للجميع. سجّل الدخول لفتح مساحة العمل.' : 'The homepage is public. Sign in to open your studio workspace.'}
        </p>

        {mfaFactorId ? (
          <form onSubmit={verifyMfa} className="mt-7 space-y-4">
            <p className="rounded-xl bg-[#C59B43]/10 p-3 text-sm text-[#5A4A25]">{isAr ? 'أدخل الرمز من تطبيق المصادقة لإكمال الدخول.' : 'Enter the code from your authenticator app to finish signing in.'}</p>
            <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'رمز التحقق' : 'Authenticator code'}</span><input autoFocus required inputMode="numeric" autoComplete="one-time-code" value={mfaCode} onChange={(event) => setMfaCode(event.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
            {displayedError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{displayedError}</p>}
            <button disabled={pending} type="submit" className="w-full rounded-xl bg-[#1C221E] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'جارٍ التحقق…' : 'Verifying…') : (isAr ? 'تحقق وأكمل الدخول' : 'Verify and continue')}</button>
          </form>
        ) : (
          <>
            {mode === 'signin' && <button type="button" disabled={pending} onClick={() => void signInWithGoogle()} className="mt-6 w-full rounded-xl border border-[#D8D2C6] bg-white px-4 py-3 text-sm font-semibold text-[#1C221E] hover:bg-[#F7F5F0] disabled:opacity-60">{isAr ? 'المتابعة باستخدام Google' : 'Continue with Google'}</button>}
            {mode === 'signin' && <div className="my-4 flex items-center gap-3 text-xs text-[#777]"><span className="h-px flex-1 bg-[#E2DCCF]" />{isAr ? 'أو بالبريد الإلكتروني' : 'or continue with email'}<span className="h-px flex-1 bg-[#E2DCCF]" /></div>}
            <form onSubmit={submit} className="space-y-4">
              <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'البريد الإلكتروني' : 'Email'}</span><input required type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>
              {mode !== 'reset' && <>
                <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'كلمة المرور' : 'Password'}</span><span className="relative block"><input required minLength={mode === 'signup' ? 8 : undefined} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 pe-11" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 end-2 grid place-items-center px-2 text-[#5A635D]" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span></label>
                {mode === 'signup' && <label className="block space-y-1.5 text-sm font-medium"><span>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</span><input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2.5" /></label>}
              </>}
              {displayedError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{displayedError}</p>}
              {notice && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{notice}</p>}
              <button disabled={pending} type="submit" className="w-full rounded-xl bg-[#1C221E] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{pending ? (isAr ? 'لحظة من فضلك…' : 'Please wait…') : mode === 'reset' ? (isAr ? 'إرسال رابط الاستعادة' : 'Send reset link') : mode === 'signup' ? (isAr ? 'إنشاء الحساب' : 'Create account') : (isAr ? 'دخول' : 'Sign in')}</button>
            </form>
            <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-[#355E4B]">
              {mode === 'signin' ? <><button type="button" onClick={() => resetForm('signup')} className="hover:underline">{isAr ? 'إنشاء حساب جديد' : 'Create an account'}</button><button type="button" onClick={() => resetForm('reset')} className="hover:underline">{isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</button></> : <button type="button" onClick={() => resetForm('signin')} className="hover:underline">{isAr ? 'العودة لتسجيل الدخول' : 'Back to sign in'}</button>}
            </div>
          </>
        )}
        <Link href="/" className="mt-5 inline-block text-sm text-[#355E4B] hover:underline">{isAr ? 'العودة للصفحة الرئيسية' : 'Back to the public homepage'}</Link>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#F4F1EA]" />}><LoginForm /></Suspense>;
}
