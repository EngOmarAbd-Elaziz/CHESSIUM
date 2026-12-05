import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac',
  'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm',
]);
const ALLOWED_EXTENSIONS = new Set(['mp3', 'm4a', 'aac', 'ogg', 'wav', 'webm']);

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

  const ownerId = await getProfileId(auth.supabase, auth.user.id);
  if (!ownerId) return NextResponse.json({ error: 'User profile is not ready.' }, { status: 409 });
  const { data: asset, error } = await auth.supabase
    .from('AudioAsset')
    .select('id, storagePath, filename, mimeType, sizeBytes, updatedAt')
    .eq('ownerId', ownerId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: 'Unable to load your audio.' }, { status: 500 });
  if (!asset) return NextResponse.json({ asset: null });

  const { data: signed, error: signedError } = await auth.supabase.storage
    .from('personal-assets')
    .createSignedUrl(asset.storagePath, 30 * 60);
  if (signedError || !signed) {
    return NextResponse.json({ error: 'Unable to create a private playback link.' }, { status: 502 });
  }
  return NextResponse.json({ asset, signedUrl: signed.signedUrl });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_AUDIO_BYTES + 256_000) {
    return NextResponse.json({ error: 'Choose an audio file up to 20 MB.' }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid audio upload.' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File) || file.size <= 0 || file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: 'Choose an audio file up to 20 MB.' }, { status: 400 });
  }
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(extension) || !ALLOWED_TYPES.has(file.type.toLowerCase()) || !(await hasValidAudioSignature(file, extension))) {
    return NextResponse.json({ error: 'Use MP3, M4A, AAC, OGG, WAV, or WebM audio.' }, { status: 415 });
  }

  const ownerId = await getProfileId(auth.supabase, auth.user.id);
  if (!ownerId) return NextResponse.json({ error: 'User profile is not ready. Try again shortly.' }, { status: 409 });
  const { data: previous, error: lookupError } = await auth.supabase
    .from('AudioAsset').select('storagePath').eq('ownerId', ownerId).maybeSingle();
  if (lookupError) return NextResponse.json({ error: 'Unable to check the current audio file.' }, { status: 500 });

  const storagePath = `${auth.user.id}/audio/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await auth.supabase.storage
    .from('personal-assets')
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: 'Audio upload failed. Try again.' }, { status: 502 });

  const { data: saved, error: saveError } = await auth.supabase
    .from('AudioAsset')
    .upsert({
      ownerId,
      storagePath,
      filename: file.name.slice(0, 240),
      mimeType: file.type,
      sizeBytes: file.size,
      updatedAt: new Date().toISOString(),
    }, { onConflict: 'ownerId' })
    .select('id, storagePath, filename, mimeType, sizeBytes, updatedAt')
    .single();

  if (saveError || !saved || saved.storagePath !== storagePath) {
    await auth.supabase.storage.from('personal-assets').remove([storagePath]);
    return NextResponse.json({ error: 'Could not save the audio reference. The previous file was kept.' }, { status: 500 });
  }

  let cleanupPending = false;
  if (previous?.storagePath && previous.storagePath !== storagePath) {
    const { error: cleanupError } = await auth.supabase.storage.from('personal-assets').remove([previous.storagePath]);
    cleanupPending = Boolean(cleanupError);
  }

  const { data: signed, error: signedError } = await auth.supabase.storage
    .from('personal-assets').createSignedUrl(storagePath, 30 * 60);
  return NextResponse.json({ asset: saved, signedUrl: signedError ? null : signed?.signedUrl ?? null, cleanupPending });
}

export async function DELETE() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const ownerId = await getProfileId(auth.supabase, auth.user.id);
  if (!ownerId) return NextResponse.json({ error: 'User profile is not ready.' }, { status: 409 });
  const { data: asset, error: lookupError } = await auth.supabase
    .from('AudioAsset').select('*').eq('ownerId', ownerId).maybeSingle();
  if (lookupError) return NextResponse.json({ error: 'Unable to find your audio file.' }, { status: 500 });
  if (!asset) return NextResponse.json({ success: true });

  const { error: rowError } = await auth.supabase.from('AudioAsset')
    .delete().eq('ownerId', ownerId).eq('storagePath', asset.storagePath);
  if (rowError) {
    return NextResponse.json({ error: 'The database record could not be removed; the file was kept.' }, { status: 500 });
  }
  const { error: storageError } = await auth.supabase.storage
    .from('personal-assets').remove([asset.storagePath]);
  if (storageError) {
    const { error: restoreError } = await auth.supabase.from('AudioAsset').upsert({
      ownerId, storagePath: asset.storagePath, filename: asset.filename,
      mimeType: asset.mimeType, sizeBytes: asset.sizeBytes, updatedAt: asset.updatedAt,
    }, { onConflict: 'ownerId' });
    return NextResponse.json({ error: restoreError
      ? 'The file could not be removed and its record could not be restored. Contact support.'
      : 'The file could not be removed; its record was restored.' }, { status: 502 });
  }
  return NextResponse.json({ success: true });
}

async function getProfileId(supabase: SupabaseClient, authUserId: string): Promise<string | null> {
  const { data } = await supabase.from('User').select('id').eq('authUserId', authUserId).maybeSingle();
  return data?.id ?? null;
}

async function hasValidAudioSignature(file: File, extension: string): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (start: number, value: string) =>
    value.split('').every((character, index) => bytes[start + index] === character.charCodeAt(0));
  switch (extension) {
    case 'mp3': return ascii(0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    case 'm4a': return ascii(4, 'ftyp');
    case 'aac': return bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
    case 'ogg': return ascii(0, 'OggS');
    case 'wav': return ascii(0, 'RIFF') && ascii(8, 'WAVE');
    case 'webm': return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
    default: return false;
  }
}
