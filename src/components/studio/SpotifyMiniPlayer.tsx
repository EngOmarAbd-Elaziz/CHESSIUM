'use client';

import React, { useMemo, useState } from 'react';
import {
  Crown,
  ExternalLink,
  Minimize2,
  Music2,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { Locale, SpotifyPlayerState } from '@/types/studio';

interface SpotifyMiniPlayerProps {
  locale: Locale;
  state: SpotifyPlayerState;
  onChangeState: (next: SpotifyPlayerState) => void;
}

interface ParsedSpotifyLink {
  type: 'track' | 'playlist' | 'album';
  id: string;
  embedUrl: string;
  canonicalUrl: string;
}

export function parseSpotifyUrl(raw: string): ParsedSpotifyLink | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (!url.hostname.includes('spotify.com')) return null;
    // Match /track/{id}, /playlist/{id}, /album/{id} (including optional intl-xx prefix)
    const match = url.pathname.match(/\/(track|playlist|album)\/([A-Za-z0-9]+)/);
    if (!match) return null;
    const type = match[1] as 'track' | 'playlist' | 'album';
    const id = match[2];
    return {
      type,
      id,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
      canonicalUrl: `https://open.spotify.com/${type}/${id}`,
    };
  } catch {
    return null;
  }
}

export function SpotifyMiniPlayer({
  locale,
  state,
  onChangeState,
}: SpotifyMiniPlayerProps) {
  const isAr = locale === 'ar';
  const [open, setOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(state.url);
  const [error, setError] = useState('');

  const parsed = useMemo(() => parseSpotifyUrl(state.url), [state.url]);

  const handlePlay = () => {
    const candidate = parseSpotifyUrl(draftUrl || state.url);
    if (!candidate) {
      setError(
        isAr
          ? 'أدخل رابط Spotify صالح (أغنية، قائمة تشغيل، أو ألبوم).'
          : 'Enter a valid Spotify link (track, playlist, or album).'
      );
      return;
    }
    setError('');
    setDraftUrl(candidate.canonicalUrl);
    onChangeState({
      url: candidate.canonicalUrl,
      isExpanded: true,
    });
  };

  const handleMinimize = () => {
    // Unmounting the iframe on isExpanded=false stops playback immediately while keeping the URL intact
    onChangeState({
      url: state.url,
      isExpanded: false,
    });
  };

  const handleReplaceClear = () => {
    setDraftUrl('');
    setError('');
    onChangeState({
      url: '',
      isExpanded: false,
    });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setDraftUrl(state.url);
          setOpen((v) => !v);
        }}
        title={isAr ? 'مشغل Spotify المصغر' : 'Spotify Mini Player'}
        aria-label="Spotify Mini Player"
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
          open || state.isExpanded
            ? 'border-[#1DB954] bg-[#1DB954]/15 text-[#1DB954]'
            : 'studio-border studio-surface hover:border-[#1DB954]'
        }`}
      >
        <Music2 className="h-3.5 w-3.5 text-[#1DB954]" />
        <span className="hidden lg:inline">Spotify</span>
        {state.url && (
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              state.isExpanded ? 'bg-[#1DB954] animate-pulse' : 'bg-[#C59B43]'
            }`}
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Spotify Mini Player"
          className={`fixed top-16 z-50 ${
            isAr ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
          } ${
            state.isExpanded ? 'w-[min(92vw,380px)]' : 'w-[min(92vw,330px)]'
          } rounded-2xl border studio-border studio-surface shadow-2xl overflow-hidden transition-all duration-200`}
        >
          {/* Sticky Header */}
          <div className="flex items-center justify-between border-b studio-border bg-[#121614] px-3.5 py-2.5 text-[#FAF7F0]">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1DB954] text-[#0B110D]">
                <Music2 className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-xs font-semibold leading-tight">
                  Spotify Study Player
                </div>
                <div className="text-[10px] text-[#B7B2A6]">
                  {parsed
                    ? `${parsed.type.toUpperCase()} • ${isAr ? 'جاهز' : 'Ready'}`
                    : isAr
                      ? 'الصق رابط Spotify عادي'
                      : 'Paste an ordinary Spotify link'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {state.isExpanded && (
                <button
                  type="button"
                  onClick={handleMinimize}
                  title={isAr ? 'تصغير وإيقاف التشغيل' : 'Minimize & Stop Playback'}
                  className="rounded-lg p-1.5 text-[#FAF7F0]/80 hover:bg-white/10 hover:text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={isAr ? 'إغلاق' : 'Close'}
                className="rounded-lg p-1.5 text-[#FAF7F0]/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-3.5 space-y-3">
            {!state.isExpanded ? (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={draftUrl}
                    onChange={(e) => {
                      setDraftUrl(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="https://open.spotify.com/track/... or /playlist/..."
                    className="flex-1 rounded-xl border studio-border bg-transparent px-3 py-2 text-xs focus:border-[#1DB954] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePlay}
                    title={isAr ? 'تشغيل' : 'Play'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-[#0B110D] shadow-md transition-transform hover:scale-105"
                  >
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </button>
                </div>

                {error && (
                  <p className="text-[11px] text-[#B84A39]">{error}</p>
                )}

                {state.url && (
                  <div className="flex items-center justify-between rounded-xl border studio-border px-2.5 py-2 text-[11px]">
                    <span className="truncate studio-text-muted max-w-[190px]">
                      {state.url}
                    </span>
                    <button
                      type="button"
                      onClick={handleReplaceClear}
                      className="inline-flex items-center gap-1 font-medium text-[#B84A39] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{isAr ? 'تغيير' : 'Replace'}</span>
                    </button>
                  </div>
                )}

                <div className="rounded-xl border border-[#C59B43]/30 bg-[#C59B43]/8 p-2.5 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#C59B43]">
                    <Crown className="h-3.5 w-3.5" />
                    <span>
                      {isAr
                        ? 'إعدادات CHESSIUM Premium (قريباً)'
                        : 'CHESSIUM Premium Audio Presets (Coming Soon)'}
                    </span>
                  </div>
                  <p className="studio-text-muted leading-relaxed">
                    {isAr
                      ? 'يدعم مشغل Spotify المدمج الأغاني وقوائم التشغيل والألبومات. التحكم في مستوى الصوت يتم عبر جهازك أو تطبيق Spotify.'
                      : 'Official Spotify Embed supports tracks, playlists, and albums. Volume is controlled by your device or Spotify session (separate from CHESSIUM Premium).'}
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                {parsed ? (
                  <iframe
                    title="Spotify Official Player"
                    src={parsed.embedUrl}
                    width="100%"
                    height={parsed.type === 'track' ? 152 : 352}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="rounded-xl border-0"
                  />
                ) : null}

                <div className="flex items-center justify-between text-[11px] studio-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="h-3 w-3" />
                    <span>
                      {isAr
                        ? 'استخدم أزرار Spotify للتحكم'
                        : 'Use Spotify controls & device volume'}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    {parsed && (
                      <a
                        href={parsed.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1DB954] hover:underline"
                      >
                        <span>{isAr ? 'فتح في Spotify' : 'Open'}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleReplaceClear}
                      className="text-[#B84A39] hover:underline"
                    >
                      {isAr ? 'تبديل الرابط' : 'Replace Link'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
