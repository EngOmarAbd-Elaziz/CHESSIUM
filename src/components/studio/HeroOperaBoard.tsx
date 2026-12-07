'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Chess } from 'chess.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { StudioSection } from '@/components/studio/StudioHeader';
import {
  computeHeroBoardTiltTarget,
  HERO_TILT_REST,
  HeroBoardTiltState,
  stepHeroTiltLerp,
} from '@/lib/tiltMath';
import { BoardAnnotation, BoardArrow, Locale } from '@/types/studio';

interface OperaStep {
  ply: number;
  label: string;
  fen: string;
  from?: string;
  to?: string;
  isMate?: boolean;
}

const OPERA_GAME_SAN = [
  'e4', 'e5',
  'Nf3', 'd6',
  'd4', 'Bg4',
  'dxe5', 'Bxf3',
  'Qxf3', 'dxe5',
  'Bc4', 'Nf6',
  'Qb3', 'Qe7',
  'Nc3', 'c6',
  'Bg5', 'b5',
  'Nxb5', 'cxb5',
  'Bxb5+', 'Nbd7',
  'O-O-O', 'Rd8',
  'Rxd7', 'Rxd7',
  'Rd1', 'Qe6',
  'Bxd7+', 'Nxd7',
  'Qb8+', 'Nxb8',
  'Rd8#',
];

function buildOperaSteps(): OperaStep[] {
  const chess = new Chess();
  const steps: OperaStep[] = [
    {
      ply: 0,
      label: 'Start',
      fen: chess.fen(),
    },
  ];

  for (let i = 0; i < OPERA_GAME_SAN.length; i++) {
    const move = chess.move(OPERA_GAME_SAN[i]);
    if (!move) break;
    const moveNum = Math.floor(i / 2) + 1;
    const prefix = i % 2 === 0 ? `${moveNum}.` : `${moveNum}...`;
    steps.push({
      ply: i + 1,
      label: `${prefix}${move.san}`,
      fen: chess.fen(),
      from: move.from,
      to: move.to,
      isMate: chess.isCheckmate(),
    });
  }
  return steps;
}

const OPERA_STEPS = buildOperaSteps();
const MATE_ARROWS: BoardArrow[] = [{ from: 'd8', to: 'e8', color: '#C59B43' }];
const EMPTY_ARROWS: BoardArrow[] = [];
const MATE_ANNOTATIONS: BoardAnnotation[] = [{ square: 'e8', type: 'highlight', color: '#B84A39' }];
const EMPTY_ANNOTATIONS: BoardAnnotation[] = [];

interface HeroOperaBoardProps {
  locale: Locale;
  onNavigate: (section: StudioSection) => void;
}

