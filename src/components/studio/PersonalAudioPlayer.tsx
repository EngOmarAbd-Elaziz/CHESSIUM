'use client';

import React from 'react';
import { Music2 } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useGlobalAudio } from '@/components/studio/GlobalAudioProvider';
import { Locale } from '@/types/studio';

interface PersonalAudioPlayerProps {
  locale: Locale;
}

export function PersonalAudioPlayer({ locale }: PersonalAudioPlayerProps) {
  const { user } = useAuth();
  const { isPlaying, openModal } = useGlobalAudio();
  const isAr = locale === 'ar';

  if (!user) return null;

  return (
    <button
      type="button"
      onClick={() => openModal(locale)}
      title={isAr ? 'الملفات الصوتية' : 'Personal audio'}
      aria-label={isAr ? 'إدارة الملفات الصوتية' : 'Manage personal audio'}
      className={`chessium-interactive relative inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
        isPlaying
          ? 'border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]'
          : 'studio-border studio-surface text-[#355E4B] hover:border-[#C59B43]'
      }`}
    >
      <Music2 className="h-4 w-4" />
      {isPlaying && (
        <span
          className="absolute -top-0.5 -end-0.5 h-2.5 w-2.5 rounded-full bg-[#C59B43] ring-2 ring-[var(--studio-surface)] animate-pulse"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
