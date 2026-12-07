import type { User } from '@supabase/supabase-js';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  ProvisionedUserRow,
  syncProvisionedUserProfile,
} from '@/lib/supabase/sync-user';

const PROFILE_SELECT =
  'id, authUserId, email, role, accountIdLastSentAt, accountIdInitialSentAt, onboardingCompleted, displayName, username, bio, passwordSet';

export async function ensureUserProfileForAuthUser(
  authUser: Pick<User, 'id' | 'email' | 'user_metadata'>
): Promise<ProvisionedUserRow | null> {
  const admin = getSupabaseAdminClient();

  return syncProvisionedUserProfile(authUser, {
    findByAuthId: async (authUserId) => {
      const { data } = await admin
        .from('User')
        .select(PROFILE_SELECT)
        .eq('authUserId', authUserId)
        .maybeSingle();
      return (data as ProvisionedUserRow | null) ?? null;
    },
    findByEmail: async (email) => {
      const { data } = await admin
        .from('User')
        .select(PROFILE_SELECT)
        .ilike('email', email)
        .maybeSingle();
      return (data as ProvisionedUserRow | null) ?? null;
    },
    linkAuthUserId: async (id, authUserId) => {
      const { data } = await admin
        .from('User')
        .update({ authUserId, updatedAt: new Date().toISOString() })
        .eq('id', id)
        .is('authUserId', null)
        .select(PROFILE_SELECT)
        .maybeSingle();
      return (data as ProvisionedUserRow | null) ?? null;
    },
    insertNewUser: async (row) => {
      const nowIso = new Date().toISOString();
      const { data, error } = await admin
        .from('User')
        .insert({
          id: row.id,
          authUserId: row.authUserId,
          email: row.email,
          name: row.name,
          role: 'user',
          privateAccountId: row.privateAccountId,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        .select(PROFILE_SELECT)
        .maybeSingle();
      if (error) throw error;
      return (data as ProvisionedUserRow | null) ?? null;
    },
  });
}
