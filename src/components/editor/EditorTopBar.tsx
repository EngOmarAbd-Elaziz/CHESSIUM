'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Grid3X3,
  Loader2,
  Magnet,
  Maximize2,
  Menu,
  Palette,
  Printer,
  Redo2,
  Ruler,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n';
import { Locale, SaveStatus } from '@/types/studio';

interface EditorTopBarProps {
  locale: Locale;
  bookTitle: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
  showMargins: boolean;
  onBackToLibrary: () => void;
  onRenameBook: (title: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomChange: (zoom: number) => void;
  onFitZoom: () => void;
  onToggleGrid: () => void;
  onToggleGuides: () => void;
  onToggleMargins: () => void;
  onToggleLocale: () => void;
  onOpenThemeEditor: () => void;
  onOpenPrintExport: () => void;
}

export function EditorTopBar({
  locale,
  bookTitle,
  saveStatus,
  canUndo,
  canRedo,
  zoom,
  showGrid,
  showGuides,
  showMargins,
  onBackToLibrary,
  onRenameBook,
  onUndo,
  onRedo,
  onZoomChange,
  onFitZoom,
  onToggleGrid,
  onToggleGuides,
  onToggleMargins,
  onToggleLocale,
  onOpenThemeEditor,
  onOpenPrintExport,
}: EditorTopBarProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileToolsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileToolsOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileToolsOpen]);

  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#2D3631] bg-[#1C221E] px-2.5 sm:px-4 text-[#FAF7F0]">
      {/* Left: Brand Symbol + Back + Title + Save Status */}
      <div className="flex items-center gap-3 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/brand/chessium/symbols/chessium-symbol-gold.svg"
          alt="CHESSIUM"
          className="h-7 w-7 shrink-0"
        />
        <button
          type="button"
          onClick={onBackToLibrary}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#36403A] bg-[#262E29] px-2.5 py-1.5 text-xs font-medium text-[#E8E2D5] transition-colors hover:border-[#C59B43] hover:text-white"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
          <span className="hidden sm:inline">{t.backToLibrary}</span>
        </button>

        <input
          type="text"
          value={bookTitle}
          onChange={(e) => onRenameBook(e.target.value)}
          aria-label={t.bookTitleLabel}
          className="min-w-[90px] max-w-[140px] sm:max-w-[260px] truncate rounded-md border border-transparent bg-transparent px-2 py-1 font-serif text-sm font-semibold text-[#FFFDF8] hover:border-[#3A453E] focus:border-[#C59B43] focus:bg-[#252C28] focus:outline-none"
        />

        <div className="hidden lg:flex items-center gap-1.5 rounded-full bg-[#262E29] px-2.5 py-1 text-[11px] text-[#CFCAC0]">
          {saveStatus === 'saving' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-[#D4AF61]" />
              <span>{t.saveStatusSaving}</span>
            </>
          ) : saveStatus === 'saved' ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-[#6EB28D]" />
              <span>{t.saveStatusSaved}</span>
            </>
          ) : (
            <span className="text-[#E5B869]">{t.saveStatusUnsaved}</span>
          )}
        </div>
      </div>

      {/* Center: Undo/Redo + Canvas Toggles + Zoom */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center rounded-lg bg-[#262E29] p-0.5">
          <button
            type="button"
            title={`${t.undo} (Ctrl+Z)`}
            disabled={!canUndo}
            onClick={onUndo}
            className="rounded-md p-1.5 text-[#E8E2D5] hover:bg-[#343E38] disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={`${t.redo} (Ctrl+Shift+Z)`}
            disabled={!canRedo}
            onClick={onRedo}
            className="rounded-md p-1.5 text-[#E8E2D5] hover:bg-[#343E38] disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="hidden sm:flex items-center rounded-lg bg-[#262E29] p-0.5">
          <button
            type="button"
            title={t.marginsToggle}
            onClick={onToggleMargins}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition-colors ${
              showMargins
                ? 'bg-[#355E4B] text-white'
                : 'text-[#B8B4AA] hover:text-white'
            }`}
          >
            <Ruler className="h-3 w-3" />
            <span className="hidden md:inline">{t.marginsToggle}</span>
          </button>
          <button
            type="button"
            title={t.gridToggle}
            onClick={onToggleGrid}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition-colors ${
              showGrid
                ? 'bg-[#355E4B] text-white'
                : 'text-[#B8B4AA] hover:text-white'
            }`}
          >
            <Grid3X3 className="h-3 w-3" />
            <span className="hidden md:inline">{t.gridToggle}</span>
          </button>
          <button
            type="button"
            title={t.guidesToggle}
            onClick={onToggleGuides}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition-colors ${
              showGuides
                ? 'bg-[#355E4B] text-white'
                : 'text-[#B8B4AA] hover:text-white'
            }`}
          >
            <Magnet className="h-3 w-3" />
            <span className="hidden md:inline">{t.guidesToggle}</span>
          </button>
        </div>

        <div className="flex items-center rounded-lg bg-[#262E29] p-0.5">
          <button
            type="button"
            title={t.zoomOut}
            onClick={() => onZoomChange(Math.max(0.35, Number((zoom - 0.1).toFixed(2))))}
            className="rounded-md p-1.5 text-[#E8E2D5] hover:bg-[#343E38]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-[11px] text-[#E8E2D5]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            title={t.zoomIn}
            onClick={() => onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}
            className="rounded-md p-1.5 text-[#E8E2D5] hover:bg-[#343E38]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={t.zoomFit}
            onClick={onFitZoom}
            className="rounded-md px-2 py-1 text-[11px] text-[#D4AF61] hover:bg-[#343E38]"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Right: Print PDF, Theme & Locale toggles on md+, Hamburger menu on < md */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenPrintExport}
          title={isAr ? 'تصدير PDF / طباعة' : 'Export & Print A4 PDF'}
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
        >
          <Printer className="h-3.5 w-3.5" />
          <span className="hidden md:inline">PDF</span>
        </button>

        <button
          type="button"
          onClick={onOpenThemeEditor}
          title={isAr ? 'المظهر' : 'Themes'}
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#36403A] bg-[#262E29] px-2.5 py-1.5 text-xs font-medium text-[#E8E2D5] hover:border-[#C59B43]"
        >
          <Palette className="h-3.5 w-3.5 text-[#D4AF61]" />
        </button>

        <button
          type="button"
          onClick={onToggleLocale}
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#36403A] bg-[#262E29] px-2.5 py-1.5 text-xs font-medium text-[#E8E2D5] hover:border-[#C59B43]"
        >
          <Globe className="h-3.5 w-3.5 text-[#D4AF61]" />
          <span className="hidden sm:inline">{t.languageLabel}</span>
        </button>

        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setMobileToolsOpen((v) => !v)}
          aria-expanded={mobileToolsOpen}
          aria-label={isAr ? 'أدوات المحرر' : 'Editor tools menu'}
          className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#36403A] bg-[#262E29] p-1.5 text-[#E8E2D5]"
        >
          {mobileToolsOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileToolsOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="md:hidden absolute inset-x-2 top-14 z-50 mt-1 rounded-xl border border-[#36403A] bg-[#1C221E] p-3 shadow-2xl space-y-2.5"
        >
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={onToggleMargins}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 ${
                showMargins ? 'bg-[#355E4B] text-white' : 'bg-[#262E29] text-[#B8B4AA]'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>{t.marginsToggle}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGrid}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 ${
                showGrid ? 'bg-[#355E4B] text-white' : 'bg-[#262E29] text-[#B8B4AA]'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>{t.gridToggle}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGuides}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 ${
                showGuides ? 'bg-[#355E4B] text-white' : 'bg-[#262E29] text-[#B8B4AA]'
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
              <span>{t.guidesToggle}</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen(false);
                onOpenPrintExport();
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#355E4B] px-2 py-2 font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen(false);
                onOpenThemeEditor();
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#36403A] bg-[#262E29] px-2 py-2 text-[#E8E2D5]"
            >
              <Palette className="h-3.5 w-3.5 text-[#D4AF61]" />
              <span>{isAr ? 'المظهر' : 'Themes'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen(false);
                onToggleLocale();
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#36403A] bg-[#262E29] px-2 py-2 text-[#E8E2D5]"
            >
              <Globe className="h-3.5 w-3.5 text-[#D4AF61]" />
              <span>{t.languageLabel}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
