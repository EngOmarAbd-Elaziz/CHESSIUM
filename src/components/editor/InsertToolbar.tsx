'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  Circle,
  Crown,
  Grid2X2,
  Heading1,
  Image as ImageIcon,
  LayoutGrid,
  Minus,
  SeparatorHorizontal,
  Shapes,
  Square,
  Table2,
  Type,
} from 'lucide-react';
import { PIECE_UNICODE } from '@/lib/chessThemes';
import { UI_STRINGS } from '@/lib/i18n';
import { ChessPosition, Locale, ShapeKind } from '@/types/studio';

interface InsertToolbarProps {
  locale: Locale;
  savedPositions: ChessPosition[];
  onAddText: (variant: 'heading' | 'body') => void;
  onAddImage: (src: string, alt: string) => void;
  onAddShape: (kind: ShapeKind) => void;
  onAddTable: () => void;
  onAddChessboard: (position?: ChessPosition, empty?: boolean) => void;
  onAddPiece: (piece: string) => void;
}

type CategoryKey = 'text' | 'chess' | 'media' | 'shapes' | 'layout';

const PALETTE_PIECES = [
  'wK', 'wQ', 'wR', 'wB', 'wN', 'wP',
  'bK', 'bQ', 'bR', 'bB', 'bN', 'bP',
] as const;