export function HeroOperaBoard({ locale, onNavigate }: HeroOperaBoardProps) {
  const isAr = locale === 'ar';
  const steps = OPERA_STEPS;
  const [plyIndex, setPlyIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [boardVisible, setBoardVisible] = useState(false);
  const reducedMotion = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener('change', onStoreChange);
      return () => mq.removeEventListener('change', onStoreChange);
    },
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  );
  const cycleDoneRef = useRef(false);
  const outerRef = useRef<HTMLDivElement>(null);
  const tiltCardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const tiltCurrentRef = useRef<HeroBoardTiltState>({ ...HERO_TILT_REST });
  const tiltTargetRef = useRef<HeroBoardTiltState>({ ...HERO_TILT_REST });
  const rafRef = useRef<number | null>(null);

  const finePointer = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};
      const mq = window.matchMedia('(pointer: fine)');
      mq.addEventListener('change', onStoreChange);
      return () => mq.removeEventListener('change', onStoreChange);
    },
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      window.matchMedia('(hover: hover)').matches,
    () => false
  );

  const touchInput = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};
      const hoverQuery = window.matchMedia('(hover: none)');
      const pointerQuery = window.matchMedia('(pointer: coarse)');
      hoverQuery.addEventListener('change', onStoreChange);
      pointerQuery.addEventListener('change', onStoreChange);
      return () => {
        hoverQuery.removeEventListener('change', onStoreChange);
        pointerQuery.removeEventListener('change', onStoreChange);
      };
    },
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: none)').matches &&
      window.matchMedia('(pointer: coarse)').matches,
    () => false
  );

  useEffect(() => {
    const element = outerRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setBoardVisible(entry.isIntersecting && entry.intersectionRatio >= 0.15),
      { threshold: [0, 0.15] }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const startTiltLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    const tick = () => {
      const { next, settled } = stepHeroTiltLerp(
        tiltCurrentRef.current,
        tiltTargetRef.current,
        0.14
      );
      tiltCurrentRef.current = next;

      if (tiltCardRef.current) {
        tiltCardRef.current.style.transform = `perspective(960px) rotateX(${next.rx.toFixed(2)}deg) rotateY(${next.ry.toFixed(2)}deg) translate3d(${next.tx.toFixed(2)}px, ${next.ty.toFixed(2)}px, 0)`;
      }
      if (sheenRef.current) {
        const active = Math.abs(next.rx) > 0.05 || Math.abs(next.ry) > 0.05;
        sheenRef.current.style.opacity = active ? '1' : '0';
        sheenRef.current.style.background = `radial-gradient(320px circle at ${next.gx.toFixed(1)}% ${next.gy.toFixed(1)}%, rgba(212, 175, 97, 0.16), transparent 65%)`;
      }

      if (settled) {
        rafRef.current = null;
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !finePointer || e.pointerType === 'touch' || !outerRef.current) {
      return;
    }
    const rect = outerRef.current.getBoundingClientRect();
    tiltTargetRef.current = computeHeroBoardTiltTarget(e.clientX, e.clientY, rect, 7, 6);
    startTiltLoop();
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setPlaying(false);
    if (!reducedMotion && finePointer) {
      tiltTargetRef.current = { ...HERO_TILT_REST };
      startTiltLoop();
    }
  };

  useEffect(() => {
    if (!playing || touchInput) return;
    const interval = window.setInterval(() => {
      setPlyIndex((prev) => {
        if (prev >= steps.length - 1) {
          cycleDoneRef.current = true;
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, reducedMotion ? 600 : 145);

    return () => window.clearInterval(interval);
  }, [playing, steps.length, reducedMotion, touchInput]);

  useEffect(() => {
    if (!touchInput || !boardVisible || reducedMotion) return;

    let timeout: number;
    const advance = () => {
      if (plyIndex >= steps.length - 1) {
        timeout = window.setTimeout(() => {
          cycleDoneRef.current = false;
          setPlyIndex(0);
        }, 700);
        return;
      }
      timeout = window.setTimeout(() => setPlyIndex((prev) => prev + 1), 145);
    };
    advance();
    return () => window.clearTimeout(timeout);
  }, [touchInput, boardVisible, reducedMotion, plyIndex, steps.length]);

  const handleMouseEnter = () => {
    setHovered(true);
    if (reducedMotion) return;
    if (cycleDoneRef.current || plyIndex >= steps.length - 1) {
      cycleDoneRef.current = false;
      setPlyIndex(0);
    }
    setPlaying(true);
  };

  const handleTouchOrClickToggle = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (plyIndex >= steps.length - 1) {
      cycleDoneRef.current = false;
      setPlyIndex(0);
    }
    setPlaying(true);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPlaying(false);
    cycleDoneRef.current = false;
    setPlyIndex(0);
  };

  const current = steps[plyIndex] ?? steps[0];

  const arrows = current.isMate ? MATE_ARROWS : EMPTY_ARROWS;
  const annotations = current.isMate ? MATE_ANNOTATIONS : EMPTY_ANNOTATIONS;
  const lastMove = useMemo(
    () =>
      current.from && current.to
        ? { from: current.from, to: current.to }
        : null,
    [current.from, current.to]
  );

  return (
    <div
      ref={outerRef}
      onMouseEnter={handleMouseEnter}
      onPointerMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="mx-auto max-w-sm"
    >
      {/* Independent 3D Mouse-Tracking Tilt Layer (never conflicts with match animation) */}
      <div
        ref={tiltCardRef}
        className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 backdrop-blur-sm transition-[border-color,box-shadow,background-color] duration-300 ${
          hovered && !reducedMotion
            ? 'border-[#C59B43]/60 bg-[#122033]/95 shadow-[0_26px_64px_rgba(0,0,0,0.58)]'
            : 'border-white/15 bg-[#122033]/90 shadow-2xl'
        }`}
        style={{ willChange: finePointer && !reducedMotion ? 'transform' : undefined }}
      >
        {/* Dynamic Cursor Lighting / Specular Sheen Layer */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{ opacity: 0 }}
        />
        <div className="mb-3 flex items-center justify-between gap-2 text-[11px] text-[#CBD3DC]">
          <span className="truncate font-semibold uppercase tracking-widest text-[#D4AF61]">
            {isAr ? 'مباراة الأوبرا · مرّر للتشغيل' : 'Opera Game · Hover to Play'}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleTouchOrClickToggle}
              aria-label={playing ? (isAr ? 'إيقاف العرض' : 'Pause demo') : (isAr ? 'تشغيل العرض' : 'Play demo')}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-white/10 text-[#D4AF61] hover:bg-white/20"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            {plyIndex > 0 && (
              <button
                type="button"
                onClick={handleReset}
                aria-label={isAr ? 'إعادة' : 'Reset'}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-white/10 text-[#CBD3DC] hover:bg-white/20"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div onClick={handleTouchOrClickToggle} className="cursor-pointer">
          <ChessboardView
            fen={current.fen}
            orientation="white"
            boardTheme="sage"
            pieceSet="classic"
            showCoordinates
            lastMove={lastMove}
            arrows={arrows}
            annotations={annotations}
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#CBD3DC]">
          <span className="truncate">
            Morphy vs. Allies (1858) · {plyIndex}/{steps.length - 1}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('chess-lab')}
            className="shrink-0 font-semibold text-[#D4AF61] hover:underline"
          >
            {isAr ? 'افتح في المختبر ←' : 'Open in Chess Lab →'}
          </button>
        </div>
      </div>
    </div>
  );
}
