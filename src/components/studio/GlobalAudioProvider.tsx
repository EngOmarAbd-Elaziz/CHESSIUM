'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AudioLines,
  Pause,
  Play,
  Repeat,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { Locale } from '@/types/studio';

export interface AudioAssetView {
  filename: string;
  sizeBytes: number;
  updatedAt: string;
}

interface GlobalAudioContextValue {
  open: boolean;
  isPlaying: boolean;
  hasAsset: boolean;
  openModal: (locale?: Locale) => void;
  closeModal: () => void;
}

const GlobalAudioContext = createContext<GlobalAudioContextValue | null>(null);

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function GlobalAudioProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');
  const [asset, setAsset] = useState<AudioAssetView | null>(null);
  const [signedUrl, setSignedUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isLooping, setIsLooping] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('chessium_audio_loop_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const isAr = locale === 'ar';

  const closeModal = useCallback(() => {
    setOpen(false);
  }, []);

  useOverlayLock('personal-audio-player', open, closeModal);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => closeBtnRef.current?.focus(), 20);
    }
  }, [open]);

  // Reset only when the user actually signs out
  useEffect(() => {
    if (!user) {
      audioRef.current?.pause();
      queueMicrotask(() => {
        setIsPlaying(false);
        setAsset(null);
        setSignedUrl('');
        setCurrentTime(0);
        setDuration(0);
        setOpen(false);
      });
    }
  }, [user]);

  const loadAsset = useCallback(async (arabicMode: boolean) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/audio', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load audio.');
      setAsset(body.asset);
      setSignedUrl((prev) => {
        const nextUrl = body.signedUrl ?? '';
        // Never interrupt active playback when reopening the modal
        if (prev && audioRef.current && !audioRef.current.paused) {
          return prev;
        }
        return nextUrl;
      });
      if (body.asset && !body.signedUrl) {
        setError(
          arabicMode
            ? 'تم حفظ الملف، لكن رابط التشغيل تعذر إنشاؤه. افتح النافذة مجدداً للمحاولة.'
            : 'Audio saved, but a playback link could not be created. Reopen this panel to retry.'
        );
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load audio.');
    } finally {
      setLoading(false);
    }
  }, []);

  const openModal = useCallback(
    (nextLocale?: Locale) => {
      const resolvedLocale: Locale =
        nextLocale ??
        (typeof document !== 'undefined' && document.documentElement.lang === 'ar'
          ? 'ar'
          : 'en');
      setLocale(resolvedLocale);
      setOpen(true);
      if (user) {
        void loadAsset(resolvedLocale === 'ar');
      }
    },
    [user, loadAsset]
  );

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !signedUrl) return;
    if (el.paused) {
      try {
        await el.play();
      } catch {
        setError(
          isAr
            ? 'تعذر تشغيل الملف الصوتي. حاول إعادة فتح النافذة لتحديث الرابط.'
            : 'Unable to start playback. Reopen this panel to refresh the link.'
        );
      }
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };

  const toggleLoop = () => {
    setIsLooping((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('chessium_audio_loop_v1', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSeek = (nextSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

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
      audioRef.current?.pause();
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setAsset(body.asset);
      setSignedUrl(body.signedUrl ?? '');
      setNotice(
        body.cleanupPending
          ? isAr
            ? 'تم استبدال الملف، وتعذر تنظيف النسخة القديمة تلقائياً.'
            : 'Audio replaced; the old file could not be cleaned up automatically.'
          : isAr
            ? 'تم حفظ الملف الصوتي.'
            : 'Audio file saved.'
      );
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
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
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

  return (
    <GlobalAudioContext.Provider
      value={{
        open,
        isPlaying,
        hasAsset: Boolean(asset),
        openModal,
        closeModal,
      }}
    >
      {children}

      {/* Root-level persistent <audio> — plays across ALL routes, sections, and editors */}
      <audio
        ref={audioRef}
        src={signedUrl || undefined}
        preload="metadata"
        loop={isLooping}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onError={() => {
          if (signedUrl) {
            setIsPlaying(false);
            setError(
              isAr
                ? 'انتهت صلاحية رابط التشغيل. أغلق النافذة وافتحها مجدداً.'
                : 'Playback link expired. Close and reopen this panel to refresh it.'
            );
          }
        }}
        className="hidden"
      />

      {open && user && (
        <ModalPortal>
          <div
            className="no-print chessium-modal-overlay fixed inset-0 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="personal-audio-title"
              className="chessium-modal-panel flex max-h-[min(90dvh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl"
            >
              <header className="flex shrink-0 items-center justify-between gap-3 border-b studio-border px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C59B43]/15 text-[#C59B43]">
                    <AudioLines className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 id="personal-audio-title" className="truncate font-serif text-base font-semibold">
                      {isAr ? 'صوتك الشخصي' : 'Your Personal Audio'}
                    </h2>
                    <p className="truncate text-[11px] studio-text-muted">
                      {isPlaying
                        ? isAr
                          ? 'يستمر التشغيل في كل صفحات المنصة'
                          : 'Plays across the entire platform until you pause'
                        : isAr
                          ? 'ملفاتك خاصة بحسابك'
                          : 'Private to your account'}
                    </p>
                  </div>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeModal}
                  aria-label={isAr ? 'إغلاق مشغل الصوت' : 'Close audio modal'}
                  title={isAr ? 'إغلاق (يستمر التشغيل)' : 'Close (keeps playing)'}
                  className="chessium-interactive inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border studio-border studio-surface-muted hover:border-[#C59B43]"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".mp3,.m4a,.aac,.ogg,.wav,.webm,audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm"
                  className="hidden"
                  onChange={(event) => void upload(event.target.files?.[0])}
                />

                {loading && (
                  <p className="text-sm studio-text-muted">
                    {isAr ? 'جارٍ التحميل…' : 'Loading…'}
                  </p>
                )}

                {!loading && asset && (
                  <div className="rounded-xl border studio-border studio-surface-muted p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{asset.filename}</p>
                        <p className="mt-0.5 text-xs studio-text-muted">
                          {(asset.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label={isAr ? 'حذف الملف' : 'Delete audio'}
                        className="rounded-lg p-2 text-[#B84A39] hover:bg-[#B84A39]/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void togglePlay()}
                        disabled={!signedUrl}
                        aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}
                        className="chessium-interactive flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C59B43] text-[#141815] shadow-xs disabled:opacity-50"
                      >
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ms-0.5" />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <input
                          type="range"
                          min={0}
                          max={duration || 100}
                          step={0.5}
                          value={Math.min(currentTime, duration || 100)}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          aria-label={isAr ? 'شريط التقدم' : 'Seek audio'}
                          className="w-full accent-[#C59B43] cursor-pointer"
                        />
                        <div className="flex justify-between text-[11px] font-mono studio-text-muted">
                          <span>{formatTime(currentTime)}</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={toggleLoop}
                        aria-pressed={isLooping}
                        aria-label={isLooping ? (isAr ? 'إيقاف التكرار' : 'Disable loop') : (isAr ? 'تكرار التشغيل' : 'Loop audio')}
                        title={isLooping ? (isAr ? 'التكرار مفعّل' : 'Loop enabled') : (isAr ? 'التكرار معطّل' : 'Loop disabled')}
                        className={`rounded-lg p-2 transition-colors ${
                          isLooping
                            ? 'bg-[#C59B43]/20 text-[#C59B43]'
                            : 'studio-text-muted hover:bg-[#C59B43]/15'
                        }`}
                      >
                        <Repeat className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? (isAr ? 'إلغاء الكتم' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
                        className="rounded-lg p-2 studio-text-muted hover:bg-[#C59B43]/15"
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {!loading && !asset && (
                  <p className="rounded-xl border border-dashed studio-border p-5 text-center text-sm studio-text-muted">
                    {isAr ? 'لم ترفع ملفاً صوتياً بعد.' : 'You have not uploaded an audio file yet.'}
                  </p>
                )}

                {confirmDelete && (
                  <div className="rounded-xl border border-[#B84A39]/35 bg-[#B84A39]/10 p-3 text-sm">
                    <p>{isAr ? 'حذف الملف الصوتي نهائياً؟' : 'Permanently delete this audio file?'}</p>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg border studio-border px-3 py-1.5 text-xs"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove()}
                        disabled={loading}
                        className="rounded-lg bg-[#B84A39] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  </div>
                )}

                {notice && <p role="status" className="text-xs text-[#355E4B]">{notice}</p>}
                {error && <p role="alert" className="text-xs text-[#B84A39]">{error}</p>}

                <p className="text-[11px] leading-relaxed studio-text-muted">
                  {isAr
                    ? 'الصيغ المدعومة: MP3 وM4A وAAC وOGG وWAV وWebM. الحد الأقصى 20 ميجابايت.'
                    : 'MP3, M4A, AAC, OGG, WAV, and WebM are supported. Maximum size: 20 MB.'}
                </p>
              </div>

              <footer className="flex shrink-0 items-center justify-between gap-2 border-t studio-border px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border studio-border px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading || loading}
                  className="chessium-interactive inline-flex items-center gap-2 rounded-lg bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading
                    ? isAr ? 'جارٍ الرفع…' : 'Uploading…'
                    : asset
                      ? isAr ? 'استبدال الملف' : 'Replace audio'
                      : isAr ? 'رفع ملف صوتي' : 'Upload audio'}
                </button>
              </footer>
            </section>
          </div>
        </ModalPortal>
      )}
    </GlobalAudioContext.Provider>
  );
}

export function useGlobalAudio() {
  const ctx = useContext(GlobalAudioContext);
  if (!ctx) throw new Error('useGlobalAudio must be used inside GlobalAudioProvider.');
  return ctx;
}
