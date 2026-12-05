'use client';

import React, { useState } from 'react';
import { Crown, X } from 'lucide-react';
import {
  ChessboardState,
  ChessboardStudio,
} from '@/components/chess/ChessboardStudio';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { UI_STRINGS } from '@/lib/i18n';
import { ChessboardElement, Locale } from '@/types/studio';

interface ChessboardEditorModalProps {
  locale: Locale;
  element: ChessboardElement;
  onClose: () => void;
  onSave: (patch: Partial<ChessboardElement>) => void;
}

export function ChessboardEditorModal({
  locale,
  element,
  onClose,
  onSave,
}: ChessboardEditorModalProps) {
  useOverlayLock('chessboard-editor-modal', true, onClose);
  const t = UI_STRINGS[locale];

  const [state, setState] = useState<ChessboardState>({
    fen: element.fen,
    pgn: element.pgn ?? '',
    orientation: element.orientation,
    boardTheme: element.boardTheme,
    pieceSet: element.pieceSet,
    showCoordinates: element.showCoordinates,
    arrows: element.arrows ?? [],
    annotations: element.annotations ?? [],
  });
  const [caption, setCaption] = useState(element.caption ?? '');

  const handleApply = () => {
    onSave({
      ...state,
      pgn: state.pgn || undefined,
      caption: caption.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/65 p-3 sm:p-4 backdrop-blur-xs">
      <div className="chessium-modal-panel max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#DFD8C8] studio-surface shadow-2xl">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6E0D4] studio-surface px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
              <Crown className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-lg font-semibold">
              {t.editBoardModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#646D67] hover:bg-[#F4F1EA]/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <ChessboardStudio
            locale={locale}
            value={state}
            diagramOnly
            onChange={setState}
          />

          <div className="flex flex-col gap-3 border-t border-[#E6E0D4] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'عنوان اختياري للرقعة (مثال: شكل 1 — الأبيض يلعب ويفوز)'
                  : 'Optional diagram caption (e.g., Diagram 1: White to play and win)'
              }
              className="flex-1 rounded-lg border border-[#D8D0C0] bg-transparent px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#D8D0C0] px-4 py-2 text-xs font-medium"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-lg bg-[#355E4B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2B4E3E]"
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
