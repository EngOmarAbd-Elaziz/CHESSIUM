'use client';

import React from 'react';
import { Chess, Square } from 'chess.js';
import { X } from 'lucide-react';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { Locale, PieceSetId } from '@/types/studio';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface PendingPromotion {
  from: string;
  to: string;
  color: 'w' | 'b';
}

export function isPromotionMove(game: Chess, from: string, to: string): boolean {
  try {
    return game
      .moves({ square: from as Square, verbose: true })
      .some((m) => m.to === to && Boolean(m.promotion));
  } catch {
    return false;
  }
}

const PROMOTION_CHOICES: {
  piece: PromotionPiece;
  labelEn: string;
  labelAr: string;
}[] = [
  { piece: 'q', labelEn: 'Queen', labelAr: 'وزير' },
  { piece: 'r', labelEn: 'Rook', labelAr: 'قلعة' },
  { piece: 'b', labelEn: 'Bishop', labelAr: 'فيل' },
  { piece: 'n', labelEn: 'Knight', labelAr: 'حصان' },
];

interface PromotionModalProps {
  locale: Locale;
  pending: PendingPromotion | null;
  pieceSet?: PieceSetId;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

export function PromotionModal({
  locale,
  pending,
  pieceSet = 'classic',
  onSelect,
  onCancel,
}: PromotionModalProps) {
  const isAr = locale === 'ar';
  useOverlayLock('chessium-promotion-modal', Boolean(pending), onCancel);

  if (!pending) return null;

  return (
    <ModalPortal>
      <div
        className="no-print chessium-modal-nested fixed inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        role="presentation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCancel();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="promotion-modal-title"
          className="chessium-modal-panel w-full max-w-sm rounded-2xl border studio-border studio-surface p-5 shadow-2xl space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="promotion-modal-title" className="font-serif text-lg font-semibold">
                {isAr ? 'اختر قطعة الترقية' : 'Choose Promotion Piece'}
              </h2>
              <p className="text-xs studio-text-muted">
                {isAr
                  ? 'اختر القطعة التي سيتحول إليها البيدق.'
                  : 'Select which piece to promote your pawn into.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label={isAr ? 'إلغاء' : 'Cancel'}
              className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {PROMOTION_CHOICES.map((choice) => {
              const code = `${pending.color}${choice.piece.toUpperCase()}`;
              return (
                <button
                  key={choice.piece}
                  type="button"
                  onClick={() => onSelect(choice.piece)}
                  aria-label={isAr ? choice.labelAr : choice.labelEn}
                  className="chessium-interactive flex flex-col items-center justify-center gap-1.5 rounded-xl border studio-border studio-surface-muted p-3 hover:border-[#C59B43] hover:bg-[#C59B43]/12"
                >
                  <ChessPieceSvg
                    piece={code}
                    pieceSet={pieceSet}
                    className="h-11 w-11"
                  />
                  <span className="text-[11px] font-semibold">
                    {isAr ? choice.labelAr : choice.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </ModalPortal>
  );
}
