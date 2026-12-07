import type { User } from '@supabase/supabase-js';

export interface ProvisionedUserRow {
  id: string;
  authUserId: string | null;
  email: string;
  role: 'user' | 'owner';
  accountIdLastSentAt: string | null;
  accountIdInitialSentAt: string | null;
  onboardingCompleted: boolean;
  displayName: string | null;
  username: string | null;
  bio: string | null;
  passwordSet: boolean;
}

export interface UserSyncAdapter {
  findByAuthId: (authUserId: string) => Promise<ProvisionedUserRow | null>;
  findByEmail: (email: string) => Promise<ProvisionedUserRow | null>;
  linkAuthUserId: (id: string, authUserId: string) => Promise<ProvisionedUserRow | null>;
  insertNewUser: (row: {
    id: string;
    authUserId: string;
    email: string;
    name: string | null;
    privateAccountId: string;
  }) => Promise<ProvisionedUserRow | null>;
}

/**
 * Ensures an authenticated Supabase user has an idempotent row in public."User".
 * Never trusts client/auth metadata for role — new rows always start as 'user'
 * and existing rows always preserve their server-stored role and profile data.
 */
export async function syncProvisionedUserProfile(
  authUser: Pick<User, 'id' | 'email' | 'user_metadata'>,
  adapter: UserSyncAdapter
): Promise<ProvisionedUserRow | null> {
  if (!authUser.id) return null;

  const existingByAuth = await adapter.findByAuthId(authUser.id);
  if (existingByAuth) {
    return existingByAuth;
  }

  const normalizedEmail = authUser.email?.trim().toLowerCase() ?? '';
  if (normalizedEmail) {
    const existingByEmail = await adapter.findByEmail(normalizedEmail);
    if (existingByEmail) {
      if (!existingByEmail.authUserId) {
        const linked = await adapter.linkAuthUserId(existingByEmail.id, authUser.id);
        return linked ?? existingByEmail;
      }
      // If another authUserId already owns this email row, do not overwrite it.
      if (existingByEmail.authUserId === authUser.id) {
        return existingByEmail;
      }
    }
  }

  if (!normalizedEmail) {
    return null;
  }

  const metaName =
    typeof authUser.user_metadata?.name === 'string' &&
    authUser.user_metadata.name.trim().length > 0
      ? authUser.user_metadata.name.trim()
      : null;

  try {
    const inserted = await adapter.insertNewUser({
      id: `auth_${authUser.id}`,
      authUserId: authUser.id,
      email: normalizedEmail,
      name: metaName,
      privateAccountId: `acc_${crypto.randomUUID().replace(/-/g, '')}`,
    });
    if (inserted) return inserted;
  } catch {
    // Handle concurrent insert race cleanly by re-selecting
  }

  return adapter.findByAuthId(authUser.id);
}
