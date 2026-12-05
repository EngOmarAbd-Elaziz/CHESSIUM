import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.from('User').select('avatarStoragePath').eq('authUserId', auth.user.id).maybeSingle();
  if (error) return NextResponse.json({ error: 'Unable to load profile image.' }, { status: 500 });
  const path = data?.avatarStoragePath ?? null;
  const publicUrl = path ? auth.supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : null;
  return NextResponse.json({ path, publicUrl });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_AVATAR_BYTES + 256_000) {
    return NextResponse.json({ error: 'Choose an image up to 4 MB.' }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Choose a valid image file.' }, { status: 400 });
  }
  const file = formData.get('file');
  if (!(file instanceof File) || file.size < 1 || file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json({ error: 'Choose an image up to 4 MB.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffImageType(bytes);
  if (!mimeType || file.type !== mimeType) {
    return NextResponse.json({ error: 'Use a valid JPEG, PNG, or WebP image.' }, { status: 415 });
  }

  const authUserId = auth.user.id;
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : 'webp';
  const newPath = `${authUserId}/avatar/${randomUUID()}.${extension}`;
  const { error: uploadError } = await auth.supabase.storage.from('avatars').upload(newPath, file, {
    contentType: mimeType,
    cacheControl: '3600',
    upsert: false,
  });
  if (uploadError) return NextResponse.json({ error: 'Image upload failed. Try again.' }, { status: 502 });

  const admin = getSupabaseAdminClient();
  const { data: previous, error: lookupError } = await admin.from('User')
    .select('avatarStoragePath').eq('authUserId', authUserId).maybeSingle();
  if (lookupError || !previous) {
    await auth.supabase.storage.from('avatars').remove([newPath]);
    return NextResponse.json({ error: 'Profile could not be updated.' }, { status: 500 });
  }

  const { data: saved, error: saveError } = await admin.from('User')
    .update({ avatarStoragePath: newPath })
    .eq('authUserId', authUserId)
    .select('id')
    .maybeSingle();
  if (saveError || !saved) {
    await auth.supabase.storage.from('avatars').remove([newPath]);
    return NextResponse.json({ error: 'Profile could not be updated. The previous image is unchanged.' }, { status: 500 });
  }

  const oldPath = previous.avatarStoragePath;
  let cleanupPending = false;
  if (typeof oldPath === 'string' && oldPath !== newPath && oldPath.startsWith(`${authUserId}/avatar/`)) {
    const { error: removeError } = await auth.supabase.storage.from('avatars').remove([oldPath]);
    cleanupPending = Boolean(removeError);
  }

  const publicUrl = auth.supabase.storage.from('avatars').getPublicUrl(newPath).data.publicUrl;
  return NextResponse.json({ path: newPath, publicUrl, cleanupPending });
}

function sniffImageType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
  if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}