export function InsertToolbar({
  locale,
  savedPositions,
  onAddText,
  onAddImage,
  onAddShape,
  onAddTable,
  onAddChessboard,
  onAddPiece,
}: InsertToolbarProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [openCategory, setOpenCategory] = useState<CategoryKey | null>(null);
  const [showSavedMenu, setShowSavedMenu] = useState(false);
  const [showPiecesMenu, setShowPiecesMenu] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenCategory(null);
        setShowSavedMenu(false);
        setShowPiecesMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAddImage(reader.result, file.name);
        setOpenCategory(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleCat = (cat: CategoryKey) => {
    setOpenCategory((prev) => (prev === cat ? null : cat));
    setShowSavedMenu(false);
    setShowPiecesMenu(false);
  };

  const catBtnClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
      active
        ? 'border-[#C59B43] bg-[#1C221E] text-[#FAF7F0] shadow-xs'
        : 'border-[#E2DCCF] studio-surface hover:border-[#C59B43]'
    }`;

  const itemBtnClass =
    'inline-flex items-center gap-1.5 rounded-lg border border-[#E2DCCF] studio-surface px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors hover:border-[#C59B43] whitespace-nowrap';

  return (
    <div
      ref={toolbarRef}
      className="relative border-b border-[#E2DCCF] studio-surface-muted px-4 py-2 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#646D67] me-1">
          {t.elementsToolbarTitle}:
        </span>

        <button
          type="button"
          onClick={() => toggleCat('text')}
          className={catBtnClass(openCategory === 'text')}
        >
          <Type className="h-3.5 w-3.5 text-[#355E4B]" />
          <span>{isAr ? 'النصوص' : 'Text'}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => toggleCat('chess')}
          className={catBtnClass(openCategory === 'chess')}
        >
          <Crown className="h-3.5 w-3.5 text-[#D4AF61]" />
          <span>{isAr ? 'الشطرنج' : 'Chess'}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => toggleCat('media')}
          className={catBtnClass(openCategory === 'media')}
        >
          <ImageIcon className="h-3.5 w-3.5 text-[#355E4B]" />
          <span>{isAr ? 'الوسائط' : 'Media'}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => toggleCat('shapes')}
          className={catBtnClass(openCategory === 'shapes')}
        >
          <Shapes className="h-3.5 w-3.5 text-[#8B6F32]" />
          <span>{isAr ? 'الأشكال' : 'Shapes'}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => toggleCat('layout')}
          className={catBtnClass(openCategory === 'layout')}
        >
          <LayoutGrid className="h-3.5 w-3.5 text-[#355E4B]" />
          <span>{isAr ? 'التخطيط والجداول' : 'Layout'}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Horizontal Category Flyout Bar (stays inside viewport, responsive) */}
      {openCategory && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#C59B43]/40 studio-surface p-2 shadow-md transition-all">
          {openCategory === 'text' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAddText('heading');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Heading1 className="h-3.5 w-3.5 text-[#355E4B]" />
                <span>{t.addHeading}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddText('body');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Type className="h-3.5 w-3.5 text-[#355E4B]" />
                <span>{t.addText}</span>
              </button>
            </>
          )}

          {openCategory === 'chess' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAddChessboard();
                  setOpenCategory(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B43] bg-[#1C221E] px-3 py-1.5 text-xs font-semibold text-[#FAF7F0]"
              >
                <Crown className="h-3.5 w-3.5 text-[#D4AF61]" />
                <span>{t.addChessboard}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddChessboard(undefined, true);
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Grid2X2 className="h-3.5 w-3.5 text-[#355E4B]" />
                <span>{isAr ? 'رقعة فارغة' : 'Empty Diagram'}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowPiecesMenu((v) => !v);
                    setShowSavedMenu(false);
                  }}
                  className={itemBtnClass}
                >
                  <span className="text-sm leading-none">♘</span>
                  <span>{isAr ? 'قطعة مفردة' : 'Chess Piece'}</span>
                </button>
                {showPiecesMenu && (
                  <div className="absolute start-0 top-full z-40 mt-1.5 grid w-52 grid-cols-6 gap-1 rounded-xl border border-[#DFD8C8] studio-surface p-2 shadow-xl">
                    {PALETTE_PIECES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          onAddPiece(p);
                          setShowPiecesMenu(false);
                          setOpenCategory(null);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-xl hover:border-[#C59B43] hover:bg-[#F4F1EA]"
                      >
                        {PIECE_UNICODE[p]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowSavedMenu((v) => !v);
                    setShowPiecesMenu(false);
                  }}
                  className={itemBtnClass}
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span>{isAr ? 'موضع محفوظ' : 'Saved Position'}</span>
                </button>
                {showSavedMenu && (
                  <div className="absolute start-0 top-full z-40 mt-1.5 w-64 max-h-60 overflow-y-auto rounded-xl border border-[#DFD8C8] studio-surface p-2 shadow-xl">
                    {savedPositions.length === 0 ? (
                      <div className="px-2 py-3 text-center text-xs studio-text-muted">
                        {isAr ? 'لا توجد مواضع محفوظة' : 'No saved positions yet.'}
                      </div>
                    ) : (
                      savedPositions.map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => {
                            onAddChessboard(pos);
                            setShowSavedMenu(false);
                            setOpenCategory(null);
                          }}
                          className="w-full rounded-lg px-2.5 py-2 text-start text-xs hover:bg-[#F4F1EA]"
                        >
                          <div className="font-medium truncate">{pos.title}</div>
                          <div className="text-[10px] studio-text-muted truncate">
                            {pos.fen}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {openCategory === 'media' && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={itemBtnClass}
            >
              <ImageIcon className="h-3.5 w-3.5 text-[#355E4B]" />
              <span>{t.addImage}</span>
            </button>
          )}

          {openCategory === 'shapes' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAddShape('rectangle');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Square className="h-3.5 w-3.5 text-[#8B6F32]" />
                <span>{t.addRect}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddShape('circle');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Circle className="h-3.5 w-3.5 text-[#8B6F32]" />
                <span>{t.addCircle}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddShape('arrow');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#8B6F32]" />
                <span>{t.addArrow}</span>
              </button>
            </>
          )}

          {openCategory === 'layout' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAddTable();
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Table2 className="h-3.5 w-3.5 text-[#355E4B]" />
                <span>{t.addTable}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddShape('line');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <Minus className="h-3.5 w-3.5 text-[#8B6F32]" />
                <span>{t.addLine}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddShape('divider');
                  setOpenCategory(null);
                }}
                className={itemBtnClass}
              >
                <SeparatorHorizontal className="h-3.5 w-3.5 text-[#8B6F32]" />
                <span>{t.addDivider}</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
