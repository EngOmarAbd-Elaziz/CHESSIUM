'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, Tv, Video } from 'lucide-react';
import { ChessChannelItem, Locale } from '@/types/studio';

interface ResourcesLibraryProps {
  locale: Locale;
  channels: ChessChannelItem[];
}

const CATEGORY_LABELS: Record<
  'all' | ChessChannelItem['category'],
  { en: string; ar: string }
> = {
  all: { en: 'All Channels', ar: 'كل القنوات' },
  instruction: { en: 'Instruction & Coaching', ar: 'التعليم والتدريب' },
  grandmaster: { en: 'Grandmasters', ar: 'الأساتذة الكبار' },
  analysis: { en: 'Game Analysis', ar: 'تحليل المباريات' },
  news: { en: 'Chess News & Events', ar: 'الأخبار والبطولات' },
  entertainment: { en: 'Entertainment & Blitz', ar: 'الترفيه والبليتز' },
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

export function ResourcesLibrary({ locale, channels }: ResourcesLibraryProps) {
  const isAr = locale === 'ar';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ChessChannelItem['category']>('all');
  const [visibleLimit, setVisibleLimit] = useState(24);

  const visibleChannels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return channels
      .filter((ch) => ch.visible)
      .filter((ch) => (category === 'all' ? true : ch.category === category))
      .filter(
        (ch) =>
          !q ||
          ch.name.toLowerCase().includes(q) ||
          ch.handle.toLowerCase().includes(q) ||
          ch.category.toLowerCase().includes(q)
      )
      .sort((a, b) => a.order - b.order);
  }, [channels, category, query]);

  const renderedChannels = visibleChannels.slice(0, visibleLimit);

  return (
    <main className="mx-auto w-full max-w-6xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#B84A39]/12 px-3 py-1 text-[11px] font-semibold text-[#B84A39]">
            <Video className="h-3.5 w-3.5" />
            <span>{isAr ? 'دليل الشطرنج المعتمد' : 'Curated Chess Directory'}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
            {isAr
              ? 'أفضل ١٠٠ قناة شطرنج على يوتيوب'
              : 'Top 100 Chess YouTube Channels'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted max-w-2xl">
            {isAr
              ? 'دليل منسّق ومرتب لأهم قنوات الشطرنج التعليمية والتحليلية وقنوات الأساتذة الكبار — بإدارة مباشرة من مالك المنصة.'
              : 'A curated, owner-managed directory of top chess instruction, grandmaster, analysis, and tournament YouTube channels.'}
          </p>
        </div>

        <div className="rounded-xl border studio-border studio-surface px-4 py-2 text-xs font-medium">
          <span className="font-serif text-base font-bold text-[#C59B43]">
            {visibleChannels.length}
          </span>{' '}
          <span className="studio-text-muted">
            {isAr ? 'قناة متاحة' : 'curated channels'}
          </span>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 studio-text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(24);
            }}
            placeholder={
              isAr ? 'ابحث باسم القناة أو المعرّف...' : 'Search channel name or @handle...'
            }
            className="w-full rounded-xl border studio-border studio-surface pl-9 pr-3 py-2 text-xs focus:border-[#C59B43] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setVisibleLimit(24);
                }}
                className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  category === cat
                    ? 'bg-[#1C221E] text-[#FAF7F0]'
                    : 'border studio-border studio-surface hover:border-[#C59B43]'
                }`}
              >
                {isAr ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].en}
              </button>
            )
          )}
        </div>
      </div>

      {/* Channel Cards Grid */}
      {renderedChannels.length === 0 ? (
        <div className="rounded-2xl border studio-border studio-surface p-10 text-center text-sm studio-text-muted">
          {isAr ? 'لا توجد قنوات مطابقة للبحث.' : 'No channels matched your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {renderedChannels.map((ch) => (
            <article
              key={ch.id}
              className="chessium-interactive group flex flex-col justify-between gap-2.5 rounded-2xl border studio-border studio-surface p-3 sm:p-4 transition-all hover:border-[#C59B43]"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {ch.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={ch.imageUrl}
                      alt={ch.name}
                      loading="lazy"
                      className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-full object-cover border border-[#C59B43]/60"
                    />
                  ) : (
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-[#1C221E] text-xs font-bold text-[#D4AF61] border border-[#C59B43]/60">
                      {getInitials(ch.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="block font-mono text-[10px] text-[#C59B43]">
                      #{ch.order}
                    </span>
                    <h2 className="font-serif text-xs sm:text-sm font-semibold truncate">
                      {ch.name}
                    </h2>
                  </div>
                </div>
                <div className="text-[11px] studio-text-muted truncate">
                  {ch.handle}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t studio-border">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#355E4B]/12 px-2 py-0.5 text-[10px] font-medium text-[#355E4B] truncate max-w-full">
                  <Tv className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">
                    {isAr
                      ? CATEGORY_LABELS[ch.category].ar
                      : CATEGORY_LABELS[ch.category].en}
                  </span>
                </span>
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1C221E] px-2.5 py-1.5 text-[11px] font-semibold text-[#FAF7F0] hover:bg-[#2B352F]"
                >
                  <span>{isAr ? 'زيارة' : 'Open'}</span>
                  <ExternalLink className="h-3 w-3 text-[#D4AF61]" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {visibleChannels.length > visibleLimit && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 24)}
            className="rounded-xl border studio-border studio-surface px-6 py-2.5 text-xs font-semibold hover:border-[#C59B43]"
          >
            {isAr
              ? `عرض المزيد (${visibleChannels.length - visibleLimit} متبقية)`
              : `Load More Channels (${visibleChannels.length - visibleLimit} remaining)`}
          </button>
        </div>
      )}
    </main>
  );
}
