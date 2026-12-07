'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Brain,
  Crown,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Library,
  Sparkles,
  Swords,
} from 'lucide-react';
import { HeroOperaBoard } from '@/components/studio/HeroOperaBoard';
import { InteractiveChessBackground } from '@/components/studio/InteractiveChessBackground';
import { RevealOnScroll } from '@/components/ui/RevealOnScroll';
import { TiltCard } from '@/components/ui/TiltCard';
import { StudioSection } from '@/components/studio/StudioHeader';
import { Locale } from '@/types/studio';

interface HomepageProps {
  locale: Locale;
  onNavigate: (section: StudioSection) => void;
  onOpenExampleBook: () => void;
  onCreateBook: () => void;
  onReplayIntro?: () => void;
}

export function Homepage({
  locale,
  onNavigate,
  onOpenExampleBook,
  onCreateBook,
  onReplayIntro,
}: HomepageProps) {
  const isAr = locale === 'ar';
  const [heroVideoError, setHeroVideoError] = useState(false);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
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

  useEffect(() => {
    if (reducedMotion || heroVideoError) return;
    const heroEl = heroSectionRef.current;
    const videoEl = heroVideoRef.current;
    if (!heroEl || !videoEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          void videoEl.play().catch(() => undefined);
        } else {
          videoEl.pause();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(heroEl);
    return () => observer.disconnect();
  }, [heroVideoError, reducedMotion]);

  const capabilities = [
    {
      icon: <GraduationCap className="h-5 w-5 text-[#C59B43]" />,
      title: isAr ? 'التعلم المنظم للشطرنج' : 'Structured Chess Learning',
      desc: isAr
        ? 'مسارات تعليمية مقسمة إلى دورات وفصول ودروس مع تتبع التقدم.'
        : 'Organized courses, chapters, and lessons with progress tracking.',
      section: 'learning' as StudioSection,
    },
    {
      icon: <BookOpen className="h-5 w-5 text-[#355E4B]" />,
      title: isAr ? 'كتاب الشطرنج الشخصي' : 'Personal Chess Book',
      desc: isAr
        ? 'محرر كتب احترافي مع نصوص وجداول ورقع تفاعلية وتصدير PDF.'
        : 'Editorial book studio with rich text, tables, live boards, and PDF export.',
      section: 'library' as StudioSection,
    },
    {
      icon: <Crown className="h-5 w-5 text-[#C59B43]" />,
      title: isAr ? 'رقعة الشطرنج التفاعلية' : 'Interactive Chessboard',
      desc: isAr
        ? 'تحريك قانوني للقطع، أسهم وتظليل باختصارات الماوس، واستيراد FEN/PGN.'
        : 'Legal moves via chess.js, mouse/keyboard annotations, and FEN/PGN.',
      section: 'chess-lab' as StudioSection,
    },
    {
      icon: <Sparkles className="h-5 w-5 text-[#355E4B]" />,
      title: isAr ? 'مختبر الشطرنج' : 'Chess Lab',
      desc: isAr
        ? 'مكتبة افتتاحيات ووسط لعب ونهايات ووضعيات محفوظة جاهزة للإدراج.'
        : 'Openings, middlegames, endgames, and saved diagrams ready for books.',
      section: 'chess-lab' as StudioSection,
    },
    {
      icon: <Library className="h-5 w-5 text-[#C59B43]" />,
      title: isAr ? 'مكتبة المصادر' : 'Chess Resources Library',
      desc: isAr
        ? 'كتب ومقالات وفيديوهات ومواد دراسية منظمة في مجموعات.'
        : 'Curated chess books, videos, articles, and PGN study collections.',
      section: 'resources' as StudioSection,
    },
    {
      icon: <Bot className="h-5 w-5 text-[#355E4B]" />,
      title: isAr ? 'اللعب ضد البوتات' : 'Play Against Chess Bots',
      desc: isAr
        ? '7 بوتات بتقييمات من 400 إلى 2400 مع مؤقتات وتحديث فوري لتقييمك.'
        : '7 Elo-calibrated bots (400–2400) with time controls and Elo tracking.',
      section: 'play-bots' as StudioSection,
    },
    {
      icon: <Brain className="h-5 w-5 text-[#C59B43]" />,
      title: isAr ? 'الذكاء الاصطناعي الشخصي' : 'Personal Chess AI',
      desc: isAr
        ? 'مساعد ذكي منفصل للمحادثة والتدريب والتحليل والبحث في مصادرك.'
        : 'Dedicated AI workspace for Chat, Play, Coach, Analyst, and Research.',
      section: 'personal-ai' as StudioSection,
    },
    {
      icon: <Award className="h-5 w-5 text-[#355E4B]" />,
      title: isAr ? 'تحليل المباريات والتدريب' : 'Game Analysis & Training',
      desc: isAr
        ? 'مراجعة دقيقة لكل نقلة مع نسب الدقة ومؤشر الأفضلية.'
        : 'Move-by-move accuracy review, evaluation chart, and opening training.',
      section: 'play-bots' as StudioSection,
    },
    {
      icon: <Layers className="h-5 w-5 text-[#C59B43]" />,
      title: isAr ? 'تتبع التقدم والتخصيص' : 'Learning Progress & Themes',
      desc: isAr
        ? 'مظاهر مخصصة، دعم كامل للعربية RTL، وملف شخصي متكامل.'
        : 'Custom theme presets, full Arabic RTL/English LTR, and personal profile.',
      section: 'profile' as StudioSection,
    },
  ];

  return (
    <div className="relative w-full select-none overflow-x-hidden">
      <InteractiveChessBackground />
      {/* A. HERO SECTION */}
      <section
        ref={heroSectionRef}
        className="relative z-10 overflow-hidden bg-[#0B1626] text-[#FAF7F0] border-b border-[#1E2E44]"
      >
        {!reducedMotion && !heroVideoError && (
          <video
            ref={heroVideoRef}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/assets/brand/chessium/chessium-hero-artwork.png"
            onError={() => setHeroVideoError(true)}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
          >
            <source src="/assets/brand/chessium/chessium-hero-loop.mp4" type="video/mp4" />
          </video>
        )}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, #C59B43 0%, transparent 45%), radial-gradient(circle at 15% 85%, #355E4B 0%, transparent 45%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1626]/45 via-transparent to-[#0B1626]/75"
        />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 py-14 sm:py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brand/chessium/primary/chessium-primary-horizontal.svg"
              alt="CHESSIUM — Learn, Improve, Excel"
              className="h-14 sm:h-18 w-auto"
            />

            <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-[1.15] tracking-tight text-[#FFFDF8]">
              {isAr
                ? 'منصتك الشاملة لتعلّم الشطرنج وصناعة المعرفة.'
                : 'Your Complete Chess Learning & Knowledge Hub.'}
            </h1>

            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#CBD3DC]">
              {isAr
                ? 'تجمع CHESSIUM بين التعليم المنهجي، وتأليف كتب الشطرنج، والرقعة التفاعلية، وتحليل المباريات، ومكتبة المصادر، والذكاء الاصطناعي الشخصي في بيئة واحدة متكاملة.'
                : 'CHESSIUM brings structured chess education, personal chess books, interactive boards, game analysis, curated resources, Elo bots, and Personal Chess AI together in one focused platform.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C59B43] px-6 py-3 text-sm font-semibold text-[#0B1626] shadow-md transition-colors hover:bg-[#D6AE5A]"
              >
                <span>{isAr ? 'استكشف CHESSIUM' : 'Explore CHESSIUM'}</span>
                <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/8 px-5 py-3 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-white/15"
              >
                <GraduationCap className="h-4 w-4 text-[#D4AF61]" />
                <span>
                  {isAr ? 'استكشف ميزات التعلم' : 'Explore Learning Features'}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Chessboard Hero Visual */}
          <div className="lg:col-span-5">
            <HeroOperaBoard locale={locale} onNavigate={onNavigate} />
          </div>
        </div>
      </section>

      {/* B. ABOUT CHESSIUM — 9 CAPABILITIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#C59B43]">
            {isAr ? 'عن المنصة' : 'About CHESSIUM'}
          </div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight">
            {isAr
              ? 'بيئة متكاملة لدراسة الشطرنج وتطوير مستواك'
              : 'An Integrated Ecosystem for Chess Mastery'}
          </h2>
          <p className="text-sm studio-text-muted">
            {isAr
              ? 'صُممت CHESSIUM لتجمع أدوات الدراسة والتحليل والتأليف واللعب في مكان واحد مترابط.'
              : 'Every module in CHESSIUM connects seamlessly—from analyzing an opening in Chess Lab to publishing it in your personal chess book.'}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((cap, idx) => (
            <RevealOnScroll key={idx} delayMs={(idx % 3) * 70}>
              <TiltCard className="h-full rounded-2xl border studio-border studio-surface shadow-2xs hover:border-[#C59B43]">
                <button
                  type="button"
                  onClick={() => onNavigate(cap.section)}
                  className="group flex h-full w-full flex-col items-start rounded-2xl p-6 text-start focus-visible:outline-none"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl studio-surface-muted border studio-border">
                    {cap.icon}
                  </div>
                  <h3 className="mt-4 font-serif text-lg font-semibold group-hover:text-[#355E4B]">
                    {cap.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed studio-text-muted">
                    {cap.desc}
                  </p>
                </button>
              </TiltCard>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* C. PLATFORM SHOWCASE & D. WHY CHESSIUM */}
      <section className="border-y studio-border studio-surface-muted py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#355E4B]">
              {isAr ? 'لماذا CHESSIUM؟' : 'Why CHESSIUM?'}
            </div>
            <h2 className="font-serif text-3xl font-semibold tracking-tight">
              {isAr
                ? 'أكثر من مجرد موقع للعب الشطرنج'
                : 'Built for Serious Study, Not Just Casual Games'}
            </h2>
            <ul className="space-y-3 text-sm studio-text-muted">
              <li className="flex items-start gap-2.5">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#C59B43]" />
                <span>
                  {isAr
                    ? 'دفتر وكتاب شطرنج شخصي بمقاس A4 حقيقي قابل للطباعة والتصدير إلى PDF.'
                    : 'Author structured A4 chess books with live diagrams, tables, and print-ready PDF export.'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Swords className="mt-0.5 h-4 w-4 shrink-0 text-[#355E4B]" />
                <span>
                  {isAr
                    ? '7 بوتات بتقييمات متدرجة مع ساعة مباراة وتحليل شامل بعد كل مواجهة.'
                    : 'Play against 7 Elo-calibrated bots with real clocks and post-game move accuracy review.'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Brain className="mt-0.5 h-4 w-4 shrink-0 text-[#C59B43]" />
                <span>
                  {isAr
                    ? 'نظام ذكاء اصطناعي شخصي منفصل يدعم الدردشة والتدريب والتحليل والبحث.'
                    : 'Dedicated Personal Chess AI workspace separating LLM explanations from chess calculation.'}
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onCreateBook}
                className="rounded-xl bg-[#1C221E] px-5 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
              >
                {isAr ? 'أنشئ كتابك الأول' : 'Create Your First Book'}
              </button>
              <button
                type="button"
                onClick={onOpenExampleBook}
                className="rounded-xl border studio-border studio-surface px-5 py-2.5 text-xs font-semibold hover:border-[#C59B43]"
              >
                {isAr ? 'افتح الكتاب النموذجي' : 'Open Example Book'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="chessium-shine-surface rounded-2xl border studio-border shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/brand/chessium/brand-artwork/chessium-hero-artwork.png"
                alt="CHESSIUM Platform Identity"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* E. FOUNDER / ABOUT ME & F. PORTFOLIO INTEGRATION */}
      <section id="founder" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="rounded-3xl border studio-border studio-surface p-8 sm:p-12 shadow-sm">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            <div className="md:col-span-4 flex justify-center">
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#C59B43]/50 shadow-lg w-56 sm:w-64">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/founder/omar-abdelaziz.jpg"
                  alt="Omar Abdelaziz Ali — Software Engineer & Chess Platform Creator"
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#C59B43]">
                {isAr ? 'مؤسس المنصة' : 'Meet the Creator'}
              </div>
              <h2 className="font-serif text-3xl font-semibold tracking-tight">
                Omar Abdelaziz Ali
              </h2>
              <div className="text-sm font-medium text-[#355E4B]">
                {isAr
                  ? 'مهندس برمجيات | مبتكر منصة CHESSIUM'
                  : 'Software Engineer | Chess Platform Creator'}
              </div>
              <p className="text-sm leading-relaxed studio-text-muted">
                {isAr
                  ? 'مهندس برمجيات مهتم بتطوير البرمجيات الحديثة وتقنيات التعليم والذكاء الاصطناعي. أنشأ منصة CHESSIUM لتوفير بيئة هادئة ومنظمة تجمع بين دراسة الشطرنج وتأليف الكتب وأدوات التحليل في تجربة واحدة متكاملة.'
                  : 'I am a software engineer passionate about software architecture, educational tools, and chess. I created CHESSIUM to bring structured chess learning, chess book authoring, game analysis, and personal AI assistance together into one cohesive platform.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <a
                  href="https://engomarabd-elaziz.github.io/My-Portofolio/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1C221E] px-5 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
                >
                  <span>{isAr ? 'عرض معرض أعمالي' : 'View My Portfolio'}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#D4AF61]" />
                </a>

                <a
                  href="https://linkedin.com/in/omar-abdelaziz-gamedev/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border studio-border px-4 py-2.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3 w-3" />
                </a>

                <a
                  href="https://github.com/EngOmarAbd-Elaziz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border studio-border px-4 py-2.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. FINAL CTA & FOOTER */}
      <footer className="border-t studio-border studio-surface-muted">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-2xl font-semibold">
                {isAr ? 'ابدأ رحلتك في CHESSIUM اليوم' : 'Ready to Study with CHESSIUM?'}
              </h3>
              <p className="mt-1 text-xs studio-text-muted">
                {isAr
                  ? 'افتح مكتبتك، أو المختبر، أو العب مباراة ضد البوتات.'
                  : 'Jump into your personal library, explore Chess Lab, or play a match.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="rounded-xl bg-[#355E4B] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95"
              >
                {isAr ? 'دخول المنصة' : 'Explore the Platform'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="rounded-xl border studio-border studio-surface px-5 py-2.5 text-xs font-semibold hover:border-[#C59B43]"
              >
                {isAr ? 'ابدأ التعلم' : 'Start Learning'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t studio-border pt-6 sm:flex-row sm:items-center sm:justify-between text-xs studio-text-muted">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/brand/chessium/symbols/chessium-symbol-gold.svg"
                alt="CHESSIUM"
                className="h-5 w-5"
              />
              <span>© 2026 CHESSIUM · Omar Abdelaziz Ali</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#founder"
                className="hover:underline"
              >
                {isAr ? 'عن المؤسس' : 'About the Creator'}
              </a>
              <a
                href="https://engomarabd-elaziz.github.io/My-Portofolio/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {isAr ? 'معرض الأعمال' : 'Portfolio'}
              </a>
              <a
                href="https://linkedin.com/in/omar-abdelaziz-gamedev/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                LinkedIn
              </a>
              <a
                href="https://github.com/EngOmarAbd-Elaziz"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                GitHub
              </a>
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="text-[#C59B43] hover:underline"
                >
                  {isAr ? 'إعادة عرض المقدمة' : 'Replay Intro'}
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
