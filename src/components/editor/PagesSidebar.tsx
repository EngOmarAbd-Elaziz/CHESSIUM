'use client';

import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FilePlus2,
  Trash2,
} from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n';
import { A4_DIMENSIONS, Locale, Page } from '@/types/studio';

interface PagesSidebarProps {
  locale: Locale;
  pages: Page[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, direction: 'up' | 'down') => void;
}

export function PagesSidebar({
  locale,
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
}: PagesSidebarProps) {
  const t = UI_STRINGS[locale];

  return (
    <aside className="flex w-56 shrink-0 flex-col border-e border-[#E2DCCF] studio-surface-muted bg-[#FAF8F3]">
      <div className="flex items-center justify-between border-b border-[#E6E0D4] px-3.5 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#565F59]">
          {t.pagesSidebarTitle} ({pages.length})
        </span>
        <button
          type="button"
          onClick={onAddPage}
          title={t.addPage}
          className="inline-flex items-center gap-1 rounded-md bg-[#1C221E] px-2 py-1 text-[11px] font-medium text-[#FAF7F0] hover:bg-[#2E3832]"
        >
          <FilePlus2 className="h-3 w-3 text-[#D4AF61]" />
          <span>{t.addPage}</span>
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const dims = A4_DIMENSIONS[page.orientation];
          const thumbWidth = 112;
          const thumbScale = thumbWidth / dims.width;
          const thumbHeight = Math.round(dims.height * thumbScale);

          return (
            <div
              key={page.id}
              onClick={() => onSelectPage(page.id)}
              className={`group cursor-pointer rounded-xl border p-2 transition-all ${
                isActive
                  ? 'border-[#355E4B] bg-[#355E4B]/8 ring-1 ring-[#355E4B]'
                  : 'border-[#E2DCCF] bg-[#FFFDF8] hover:border-[#C59B43]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="truncate text-[11px] font-medium text-[#2B312D]">
                  {index + 1}. {page.title}
                </span>
              </div>

              {/* Miniature A4 Preview */}
              <div
                className="relative mx-auto overflow-hidden rounded-xs border border-[#DFD8C8] shadow-2xs"
                style={{
                  width: thumbWidth,
                  height: thumbHeight,
                  backgroundColor: page.backgroundColor,
                }}
              >
                {page.elements.map((el) => (
                  <div
                    key={el.id}
                    className="absolute overflow-hidden"
                    style={{
                      left: el.x * thumbScale,
                      top: el.y * thumbScale,
                      width: Math.max(2, el.width * thumbScale),
                      height: Math.max(2, el.height * thumbScale),
                      backgroundColor:
                        el.type === 'shape'
                          ? el.fill
                          : el.type === 'table'
                            ? '#ECE7DA'
                            : el.type === 'chessboard'
                              ? '#4B7359'
                              : el.type === 'piece'
                                ? '#C59B43'
                                : el.type === 'image'
                                  ? '#D5CFC1'
                                  : 'rgba(28,34,30,0.08)',
                      borderRadius: el.type === 'shape' && el.shapeKind === 'circle' ? '999px' : '1px',
                    }}
                  />
                ))}
              </div>

              {/* Page Actions */}
              <div
                className="mt-2 flex items-center justify-between opacity-75 group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    title={t.movePageUp}
                    disabled={index === 0}
                    onClick={() => onMovePage(page.id, 'up')}
                    className="rounded p-1 text-[#5A635D] hover:bg-[#EAE5D9] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title={t.movePageDown}
                    disabled={index === pages.length - 1}
                    onClick={() => onMovePage(page.id, 'down')}
                    className="rounded p-1 text-[#5A635D] hover:bg-[#EAE5D9] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    title={t.duplicatePage}
                    onClick={() => onDuplicatePage(page.id)}
                    className="rounded p-1 text-[#5A635D] hover:bg-[#EAE5D9]"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title={t.deletePage}
                    disabled={pages.length <= 1}
                    onClick={() => onDeletePage(page.id)}
                    className="rounded p-1 text-[#8A4B4B] hover:bg-red-50 disabled:opacity-30"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
