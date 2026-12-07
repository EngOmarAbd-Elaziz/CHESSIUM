import { NextResponse } from 'next/server';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  const { data: userRow, error } = await admin
    .from('User')
    .select('id, role, authUserId')
    .eq('authUserId', auth.user.id)
    .maybeSingle();

  if (error || !userRow || userRow.role !== 'owner') {
    return NextResponse.json(
      { error: 'Forbidden: administrator role required' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    authorized: true,
    role: 'owner',
    userId: userRow.id,
  });
}
