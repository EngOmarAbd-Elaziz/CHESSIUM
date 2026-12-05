'use client';

import React from 'react';
import {
  Bell,
  BookOpen,
  Brain,
  Globe,
  GraduationCap,
  Library,
  LogIn,
  LogOut,
  Palette,
  Shield,
  Sparkles,
  Swords,
  User,
  Users,
} from 'lucide-react';
import { PersonalAudioPlayer } from '@/components/studio/PersonalAudioPlayer';
import { UI_STRINGS } from '@/lib/i18n';
import { Locale, ThemeMode } from '@/types/studio';

export type StudioSection =
  | 'home'
  | 'library'
  | 'chess-lab'
  | 'play-match'
  | 'play-bots'
  | 'personal-ai'
  | 'resources'
  | 'learning'
  | 'community'
  | 'public-profile'
  | 'profile'
  | 'mailbox'
  | 'admin';

interface StudioHeaderProps {
  locale: Locale;
  theme?: ThemeMode;
  activeSection: StudioSection;
  unreadNotifications?: number;
  isAdminOwner?: boolean;
  isAuthenticated?: boolean;
  onLogout?: () => void;
  onSelectSection: (section: StudioSection) => void;
  onToggleLocale: () => void;
  onOpenThemeEditor: () => void;
  onShowWelcome?: () => void;
}

export function StudioHeader({
  locale,
  theme = 'light',
  activeSection,
  unreadNotifications = 0,
  isAdminOwner = false,
  isAuthenticated = false,
  onLogout,
  onSelectSection,
  onToggleLocale,
  onOpenThemeEditor,
  onShowWelcome,
}: StudioHeaderProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const horizontalLogo =
    theme === 'dark'
      ? '/assets/brand/chessium/variations/chessium-horizontal-dark.svg'
      : '/assets/brand/chessium/variations/chessium-horizontal-light.svg';

  return (
    <header className="no-print sticky top-0 z-30 border-b studio-border studio-surface backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={onShowWelcome}
          className="group flex items-center gap-2.5 text-start focus:outline-none"
          title={isAr ? 'الصفحة الرئيسية' : 'CHESSIUM Home'}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={horizontalLogo}
            alt="CHESSIUM"
            className="hidden sm:block h-9 w-auto transition-transform group-hover:scale-[1.02]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/brand/chessium/symbols/chessium-symbol-gold.svg"
            alt="CHESSIUM"
            className="sm:hidden h-8 w-8"
          />
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <PersonalAudioPlayer locale={locale} />

          <button
            type="button"
            onClick={() => onSelectSection('community')}
            title={isAr ? 'المجتمع' : 'Community'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
              activeSection === 'community'
                ? 'border-[#C59B43] bg-[#C59B43]/15'
                : 'studio-border studio-surface hover:border-[#C59B43]'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#355E4B]" />
            <span className="hidden md:inline">
              {isAr ? 'المجتمع' : 'Community'}
            </span>
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              title={isAr ? 'تسجيل الخروج' : 'Log out'}
              aria-label={isAr ? 'تسجيل الخروج' : 'Log out'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border studio-border studio-surface text-[#B84A39] hover:border-[#B84A39]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <a href="/login" title={isAr ? 'تسجيل الدخول' : 'Sign in'} aria-label={isAr ? 'تسجيل الدخول' : 'Sign in'} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border studio-border studio-surface text-[#355E4B] hover:border-[#C59B43]">
              <LogIn className="h-4 w-4" />
            </a>
          )}

          <button
            type="button"
            onClick={() => onSelectSection('mailbox')}
            title={isAr ? 'الإشعارات' : 'Mailbox & Notifications'}
            className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
              activeSection === 'mailbox'
                ? 'border-[#C59B43] bg-[#C59B43]/15'
                : 'studio-border studio-surface hover:border-[#C59B43]'
            }`}
          >
            <Bell className="h-3.5 w-3.5 text-[#C59B43]" />
            {unreadNotifications > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B84A39] px-1 text-[10px] font-bold text-white">
                {unreadNotifications}
              </span>
            )}
          </button>

          {isAdminOwner && (
            <button
              type="button"
              onClick={() => onSelectSection('admin')}
              title={isAr ? 'الإدارة' : 'Admin Management'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
                activeSection === 'admin'
                  ? 'border-[#355E4B] bg-[#355E4B]/15'
                  : 'studio-border studio-surface hover:border-[#C59B43]'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-[#355E4B]" />
              <span className="hidden md:inline">
                {isAr ? 'الإدارة' : 'Admin'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectSection('profile')}
            title={isAr ? 'الملف الشخصي' : 'Profile'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
              activeSection === 'profile'
                ? 'border-[#C59B43] bg-[#C59B43]/15'
                : 'studio-border studio-surface hover:border-[#C59B43]'
            }`}
          >
            <User className="h-3.5 w-3.5 text-[#C59B43]" />
            <span className="hidden sm:inline">
              {isAr ? 'حسابي' : 'Profile'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenThemeEditor}
            title={isAr ? 'تخصيص المظهر' : 'Theme & Presets'}
            className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors hover:border-[#C59B43]"
          >
            <Palette className="h-3.5 w-3.5 text-[#C59B43]" />
            <span className="hidden lg:inline">
              {isAr ? 'المظهر' : 'Themes'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors hover:border-[#C59B43]"
          >
            <Globe className="h-3.5 w-3.5 text-[#355E4B]" />
            <span className="hidden sm:inline">{t.languageLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

interface StudioBottomNavProps {
  locale: Locale;
  activeSection: StudioSection;
  onSelectSection: (section: StudioSection) => void;
}

export function StudioBottomNav({
  locale,
  activeSection,
  onSelectSection,
}: StudioBottomNavProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';

  const navItems: {
    id: StudioSection;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'library',
      label: t.navLibrary,
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'chess-lab',
      label: t.chessLabPhase2,
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      id: 'play-match',
      label: isAr ? 'العب مباراة' : 'Play A Match',
      icon: <Swords className="h-4 w-4" />,
    },
    {
      id: 'personal-ai',
      label: isAr ? 'الذكاء الشخصي' : 'AI',
      icon: <Brain className="h-4 w-4" />,
    },
    {
      id: 'resources',
      label: isAr ? 'دليل الشطرنج' : 'Directory',
      icon: <Library className="h-4 w-4" />,
    },
    {
      id: 'learning',
      label: isAr ? 'التعلّم' : 'Learning',
      icon: <GraduationCap className="h-4 w-4" />,
    },
  ];

  return (
    <nav
      aria-label="Primary Studio Navigation"
      className="no-print fixed bottom-0 inset-x-0 z-40 border-t studio-border studio-surface/95 backdrop-blur-md shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-6 gap-1 px-2 py-1.5 sm:px-4 sm:py-2">
        {navItems.map((item) => {
          // Never highlight any bottom-nav item when on the Homepage ('home') or top-nav routes ('profile', 'mailbox', 'admin')
          const active =
            activeSection !== 'home' &&
            (activeSection === item.id ||
              (item.id === 'play-match' && activeSection === 'play-bots'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] sm:text-xs font-medium transition-all ${
                active
                  ? 'bg-[#1C221E] text-[#FAF7F0] shadow-xs'
                  : 'studio-text-muted hover:opacity-85'
              }`}
            >
              <span className={active ? 'text-[#D4AF61]' : ''}>{item.icon}</span>
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
