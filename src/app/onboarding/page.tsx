'use client';

import React, { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChessKnight,
  KeyRound,
  LockKeyhole,
  MailCheck,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { loadUserProfile, saveUserProfile } from '@/lib/storage';

export default function OnboardingPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [emailStatus, setEmailStatus] = useState<'sending' | 'sent' | 'error'>('sending');
  const [emailError, setEmailError] = useState('');
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const isOAuthAccount = Boolean(
    user?.app_metadata?.provider && user.app_metadata.provider !== 'email'
  );

  const localProfile = typeof window !== 'undefined' ? loadUserProfile() : null;
  const metaName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    '';
  const emailPrefix = user?.email ? user.email.split('@')[0] : '';
  const displayName =
    displayNameDraft ?? profile?.displayName ?? metaName ?? localProfile?.displayName ?? '';
  const username =
    usernameDraft ?? profile?.username ?? emailPrefix ?? '';
  const effectiveEmailStatus = profile?.accountIdInitialSentAt ? 'sent' : emailStatus;

  useEffect(() => {
    if (!loading && !user) {
      window.location.replace('/login?next=/onboarding');
      return;
    }
    if (!loading && profile?.onboardingCompleted) {
      window.location.replace('/?section=library');
    }
  }, [loading, user, profile?.onboardingCompleted]);

  const sendWelcomeAccountId = async () => {
    setEmailStatus('sending');
    setEmailError('');
    try {
      const res = await fetch('/api/account-id/welcome', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.sent) {
        throw new Error(data.error || 'Unable to deliver Account ID email.');
      }
      setEmailStatus('sent');
    } catch (err) {
      setEmailStatus('error');
      setEmailError(
        err instanceof Error ? err.message : 'Account ID email delivery failed.'
      );
    }
  };

  const welcomeTriggeredRef = useRef(false);

  useEffect(() => {
    if (!user || !profile || profile.onboardingCompleted || profile.accountIdInitialSentAt) {
      return;
    }
    if (welcomeTriggeredRef.current) return;
    welcomeTriggeredRef.current = true;
    let active = true;
    void fetch('/api/account-id/welcome', { method: 'POST' })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.sent) {
          throw new Error(data.error || 'Unable to deliver Account ID email.');
        }
        setEmailStatus('sent');
      })
      .catch((err) => {
        if (!active) return;
        setEmailStatus('error');
        setEmailError(
          err instanceof Error ? err.message : 'Account ID email delivery failed.'
        );
      });
    return () => {
      active = false;
    };
  }, [user, profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = displayName.trim();
    const cleanUsername = username.trim().replace(/\s+/g, '_');
    if (cleanName.length < 2) {
      setFormError('Display name must be at least 2 characters.');
      return;
    }
    if (cleanUsername.length < 3) {
      setFormError('Username must be at least 3 characters.');
      return;
    }

    const wantsPassword = Boolean(password || confirmPassword || isOAuthAccount);
    if (wantsPassword && (password || confirmPassword || !profile?.passwordSet)) {
      if (password.length < 8) {
        setFormError('Please set an account password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Password and confirmation do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let passwordUpdated = Boolean(profile?.passwordSet);
      if (password) {
        const supabase = getSupabaseBrowserClient();
        const { error: pwErr } = await supabase.auth.updateUser({ password });
        if (pwErr) throw pwErr;
        passwordUpdated = true;
      }

      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: cleanName,
          username: cleanUsername,
          bio: bio.trim(),
          passwordSet: passwordUpdated,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not complete onboarding.');

      const local = loadUserProfile();
      saveUserProfile({
        ...local,
        displayName: cleanName,
        username: cleanUsername,
        bio: bio.trim() || local.bio,
      });

      await refreshProfile().catch(() => undefined);
      window.location.replace('/?section=library');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save profile details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#0B1626] text-[#FAF7F0] p-6">
        <div className="animate-pulse text-sm text-[#CBD3DC]">Loading account setup…</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B1626] text-[#FAF7F0] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C59B43]/15 border border-[#C59B43]/40 text-[#D4AF61]">
            <ChessKnight className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold">Complete Your CHESSIUM Account</h1>
            <p className="text-xs text-[#CBD3DC]">
              Step into your personal chess library, books, and AI studio.
            </p>
          </div>
        </div>

        {/* Account ID Email Delivery Status Card / Modal */}
        {showWelcomeModal && (
          <section className="rounded-2xl border border-[#C59B43]/40 bg-[#122033] p-5 shadow-xl space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#D4AF61] shrink-0" />
                <h2 className="font-serif text-base font-semibold">
                  Private Account ID Email Delivery
                </h2>
              </div>
              {effectiveEmailStatus === 'sent' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#355E4B]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#6EE7B7]">
                  <MailCheck className="h-3.5 w-3.5" />
                  Sent
                </span>
              )}
            </div>

            {effectiveEmailStatus === 'sending' && (
              <p className="text-xs text-[#CBD3DC]">
                Sending your private Account ID to <strong>{user.email}</strong>…
              </p>
            )}

            {effectiveEmailStatus === 'sent' && (
              <>
                <p className="text-xs leading-relaxed text-[#CBD3DC]">
                  Your private Account ID has been sent to <strong>{user.email}</strong>. Keep it safe — you will need it when changing your email or password.
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowWelcomeModal(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C59B43] px-4 py-2 text-xs font-semibold text-[#0B1626]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Continue to Profile Setup</span>
                  </button>
                </div>
              </>
            )}

            {effectiveEmailStatus === 'error' && (
              <div className="space-y-3">
                <p role="alert" className="text-xs text-[#FCA5A5]">
                  {emailError}
                </p>
                <button
                  type="button"
                  onClick={() => void sendWelcomeAccountId()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#C59B43]/50 px-3.5 py-2 text-xs font-semibold text-[#D4AF61] hover:bg-[#C59B43]/10"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Email Delivery</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Profile & Password Completion Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/15 bg-[#122033]/90 p-6 shadow-2xl space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF61]">
            <UserCheck className="h-4 w-4" />
            <span>Profile Details</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-medium">
              <span>Display Name *</span>
              <input
                required
                minLength={2}
                type="text"
                value={displayName}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0B1626] px-3 py-2.5 text-sm text-[#FAF7F0]"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium">
              <span>Username *</span>
              <input
                required
                minLength={3}
                type="text"
                value={username}
                onChange={(e) => setUsernameDraft(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0B1626] px-3 py-2.5 text-sm text-[#FAF7F0]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium">
            <span>Short Bio (optional)</span>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Chess enthusiast, author, or club player…"
              className="w-full rounded-xl border border-white/15 bg-[#0B1626] px-3 py-2 text-sm text-[#FAF7F0]"
            />
          </label>

          {(!profile?.passwordSet || isOAuthAccount) && (
            <div className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF61]">
                <LockKeyhole className="h-4 w-4" />
                <span>Set Account Password</span>
              </div>
              <p className="text-xs text-[#CBD3DC]">
                Add a password to your account (required for Google OAuth sign-ups so you can also verify email/password changes).
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-medium">
                  <span>Password (min 8 chars)</span>
                  <input
                    required={!profile?.passwordSet}
                    minLength={8}
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0B1626] px-3 py-2.5 text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-medium">
                  <span>Confirm Password</span>
                  <input
                    required={!profile?.passwordSet}
                    minLength={8}
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0B1626] px-3 py-2.5 text-sm text-[#FAF7F0]"
                  />
                </label>
              </div>
            </div>
          )}

          {formError && (
            <p role="alert" className="text-xs text-[#FCA5A5]">
              {formError}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C59B43] px-5 py-2.5 text-sm font-semibold text-[#0B1626] shadow-md hover:bg-[#D6AE5A] disabled:opacity-60"
            >
              <span>{submitting ? 'Saving…' : 'Complete & Enter My Library'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
