'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AuthChangeEvent, AuthError, Session, User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export interface AuthProfile {
  id: string;
  role: 'user' | 'owner';
  accountIdLastSentAt: string | null;
  accountIdInitialSentAt?: string | null;
  onboardingCompleted?: boolean;
  displayName?: string | null;
  username?: string | null;
  bio?: string | null;
  passwordSet?: boolean;
}

interface AuthContextValue {
  user: User | null;
  profile: AuthProfile | null;
  mfaRequired: boolean;
  loading: boolean;
  configurationError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [configurationError, setConfigurationError] = useState<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('User')
      .select('id, role, accountIdLastSentAt, accountIdInitialSentAt, onboardingCompleted, displayName, username, bio, passwordSet')
      .eq('authUserId', user.id)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      setProfile(data as AuthProfile);
      return;
    }
    const res = await fetch('/api/auth/profile', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { profile?: AuthProfile | null };
      setProfile(json.profile ?? null);
    } else {
      setProfile(null);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | undefined;

    try {
      const supabase = getSupabaseBrowserClient();
      const hydrateUser = async (nextUser: User) => {
        const [profileResult, factorsResult, assuranceResult] = await Promise.all([
          supabase.from('User').select('id, role, accountIdLastSentAt, accountIdInitialSentAt, onboardingCompleted, displayName, username, bio, passwordSet').eq('authUserId', nextUser.id).maybeSingle(),
          supabase.auth.mfa.listFactors(),
          supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        ]);
        if (!active) return;
        let resolvedProfile = (profileResult.data as AuthProfile | null) ?? null;
        if (!resolvedProfile) {
          try {
            const res = await fetch('/api/auth/profile', { cache: 'no-store' });
            if (res.ok) {
              const json = (await res.json()) as { profile?: AuthProfile | null };
              resolvedProfile = json.profile ?? null;
            }
          } catch {
            // Keep null if offline/unavailable
          }
        }
        if (!active) return;
        setProfile(resolvedProfile);
        const hasVerifiedTotp = factorsResult.data?.totp.some((factor: { status: string }) => factor.status === 'verified') ?? false;
        setMfaRequired(Boolean(
          factorsResult.error || assuranceResult.error ||
          (hasVerifiedTotp && assuranceResult.data?.nextLevel === 'aal2' && assuranceResult.data.currentLevel !== 'aal2')
        ));
        setLoading(false);
      };
      const authChange = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
        const nextUser = session?.user ?? null;
        const prevUserId = currentUserIdRef.current;
        currentUserIdRef.current = nextUser?.id ?? null;
        setUser(nextUser);
        if (!nextUser) {
          setProfile(null);
          setMfaRequired(false);
          setLoading(false);
        } else {
          // Never reset loading=true on tab-switch TOKEN_REFRESHED / same-user events,
          // which would unmount active security dialogs (change password/email/OTP).
          const isSameUser = prevUserId === nextUser.id;
          if (!isSameUser && event !== 'TOKEN_REFRESHED') {
            setLoading(true);
          }
          // Do network work after the auth callback returns to avoid holding its lock.
          window.setTimeout(() => { void hydrateUser(nextUser).catch(() => { if (active) setLoading(false); }); }, 0);
        }
      });
      subscription = authChange.data.subscription;

      void supabase.auth.getUser().then(async ({ data, error }: { data: { user: User | null }; error: AuthError | null }) => {
        if (!active) return;
        const nextUser = error ? null : data.user;
        currentUserIdRef.current = nextUser?.id ?? null;
        setUser(nextUser);
        if (!nextUser) {
          setProfile(null);
          setMfaRequired(false);
          setLoading(false);
          return;
        }
        await hydrateUser(nextUser);
      }).catch((error: unknown) => {
        if (active) {
          setConfigurationError(error instanceof Error ? error.message : 'Unable to check the session.');
          setLoading(false);
        }
      });
    } catch (error) {
      // Surface client configuration errors from this one-time setup effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setConfigurationError(error instanceof Error ? error.message : 'Supabase is not configured.');
      setLoading(false);
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    setMfaRequired(false);
  }, []);

  const value = useMemo(() => ({ user, profile, mfaRequired, loading, configurationError, refreshProfile, signOut }), [
    user, profile, mfaRequired, loading, configurationError, refreshProfile, signOut,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
