'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { useAuth } from '@/components/auth/AuthProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  BoardAnnotation,
  FamousChessBook,
  InteractiveCourse,
  InteractiveLesson,
  Locale,
} from '@/types/studio';

interface LearningProgressProps {
  locale: Locale;
  courses: InteractiveCourse[];
  famousBooks: FamousChessBook[];
  completedLessonIds: string[];
  onCompleteLesson: (lessonId: string) => void;
}

const STARS_STORAGE_KEY = 'chessium_learning_stars_v1';

const CATEGORY_THEMES: Record<
  string,
  { accent: string; bg: string; badge: string }
> = {
  course_fundamentals: {
    accent: '#C59B43',
    bg: 'rgba(197, 155, 67, 0.12)',
    badge: 'Foundations',
  },
  course_tactics: {
    accent: '#B84A39',
    bg: 'rgba(184, 74, 57, 0.12)',
    badge: 'Tactics',
  },
  course_openings: {
    accent: '#355E4B',
    bg: 'rgba(53, 94, 75, 0.12)',
    badge: 'Openings',
  },
  course_middlegame: {
    accent: '#4F46E5',
    bg: 'rgba(79, 70, 229, 0.12)',
    badge: 'Middlegame',
  },
  course_endgames: {
    accent: '#0D9488',
    bg: 'rgba(13, 148, 136, 0.12)',
    badge: 'Endgames',
  },
  course_advanced: {
    accent: '#7C3AED',
    bg: 'rgba(124, 58, 237, 0.12)',
    badge: 'Mastery',
  },
};

function playLearningChime(kind: 'success' | 'error' | 'complete', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs =
      kind === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'success'
          ? [523.25, 659.25]
          : [220, 185];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'error' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.06, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.24);
    });
  } catch {
    // AudioContext blocked or unavailable
  }
}

function CoachCharacterSvg({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`h-16 w-16 shrink-0 rounded-2xl border-2 border-[#C59B43] bg-[#1C221E] p-1 transition-transform duration-300 ${
        active ? 'scale-105' : ''
      }`}
      aria-hidden="true"
    >
      <circle cx="40" cy="28" r="14" fill="#E8C6A0" />
      <path d="M26 24 C26 12, 54 12, 54 24 C50 18, 30 18, 26 24 Z" fill="#121614" />
      <circle cx="35" cy="27" r="2" fill="#121614" />
      <circle cx="45" cy="27" r="2" fill="#121614" />
      <path
        d="M35 34 Q40 38 45 34"
        stroke="#121614"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M20 72 C20 50, 60 50, 60 72 Z" fill="#355E4B" />
      <polygon points="40,48 36,56 44,56" fill="#D4AF61" />
    </svg>
  );
}

