'use client';

import React, { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Locale } from '@/types/studio';

interface KnightIntroOverlayProps {
  locale: Locale;
  onComplete: () => void;
}

export function KnightIntroOverlay({
  locale,
  onComplete,
}: KnightIntroOverlayProps) {
  const isAr = locale === 'ar';
  const audioRef = useRef<HTMLAudioElement>(null);
  const completedRef = useRef(false);
  const [animating, setAnimating] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      onComplete();
    }, 380);
  };

  const handleActivateKnight = () => {
    if (animating || fadingOut) return;
    if (reducedMotion) {
      onComplete();
      return;
    }

    setAnimating(true);

    const el = audioRef.current;
    if (el) {
      el.currentTime = 0;
      void el.play().catch(() => {
        // Fallback timer below still completes the intro if playback is blocked
      });
    }

    // Safety fallback matching the 3088ms audio duration
    window.setTimeout(finishIntro, 3150);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'شاشة الترحيب CHESSIUM' : 'CHESSIUM Knight Introduction'}
      style={{ zIndex: 'var(--z-intro)' }}
      className={`fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-[#08101C] text-[#FAF7F0] px-4 transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <audio
        ref={audioRef}
        src="/assets/audio/knight-neigh.wav"
        preload="auto"
        onEnded={finishIntro}
        className="hidden"
      />

      {/* Subtle architectural chessboard grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #C59B43 1px, transparent 1px), linear-gradient(to bottom, #C59B43 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(circle at 50% 48%, black 20%, transparent 72%)',
        }}
      />

      {/* Ambient royal gold & emerald spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(197, 155, 67, 0.24) 0%, rgba(53, 94, 75, 0.12) 38%, transparent 70%)',
        }}
      />

      {/* Central Interactive CHESSIUM Knight Stage */}
      <div className="relative z-10 flex flex-col items-center text-center space-y-7">
        <div className="relative flex items-center justify-center">
          {/* Concentric circular waves originating from the Knight's circular container */}
          {[0, 1, 2].map((waveIdx) => (
            <span
              key={waveIdx}
              className={`${
                animating ? 'chessium-knight-aura-ring' : 'chessium-knight-idle-wave'
              } pointer-events-none absolute h-56 w-56 sm:h-68 sm:w-68 rounded-full border ${
                waveIdx === 1
                  ? 'border-[#355E4B]/55'
                  : 'border-[#C59B43]/50'
              }`}
              style={{
                animationDelay: `${waveIdx * (animating ? 0.45 : 0.95)}s`,
              }}
              aria-hidden="true"
            />
          ))}

          {/* Outer precision ring */}
          <div
            className={`pointer-events-none absolute h-64 w-64 sm:h-76 sm:w-76 rounded-full border transition-all duration-700 ${
              animating
                ? 'border-[#C59B43]/65 scale-105'
                : 'border-[#C59B43]/20 scale-100'
            }`}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={handleActivateKnight}
            aria-label={
              isAr
                ? 'اضغط على الحصان لبدء استكشاف CHESSIUM'
                : 'Tap the CHESSIUM Knight to begin exploring'
            }
            className={`group relative flex h-56 w-56 sm:h-68 sm:w-68 items-center justify-center rounded-full border-2 bg-gradient-to-b from-[#132238]/95 to-[#0B1422]/95 shadow-[0_0_90px_rgba(197,155,67,0.22)] transition-all duration-500 ${
              animating
                ? 'scale-105 border-[#D4AF61] shadow-[0_0_120px_rgba(212,175,97,0.42)]'
                : 'border-[#C59B43]/40 hover:scale-[1.03] hover:border-[#D4AF61]/80 hover:shadow-[0_0_100px_rgba(197,155,67,0.34)]'
            }`}
          >
            {/* Inner subtle ring */}
            <span
              className="pointer-events-none absolute inset-3 rounded-full border border-[#C59B43]/20"
              aria-hidden="true"
            />

            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 200 220"
              fill="none"
              className="h-40 w-40 sm:h-48 sm:w-48 drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)]"
            >
              <defs>
                <linearGradient
                  id="chessium-intro-gold"
                  x1="30"
                  y1="18"
                  x2="165"
                  y2="200"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#F2DA94" />
                  <stop offset="48%" stopColor="#C89D47" />
                  <stop offset="100%" stopColor="#9A7228" />
                </linearGradient>
              </defs>

              {/* Animated upper Knight body + mane + head */}
              <g className={animating ? 'chessium-knight-rearing' : ''}>
                <path
                  d="M126 16 C100 32 72 54 62 84 C54 108 70 124 94 134 C116 143 136 150 144 162 L116 162 C104 148 78 140 58 126 C40 113 38 90 48 68 C60 44 92 26 126 16 Z"
                  fill="url(#chessium-intro-gold)"
                />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M128 18 L124 38 C134 45 144 56 152 68 L166 78 L151 104 C144 107 134 102 124 96 C113 91 104 96 102 104 C100 113 114 122 134 134 C146 142 154 152 158 162 L146 162 C136 145 112 135 94 125 C76 115 68 100 72 82 C76 62 96 42 128 18 Z M116 58 L131 63 L127 68 L113 62 Z"
                  fill="url(#chessium-intro-gold)"
                />
                <path
                  d="M56 130 C64 142 82 152 104 162 L44 162 C49 152 53 141 56 130 Z"
                  fill="url(#chessium-intro-gold)"
                />
              </g>

              {/* Grounded Pedestal Base */}
              <path
                d="M40 168 L160 168 L166 179 L34 179 Z"
                fill="url(#chessium-intro-gold)"
              />
              <path
                d="M28 186 L172 186 L178 199 L22 199 Z"
                fill="url(#chessium-intro-gold)"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-2.5 max-w-md">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B43]/30 bg-[#C59B43]/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E7C97B]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>CHESSIUM</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#FFFDF8]">
            {animating
              ? isAr
                ? 'مرحباً بك في CHESSIUM…'
                : 'Entering CHESSIUM…'
              : isAr
                ? 'اضغط على الحصان لبدء رحلتك'
                : 'Tap the Knight to Begin'}
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-[#CBD3DC]">
            {isAr
              ? 'استكشف التعلم التفاعلي، تأليف كتب الشطرنج، والتحليل الذكي.'
              : 'Learn, author chess books, and master your game.'}
          </p>
        </div>
      </div>
    </div>
  );
}
