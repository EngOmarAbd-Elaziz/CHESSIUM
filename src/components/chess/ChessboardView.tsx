'use client';

import React, { useMemo, useState } from 'react';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import {
  BOARD_THEMES,
  FILES,
  parseFenPlacement,
  RANKS,
  squareToCoords,
} from '@/lib/chessThemes';
import {
  BoardAnnotation,
  BoardArrow,
  BoardThemeId,
  PieceSetId,
} from '@/types/studio';

interface ChessboardViewProps {
  fen: string;
  orientation?: 'white' | 'black';
  boardTheme?: BoardThemeId;
  pieceSet?: PieceSetId;
  showCoordinates?: boolean;
  arrows?: BoardArrow[];
  annotations?: BoardAnnotation[];
  interactive?: boolean;
  selectedSquare?: string | null;
  legalTargets?: string[];
  lastMove?: { from: string; to: string } | null;
  onSquareClick?: (square: string, e?: React.MouseEvent) => void;
  onPieceDrop?: (fromSquare: string, toSquare: string) => void;
  onExternalPieceDrop?: (piece: string, toSquare: string) => void;
  onRightClickSquare?: (square: string) => void;
  onDrawArrow?: (fromSquare: string, toSquare: string) => void;
  mode?: 'play' | 'setup';
}

