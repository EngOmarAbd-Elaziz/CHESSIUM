'use client';

import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Lock,
  Sparkles,
} from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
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
  const [activeTab, setActiveTab] = useState<'courses' | 'books'>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id ?? ''
  );
  const [activeLesson, setActiveLesson] = useState<InteractiveLesson | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [boardFen, setBoardFen] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [bookCategory, setBookCategory] = useState<string>('all');

  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0] ?? null;

  const totalLessons = useMemo(
    () =>
      courses.reduce(
        (sum, c) =>
          sum + c.levels.reduce((ls, lvl) => ls + lvl.lessons.length, 0),
        0
      ),
    [courses]
  );

  const openLesson = (lesson: InteractiveLesson) => {
    setActiveLesson(lesson);
    setStepIdx(0);
    setSelectedSquare(null);
    setFeedback(null);
    setBoardFen(lesson.steps[0]?.fen ?? new Chess().fen());
  };

  const currentStep = activeLesson?.steps[stepIdx] ?? null;

  const goToStep = (nextIdx: number) => {
    if (!activeLesson) return;
    const clamped = Math.max(0, Math.min(activeLesson.steps.length - 1, nextIdx));
    setStepIdx(clamped);
    setSelectedSquare(null);
    setFeedback(null);
    setBoardFen(activeLesson.steps[clamped]?.fen ?? new Chess().fen());
  };

  const handleBoardSquareClick = (sq: string) => {
    if (!activeLesson || !currentStep) return;
    const req = currentStep.requiredMove;
    if (!req) return;

    if (!selectedSquare) {
      setSelectedSquare(sq);
      setFeedback(null);
      return;
    }

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare === req.from && sq === req.to) {
      const c = new Chess();
      try {
        c.load(boardFen || currentStep.fen);
        c.move({ from: req.from as Square, to: req.to as Square, promotion: 'q' });
        setBoardFen(c.fen());
      } catch {
        // fallback if custom instructional FEN
      }
      setSelectedSquare(null);
      setFeedback({
        ok: true,
        text: isAr
          ? 'أحسنت! نقلة صحيحة تماماً.'
          : 'Excellent! That is the exact winning move.',
      });

      if (stepIdx >= activeLesson.steps.length - 1) {
        onCompleteLesson(activeLesson.id);
      } else {
        setTimeout(() => {
          goToStep(stepIdx + 1);
        }, 700);
      }
    } else {
      setSelectedSquare(null);
      setFeedback({
        ok: false,
        text:
          req.hint ||
          (isAr ? 'حاول مرة أخرى! راجع تلميح المدرب.' : 'Try again! Check the coach hint.'),
      });
    }
  };

  const stepAnnotations: BoardAnnotation[] = useMemo(() => {
    const list: BoardAnnotation[] = [];
    if (selectedSquare) {
      list.push({ square: selectedSquare, type: 'highlight', color: '#C59B43' });
    }
    for (const h of currentStep?.highlightSquares ?? []) {
      list.push({ square: h, type: 'highlight', color: '#355E4B' });
    }
    return list;
  }, [currentStep, selectedSquare]);

  const visibleFamousBooks = useMemo(() => {
    return famousBooks
      .filter((b) => b.visible)
      .filter((b) => (bookCategory === 'all' ? true : b.category === bookCategory))
      .sort((a, b) => a.order - b.order);
  }, [famousBooks, bookCategory]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#355E4B]/15 px-3 py-1 text-[11px] font-semibold text-[#355E4B]">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>{isAr ? 'أكاديمية CHESSIUM التفاعلية' : 'Interactive Chess Academy'}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'التعلّم التفاعلي وكتب الشطرنج' : 'Chess Learning & Classic Books'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted max-w-2xl">
            {isAr
              ? 'تعلّم خطوة بخطوة مع مدرب تفاعلي ورقعة شطرنج حية، واستكشف مكتبة أشهر كتب الشطرنج.'
              : 'Learn step-by-step with an interactive instructor, guided board exercises, and a curated collection of famous chess books.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl border studio-border studio-surface px-4 py-2 text-xs">
            <span className="font-serif text-base font-bold text-[#355E4B]">
              {completedLessonIds.length}/{totalLessons}
            </span>{' '}
            <span className="studio-text-muted">
              {isAr ? 'دروس مكتملة' : 'lessons completed'}
            </span>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'courses'
              ? 'bg-[#1C221E] text-[#FAF7F0]'
              : 'border studio-border studio-surface hover:border-[#C59B43]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF61]" />
          <span>{isAr ? 'الدورات والمستويات التفاعلية' : 'Interactive Courses & Levels'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('books')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'books'
              ? 'bg-[#1C221E] text-[#FAF7F0]'
              : 'border studio-border studio-surface hover:border-[#C59B43]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-[#C59B43]" />
          <span>
            {isAr ? 'أشهر كتب الشطرنج' : 'Famous Chess Books'} ({visibleFamousBooks.length})
          </span>
        </button>
      </div>

      {activeTab === 'courses' ? (
        activeLesson && currentStep ? (
          /* Interactive Lesson Player */
          <section className="rounded-2xl border studio-border studio-surface p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b studio-border pb-4">
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
              >
                <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                <span>{isAr ? 'العودة للدورات' : 'All Courses'}</span>
              </button>
              <div className="text-center">
                <h2 className="font-serif text-lg font-semibold">
                  {isAr && activeLesson.titleAr
                    ? activeLesson.titleAr
                    : activeLesson.title}
                </h2>
                <div className="text-[11px] studio-text-muted">
                  {isAr ? 'الخطوة' : 'Step'} {stepIdx + 1} / {activeLesson.steps.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCompleteLesson(activeLesson.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  completedLessonIds.includes(activeLesson.id)
                    ? 'bg-[#355E4B]/15 text-[#355E4B]'
                    : 'bg-[#355E4B] text-white'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {completedLessonIds.includes(activeLesson.id)
                    ? isAr
                      ? 'مكتمل'
                      : 'Completed'
                    : isAr
                      ? 'تحديد كمكتمل'
                      : 'Mark Complete'}
                </span>
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-[400px_1fr] items-start">
              <div className="flex justify-center">
                <div className="w-[360px] max-w-full">
                  <ChessboardView
                    fen={boardFen || currentStep.fen}
                    boardTheme="sage"
                    pieceSet="classic"
                    showCoordinates
                    arrows={currentStep.arrow ? [currentStep.arrow] : []}
                    annotations={stepAnnotations}
                    interactive={Boolean(currentStep.requiredMove)}
                    onSquareClick={handleBoardSquareClick}
                  />
                </div>
              </div>

              <div className="space-y-4">
                {/* Teaching Character + Speech Bubble */}
                <div className="flex items-start gap-4">
                  <CoachCharacterSvg active={Boolean(currentStep.requiredMove)} />
                  <div className="relative flex-1 rounded-2xl border border-[#C59B43]/50 studio-surface-muted p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#C59B43]">
                      {currentStep.speakerName}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed">
                      {isAr && currentStep.dialogueAr
                        ? currentStep.dialogueAr
                        : currentStep.dialogue}
                    </p>
                  </div>
                </div>

                {currentStep.requiredMove && (
                  <div className="rounded-xl border border-[#355E4B]/30 bg-[#355E4B]/8 p-3 text-xs">
                    <span className="font-semibold text-[#355E4B]">
                      {isAr ? 'مهمة تفاعلية:' : 'Interactive Exercise:'}
                    </span>{' '}
                    {isAr
                      ? 'انقر على القطعة ثم المربع المستهدف على الرقعة لتنفيذ النقلة.'
                      : 'Click the piece square and then the target square on the board to play the move.'}
                  </div>
                )}

                {feedback && (
                  <div
                    className={`rounded-xl border p-3 text-xs font-medium ${
                      feedback.ok
                        ? 'border-[#355E4B]/40 bg-[#355E4B]/15 text-[#355E4B]'
                        : 'border-[#B84A39]/40 bg-[#B84A39]/12 text-[#B84A39]'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Step Navigation */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={stepIdx <= 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    className="inline-flex items-center gap-1 rounded-xl border studio-border px-4 py-2 text-xs font-medium disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{isAr ? 'السابق' : 'Previous'}</span>
                  </button>
                  {stepIdx < activeLesson.steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToStep(stepIdx + 1)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0]"
                    >
                      <span>{isAr ? 'الخطوة التالية' : 'Next Step'}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#D4AF61]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteLesson(activeLesson.id);
                        setActiveLesson(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إنهاء الدرس' : 'Finish Lesson'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* Courses & Levels Browser */
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <aside className="space-y-2.5">
              {courses.map((course) => {
                const active = course.id === selectedCourse?.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`w-full rounded-2xl border p-4 text-start transition-all ${
                      active
                        ? 'border-[#C59B43] bg-[#C59B43]/12 shadow-xs'
                        : 'studio-border studio-surface hover:border-[#C59B43]'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#C59B43]">
                      {course.difficulty}
                    </div>
                    <div className="mt-1 font-serif text-base font-semibold">
                      {isAr && course.titleAr ? course.titleAr : course.title}
                    </div>
                    <p className="mt-1 text-xs studio-text-muted line-clamp-2">
                      {isAr && course.descriptionAr
                        ? course.descriptionAr
                        : course.description}
                    </p>
                  </button>
                );
              })}
            </aside>

            <div className="space-y-5">
              {selectedCourse?.levels.map((level) => (
                <section
                  key={level.id}
                  className="rounded-2xl border studio-border studio-surface p-5 space-y-4"
                >
                  <div>
                    <h2 className="font-serif text-xl font-semibold">
                      {isAr && level.titleAr ? level.titleAr : level.title}
                    </h2>
                    <p className="text-xs studio-text-muted">{level.description}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {level.lessons.map((lesson) => {
                      const done = completedLessonIds.includes(lesson.id);
                      return (
                        <article
                          key={lesson.id}
                          className="flex flex-col justify-between rounded-xl studio-surface-muted border studio-border p-4 space-y-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono uppercase text-[#C59B43]">
                                {lesson.steps.length} {isAr ? 'خطوات' : 'steps'}
                              </span>
                              {done && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#355E4B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#355E4B]">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>{isAr ? 'مكتمل' : 'Done'}</span>
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1.5 font-serif text-base font-semibold">
                              {isAr && lesson.titleAr
                                ? lesson.titleAr
                                : lesson.title}
                            </h3>
                            <p className="mt-1 text-xs studio-text-muted">
                              {isAr && lesson.summaryAr
                                ? lesson.summaryAr
                                : lesson.summary}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openLesson(lesson)}
                            className="w-full rounded-xl bg-[#1C221E] py-2 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
                          >
                            {done
                              ? isAr
                                ? 'مراجعة الدرس'
                                : 'Review Lesson'
                              : isAr
                                ? 'ابدأ الدرس التفاعلي'
                                : 'Start Interactive Lesson'}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )
      ) : (
        /* Famous Chess Books Collection */
        <section className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {['all', 'strategy', 'endgame', 'openings', 'tactics', 'history', 'biography'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBookCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize ${
                    bookCategory === cat
                      ? 'bg-[#1C221E] text-[#FAF7F0]'
                      : 'border studio-border studio-surface hover:border-[#C59B43]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFamousBooks.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-5 space-y-4"
              >
                <div className="space-y-2.5">
                  <div
                    className="flex h-28 flex-col justify-between rounded-xl p-3.5"
                    style={{
                      backgroundColor: book.coverColor,
                      color: book.coverAccent,
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider opacity-85">
                      <span>{book.category}</span>
                      <span>{book.publicationYear}</span>
                    </div>
                    <div className="font-serif text-base font-bold leading-snug">
                      {book.title}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold">{book.author}</span>
                    {book.copyrightStatus === 'public-domain' ? (
                      <span className="rounded-full bg-[#355E4B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#355E4B]">
                        {isAr ? 'ملكية عامة' : 'Public Domain'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C59B43]/15 px-2 py-0.5 text-[10px] font-semibold text-[#C59B43]">
                        <Lock className="h-2.5 w-2.5" />
                        <span>{isAr ? 'محمي بحقوق النشر' : 'Copyrighted'}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs studio-text-muted leading-relaxed">
                    {book.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t studio-border pt-3 text-[11px]">
                  <span className="studio-text-muted truncate max-w-[170px]">
                    {book.sourceLabel}
                  </span>
                  <a
                    href={book.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#355E4B] hover:underline"
                  >
                    <span>
                      {book.copyrightStatus === 'public-domain'
                        ? isAr
                          ? 'قراءة مفتوحة'
                          : 'Read Edition'
                        : isAr
                          ? 'المرجع الرسمي'
                          : 'Official Link'}
                    </span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
