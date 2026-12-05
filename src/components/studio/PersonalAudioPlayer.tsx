'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AudioLines, Music2, Trash2, Upload, X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { useAuth } from '@/components/auth/AuthProvider';
import { Locale } from '@/types/studio';

interface AudioAssetView {
  filename: string;
  sizeBytes: number;
  updatedAt: string;
}

interface PersonalAudioPlayerProps {
  locale: Locale;
}

export function PersonalAudioPlayer({ locale }: PersonalAudioPlayerProps) {
  const { user } = useAuth();
  const isAr = locale === 'ar';
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [open, setOpen] = useState(false);
  const [asset, setAsset] = useState<AudioAssetView | null>(null);
  const [signedUrl, setSignedUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useOverlayLock('personal-audio-player', open, () => setOpen(false));

  const loadAsset = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/audio', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load audio.');
      setAsset(body.asset);
      setSignedUrl(body.signedUrl ?? '');
      if (body.asset && !body.signedUrl) setError(isAr ? 'تم حفظ الملف، لكن رابط التشغيل تعذر إنشاؤه. افتح النافذة مجدداً للمحاولة.' : 'Audio saved, but a playback link could not be created. Reopen this panel to retry.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load audio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Opening the panel starts an external request whose result populates this component.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open && user) void loadAsset();
    // Do not request audio metadata until the user opens this panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.set('file', file);
      const response = await fetch('/api/audio', { method: 'POST', body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Audio upload failed.');
      setAsset(body.asset);
      setSignedUrl(body.signedUrl ?? '');
      setNotice(body.cleanupPending
        ? (isAr ? 'تم استبدال الملف، وتعذر تنظيف النسخة القديمة تلقائياً.' : 'Audio replaced; the old file could not be cleaned up automatically.')
        : (isAr ? 'تم حفظ الملف الصوتي.' : 'Audio file saved.'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Audio upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/audio', { method: 'DELETE' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to delete audio.');
      audioRef.current?.pause();
      setAsset(null);
      setSignedUrl('');
        setConfirmDelete(false);
      setNotice(isAr ? 'تم حذف الملف الصوتي.' : 'Audio file deleted.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to delete audio.');
    } finally {
      setLoading(false);
    }
  };



  if (!user) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={isAr ? 'الملفات الصوتية' : 'Personal audio'}
        aria-label={isAr ? 'إدارة الملفات الصوتية' : 'Manage personal audio'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border studio-border studio-surface text-[#355E4B] hover:border-[#C59B43]"
      >
        <Music2 className="h-4 w-4" />
      </button>

      {open && (
        <div className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="personal-audio-title" className="flex max-h-[min(90dvh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl">
            <header className="flex shrink-0 items-center justify-between border-b studio-border px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <AudioLines className="h-5 w-5 text-[#C59B43]" />
                <div>
                  <h2 id="personal-audio-title" className="font-serif text-base font-semibold">{isAr ? 'صوتك الشخصي' : 'Your Personal Audio'}</h2>
                  <p className="text-[11px] studio-text-muted">{isAr ? 'ملفاتك خاصة بحسابك' : 'Private to your account'}</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"><X className="h-4 w-4" /></button>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              <input ref={fileRef} type="file" accept=".mp3,.m4a,.aac,.ogg,.wav,.webm,audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />

              {loading && <p className="text-sm studio-text-muted">{isAr ? 'جارٍ التحميل…' : 'Loading…'}</p>}
              {!loading && asset && (
                <div className="rounded-xl border studio-border studio-surface-muted p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{asset.filename}</p>
                      <p className="mt-1 text-xs studio-text-muted">{(asset.sizeBytes / (1024 * 1024)).toFixed(1)} MB</p>
                    </div>
                    <button type="button" onClick={() => setConfirmDelete(true)} aria-label={isAr ? 'حذف الملف' : 'Delete audio'} className="rounded-lg p-2 text-[#B84A39] hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <audio ref={audioRef} src={signedUrl} preload="none" onError={() => setError(isAr ? 'انتهت صلاحية رابط التشغيل. أغلق النافذة وافتحها مجدداً.' : 'Playback link expired. Close and reopen this panel to refresh it.')} className="mt-3 w-full" controls />

                </div>
              )}

              {!loading && !asset && <p className="rounded-xl border border-dashed studio-border p-5 text-center text-sm studio-text-muted">{isAr ? 'لسه ما رفعتش ملف صوتي.' : 'You have not uploaded an audio file yet.'}</p>}
              {confirmDelete && (
                <div className="rounded-xl border border-[#B84A39]/30 bg-red-50 p-3 text-sm">
                  <p>{isAr ? 'حذف الملف الصوتي نهائياً؟' : 'Permanently delete this audio file?'}</p>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border px-3 py-1.5">{isAr ? 'إلغاء' : 'Cancel'}</button>
                    <button type="button" onClick={() => void remove()} disabled={loading} className="rounded-lg bg-[#B84A39] px-3 py-1.5 font-semibold text-white disabled:opacity-60">{isAr ? 'حذف' : 'Delete'}</button>
                  </div>
                </div>
              )}
              {notice && <p role="status" className="text-xs text-[#355E4B]">{notice}</p>}
              {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}
              <p className="text-[11px] leading-relaxed studio-text-muted">{isAr ? 'الصيغ المدعومة: MP3 وM4A وAAC وOGG وWAV وWebM. الحد الأقصى 20 ميجابايت.' : 'MP3, M4A, AAC, OGG, WAV, and WebM are supported. Maximum size: 20 MB.'}</p>
            </div>

            <footer className="flex shrink-0 justify-end gap-2 border-t studio-border px-4 py-3 sm:px-5">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || loading} className="inline-flex items-center gap-2 rounded-lg bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? (isAr ? 'جارٍ الرفع…' : 'Uploading…') : asset ? (isAr ? 'استبدال الملف' : 'Replace audio') : (isAr ? 'رفع ملف صوتي' : 'Upload audio')}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
