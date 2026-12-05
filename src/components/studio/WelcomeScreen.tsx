'use client';

import React from 'react';
import { ArrowRight, BookOpen, Crown, FileText, Plus } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n';
import { BOOK_TEMPLATES } from '@/lib/seedData';
import { BookTemplateId, Locale } from '@/types/studio';

interface WelcomeScreenProps {
  locale: Locale;
  onCreateBook: (templateId?: BookTemplateId) => void;
  onOpenExampleBook: () => void;
  onContinueToLibrary: () => void;
}

export function WelcomeScreen({
  locale,
  onCreateBook,
  onOpenExampleBook,
  onContinueToLibrary,
}: WelcomeScreenProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
      <div className="relative overflow-hidden rounded-2xl border border-[#DFD8C8] bg-[#1C221E] text-[#FAF7F0] shadow-xl">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 82% 22%, #C59B43 0%, transparent 45%), radial-gradient(circle at 12% 88%, #355E4B 0%, transparent 48%)',
          }}
        />
        <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brand/chessium/primary/chessium-primary-horizontal.svg"
              alt="CHESSIUM — Learn, Improve, Excel"
              className="h-14 sm:h-16 w-auto"
            />

            <div className="inline-flex items-center gap-2 rounded-full border border-[#C59B43]/40 bg-[#C59B43]/10 px-3.5 py-1 text-xs font-medium tracking-wide text-[#E5C67D]">
              <Crown className="h-3.5 w-3.5" />
              <span>{t.welcomeBadge}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.18] tracking-tight text-[#FFFDF8]">
              {t.welcomeTitle}
            </h1>

            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
              {t.welcomeSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onCreateBook('blank-a4')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C59B43] px-5 py-2.5 text-sm font-semibold text-[#181D1A] shadow-sm transition-colors hover:bg-[#D4AD56]"
              >
                <Plus className="h-4 w-4" />
                <span>{t.welcomeStartBlank}</span>
              </button>

              <button
                type="button"
                onClick={onOpenExampleBook}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5DEC9]/25 bg-[#FFFDF8]/10 px-5 py-2.5 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-[#FFFDF8]/15"
              >
                <BookOpen className="h-4 w-4 text-[#D4AF61]" />
                <span>{t.welcomeExploreExample}</span>
              </button>

              <button
                type="button"
                onClick={onContinueToLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#CFCAC0] transition-colors hover:text-[#FFFDF8]"
              >
                <span>{t.welcomeSkip}</span>
                <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="mx-auto max-w-xs rounded-xl border border-[#E5DEC9]/15 bg-[#FFFDF8] p-6 text-[#1C221E] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#E7E1D4] pb-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B6F32]">
                  A4 · 210 × 297 mm
                </span>
                <span className="text-[10px] font-mono text-[#7C837E]">01</span>
              </div>
              <div className="mt-5 space-y-3">
                <div className="font-serif text-xl font-bold leading-snug text-[#1C221E]">
                  The Complete Journey Through Chess
                </div>
                <div className="h-0.5 w-14 bg-[#C59B43]" />
                <p className="font-serif text-xs leading-relaxed text-[#4C544E]">
                  “Chess is the struggle against error.” Explore historical foundations,
                  annotated masterpieces, and structured A4 study sheets.
                </p>
                <div className="grid grid-cols-4 gap-1 pt-2 opacity-80">
                  {Array.from({ length: 16 }).map((_, idx) => {
                    const row = Math.floor(idx / 4);
                    const col = idx % 4;
                    const dark = (row + col) % 2 === 1;
                    return (
                      <div
                        key={idx}
                        className={`h-5 rounded-[2px] ${
                          dark ? 'bg-[#355E4B]/80' : 'bg-[#EAE3D2]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#1C221E]">
            {t.welcomeTemplatesTitle}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {BOOK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onCreateBook(tpl.id)}
              className="group flex flex-col justify-between rounded-xl border border-[#DFD8C8] bg-[#FFFDF8] p-4 text-start shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#C59B43] hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#FAF7F0]"
                    style={{ backgroundColor: tpl.coverColor }}
                  >
                    <FileText className="h-4 w-4" style={{ color: tpl.coverAccent }} />
                  </div>
                  <span className="rounded-full bg-[#F4F1EA] px-2.5 py-0.5 text-[10px] font-medium text-[#5A635D]">
                    {isAr ? tpl.badgeAr : tpl.badgeEn}
                  </span>
                </div>
                <h3 className="font-serif text-sm font-semibold text-[#1C221E] group-hover:text-[#355E4B]">
                  {isAr ? tpl.titleAr : tpl.titleEn}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#646D67]">
                  {isAr ? tpl.descriptionAr : tpl.descriptionEn}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-[11px] font-medium text-[#8B6F32]">
                <Plus className="h-3.5 w-3.5" />
                <span>{t.newBook}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