export const ChessboardView = React.memo(function ChessboardView({
  fen,
  orientation = 'white',
  boardTheme = 'sage',
  pieceSet = 'classic',
  showCoordinates = true,
  arrows = [],
  annotations = [],
  interactive = false,
  selectedSquare = null,
  legalTargets = [],
  lastMove = null,
  onSquareClick,
  onPieceDrop,
  onExternalPieceDrop,
  onRightClickSquare,
  onDrawArrow,
  mode = 'play',
}: ChessboardViewProps) {
  const theme = BOARD_THEMES[boardTheme] ?? BOARD_THEMES.sage;
  const pieces = useMemo(() => parseFenPlacement(fen), [fen]);
  const files = useMemo(
    () => (orientation === 'white' ? [...FILES] : [...FILES].reverse()),
    [orientation]
  );
  const ranks = useMemo(
    () => (orientation === 'white' ? [...RANKS] : [...RANKS].reverse()),
    [orientation]
  );
  const legalTargetSet = useMemo(() => new Set(legalTargets), [legalTargets]);
  const annotationBySquare = useMemo(() => {
    const map = new Map<string, BoardAnnotation>();
    for (const ann of annotations) {
      map.set(ann.square, ann);
    }
    return map;
  }, [annotations]);

  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [rightDragStart, setRightDragStart] = useState<string | null>(null);

  return (
    <div
      dir="ltr"
      onContextMenu={(e) => interactive && e.preventDefault()}
      className={`relative aspect-square w-full select-none overflow-hidden rounded-xs ${
        interactive ? 'touch-none' : 'touch-manipulation'
      }`}
      style={{
        border: `2px solid ${theme.border}`,
      }}
    >
      {/* 8x8 Grid */}
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {ranks.map((rank, rIdx) =>
          files.map((file, cIdx) => {
            const square = `${file}${rank}`;
            const isDark = (rIdx + cIdx) % 2 === 1;
            const piece = pieces[square];
            const isSelected = selectedSquare === square;
            const isLegalTarget = legalTargetSet.has(square);
            const isLastMove =
              lastMove && (lastMove.from === square || lastMove.to === square);
            const ann = annotationBySquare.get(square);

            return (
              <div
                key={square}
                onClick={(e) => interactive && onSquareClick?.(square, e)}
                onPointerDown={(e) => {
                  if (!interactive) return;
                  if (e.button === 2 || e.shiftKey) {
                    setRightDragStart(square);
                  }
                }}
                onPointerUp={(e) => {
                  if (!interactive) return;
                  if (e.button === 2 || (e.shiftKey && rightDragStart)) {
                    if (rightDragStart && rightDragStart !== square) {
                      onDrawArrow?.(rightDragStart, square);
                    } else if (rightDragStart === square && e.button === 2) {
                      onRightClickSquare?.(square);
                    }
                    setRightDragStart(null);
                  }
                }}
                onDragOver={(e) => {
                  if (interactive) {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  const externalPiece = e.dataTransfer.getData('text/chess-piece');
                  if (externalPiece) {
                    onExternalPieceDrop?.(externalPiece, square);
                    setDragFrom(null);
                    return;
                  }
                  if (dragFrom && dragFrom !== square) {
                    onPieceDrop?.(dragFrom, square);
                  }
                  setDragFrom(null);
                }}
                className={`relative flex items-center justify-center ${
                  interactive ? 'cursor-pointer' : ''
                }`}
                style={{
                  backgroundColor: isDark ? theme.dark : theme.light,
                }}
              >
                {/* Last Move Highlight */}
                {isLastMove && (
                  <div className="pointer-events-none absolute inset-0 bg-[#D4AF61]/30" />
                )}

                {/* Highlight Annotation (full cell color) */}
                {ann?.type === 'highlight' && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: ann.color, opacity: 0.48 }}
                  />
                )}

                {/* Selected Square Ring */}
                {isSelected && (
                  <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[#D4AF61] bg-[#D4AF61]/25" />
                )}

                {/* Circle Annotation */}
                {ann?.type === 'circle' && (
                  <div
                    className="pointer-events-none absolute inset-1 rounded-full border-[3px]"
                    style={{ borderColor: ann.color }}
                  />
                )}

                {/* Legal Move Indicator */}
                {isLegalTarget && (
                  <div
                    className={`pointer-events-none absolute z-10 rounded-full ${
                      piece
                        ? 'inset-1 border-[3px] border-[#1C221E]/35'
                        : 'h-[28%] w-[28%] bg-[#1C221E]/30'
                    }`}
                  />
                )}

                {/* Coordinate Labels */}
                {showCoordinates && cIdx === 0 && (
                  <span
                    className="pointer-events-none absolute top-0.5 start-1 text-[9px] font-bold leading-none"
                    style={{ color: isDark ? theme.coordDark : theme.coordLight }}
                  >
                    {rank}
                  </span>
                )}
                {showCoordinates && rIdx === 7 && (
                  <span
                    className="pointer-events-none absolute bottom-0.5 end-1 text-[9px] font-bold leading-none"
                    style={{ color: isDark ? theme.coordDark : theme.coordLight }}
                  >
                    {file}
                  </span>
                )}

                {/* Chess Piece */}
                {piece && (
                  <div
                    draggable={interactive && mode !== 'setup' ? true : interactive}
                    onDragStart={() => setDragFrom(square)}
                    onDragEnd={() => setDragFrom(null)}
                    className="relative z-10 flex h-full w-full items-center justify-center"
                  >
                    <ChessPieceSvg piece={piece} pieceSet={pieceSet} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* SVG Arrows Overlay */}
      {arrows.length > 0 && (
        <svg
          viewBox="0 0 800 800"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          <defs>
            {arrows.map((arrow, idx) => (
              <marker
                key={idx}
                id={`board-arrow-${idx}`}
                markerWidth="5"
                markerHeight="5"
                refX="3.6"
                refY="2.5"
                orient="auto"
              >
                <path d="M0,0 L0,5 L5,2.5 z" fill={arrow.color} />
              </marker>
            ))}
          </defs>
          {arrows.map((arrow, idx) => {
            const from = squareToCoords(arrow.from, orientation);
            const to = squareToCoords(arrow.to, orientation);
            if (from.col < 0 || to.col < 0) return null;
            const x1 = (from.col + 0.5) * 100;
            const y1 = (from.row + 0.5) * 100;
            const x2 = (to.col + 0.5) * 100;
            const y2 = (to.row + 0.5) * 100;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={arrow.color}
                strokeWidth={14}
                strokeOpacity={0.85}
                strokeLinecap="round"
                markerEnd={`url(#board-arrow-${idx})`}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
});
