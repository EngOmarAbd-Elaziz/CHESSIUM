'use client';

import React from 'react';
import { Bot, Brain, ExternalLink, Swords, Users } from 'lucide-react';
import { Locale } from '@/types/studio';

interface PlayAMatchWorkspaceProps {
  locale: Locale;
  onPlayWithBots: () => void;
  onPlayWithPersonalAi?: () => void;
}

export function PlayAMatchWorkspace({
  locale,
  onPlayWithBots,
  onPlayWithPersonalAi,
}: PlayAMatchWorkspaceProps) {
  const isAr = locale === 'ar';

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#355E4B]/12 px-3 py-1 text-[11px] font-semibold text-[#355E4B]">
          <Swords className="h-3.5 w-3.5" />
          <span>CHESSIUM · {isAr ? 'اختر نمط اللعب' : 'Match Hub'}</span>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          {isAr ? 'العب مباراة' : 'Play A Match'}
        </h1>
        <p className="mt-1 text-sm studio-text-muted">
          {isAr
            ? 'اختر اللعب ضد البوتات المصنفة، أو نموذجك الشخصي، أو تحدَّ صديقًا على منصة خارجية.'
            : 'Choose between our 7 Elo-calibrated Chess Bots, your Personal Chess AI, or an external match with a friend.'}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* A. With Bots */}
        <article className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-6 shadow-2xs transition-all hover:border-[#C59B43] hover:shadow-md">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1C221E] text-[#D4AF61]">
              <Bot className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-xl font-semibold">
              {isAr ? 'اللعب ضد البوتات' : 'With Bots'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed studio-text-muted">
              {isAr
                ? 'واجه 7 بوتات بتقييمات من 400 إلى 2400 (مريم، نيجار، أحمد، عمر، علي، الاء، ليلى) مع مؤقت وتحليل شامل بعد المباراة.'
                : 'Challenge 7 preserved Elo bots (Mariam 400 to Layla 2400) with time controls, live Elo updates, and Chess.com-style post-game review.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onPlayWithBots}
            className="mt-6 w-full rounded-xl bg-[#1C221E] py-2.5 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
          >
            {isAr ? 'فتح اللعب ضد البوتات' : 'Open Play vs Bots'}
          </button>
        </article>

        {/* B. With Personal AI */}
        <article className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-6 shadow-2xs transition-all hover:border-[#355E4B]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#355E4B]/15 text-[#355E4B]">
              <Brain className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-xl font-semibold">
              {isAr ? 'مع الذكاء الاصطناعي الشخصي' : 'With Personal AI'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed studio-text-muted">
              {isAr
                ? 'نموذجك العصبي الشخصي المستقل كليًا عن البوتات السبعة، يتعلم من مبارياتك وموادك الدراسية (المرحلة 7–8).'
                : 'Play against your own trainable neural chess model — completely separate from the 7 bots (Milestones 7–8).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPlayWithPersonalAi?.()}
            className="mt-6 w-full rounded-xl border studio-border py-2.5 text-xs font-semibold hover:border-[#355E4B]"
          >
            {isAr ? 'فتح الذكاء الشخصي' : 'Open Personal Chess AI'}
          </button>
        </article>

        {/* C. With a Friend (External Redirection Only) */}
        <article className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-6 shadow-2xs transition-all hover:border-[#C59B43]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C59B43]/15 text-[#C59B43]">
              <Users className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-xl font-semibold">
              {isAr ? 'مع صديق (منصة خارجية)' : 'With a Friend'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed studio-text-muted">
              {isAr
                ? 'افتح منصة شطرنج خارجية موثوقة لدعوة صديقك واللعب مباشرة دون نظام لعب جماعي داخلي.'
                : 'Launch an external chess platform to challenge a friend directly (no internal user-vs-user multiplayer).'}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2">
            <a
              href="https://www.chess.com/play/online/friend"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#355E4B] py-2.5 text-xs font-semibold text-white hover:opacity-95"
            >
              <span>Chess.com</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://lichess.org/?user=#friend"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border studio-border py-2.5 text-xs font-semibold hover:border-[#C59B43]"
            >
              <span>Lichess</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </article>
      </div>
    </main>
  );
}
