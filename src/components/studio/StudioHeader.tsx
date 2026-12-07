'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Brain,
  Globe,
  GraduationCap,
  Library,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Shield,
  Sparkles,
  Swords,
  User,
  Users,
  X,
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
  onPrefetchSection?: (section: StudioSection) => void;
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
  onPrefetchSection,
  onToggleLocale,
  onOpenThemeEditor,
  onShowWelcome,
}: StudioHeaderProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const navigateFromMobileMenu = (section: StudioSection) => {
    setMobileMenuOpen(false);
    onSelectSection(section);
  };
  const horizontalLogo =
    theme === 'dark'
      ? '/assets/brand/chessium/variations/chessium-horizontal-dark.svg'
      : '/assets/brand/chessium/variations/chessium-horizontal-light.svg';

  const navBtnBase =
    'chessium-interactive inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium shadow-2xs';
  const activeStyle = 'border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]';
  const idleStyle = 'studio-border studio-surface hover:border-[#C59B43]/80';

  return (
    <header className="no-print sticky top-0 z-30 border-b studio-border studio-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={onShowWelcome}
          className="group flex shrink-0 items-center gap-2 text-start rounded-xl px-1 py-1"
          title={isAr ? 'الصفحة الرئيسية' : 'CHESSIUM Home'}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={horizontalLogo}
            alt="CHESSIUM"
            className="hidden sm:block h-8 w-auto transition-transform duration-200 group-hover:scale-[1.02]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/brand/chessium/symbols/chessium-symbol-gold.svg"
            alt="CHESSIUM"
            className="sm:hidden h-8 w-8 transition-transform duration-200 group-hover:scale-105"
          />
        </button>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {/* Social & Account group */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <PersonalAudioPlayer locale={locale} />

            <button
              type="button"
              onClick={() => onSelectSection('community')}
              onMouseEnter={() => onPrefetchSection?.('community')}
              onFocus={() => onPrefetchSection?.('community')}
              title={isAr ? 'المجتمع' : 'Community'}
              aria-current={activeSection === 'community' ? 'page' : undefined}
              className={`hidden md:inline-flex ${navBtnBase} ${activeSection === 'community' ? activeStyle : idleStyle}`}
            >
              <Users className="h-4 w-4 shrink-0 text-[#355E4B]" />
              <span className="hidden lg:inline">
                {isAr ? 'المجتمع' : 'Community'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('mailbox')}
              onMouseEnter={() => onPrefetchSection?.('mailbox')}
              onFocus={() => onPrefetchSection?.('mailbox')}
              title={isAr ? 'الإشعارات' : 'Mailbox & Notifications'}
              aria-label={isAr ? 'الإشعارات' : 'Mailbox & Notifications'}
              aria-current={activeSection === 'mailbox' ? 'page' : undefined}
              className={`relative ${navBtnBase} min-w-9 ${activeSection === 'mailbox' ? activeStyle : idleStyle}`}
            >
              <Bell className="h-4 w-4 shrink-0 text-[#C59B43]" />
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
                onMouseEnter={() => onPrefetchSection?.('admin')}
                onFocus={() => onPrefetchSection?.('admin')}
                title={isAr ? 'الإدارة' : 'Admin Management'}
                aria-current={activeSection === 'admin' ? 'page' : undefined}
                className={`hidden md:inline-flex ${navBtnBase} ${
                  activeSection === 'admin'
                    ? 'border-[#355E4B] bg-[#355E4B]/15'
                    : idleStyle
                }`}
              >
                <Shield className="h-4 w-4 shrink-0 text-[#355E4B]" />
                <span className="hidden xl:inline">
                  {isAr ? 'الإدارة' : 'Admin'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectSection('profile')}
              onMouseEnter={() => onPrefetchSection?.('profile')}
              onFocus={() => onPrefetchSection?.('profile')}
              title={isAr ? 'الملف الشخصي' : 'Profile'}
              aria-current={activeSection === 'profile' ? 'page' : undefined}
              className={`hidden md:inline-flex ${navBtnBase} ${activeSection === 'profile' ? activeStyle : idleStyle}`}
            >
              <User className="h-4 w-4 shrink-0 text-[#C59B43]" />
              <span className="hidden md:inline">
                {isAr ? 'حسابي' : 'Profile'}
              </span>
            </button>
          </div>

          <span className="hidden md:block h-5 w-px bg-[var(--studio-border)]" aria-hidden="true" />

          {/* Appearance, Language & Session group */}
          <div className="hidden md:flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onOpenThemeEditor}
              title={isAr ? 'تخصيص المظهر' : 'Theme & Presets'}
              aria-label={isAr ? 'تخصيص المظهر' : 'Theme & Presets'}
              className={`${navBtnBase} ${idleStyle}`}
            >
              <Palette className="h-4 w-4 shrink-0 text-[#C59B43]" />
              <span className="hidden xl:inline">
                {isAr ? 'المظهر' : 'Themes'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleLocale}
              title={t.languageLabel}
              aria-label={t.languageLabel}
              className={`${navBtnBase} ${idleStyle}`}
            >
              <Globe className="h-4 w-4 shrink-0 text-[#355E4B]" />
              <span className="hidden sm:inline">{t.languageLabel}</span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={onLogout}
                title={isAr ? 'تسجيل الخروج' : 'Log out'}
                aria-label={isAr ? 'تسجيل الخروج' : 'Log out'}
                className={`${navBtnBase} w-9 px-0 studio-border studio-surface text-[#B84A39] hover:border-[#B84A39]`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <a
                href="/login"
                title={isAr ? 'تسجيل الدخول' : 'Sign in'}
                aria-label={isAr ? 'تسجيل الدخول' : 'Sign in'}
                className={`${navBtnBase} w-9 px-0 studio-border studio-surface text-[#355E4B] hover:border-[#C59B43]`}
              >
                <LogIn className="h-4 w-4" />
              </a>
            )}
          </div>

          {/* Mobile Hamburger Trigger (< md) */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="chessium-mobile-nav-drawer"
            aria-label={
              mobileMenuOpen
                ? isAr ? 'إغلاق القائمة' : 'Close navigation menu'
                : isAr ? 'فتح القائمة' : 'Open navigation menu'
            }
            className={`md:hidden ${navBtnBase} w-9 px-0 ${mobileMenuOpen ? activeStyle : idleStyle}`}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer (< md) */}
      {mobileMenuOpen && (
        <div
          id="chessium-mobile-nav-drawer"
          dir={isAr ? 'rtl' : 'ltr'}
          className="md:hidden border-t studio-border studio-surface px-4 py-3 shadow-xl space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['library', isAr ? 'مكتبتي' : 'My Library', BookOpen],
                ['chess-lab', isAr ? 'مختبر الشطرنج' : 'Chess Lab', Sparkles],
                ['play-bots', isAr ? 'العب مباراة' : 'Play A Match', Swords],
                ['personal-ai', isAr ? 'الذكاء الشخصي' : 'Personal AI', Brain],
                ['resources', isAr ? 'المصادر' : 'Directory', Library],
                ['learning', isAr ? 'التعلّم' : 'Learning', GraduationCap],
                ['community', isAr ? 'المجتمع' : 'Community', Users],
                ['profile', isAr ? 'حسابي' : 'Profile', User],
              ] as const
            ).map(([sec, label, Icon]) => (
              <button
                key={sec}
                type="button"
                onClick={() => navigateFromMobileMenu(sec)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                  activeSection === sec ? activeStyle : idleStyle
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-[#C59B43]" />
                <span className="truncate">{label}</span>
              </button>
            ))}
            {isAdminOwner && (
              <button
                type="button"
                onClick={() => navigateFromMobileMenu('admin')}
                className={`col-span-2 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  activeSection === 'admin' ? activeStyle : idleStyle
                }`}
              >
                <Shield className="h-4 w-4 shrink-0 text-[#355E4B]" />
                <span>{isAr ? 'إدارة المنصة' : 'Admin Management'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t studio-border pt-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenThemeEditor();
              }}
              className={`flex-1 justify-center ${navBtnBase} ${idleStyle}`}
            >
              <Palette className="h-4 w-4 text-[#C59B43]" />
              <span>{isAr ? 'المظهر' : 'Themes'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onToggleLocale();
              }}
              className={`flex-1 justify-center ${navBtnBase} ${idleStyle}`}
            >
              <Globe className="h-4 w-4 text-[#355E4B]" />
              <span>{t.languageLabel}</span>
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout?.();
                }}
                className={`flex-1 justify-center ${navBtnBase} studio-border studio-surface text-[#B84A39]`}
              >
                <LogOut className="h-4 w-4" />
                <span>{isAr ? 'خروج' : 'Log out'}</span>
              </button>
            ) : (
              <a
                href="/login"
                className={`flex-1 justify-center ${navBtnBase} studio-border studio-surface text-[#355E4B]`}
              >
                <LogIn className="h-4 w-4" />
                <span>{isAr ? 'دخول' : 'Sign in'}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

interface StudioBottomNavProps {
  locale: Locale;
  activeSection: StudioSection;
  onSelectSection: (section: StudioSection) => void;
  onPrefetchSection?: (section: StudioSection) => void;
}

export function StudioBottomNav({
  locale,
  activeSection,
  onSelectSection,
  onPrefetchSection,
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
      <div className="mx-auto grid max-w-5xl grid-cols-6 gap-1 px-1.5 py-1.5 sm:px-4 sm:py-2">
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
              onMouseEnter={() => onPrefetchSection?.(item.id)}
              onFocus={() => onPrefetchSection?.(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`chessium-interactive flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] sm:text-xs font-medium ${
                active
                  ? 'bg-[#1C221E] text-[#FAF7F0] shadow-xs'
                  : 'studio-text-muted hover:bg-[#C59B43]/10'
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
