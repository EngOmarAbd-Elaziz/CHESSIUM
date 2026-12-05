import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function getAuthenticatedSupabase() {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const [levelsResult, factorsResult] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  if (levelsResult.error || factorsResult.error) return null;
  const hasVerifiedTotp = factorsResult.data.totp.some((factor) => factor.status === 'verified');
  if (hasVerifiedTotp && levelsResult.data.nextLevel === 'aal2' && levelsResult.data.currentLevel !== 'aal2') return null;
  return { supabase, user: data.user };
}