export function LearningProgress({
  locale,
  courses,
  famousBooks,
  completedLessonIds,
  onCompleteLesson,
}: LearningProgressProps) {
  const isAr = locale === 'ar';
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'courses' | 'books'>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id ?? ''
  );
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Record<string, boolean>>(() => ({
    [courses[0]?.id ?? '']: true,
  }));
  const [activeLesson, setActiveLesson] = useState<InteractiveLesson | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [boardFen, setBoardFen] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [mistakesInLesson, setMistakesInLesson] = useState(0);
  const [hintsInLesson, setHintsInLesson] = useState(0);
  const [lessonCompletedModal, setLessonCompletedModal] = useState<{
    stars: number;
    xp: number;
  } | null>(null);
  const [muted, setMuted] = useState(false);
  const [bookCategory, setBookCategory] = useState<string>('all');

  const [lessonStars, setLessonStars] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(STARS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const hydratedRemoteRef = useRef(false);

  // Sync remote progress from Supabase auth user metadata across devices
  useEffect(() => {
    if (!user || hydratedRemoteRef.current) return;
    hydratedRemoteRef.current = true;
    const remoteCompleted = user.user_metadata?.chessium_completed_lessons;
    if (Array.isArray(remoteCompleted)) {
      remoteCompleted.forEach((id) => {
        if (typeof id === 'string' && !completedLessonIds.includes(id)) {
          onCompleteLesson(id);
        }
      });
    }
    const remoteStars = user.user_metadata?.chessium_learning_stars;
    if (remoteStars && typeof remoteStars === 'object') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLessonStars((prev) => {
        const merged = { ...prev };
        for (const [k, v] of Object.entries(remoteStars as Record<string, number>)) {
          if (typeof v === 'number') {
            merged[k] = Math.max(merged[k] ?? 0, v);
          }
        }
        try {
          window.localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    }
  }, [user, completedLessonIds, onCompleteLesson]);

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => a.order - b.order),
    [courses]
  );

  const selectedCourse =
    sortedCourses.find((c) => c.id === selectedCourseId) ?? sortedCourses[0] ?? null;

  // Flatten all lessons in the selected course for linear stage-map progression
  const courseFlatLessons = useMemo(() => {
    if (!selectedCourse) return [];
    return selectedCourse.levels
      .slice()
      .sort((a, b) => a.order - b.order)
      .flatMap((lvl) =>
        lvl.lessons
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((lesson) => ({ lesson, level: lvl }))
      );
  }, [selectedCourse]);

  const totalLessons = useMemo(
    () =>
      courses.reduce(
        (sum, c) =>
          sum + c.levels.reduce((ls, lvl) => ls + lvl.lessons.length, 0),
        0
      ),
    [courses]
  );

  const totalStars = useMemo(() => {
    return completedLessonIds.reduce(
      (sum, id) => sum + (lessonStars[id] ?? 3),
      0
    );
  }, [completedLessonIds, lessonStars]);

  const totalXp = totalStars * 50;

  const isCourseUnlocked = (courseIdx: number, course: InteractiveCourse): boolean => {
    if (courseIdx === 0) return true;
    // Also unlock if user already completed any lesson in this course
    const hasOwnProgress = course.levels.some((l) =>
      l.lessons.some((les) => completedLessonIds.includes(les.id))
    );
    if (hasOwnProgress) return true;
    const prevCourse = sortedCourses[courseIdx - 1];
    if (!prevCourse) return true;
    // Unlock next category once at least 1 stage in the previous category is completed
    return prevCourse.levels.some((l) =>
      l.lessons.some((les) => completedLessonIds.includes(les.id))
    );
  };

  const persistProgress = (lessonId: string, stars: number) => {
    onCompleteLesson(lessonId);
    const nextStars = {
      ...lessonStars,
      [lessonId]: Math.max(lessonStars[lessonId] ?? 0, stars),
    };
    setLessonStars(nextStars);
    try {
      window.localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(nextStars));
    } catch {
      // ignore
    }
    if (user) {
      const nextCompleted = completedLessonIds.includes(lessonId)
        ? completedLessonIds
        : [...completedLessonIds, lessonId];
      void getSupabaseBrowserClient()
        .auth.updateUser({
          data: {
            chessium_completed_lessons: nextCompleted,
            chessium_learning_stars: nextStars,
          },
        })
        .catch(() => undefined);
    }
  };

  const openLesson = (lesson: InteractiveLesson) => {
    setActiveLesson(lesson);
    setStepIdx(0);
    setSelectedSquare(null);
    setFeedback(null);
    setHintTier(0);
    setMistakesInLesson(0);
    setHintsInLesson(0);
    setLessonCompletedModal(null);
    setBoardFen(lesson.steps[0]?.fen ?? new Chess().fen());
  };

  const currentStep = activeLesson?.steps[stepIdx] ?? null;

  const goToStep = (nextIdx: number) => {
    if (!activeLesson) return;
    const clamped = Math.max(0, Math.min(activeLesson.steps.length - 1, nextIdx));
    setStepIdx(clamped);
    setSelectedSquare(null);
    setFeedback(null);
    setHintTier(0);
    setBoardFen(activeLesson.steps[clamped]?.fen ?? new Chess().fen());
  };

  const completeCurrentLesson = () => {
    if (!activeLesson) return;
    const stars =
      mistakesInLesson === 0 && hintsInLesson === 0
        ? 3
        : mistakesInLesson <= 1 && hintsInLesson <= 1
          ? 2
          : 1;
    persistProgress(activeLesson.id, stars);
    playLearningChime('complete', muted);
    setLessonCompletedModal({ stars, xp: stars * 50 });
  };

  const attemptLessonMove = (fromSq: string, toSq: string) => {
    if (!activeLesson || !currentStep?.requiredMove) return;
    const req = currentStep.requiredMove;

    // Validate legality with chess.js first
    const game = new Chess();
    try {
      game.load(boardFen || currentStep.fen);
    } catch {
      game.load(currentStep.fen);
    }

    let moveResult = null;
    try {
      moveResult = game.move({
        from: fromSq as Square,
        to: toSq as Square,
        promotion: 'q',
      });
    } catch {
      moveResult = null;
    }

    if (!moveResult) {
      setSelectedSquare(null);
      setMistakesInLesson((m) => m + 1);
      playLearningChime('error', muted);
      setFeedback({
        ok: false,
        text: isAr
          ? 'هذه النقلة غير قانونية في هذا الموضع. جرّب نقلة أخرى.'
          : 'That move is not legal in this position. Try another move.',
      });
      return;
    }

    if (fromSq === req.from && toSq === req.to) {
      setBoardFen(game.fen());
      setSelectedSquare(null);
      setHintTier(0);
      playLearningChime('success', muted);
      setFeedback({
        ok: true,
        text: isAr
          ? 'أحسنت! نقلة دقيقة وموفقة.'
          : 'Excellent! That is the exact winning move.',
      });
      if (stepIdx >= activeLesson.steps.length - 1) {
        completeCurrentLesson();
      }
    } else {
      setSelectedSquare(null);
      setMistakesInLesson((m) => m + 1);
      playLearningChime('error', muted);
      setFeedback({
        ok: false,
        text: isAr
          ? 'نقلة قانونية، لكنها ليست الهدف المطلوب في هذا التمرين. استخدم التلميح أو حاول مجدداً.'
          : 'Legal move, but not the strongest tactical idea here. Try again or use a hint.',
      });
    }
  };

  const handleBoardSquareClick = (sq: string) => {
    if (!activeLesson || !currentStep?.requiredMove || lessonCompletedModal) return;

    if (!selectedSquare) {
      const game = new Chess();
      try {
        game.load(boardFen || currentStep.fen);
      } catch {
        return;
      }
      const piece = game.get(sq as Square);
      if (!piece || piece.color !== game.turn()) return;
      setSelectedSquare(sq);
      setFeedback(null);
      return;
    }

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    attemptLessonMove(selectedSquare, sq);
  };

  const handleShowHint = () => {
    setHintsInLesson((h) => h + 1);
    setHintTier((t) => (t === 0 ? 1 : 2));
  };

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !currentStep?.requiredMove) return [];
    const game = new Chess();
    try {
      game.load(boardFen || currentStep.fen);
      return game
        .moves({ square: selectedSquare as Square, verbose: true })
        .map((m) => m.to);
    } catch {
      return [];
    }
  }, [selectedSquare, boardFen, currentStep]);

  const stepAnnotations: BoardAnnotation[] = useMemo(() => {
    const out: BoardAnnotation[] = [];
    if (currentStep?.highlightSquares) {
      currentStep.highlightSquares.forEach((sq) =>
        out.push({ square: sq, type: 'highlight', color: '#C59B43' })
      );
    }
    if (hintTier === 2 && currentStep?.requiredMove) {
      out.push({
        square: currentStep.requiredMove.from,
        type: 'circle',
        color: '#355E4B',
      });
    }
    return out;
  }, [currentStep, hintTier]);

  const stepArrows = useMemo(() => {
    if (hintTier === 2 && currentStep?.requiredMove) {
      return [
        {
          from: currentStep.requiredMove.from,
          to: currentStep.requiredMove.to,
          color: '#C59B43',
        },
      ];
    }
    if (currentStep?.arrow && !currentStep.requiredMove) {
      return [currentStep.arrow];
    }
    return [];
  }, [currentStep, hintTier]);

  // Active Interactive Lesson Player View
  if (activeLesson && currentStep) {
    const isLastStep = stepIdx === activeLesson.steps.length - 1;
    const needsMove = Boolean(currentStep.requiredMove);
    const stepSolved = !needsMove || Boolean(feedback?.ok);
    const activeLessonIdx = courseFlatLessons.findIndex(
      (item) => item.lesson.id === activeLesson.id
    );
    const nextLessonItem =
      activeLessonIdx >= 0 ? courseFlatLessons[activeLessonIdx + 1] : null;

    return (
      <main className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-6 space-y-5 chessium-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border studio-border studio-surface px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
            <span>{isAr ? 'العودة إلى خريطة المراحل' : 'Back to Stage Map'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute sounds') : (isAr ? 'كتم الصوت' : 'Mute sounds')}
              className="rounded-xl border studio-border studio-surface p-2 text-xs studio-text-muted hover:border-[#C59B43]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <span className="rounded-xl border studio-border studio-surface px-3 py-1.5 text-xs font-semibold">
              {isAr
                ? `المرحلة ${stepIdx + 1} من ${activeLesson.steps.length}`
                : `Step ${stepIdx + 1} of ${activeLesson.steps.length}`}
            </span>
          </div>
        </div>

        {/* Step Progress Dots */}
        <div className="flex items-center gap-1.5">
          {activeLesson.steps.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Step ${idx + 1}`}
              className={`h-2 flex-1 rounded-full transition-all ${
                idx === stepIdx
                  ? 'bg-[#C59B43]'
                  : idx < stepIdx
                    ? 'bg-[#355E4B]'
                    : 'bg-black/15'
              }`}
            />
          ))}
        </div>

        {/* Lesson Explanation ABOVE Chessboard (Desktop & Mobile) */}
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-16 lg:pb-0">
          {/* Coach Guide & Controls (Above Board) */}
          <div className="space-y-4">
            <div className="rounded-2xl border studio-border studio-surface p-4 sm:p-5 space-y-4 shadow-sm">
              <div className="flex items-start gap-4">
                <CoachCharacterSvg active={Boolean(feedback?.ok)} />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#C59B43]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C59B43]">
                      {currentStep.speakerName}
                    </span>
                    <span className="text-xs studio-text-muted">
                      {isAr ? activeLesson.titleAr : activeLesson.title}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">
                    {isAr ? currentStep.dialogueAr : currentStep.dialogue}
                  </p>
                </div>
              </div>

              {needsMove && !feedback?.ok && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C59B43]/30 bg-[#C59B43]/10 p-3 text-xs">
                  <span className="font-medium">
                    {isAr
                      ? 'اسحب القطعة أو انقر لاختيارها ثم انقر على مربع الهدف.'
                      : 'Drag a piece or click to select, then click the target square.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleShowHint}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1C221E] px-2.5 py-1 text-[11px] font-semibold text-[#D4AF61]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>
                      {hintTier === 0
                        ? isAr ? 'تلميح' : 'Hint'
                        : isAr ? 'إظهار السهم' : 'Show Arrow'}
                    </span>
                  </button>
                </div>
              )}

              {hintTier >= 1 && currentStep.requiredMove?.hint && !feedback?.ok && (
                <div className="rounded-xl border studio-border studio-surface-muted p-3 text-xs">
                  <strong className="text-[#C59B43]">
                    {isAr ? 'تلميح المدرب:' : 'Coach Hint:'}
                  </strong>{' '}
                  {currentStep.requiredMove.hint}
                </div>
              )}

              {feedback && (
                <div
                  role="status"
                  className={`rounded-xl p-3.5 text-xs font-medium ${
                    feedback.ok
                      ? 'bg-[#355E4B]/15 text-[#355E4B] border border-[#355E4B]/30'
                      : 'bg-[#B84A39]/12 text-[#B84A39] border border-[#B84A39]/30'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t studio-border pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    className="rounded-xl border studio-border px-3.5 py-2 text-xs font-medium disabled:opacity-40"
                  >
                    {isAr ? 'السابق' : 'Previous'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openLesson(activeLesson)}
                    title={isAr ? 'إعادة الدرس' : 'Restart lesson'}
                    className="rounded-xl border studio-border p-2 text-xs studio-text-muted hover:border-[#C59B43]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isLastStep ? (
                  <button
                    type="button"
                    disabled={!stepSolved}
                    onClick={completeCurrentLesson}
                    className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl bg-[#355E4B] px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isAr ? 'إكمال المرحلة' : 'Complete Stage'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!stepSolved}
                    onClick={() => goToStep(stepIdx + 1)}
                    className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl bg-[#C59B43] px-5 py-2 text-xs font-semibold text-[#141815] disabled:opacity-40"
                  >
                    <span>{isAr ? 'الخطوة التالية' : 'Next Step'}</span>
                    <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Sticky Game-Like Step Controls */}
            <div className="lg:hidden fixed inset-x-3 bottom-20 z-30 flex items-center justify-between gap-2 rounded-2xl border studio-border studio-surface px-3 py-2 shadow-xl">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => goToStep(stepIdx - 1)}
                className="rounded-xl border studio-border px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                {isAr ? 'السابق' : 'Prev'}
              </button>
              <span className="text-[11px] font-semibold studio-text-muted">
                {stepIdx + 1} / {activeLesson.steps.length}
              </span>
              {isLastStep ? (
                <button
                  type="button"
                  disabled={!stepSolved}
                  onClick={completeCurrentLesson}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#355E4B] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إكمال' : 'Finish'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!stepSolved}
                  onClick={() => goToStep(stepIdx + 1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#C59B43] px-3.5 py-1.5 text-xs font-semibold text-[#141815] disabled:opacity-40"
                >
                  <span>{isAr ? 'التالي' : 'Next'}</span>
                  <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>

            {/* Stage Completion Reward Card */}
            {lessonCompletedModal && (
              <div className="rounded-2xl border-2 border-[#C59B43] studio-surface p-5 shadow-xl space-y-4 chessium-fade-in">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C59B43]/15 text-[#C59B43]">
                      <Trophy className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-semibold">
                        {isAr ? 'مرحلة مكتملة!' : 'Stage Cleared!'}
                      </h3>
                      <p className="text-xs studio-text-muted">
                        +{lessonCompletedModal.xp} XP
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-5 w-5 ${
                          s <= lessonCompletedModal.stars
                            ? 'fill-[#C59B43] text-[#C59B43]'
                            : 'text-black/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openLesson(activeLesson)}
                    className="rounded-xl border studio-border px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
                  >
                    {isAr ? 'إعادة لتحسين النتيجة' : 'Replay for 3★'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLesson(null)}
                    className="rounded-xl border studio-border px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
                  >
                    {isAr ? 'خريطة المراحل' : 'Stage Map'}
                  </button>
                  {nextLessonItem && (
                    <button
                      type="button"
                      onClick={() => openLesson(nextLessonItem.lesson)}
                      className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <span>{isAr ? 'المرحلة التالية' : 'Next Lesson'}</span>
                      <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Chessboard (Below Explanation on Desktop & Mobile) */}
          <div className="rounded-2xl border studio-border studio-surface p-3 sm:p-5 shadow-sm">
            <div className="mx-auto w-full max-w-[min(92vw,460px)]">
              <ChessboardView
                fen={boardFen}
                orientation="white"
                boardTheme="sage"
                pieceSet="classic"
                showCoordinates
                interactive={needsMove && !lessonCompletedModal}
                selectedSquare={selectedSquare}
                legalTargets={legalTargets}
                annotations={stepAnnotations}
                arrows={stepArrows}
                onSquareClick={handleBoardSquareClick}
                onPieceDrop={attemptLessonMove}
              />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const filteredBooks = famousBooks.filter(
    (b) => b.visible && (bookCategory === 'all' || b.category === bookCategory)
  );

  const selectedCourseTheme =
    CATEGORY_THEMES[selectedCourse?.id ?? 'course_fundamentals'] ??
    CATEGORY_THEMES.course_fundamentals;

  return (
    <main className="mx-auto w-full max-w-7xl px-3 sm:px-6 py-7 space-y-6">
      {/* Header + XP / Stars Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C59B43]/15 px-3 py-1 text-[11px] font-semibold text-[#C59B43]">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>{isAr ? 'رحلة تعلم الشطرنج التفاعلية' : 'Chess Adventure Journey'}</span>
          </div>
          <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
            {isAr ? 'تعلّم الشطرنج خطوة بخطوة' : 'CHESSIUM Learning Map'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-2xl border studio-border studio-surface px-4 py-2 text-xs shadow-2xs">
            <span className="inline-flex items-center gap-1 font-semibold text-[#C59B43]">
              <Star className="h-4 w-4 fill-[#C59B43]" />
              {totalStars}
            </span>
            <span className="h-4 w-px bg-[var(--studio-border)]" />
            <span className="font-mono font-semibold text-[#355E4B]">{totalXp} XP</span>
            <span className="h-4 w-px bg-[var(--studio-border)]" />
            <span className="studio-text-muted">
              {completedLessonIds.length}/{totalLessons}
            </span>
          </div>

          <div className="flex rounded-xl border studio-border studio-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                activeTab === 'courses'
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'studio-text-muted'
              }`}
            >
              {isAr ? 'خريطة التعلم' : 'Adventure Map'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('books')}
              className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                activeTab === 'books'
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'studio-text-muted'
              }`}
            >
              {isAr ? 'أشهر الكتب' : 'Classic Books'}
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'courses' ? (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Expandable/Collapsible Category Worlds with Nested Levels */}
          <div className="lg:col-span-4 space-y-2.5">
            {sortedCourses.map((course, idx) => {
              const unlocked = isCourseUnlocked(idx, course);
              const totalInCourse = course.levels.reduce(
                (s, l) => s + l.lessons.length,
                0
              );
              const doneInCourse = course.levels.reduce(
                (s, l) =>
                  s +
                  l.lessons.filter((les) => completedLessonIds.includes(les.id))
                    .length,
                0
              );
              const theme =
                CATEGORY_THEMES[course.id] ?? CATEGORY_THEMES.course_fundamentals;
              const active = selectedCourse?.id === course.id;
              const isExpanded = Boolean(expandedCategoryIds[course.id]);

              return (
                <div
                  key={course.id}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    active
                      ? 'border-[#C59B43] studio-surface shadow-md'
                      : unlocked
                        ? 'studio-border studio-surface-muted'
                        : 'studio-border studio-surface-muted opacity-65'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!unlocked}
                    aria-expanded={isExpanded}
                    onClick={() => {
                      setSelectedCourseId(course.id);
                      setExpandedCategoryIds((prev) => ({
                        ...prev,
                        [course.id]: !prev[course.id],
                      }));
                    }}
                    className={`w-full p-4 text-start transition-colors ${
                      !unlocked ? 'cursor-not-allowed' : 'hover:bg-black/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                        style={{ backgroundColor: theme.bg, color: theme.accent }}
                      >
                        {idx + 1}. {theme.badge}
                      </span>
                      <div className="flex items-center gap-2">
                        {!unlocked ? (
                          <Lock className="h-3.5 w-3.5 studio-text-muted" />
                        ) : (
                          <span className="font-mono text-[11px] font-semibold">
                            {doneInCourse}/{totalInCourse}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-4 w-4 studio-text-muted transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </div>
                    <div className="mt-2 font-serif text-sm font-semibold">
                      {isAr ? course.titleAr : course.title}
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${
                            totalInCourse > 0
                              ? Math.round((doneInCourse / totalInCourse) * 100)
                              : 0
                          }%`,
                          backgroundColor: theme.accent,
                        }}
                      />
                    </div>
                  </button>

                  {isExpanded && unlocked && (
                    <div className="border-t studio-border bg-black/[0.02] px-3 py-2 space-y-1">
                      {course.levels.map((lvl) =>
                        lvl.lessons.map((les) => {
                          const lesDone = completedLessonIds.includes(les.id);
                          const isLesActive = activeLesson?.id === les.id;
                          return (
                            <button
                              key={les.id}
                              type="button"
                              onClick={() => openLesson(les)}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${
                                isLesActive
                                  ? 'bg-[#C59B43]/15 font-semibold text-[#C59B43]'
                                  : 'hover:bg-black/5'
                              }`}
                            >
                              <span className="truncate text-start">
                                {isAr ? les.titleAr : les.title}
                              </span>
                              {lesDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#355E4B]" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Visual Stage Map */}
          <div className="lg:col-span-8 rounded-3xl border studio-border studio-surface p-5 sm:p-6 space-y-6">
            {selectedCourse && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b studio-border pb-4">
                  <div className="space-y-1">
                    <span
                      className="inline-block rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: selectedCourseTheme.bg,
                        color: selectedCourseTheme.accent,
                      }}
                    >
                      {selectedCourseTheme.badge}
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-semibold">
                      {isAr ? selectedCourse.titleAr : selectedCourse.title}
                    </h2>
                    <p className="text-xs studio-text-muted max-w-2xl">
                      {isAr ? selectedCourse.descriptionAr : selectedCourse.description}
                    </p>
                  </div>
                </div>

                {/* Connected Stage Nodes */}
                <div className="relative space-y-4">
                  {courseFlatLessons.map(({ lesson, level }, idx) => {
                    const done = completedLessonIds.includes(lesson.id);
                    const prevDone =
                      idx === 0 ||
                      completedLessonIds.includes(courseFlatLessons[idx - 1].lesson.id);
                    const unlocked = done || prevDone;
                    const isCurrent = unlocked && !done;
                    const stars = lessonStars[lesson.id] ?? (done ? 3 : 0);

                    return (
                      <div
                        key={lesson.id}
                        className={`relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                          isCurrent
                            ? 'border-[#C59B43] bg-[#C59B43]/8 shadow-sm'
                            : done
                              ? 'border-[#355E4B]/40 studio-surface-muted'
                              : 'studio-border studio-surface-muted opacity-65'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-serif text-base font-bold ${
                              done
                                ? 'bg-[#355E4B] text-white'
                                : isCurrent
                                  ? 'bg-[#C59B43] text-[#141815] ring-4 ring-[#C59B43]/25'
                                  : 'bg-black/10 studio-text-muted'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : !unlocked ? (
                              <Lock className="h-4 w-4" />
                            ) : (
                              idx + 1
                            )}
                          </div>

                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wider studio-text-muted">
                                {isAr ? level.titleAr : level.title}
                              </span>
                              {isCurrent && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#C59B43] px-2 py-0.5 text-[10px] font-bold text-[#141815]">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {isAr ? 'المرحلة الحالية' : 'Next Lesson'}
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif text-base font-semibold">
                              {isAr ? lesson.titleAr : lesson.title}
                            </h3>
                            <p className="text-xs studio-text-muted">
                              {isAr ? lesson.summaryAr : lesson.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          {done && (
                            <div className="flex items-center gap-0.5" title={`${stars}/3 stars`}>
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-4 w-4 ${
                                    s <= stars
                                      ? 'fill-[#C59B43] text-[#C59B43]'
                                      : 'text-black/15'
                                  }`}
                                />
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => openLesson(lesson)}
                            className={`chessium-interactive inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                              isCurrent
                                ? 'bg-[#C59B43] text-[#141815]'
                                : done
                                  ? 'border studio-border studio-surface hover:border-[#C59B43]'
                                  : 'bg-black/10 studio-text-muted cursor-not-allowed'
                            }`}
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>
                              {done
                                ? isAr ? 'إعادة' : 'Replay'
                                : isCurrent
                                  ? isAr ? 'ابدأ' : 'Start'
                                  : isAr ? 'مقفل' : 'Locked'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Classic Famous Chess Books */
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'strategy', 'tactics', 'openings', 'endgames'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBookCategory(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize ${
                  bookCategory === cat
                    ? 'border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]'
                    : 'studio-border studio-surface'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-5 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-full bg-[#355E4B]/15 px-2.5 py-0.5 font-semibold text-[#355E4B] capitalize">
                      {book.category}
                    </span>
                    <span className="studio-text-muted">{book.publicationYear}</span>
                  </div>
                  <h3 className="font-serif text-base font-semibold">{book.title}</h3>
                  <p className="text-xs font-medium text-[#C59B43]">{book.author}</p>
                  <p className="text-xs studio-text-muted leading-relaxed">
                    {book.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t studio-border pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 studio-text-muted">
                    <BookOpen className="h-3.5 w-3.5" />
                    {book.sourceLabel}
                  </span>
                  <a
                    href={book.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#355E4B] hover:underline"
                  >
                    <span>{isAr ? 'فتح' : 'Read'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
