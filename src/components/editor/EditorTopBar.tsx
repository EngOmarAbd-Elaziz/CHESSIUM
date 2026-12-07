'use client';

import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Grid3X3,
  Loader2,
  Magnet,
  Maximize2,
  Palette,
  Printer,
  Redo2,
  Ruler,
  Undo2,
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

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#2D3631] bg-[#1C221E] px-4 text-[#FAF7F0]">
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

      {/* Right: Print PDF, Theme & Locale toggles */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenPrintExport}
          title={isAr ? 'تصدير PDF / طباعة' : 'Export & Print A4 PDF'}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
        >
          <Printer className="h-3.5 w-3.5" />
          <span className="hidden md:inline">PDF</span>
        </button>

        <button
          type="button"
          onClick={onOpenThemeEditor}
          title={isAr ? 'المظهر' : 'Themes'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#36403A] bg-[#262E29] px-2.5 py-1.5 text-xs font-medium text-[#E8E2D5] hover:border-[#C59B43]"
        >
          <Palette className="h-3.5 w-3.5 text-[#D4AF61]" />
        </button>

        <button
          type="button"
          onClick={onToggleLocale}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#36403A] bg-[#262E29] px-2.5 py-1.5 text-xs font-medium text-[#E8E2D5] hover:border-[#C59B43]"
        >
          <Globe className="h-3.5 w-3.5 text-[#D4AF61]" />
          <span className="hidden sm:inline">{t.languageLabel}</span>
        </button>
      </div>
    </header>
  );
}
