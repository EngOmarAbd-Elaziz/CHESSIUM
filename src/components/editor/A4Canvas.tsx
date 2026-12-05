'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import { ChessboardView } from '@/components/chess/ChessboardView';
import {
  buildFenFromPlacement,
  FILES,
  parseFenPlacement,
  RANKS,
} from '@/lib/chessThemes';
import {
  A4_DIMENSIONS,
  ChessboardElement,
  MM_TO_PX,
  Page,
  PageElement,
} from '@/types/studio';

interface A4CanvasProps {
  page: Page;
  pageNumber: number;
  selectedElementId: string | null;
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
  showMargins: boolean;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, patch: Partial<PageElement>, commitHistory?: boolean) => void;
  onEditChessboard?: (el: ChessboardElement) => void;
  onDropPieceOnPage?: (piece: string, x: number, y: number) => void;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface InteractionState {
  mode: 'drag' | 'resize' | 'rotate';
  elementId: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRotation: number;
  handle?: ResizeHandle;
}

export function A4Canvas({
  page,
  pageNumber,
  selectedElementId,
  zoom,
  showGrid,
  showGuides,
  showMargins,
  onSelectElement,
  onUpdateElement,
  onEditChessboard,
  onDropPieceOnPage,
}: A4CanvasProps) {
  const dims = A4_DIMENSIONS[page.orientation];
  const marginPx = Math.round(page.marginMm * MM_TO_PX);

  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<{
    elId: string;
    r: number;
    c: number;
  } | null>(null);
  const [snapLines, setSnapLines] = useState<{ x?: number; y?: number }>({});
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const activeEditingTextId =
    editingTextId && editingTextId === selectedElementId ? editingTextId : null;
  const activeEditingCell =
    editingCell && editingCell.elId === selectedElementId ? editingCell : null;

  // Global pointer move / up for smooth drag, resize, rotate
  useEffect(() => {
    if (!interaction) return;

    const handleMove = (e: PointerEvent) => {
      const dx = (e.clientX - interaction.startX) / zoom;
      const dy = (e.clientY - interaction.startY) / zoom;

      if (interaction.mode === 'drag') {
        let nextX = Math.round(interaction.origX + dx);
        let nextY = Math.round(interaction.origY + dy);
        let guideX: number | undefined;
        let guideY: number | undefined;

        if (showGuides) {
          const threshold = 6;
          const centerX = dims.width / 2;
          const centerY = dims.height / 2;
          const elCenterX = nextX + interaction.origW / 2;
          const elCenterY = nextY + interaction.origH / 2;

          if (Math.abs(elCenterX - centerX) < threshold) {
            nextX = Math.round(centerX - interaction.origW / 2);
            guideX = centerX;
          } else if (Math.abs(nextX - marginPx) < threshold) {
            nextX = marginPx;
            guideX = marginPx;
          } else if (
            Math.abs(nextX + interaction.origW - (dims.width - marginPx)) < threshold
          ) {
            nextX = dims.width - marginPx - interaction.origW;
            guideX = dims.width - marginPx;
          }

          if (Math.abs(elCenterY - centerY) < threshold) {
            nextY = Math.round(centerY - interaction.origH / 2);
            guideY = centerY;
          } else if (Math.abs(nextY - marginPx) < threshold) {
            nextY = marginPx;
            guideY = marginPx;
          } else if (
            Math.abs(nextY + interaction.origH - (dims.height - marginPx)) < threshold
          ) {
            nextY = dims.height - marginPx - interaction.origH;
            guideY = dims.height - marginPx;
          }
        }

        setSnapLines({ x: guideX, y: guideY });
        onUpdateElement(interaction.elementId, { x: nextX, y: nextY }, false);
      } else if (interaction.mode === 'resize' && interaction.handle) {
        const minW = 24;
        const minH = 12;
        let x = interaction.origX;
        let y = interaction.origY;
        let w = interaction.origW;
        let h = interaction.origH;
        const handle = interaction.handle;

        if (handle.includes('e')) {
          w = Math.max(minW, Math.round(interaction.origW + dx));
        }
        if (handle.includes('s')) {
          h = Math.max(minH, Math.round(interaction.origH + dy));
        }
        if (handle.includes('w')) {
          const newW = Math.max(minW, Math.round(interaction.origW - dx));
          x = Math.round(interaction.origX + (interaction.origW - newW));
          w = newW;
        }
        if (handle.includes('n')) {
          const newH = Math.max(minH, Math.round(interaction.origH - dy));
          y = Math.round(interaction.origY + (interaction.origH - newH));
          h = newH;
        }

        onUpdateElement(interaction.elementId, { x, y, width: w, height: h }, false);
      } else if (interaction.mode === 'rotate') {
        const rect = pageRef.current?.getBoundingClientRect();
        if (!rect) return;
        const cx =
          rect.left + (interaction.origX + interaction.origW / 2) * zoom;
        const cy =
          rect.top + (interaction.origY + interaction.origH / 2) * zoom;
        const angleRad = Math.atan2(e.clientY - cy, e.clientX - cx);
        let angleDeg = Math.round((angleRad * 180) / Math.PI + 90);
        if (e.shiftKey) {
          angleDeg = Math.round(angleDeg / 15) * 15;
        }
        onUpdateElement(interaction.elementId, { rotation: angleDeg }, false);
      }
    };

    const handleUp = () => {
      setSnapLines({});
      // Commit final state to undo history
      onUpdateElement(interaction.elementId, {}, true);
      setInteraction(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [interaction, zoom, showGuides, dims.width, dims.height, marginPx, onUpdateElement]);

  const sortedElements = [...page.elements].sort((a, b) => a.zIndex - b.zIndex);

  const startDrag = (e: React.PointerEvent, el: PageElement) => {
    e.stopPropagation();
    onSelectElement(el.id);
    if (el.locked || activeEditingTextId === el.id) return;
    setInteraction({
      mode: 'drag',
      elementId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRotation: el.rotation,
    });
  };

  const startResize = (
    e: React.PointerEvent,
    el: PageElement,
    handle: ResizeHandle
  ) => {
    e.stopPropagation();
    if (el.locked) return;
    setInteraction({
      mode: 'resize',
      elementId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRotation: el.rotation,
      handle,
    });
  };

  const startRotate = (e: React.PointerEvent, el: PageElement) => {
    e.stopPropagation();
    if (el.locked) return;
    setInteraction({
      mode: 'rotate',
      elementId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRotation: el.rotation,
    });
  };

  const renderElementContent = (el: PageElement) => {
    if (el.type === 'text') {
      const isEditing = activeEditingTextId === el.id;
      const commonStyle: React.CSSProperties = {
        fontFamily: el.style.fontFamily,
        fontSize: el.style.fontSize,
        fontWeight: el.style.fontWeight,
        fontStyle: el.style.fontStyle,
        textDecoration: el.style.textDecoration ?? 'none',
        textAlign: el.style.textAlign,
        color: el.style.color,
        backgroundColor: el.style.backgroundColor,
        lineHeight: el.style.lineHeight,
        letterSpacing: `${el.style.letterSpacing}px`,
        padding: el.style.padding,
        borderRadius: el.style.borderRadius ?? 0,
        border:
          el.style.borderWidth && el.style.borderWidth > 0
            ? `${el.style.borderWidth}px solid ${el.style.borderColor ?? '#D8D0C0'}`
            : undefined,
      };

      if (isEditing) {
        return (
          <textarea
            value={el.content}
            dir={el.style.direction ?? 'auto'}
            onChange={(e) =>
              onUpdateElement(el.id, { content: e.target.value }, false)
            }
            onBlur={() => {
              setEditingTextId(null);
              onUpdateElement(el.id, {}, true);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            autoFocus
            className="h-full w-full resize-none bg-transparent focus:outline-none"
            style={commonStyle}
          />
        );
      }

      return (
        <div
          dir={el.style.direction ?? 'auto'}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!el.locked) setEditingTextId(el.id);
          }}
          className="h-full w-full overflow-hidden whitespace-pre-wrap break-words select-none"
          style={commonStyle}
        >
          {el.content || 'Double-click to edit text'}
        </div>
      );
    }

    if (el.type === 'image') {
      return (
        <div
          className="h-full w-full overflow-hidden select-none"
          style={{
            borderRadius: el.borderRadius,
            border:
              el.borderWidth && el.borderWidth > 0
                ? `${el.borderWidth}px solid ${el.borderColor ?? '#D8D0C0'}`
                : undefined,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={el.src}
            alt={el.alt}
            draggable={false}
            className="h-full w-full"
            style={{
              objectFit: el.objectFit,
              objectPosition: `${el.crop.x}% ${el.crop.y}%`,
              transform: `scale(${el.crop.scale})`,
            }}
          />
        </div>
      );
    }

    if (el.type === 'shape') {
      if (el.shapeKind === 'line' || el.shapeKind === 'arrow') {
        const markerId = `arrow-${el.id}`;
        return (
          <svg
            viewBox={`0 0 ${Math.max(10, el.width)} ${Math.max(10, el.height)}`}
            className="h-full w-full overflow-visible"
          >
            {el.shapeKind === 'arrow' && (
              <defs>
                <marker
                  id={markerId}
                  markerWidth="10"
                  markerHeight="10"
                  refX="8"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L9,3 z" fill={el.stroke} />
                </marker>
              </defs>
            )}
            <line
              x1={2}
              y1={el.height / 2}
              x2={Math.max(4, el.width - 4)}
              y2={el.height / 2}
              stroke={el.stroke}
              strokeWidth={Math.max(1, el.strokeWidth)}
              markerEnd={el.shapeKind === 'arrow' ? `url(#${markerId})` : undefined}
            />
          </svg>
        );
      }

      if (el.shapeKind === 'divider') {
        return (
          <div className="flex h-full w-full items-center">
            <div
              className="w-full"
              style={{
                height: Math.max(2, el.strokeWidth),
                backgroundColor: el.fill || el.stroke,
                borderRadius: el.borderRadius,
              }}
            />
          </div>
        );
      }

      return (
        <div
          className="h-full w-full"
          style={{
            backgroundColor: el.fill,
            border: `${el.strokeWidth}px solid ${el.stroke}`,
            borderRadius: el.shapeKind === 'circle' ? '9999px' : el.borderRadius,
          }}
        />
      );
    }

    if (el.type === 'table') {
      return (
        <div className="h-full w-full overflow-hidden">
          <table
            className="h-full w-full border-collapse table-fixed"
            style={{ fontSize: el.fontSize }}
          >
            <tbody>
              {el.cells.map((row, rIdx) => {
                const isHeader = el.hasHeaderRow && rIdx === 0;
                const bg = isHeader
                  ? el.headerBg
                  : rIdx % 2 === 1
                    ? el.altRowBg
                    : el.cellBg;
                const color = isHeader ? el.headerColor : el.textColor;

                return (
                  <tr key={rIdx} style={{ backgroundColor: bg, color }}>
                    {row.map((cell, cIdx) => {
                      const isCellEditing =
                        activeEditingCell?.elId === el.id &&
                        activeEditingCell.r === rIdx &&
                        activeEditingCell.c === cIdx;
                      return (
                        <td
                          key={cIdx}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            if (!el.locked) {
                              setEditingCell({ elId: el.id, r: rIdx, c: cIdx });
                            }
                          }}
                          className="border px-2 py-1 align-middle overflow-hidden text-ellipsis"
                          style={{
                            borderColor: el.borderColor,
                            fontWeight: isHeader ? 600 : 400,
                          }}
                        >
                          {isCellEditing ? (
                            <input
                              type="text"
                              value={cell}
                              autoFocus
                              onPointerDown={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                const nextCells = el.cells.map((r, ri) =>
                                  ri === rIdx
                                    ? r.map((c, ci) =>
                                        ci === cIdx ? e.target.value : c
                                      )
                                    : r
                                );
                                onUpdateElement(
                                  el.id,
                                  { cells: nextCells },
                                  false
                                );
                              }}
                              onBlur={() => {
                                setEditingCell(null);
                                onUpdateElement(el.id, {}, true);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  setEditingCell(null);
                                  onUpdateElement(el.id, {}, true);
                                }
                              }}
                              className="w-full bg-transparent focus:outline-none"
                            />
                          ) : (
                            <span className="block truncate select-none">
                              {cell}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (el.type === 'chessboard') {
      return (
        <div
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!el.locked) onEditChessboard?.(el);
          }}
          className="flex h-full w-full flex-col items-center justify-between"
        >
          <div className="w-full flex-1 flex items-center justify-center overflow-hidden">
            <div className="w-full max-h-full aspect-square">
              <ChessboardView
                fen={el.fen}
                orientation={el.orientation}
                boardTheme={el.boardTheme}
                pieceSet={el.pieceSet}
                showCoordinates={el.showCoordinates}
                arrows={el.arrows}
                annotations={el.annotations}
              />
            </div>
          </div>
          {el.caption && (
            <div className="mt-1 w-full truncate text-center font-serif text-[11px] italic text-[#3C443E]">
              {el.caption}
            </div>
          )}
        </div>
      );
    }

    if (el.type === 'piece') {
      return (
        <div className="flex h-full w-full items-center justify-center select-none">
          <ChessPieceSvg
            piece={el.piece}
            pieceSet={el.pieceSet}
            className="h-full w-full"
          />
        </div>
      );
    }

    return null;
  };

  const handles: { key: ResizeHandle; className: string }[] = [
    { key: 'nw', className: '-top-1.5 -left-1.5 cursor-nwse-resize' },
    { key: 'n', className: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { key: 'ne', className: '-top-1.5 -right-1.5 cursor-nesw-resize' },
    { key: 'e', className: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
    { key: 'se', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
    { key: 's', className: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { key: 'sw', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
    { key: 'w', className: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
  ];

  return (
    <div
      dir="ltr"
      className="flex-1 overflow-auto bg-[#E8E3D8] studio-canvas-desk p-8 sm:p-12"
      onPointerDown={() => onSelectElement(null)}
    >
      <div
        className="relative mx-auto transition-transform duration-100"
        style={{
          width: dims.width * zoom,
          height: dims.height * zoom,
        }}
      >
        {/* Scaled A4 Page */}
        <div
          ref={pageRef}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('text/chess-piece')) {
              e.preventDefault();
            }
          }}
          onDrop={(e) => {
            const piece = e.dataTransfer.getData('text/chess-piece');
            if (!piece || !pageRef.current) return;
            e.preventDefault();
            const rect = pageRef.current.getBoundingClientRect();
            const pageX = (e.clientX - rect.left) / zoom;
            const pageY = (e.clientY - rect.top) / zoom;

            // Check if dropped onto any ChessboardElement on the page
            const targetBoard = [...page.elements]
              .reverse()
              .find(
                (el): el is ChessboardElement =>
                  el.type === 'chessboard' &&
                  !el.locked &&
                  pageX >= el.x &&
                  pageX <= el.x + el.width &&
                  pageY >= el.y &&
                  pageY <= el.y + el.width
              );

            if (targetBoard) {
              const relX = (pageX - targetBoard.x) / targetBoard.width;
              const relY = (pageY - targetBoard.y) / targetBoard.width;
              const col = Math.min(7, Math.max(0, Math.floor(relX * 8)));
              const row = Math.min(7, Math.max(0, Math.floor(relY * 8)));
              const files =
                targetBoard.orientation === 'white'
                  ? [...FILES]
                  : [...FILES].reverse();
              const ranks =
                targetBoard.orientation === 'white'
                  ? [...RANKS]
                  : [...RANKS].reverse();
              const square = `${files[col]}${ranks[row]}`;
              const map = parseFenPlacement(targetBoard.fen);
              map[square] = piece;
              const turn = (targetBoard.fen.split(' ')[1] as 'w' | 'b') || 'w';
              const nextFen = buildFenFromPlacement(map, turn);
              onUpdateElement(targetBoard.id, { fen: nextFen }, true);
              onSelectElement(targetBoard.id);
              return;
            }

            onDropPieceOnPage?.(piece, Math.round(pageX - 28), Math.round(pageY - 28));
          }}
          className="relative origin-top-left shadow-[0_14px_40px_rgba(24,28,25,0.16)] ring-1 ring-[#D4CCBA]"
          style={{
            width: dims.width,
            height: dims.height,
            transform: `scale(${zoom})`,
            backgroundColor: page.backgroundColor,
          }}
        >
          {/* Optional Grid */}
          {showGrid && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(53,94,75,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(53,94,75,0.08) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
          )}

          {/* Optional Margins Frame */}
          {showMargins && (
            <div
              className="pointer-events-none absolute border border-dashed border-[#355E4B]/30"
              style={{
                left: marginPx,
                top: marginPx,
                right: marginPx,
                bottom: marginPx,
              }}
            />
          )}

          {/* Header */}
          {page.showHeader && (
            <div
              className="pointer-events-none absolute inset-x-0 top-6 flex items-center justify-between border-b border-[#E7E1D4] pb-1.5 text-[10px] tracking-wider text-[#7A827C] uppercase"
              style={{ paddingLeft: marginPx, paddingRight: marginPx }}
            >
              <span>{page.headerText}</span>
              <span>A4</span>
            </div>
          )}

          {/* Footer & Page Number */}
          {(page.showFooter || page.showPageNumber) && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-5 flex items-center justify-between border-t border-[#E7E1D4] pt-1.5 text-[10px] text-[#7A827C]"
              style={{ paddingLeft: marginPx, paddingRight: marginPx }}
            >
              <span>{page.showFooter ? page.footerText : ''}</span>
              <span className="font-mono">
                {page.showPageNumber ? pageNumber : ''}
              </span>
            </div>
          )}

          {/* Snap Guides */}
          {snapLines.x !== undefined && (
            <div
              className="pointer-events-none absolute inset-y-0 z-40 w-px bg-[#C59B43]"
              style={{ left: snapLines.x }}
            />
          )}
          {snapLines.y !== undefined && (
            <div
              className="pointer-events-none absolute inset-x-0 z-40 h-px bg-[#C59B43]"
              style={{ top: snapLines.y }}
            />
          )}

          {/* Elements */}
          {sortedElements.map((el) => {
            const isSelected = el.id === selectedElementId;
            return (
              <div
                key={el.id}
                onPointerDown={(e) => startDrag(e, el)}
                className={`absolute ${
                  el.locked ? 'cursor-default' : 'cursor-move'
                }`}
                style={{
                  left: el.x,
                  top: el.y,
                  width: el.width,
                  height: el.height,
                  opacity: el.opacity,
                  zIndex: el.zIndex,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                  outline: isSelected
                    ? el.locked
                      ? '1.5px dashed #8B6F32'
                      : '1.5px solid #355E4B'
                    : undefined,
                }}
              >
                {renderElementContent(el)}

                {/* Selection Handles */}
                {isSelected && !el.locked && activeEditingTextId !== el.id && (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => startRotate(e, el)}
                      title="Rotate"
                      className="absolute -top-7 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border border-[#355E4B] bg-white text-[#355E4B] shadow-xs hover:bg-[#355E4B] hover:text-white"
                    >
                      <RotateCw className="h-3 w-3" />
                    </button>

                    {handles.map((h) => (
                      <div
                        key={h.key}
                        onPointerDown={(e) => startResize(e, el, h.key)}
                        className={`absolute h-2.5 w-2.5 rounded-xs border border-[#355E4B] bg-white shadow-2xs ${h.className}`}
                      />
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
