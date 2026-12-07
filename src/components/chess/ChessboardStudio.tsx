'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  ArrowUpRight,
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  FlipVertical,
  Highlighter,
  Keyboard,
  Maximize2,
  Minimize2,
  MousePointer,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  pushHistoryState,
  redoHistoryState,
  undoHistoryState,
} from '@/lib/boardHistory';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import { ChessboardView } from '@/components/chess/ChessboardView';
import {
  isPromotionMove,
  PendingPromotion,
  PromotionModal,
  PromotionPiece,
} from '@/components/chess/PromotionModal';
import {
  CHESS_STUDY_LIBRARY,
  ChessStudyCategory,
} from '@/lib/chessLibraryData';
import {
  BOARD_THEMES,
  buildFenFromPlacement,
  generateBoardSvgString,
  parseFenPlacement,
  PIECE_UNICODE,
} from '@/lib/chessThemes';
import { UI_STRINGS } from '@/lib/i18n';
import {
  BoardAnnotation,
  BoardArrow,
  BoardThemeId,
  Locale,
  PieceSetId,
} from '@/types/studio';

export interface ChessboardState {
  fen: string;
  pgn: string;
  orientation: 'white' | 'black';
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  arrows: BoardArrow[];
  annotations: BoardAnnotation[];
}

interface ChessboardStudioProps {
  locale: Locale;
  value: ChessboardState;
  diagramOnly?: boolean;
  onChange: (next: ChessboardState) => void;
}

const PALETTE_PIECES = [
  'wK',
  'wQ',
  'wR',
  'wB',
  'wN',
  'wP',
  'bK',
  'bQ',
  'bR',
  'bB',
  'bN',
  'bP',
] as const;

const ANNOTATION_COLORS = [
  { key: '1', labelEn: 'Gold', labelAr: 'ذهبي', color: '#C59B43' },
  { key: '2', labelEn: 'Emerald', labelAr: 'أخضر', color: '#355E4B' },
  { key: '3', labelEn: 'Crimson', labelAr: 'أحمر', color: '#B84A39' },
  { key: '4', labelEn: 'Blue', labelAr: 'أزرق', color: '#3B6E8C' },
];

const PIECE_VALUES: Record<string, number> = {
  Q: 9,
  R: 5,
  B: 3,
  N: 3,
  P: 1,
};

export function ChessboardStudio({
  locale,
  value,
  diagramOnly = false,
  onChange,
}: ChessboardStudioProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';

  const [mode, setMode] = useState<'play' | 'setup'>(diagramOnly ? 'setup' : 'play');
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [setupBrush, setSetupBrush] = useState<string>('wQ');
  const [annotateColor, setAnnotateColor] = useState<string>('#C59B43');
  const [fenInput, setFenInput] = useState<string>(value.fen);
  const [pgnInput, setPgnInput] = useState<string>(value.pgn);
  const [error, setError] = useState<string>('');
  const [copiedFen, setCopiedFen] = useState(false);
  const [currentPly, setCurrentPly] = useState<number>(-1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [studyCat, setStudyCat] = useState<ChessStudyCategory>('openings');
  const [studyNote, setStudyNote] = useState<string>('');
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [showMobileFsTools, setShowMobileFsTools] = useState(false);
  const [touchTool, setTouchTool] = useState<'move' | 'arrow' | 'highlight'>('move');
  const [arrowOrigin, setArrowOrigin] = useState<string | null>(null);
  const [historyPast, setHistoryPast] = useState<ChessboardState[]>([]);
  const [historyFuture, setHistoryFuture] = useState<ChessboardState[]>([]);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  const commitBoardChange = useCallback(
    (nextState: ChessboardState) => {
      const nextStack = pushHistoryState(
        { past: historyPast, present: value, future: historyFuture },
        nextState
      );
      setHistoryPast(nextStack.past);
      setHistoryFuture(nextStack.future);
      onChange(nextState);
    },
    [historyFuture, historyPast, onChange, value]
  );

  const canUndo = historyPast.length > 0;
  const canRedo = historyFuture.length > 0;

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const nextStack = undoHistoryState({
      past: historyPast,
      present: value,
      future: historyFuture,
    });
    setHistoryPast(nextStack.past);
    setHistoryFuture(nextStack.future);
    setFenInput(nextStack.present.fen);
    setPgnInput(nextStack.present.pgn);
    setSelectedSquare(null);
    setPendingPromotion(null);
    onChange(nextStack.present);
  }, [historyFuture, historyPast, onChange, value]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const nextStack = redoHistoryState({
      past: historyPast,
      present: value,
      future: historyFuture,
    });
    setHistoryPast(nextStack.past);
    setHistoryFuture(nextStack.future);
    setFenInput(nextStack.present.fen);
    setPgnInput(nextStack.present.pgn);
    setSelectedSquare(null);
    setPendingPromotion(null);
    onChange(nextStack.present);
  }, [historyFuture, historyPast, onChange, value]);

  const enterFullscreen = useCallback(async () => {
    setIsFullscreen(true);
    try {
      if (fullscreenRef.current && !document.fullscreenElement) {
        await fullscreenRef.current.requestFullscreen?.();
      }
    } catch {
      // Fallback to CSS fixed fullscreen overlay when Fullscreen API is unavailable
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    setIsFullscreen(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const chessInstance = useMemo(() => {
    const c = new Chess();
    try {
      c.load(value.fen);
    } catch {
      // fallback to default
    }
    return c;
  }, [value.fen]);

  const moveHistory = useMemo(() => {
    const c = new Chess();
    if (!value.pgn) return [];
    try {
      c.loadPgn(value.pgn);
      return c.history({ verbose: true });
    } catch {
      return [];
    }
  }, [value.pgn]);

  const legalTargets = useMemo(() => {
    if (mode !== 'play' || !selectedSquare) return [];
    try {
      const c = new Chess(value.fen);
      return c
        .moves({ square: selectedSquare as Square, verbose: true })
        .map((m) => m.to);
    } catch {
      return [];
    }
  }, [mode, selectedSquare, value.fen]);

  const jumpToPly = useCallback(
    (plyIndex: number) => {
      const c = new Chess();
      const clamped = Math.max(-1, Math.min(moveHistory.length - 1, plyIndex));
      for (let i = 0; i <= clamped; i++) {
        const m = moveHistory[i];
        if (m) c.move(m.san);
      }
      const nextFen = c.fen();
      setCurrentPly(clamped);
      setFenInput(nextFen);
      onChange({ ...value, fen: nextFen });
    },
    [moveHistory, onChange, value]
  );

  // Safe auto-replay effect (never calls parent setState inside another state updater)
  useEffect(() => {
    if (!isAutoPlaying || moveHistory.length === 0) return;
    const timer = setTimeout(() => {
      const next = currentPly + 1;
      if (next >= moveHistory.length) {
        setIsAutoPlaying(false);
      } else {
        jumpToPly(next);
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [isAutoPlaying, currentPly, moveHistory.length, jumpToPly]);

  // Unified Keyboard Shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        void exitFullscreen();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        jumpToPly(currentPly - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        jumpToPly(currentPly + 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setIsAutoPlaying(false);
        jumpToPly(-1);
      } else if (e.key === 'End') {
        e.preventDefault();
        setIsAutoPlaying(false);
        jumpToPly(moveHistory.length - 1);
      } else if (e.key.toLowerCase() === 'f' && e.shiftKey) {
        e.preventDefault();
        if (isFullscreen) {
          void exitFullscreen();
        } else {
          void enterFullscreen();
        }
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        commitBoardChange({
          ...value,
          orientation: value.orientation === 'white' ? 'black' : 'white',
        });
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        commitBoardChange({ ...value, arrows: [], annotations: [] });
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const found = ANNOTATION_COLORS.find((c) => c.key === e.key);
        if (found) setAnnotateColor(found.color);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [commitBoardChange, currentPly, enterFullscreen, exitFullscreen, handleRedo, handleUndo, isFullscreen, jumpToPly, moveHistory.length, value]);

  const toggleSquareAnnotation = (
    square: string,
    annType: 'circle' | 'highlight'
  ) => {
    const exists = value.annotations.find(
      (a) => a.square === square && a.type === annType
    );
    const nextAnnotations = exists
      ? value.annotations.filter(
          (a) => !(a.square === square && a.type === annType)
        )
      : [
          ...value.annotations.filter((a) => a.square !== square),
          { square, type: annType, color: annotateColor },
        ];
    commitBoardChange({ ...value, annotations: nextAnnotations });
  };

  const executePlayMove = (
    from: string,
    to: string,
    promotion?: PromotionPiece
  ) => {
    try {
      const c = new Chess(value.fen);
      if (!promotion && isPromotionMove(c, from, to)) {
        setPendingPromotion({ from, to, color: c.turn() });
        return;
      }
      const move = c.move({ from, to, promotion: promotion ?? 'q' });
      if (move) {
        let nextPgn = c.pgn();
        try {
          const pgnGame = new Chess();
          if (value.pgn) pgnGame.loadPgn(value.pgn);
          else pgnGame.load(value.fen);
          pgnGame.move({ from, to, promotion: promotion ?? 'q' });
          nextPgn = pgnGame.pgn();
        } catch {
          // fallback
        }
        const nextFen = c.fen();
        setFenInput(nextFen);
        setPgnInput(nextPgn);
        commitBoardChange({ ...value, fen: nextFen, pgn: nextPgn });
        setSelectedSquare(null);
        setPendingPromotion(null);
      }
    } catch {
      // illegal move ignored
    }
  };

  const handleSquareClick = (square: string, e?: React.MouseEvent) => {
    setError('');

    // Alt+Click or Ctrl/Cmd+Click toggles a circle in unified mode
    if (e && (e.altKey || e.ctrlKey || e.metaKey)) {
      toggleSquareAnnotation(square, 'circle');
      return;
    }

    // Touch-friendly explicit Highlight mode
    if (touchTool === 'highlight') {
      toggleSquareAnnotation(square, 'highlight');
      return;
    }

    // Touch-friendly explicit Arrow mode (tap origin square, then target square)
    if (touchTool === 'arrow') {
      if (!arrowOrigin) {
        setArrowOrigin(square);
        setSelectedSquare(square);
      } else if (arrowOrigin === square) {
        setArrowOrigin(null);
        setSelectedSquare(null);
      } else {
        handleDrawArrow(arrowOrigin, square);
        setArrowOrigin(null);
        setSelectedSquare(null);
      }
      return;
    }

    if (mode === 'play') {
      if (selectedSquare && legalTargets.includes(square as Square)) {
        executePlayMove(selectedSquare, square);
        return;
      }

      const pieces = parseFenPlacement(value.fen);
      if (pieces[square]) {
        setSelectedSquare(square === selectedSquare ? null : square);
      } else {
        setSelectedSquare(null);
      }
      return;
    }

    if (mode === 'setup') {
      const map = parseFenPlacement(value.fen);
      if (setupBrush === 'erase') {
        if (!map[square]) return;
        delete map[square];
      } else if (map[square]) {
        // Never overwrite an occupied square in diagram mode
        setError(
          isAr
            ? 'هذا المربع مشغول بقطعة أخرى — احذفها أو حرّكها أولاً.'
            : 'Square is occupied — move or delete the existing piece first.'
        );
        return;
      } else {
        map[square] = setupBrush;
      }
      const turn = (value.fen.split(' ')[1] as 'w' | 'b') || 'w';
      const nextFen = buildFenFromPlacement(map, turn);
      setFenInput(nextFen);
      setPgnInput('');
      commitBoardChange({ ...value, fen: nextFen, pgn: '' });
    }
  };

  const handlePieceDrop = (from: string, to: string) => {
    setError('');
    if (from === to) return;
    if (mode === 'play') {
      executePlayMove(from, to);
      return;
    }

    if (mode === 'setup') {
      const map = parseFenPlacement(value.fen);
      const piece = map[from];
      if (!piece) return;
      if (map[to]) {
        setError(
          isAr
            ? 'المربع المستهدف مشغول — حرّك أو احذف القطعة الموجودة أولاً.'
            : 'Target square is occupied — move or delete the existing piece first.'
        );
        return;
      }
      delete map[from];
      map[to] = piece;
      const turn = (value.fen.split(' ')[1] as 'w' | 'b') || 'w';
      const nextFen = buildFenFromPlacement(map, turn);
      setFenInput(nextFen);
      commitBoardChange({ ...value, fen: nextFen, pgn: '' });
    }
  };

  const handleExternalPieceDrop = (piece: string, toSquare: string) => {
    setError('');
    const map = parseFenPlacement(value.fen);
    if (piece === 'erase') {
      if (!map[toSquare]) return;
      delete map[toSquare];
    } else if (map[toSquare]) {
      setError(
        isAr
          ? 'هذا المربع مشغول بقطعة أخرى — احذفها أو حرّكها أولاً.'
          : 'Square is occupied — move or delete the existing piece first.'
      );
      return;
    } else {
      map[toSquare] = piece;
    }
    const turn = (value.fen.split(' ')[1] as 'w' | 'b') || 'w';
    const nextFen = buildFenFromPlacement(map, turn);
    setFenInput(nextFen);
    setPgnInput('');
    commitBoardChange({ ...value, fen: nextFen, pgn: '' });
  };

  const handleDrawArrow = (from: string, to: string) => {
    const exists = value.arrows.find((a) => a.from === from && a.to === to);
    const nextArrows = exists
      ? value.arrows.filter((a) => !(a.from === from && a.to === to))
      : [...value.arrows, { from, to, color: annotateColor }];
    commitBoardChange({ ...value, arrows: nextArrows });
  };

  const handleLoadFen = () => {
    try {
      const c = new Chess();
      c.load(fenInput.trim());
      const nextFen = c.fen();
      setError('');
      setPgnInput('');
      commitBoardChange({ ...value, fen: nextFen, pgn: '' });
    } catch {
      setError(isAr ? 'نص FEN غير صالح.' : 'Invalid FEN string.');
    }
  };

  const handleLoadPgn = () => {
    try {
      const c = new Chess();
      c.loadPgn(pgnInput.trim());
      const nextFen = c.fen();
      const nextPgn = c.pgn();
      setError('');
      setFenInput(nextFen);
      setCurrentPly(c.history().length - 1);
      commitBoardChange({ ...value, fen: nextFen, pgn: nextPgn });
    } catch {
      setError(isAr ? 'تدوين PGN غير صالح.' : 'Invalid PGN notation.');
    }
  };

  const materialBalance = useMemo(() => {
    const map = parseFenPlacement(value.fen);
    let white = 0;
    let black = 0;
    Object.values(map).forEach((code) => {
      const val = PIECE_VALUES[code[1]] ?? 0;
      if (code[0] === 'w') white += val;
      else black += val;
    });
    const diff = white - black;
    if (diff === 0) return isAr ? 'متعادل' : 'Equal';
    return diff > 0
      ? `+${diff} ${isAr ? 'للأبيض' : 'White'}`
      : `+${Math.abs(diff)} ${isAr ? 'للأسود' : 'Black'}`;
  }, [value.fen, isAr]);

  const handleExportSvg = () => {
    const svg = generateBoardSvgString({ ...value, size: 800 });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chess-diagram.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    const svg = generateBoardSvgString({ ...value, size: 1024 });
    const img = new Image();
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'chess-diagram.png';
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const turn = chessInstance.turn();
  const categoryItems = CHESS_STUDY_LIBRARY.filter(
    (item) => item.category === studyCat
  );

  return (
    <div
      ref={fullscreenRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[105] flex h-[100dvh] w-screen flex-col overflow-hidden studio-bg px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4'
          : 'grid w-full min-w-0 gap-5 sm:gap-6 lg:grid-cols-12'
      }
    >
      {/* Left / Main: Unified Interactive 8x8 Board + Fullscreen Controls */}
      <div
        className={
          isFullscreen
            ? 'flex h-full min-h-0 min-w-0 w-full flex-col gap-2.5 sm:gap-3 overflow-hidden'
            : 'min-w-0 w-full lg:col-span-7 space-y-3'
        }
      >
        {/* Mode Switcher + Annotation Color Picker + Fullscreen Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border studio-border studio-surface p-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {!diagramOnly && (
              <button
                type="button"
                onClick={() => {
                  setMode('play');
                  setSelectedSquare(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'play'
                    ? 'bg-[#1C221E] text-[#FAF7F0]'
                    : 'studio-text-muted'
                }`}
              >
                <Play className="h-3.5 w-3.5 shrink-0 text-[#D4AF61]" />
                <span className="sm:hidden">{isAr ? 'لعب' : 'Play'}</span>
                <span className="hidden sm:inline">
                  {isAr ? 'اللعب والأسهم والتظليل' : 'Play, Arrows & Highlights'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('setup');
                setSelectedSquare(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'setup'
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'studio-text-muted'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D4AF61]" />
              <span className="sm:hidden">{isAr ? 'إعداد' : 'Setup'}</span>
              <span className="hidden sm:inline">
                {diagramOnly
                  ? isAr
                    ? 'وضع تركيب المخطط (بدون قواعد اللعب)'
                    : 'Diagram Composition Mode'
                  : t.boardModeSetup}
              </span>
            </button>
          </div>

          {/* Annotation Color Dots + Clear + Fullscreen */}
          <div className="flex items-center gap-1.5 px-1">
            {ANNOTATION_COLORS.map((c) => (
              <button
                key={c.color}
                type="button"
                title={`${isAr ? c.labelAr : c.labelEn} (${c.key})`}
                onClick={() => setAnnotateColor(c.color)}
                className={`h-5 w-5 rounded-full border-2 transition-transform ${
                  annotateColor === c.color
                    ? 'border-[#1C221E] scale-115'
                    : 'border-transparent opacity-75'
                }`}
                style={{ backgroundColor: c.color }}
              />
            ))}
            {(value.arrows.length > 0 || value.annotations.length > 0) && (
              <button
                type="button"
                onClick={() => commitBoardChange({ ...value, arrows: [], annotations: [] })}
                className="ms-1 text-[11px] font-medium text-red-600 hover:underline"
              >
                {t.clearAnnotations}
              </button>
            )}
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title={isAr ? 'تراجع (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
              aria-label={isAr ? 'تراجع' : 'Undo'}
              className="ms-1 rounded-lg border studio-border p-1.5 studio-text-muted hover:border-[#C59B43] disabled:opacity-35 disabled:pointer-events-none"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title={isAr ? 'إعادة (Ctrl+Shift+Z)' : 'Redo (Ctrl+Shift+Z)'}
              aria-label={isAr ? 'إعادة' : 'Redo'}
              className="rounded-lg border studio-border p-1.5 studio-text-muted hover:border-[#C59B43] disabled:opacity-35 disabled:pointer-events-none"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowShortcutsHelp((v) => !v)}
              title={isAr ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts'}
              aria-label={isAr ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts'}
              className="ms-1 rounded-lg border studio-border p-1.5 studio-text-muted hover:border-[#C59B43]"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void (isFullscreen ? exitFullscreen() : enterFullscreen())}
              title={
                isFullscreen
                  ? isAr ? 'خروج من ملء الشاشة (Esc)' : 'Exit Fullscreen (Esc)'
                  : isAr ? 'ملء الشاشة (Shift+F)' : 'Fullscreen Board (Shift+F)'
              }
              aria-label={
                isFullscreen
                  ? isAr ? 'خروج من ملء الشاشة' : 'Exit Fullscreen'
                  : isAr ? 'ملء الشاشة' : 'Enter Fullscreen'
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                isFullscreen
                  ? 'border-[#C59B43] bg-[#C59B43] text-[#141815]'
                  : 'studio-border studio-surface-muted hover:border-[#C59B43]'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إغلاق' : 'Exit'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span className="hidden sm:inline">
                    {isAr ? 'ملء الشاشة' : 'Fullscreen'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Touch-Friendly Move / Arrow / Highlight Controls */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border studio-border studio-surface-muted px-2 py-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['move', isAr ? 'تحريك' : 'Move', MousePointer],
                ['arrow', isAr ? 'رسم سهم' : 'Draw Arrow', ArrowUpRight],
                ['highlight', isAr ? 'تظليل مربع' : 'Highlight', Highlighter],
              ] as const
            ).map(([toolId, label, Icon]) => (
              <button
                key={toolId}
                type="button"
                onClick={() => {
                  setTouchTool(toolId);
                  setArrowOrigin(null);
                  setSelectedSquare(null);
                }}
                aria-pressed={touchTool === toolId}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  touchTool === toolId
                    ? 'bg-[#C59B43] text-[#141815]'
                    : 'studio-surface border studio-border studio-text-muted hover:border-[#C59B43]'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {touchTool === 'arrow' && (
            <span className="text-[10px] font-medium text-[#C59B43]">
              {arrowOrigin
                ? isAr ? `اختر مربع النهاية (${arrowOrigin})` : `Tap target square (${arrowOrigin} → ?)`
                : isAr ? 'اختر مربع البداية' : 'Tap start square'}
            </span>
          )}
        </div>

        {showShortcutsHelp && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[#C59B43]/40 studio-surface p-3 text-[11px] shadow-md">
            <div className="grid gap-1 sm:grid-cols-2 flex-1">
              <span><strong>Shift+F</strong>: {isAr ? 'ملء الشاشة' : 'Toggle Fullscreen'}</span>
              <span><strong>Esc</strong>: {isAr ? 'خروج من ملء الشاشة' : 'Exit Fullscreen'}</span>
              <span><strong>Ctrl/Cmd+Z</strong>: {isAr ? 'تراجع' : 'Undo'}</span>
              <span><strong>Ctrl/Cmd+Shift+Z</strong>: {isAr ? 'إعادة' : 'Redo'}</span>
              <span><strong>F</strong>: {isAr ? 'قلب الرقعة' : 'Flip Board'}</span>
              <span><strong>C</strong>: {isAr ? 'مسح العلامات' : 'Clear Marks'}</span>
              <span><strong>1–4</strong>: {isAr ? 'تغيير لون التظليل' : 'Annotation Color'}</span>
              <span><strong>◀ / ▶</strong>: {isAr ? 'التنقل بين النقلات' : 'Step Moves'}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowShortcutsHelp(false)}
              aria-label="Close shortcuts"
              className="rounded p-1 studio-text-muted hover:bg-[#C59B43]/15"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div
          className={
            isFullscreen
              ? 'grid flex-1 min-h-0 grid-cols-1 items-center gap-3 overflow-hidden lg:grid-cols-[220px_minmax(0,1fr)_220px]'
              : 'space-y-3'
          }
        >
          {/* Fullscreen Left Sidebar: Piece Tray */}
          {isFullscreen && (
            <aside className="hidden lg:flex flex-col gap-3 rounded-xl border studio-border studio-surface p-3">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider studio-text-muted">
                <span>{isAr ? 'القطع' : 'Piece Tray'}</span>
                <span>12</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PALETTE_PIECES.map((p) => (
                  <div
                    key={p}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/chess-piece', p);
                    }}
                    onClick={() => {
                      setMode('setup');
                      setSetupBrush(p);
                    }}
                    title={p}
                    className={`flex h-10 cursor-grab active:cursor-grabbing items-center justify-center rounded-lg border transition-colors ${
                      mode === 'setup' && setupBrush === p
                        ? 'border-[#355E4B] bg-[#355E4B]/15 ring-1 ring-[#355E4B]'
                        : 'studio-border studio-surface-muted hover:border-[#C59B43]'
                    }`}
                  >
                    <ChessPieceSvg piece={p} pieceSet={value.pieceSet} className="h-7 w-7" />
                  </div>
                ))}
              </div>
              <div className="border-t studio-border pt-2 flex flex-col gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    commitBoardChange({
                      ...value,
                      orientation: value.orientation === 'white' ? 'black' : 'white',
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border studio-border studio-surface-muted px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
                >
                  <FlipVertical className="h-3.5 w-3.5" />
                  <span>{t.flipBoard}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const startFen = new Chess().fen();
                    setFenInput(startFen);
                    setPgnInput('');
                    setCurrentPly(-1);
                    commitBoardChange({ ...value, fen: startFen, pgn: '' });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border studio-border studio-surface-muted px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.startPos}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const emptyFen = '8/8/8/8/8/8/8/8 w - - 0 1';
                    setFenInput(emptyFen);
                    setPgnInput('');
                    setCurrentPly(-1);
                    commitBoardChange({ ...value, fen: emptyFen, pgn: '' });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border studio-border studio-surface-muted px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.emptyBoard}</span>
                </button>
              </div>
            </aside>
          )}

          {/* Centered Maximized Chessboard */}
          <div
            className={`mx-auto shadow-lg ${
              isFullscreen
                ? 'w-full max-w-[min(92vw,calc(100dvh-10rem))] lg:max-w-[min(calc(100vw-490px),calc(100dvh-6.5rem))] aspect-square'
                : 'max-w-[540px]'
            }`}
          >
            <ChessboardView
              fen={value.fen}
              orientation={value.orientation}
              boardTheme={value.boardTheme}
              pieceSet={value.pieceSet}
              showCoordinates={value.showCoordinates}
              arrows={value.arrows}
              annotations={value.annotations}
              interactive
              mode={mode}
              selectedSquare={selectedSquare}
              legalTargets={legalTargets}
              onSquareClick={handleSquareClick}
              onPieceDrop={handlePieceDrop}
              onExternalPieceDrop={handleExternalPieceDrop}
              onRightClickSquare={(sq) => toggleSquareAnnotation(sq, 'highlight')}
              onDrawArrow={handleDrawArrow}
            />
          </div>

          {/* Fullscreen Right Sidebar: Turn, Marks & Quick Controls */}
          {isFullscreen && (
            <aside className="hidden lg:flex flex-col gap-3 rounded-xl border studio-border studio-surface p-3 text-xs">
              <div className="text-[10px] font-semibold uppercase tracking-wider studio-text-muted">
                {isAr ? 'التحكم السريع' : 'Workspace Tools'}
              </div>
              <div className="flex items-center justify-between rounded-lg border studio-border studio-surface-muted px-2.5 py-2">
                <span className="studio-text-muted">{isAr ? 'الدور' : 'Turn'}</span>
                <select
                  value={turn}
                  onChange={(e) => {
                    const map = parseFenPlacement(value.fen);
                    const nextFen = buildFenFromPlacement(map, e.target.value as 'w' | 'b');
                    setFenInput(nextFen);
                    commitBoardChange({ ...value, fen: nextFen });
                  }}
                  className="rounded border studio-border bg-transparent px-1.5 py-0.5 text-xs"
                >
                  <option value="w">{isAr ? 'الأبيض' : 'White'}</option>
                  <option value="b">{isAr ? 'الأسود' : 'Black'}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider studio-text-muted">
                  {isAr ? 'لون التظليل' : 'Highlight Color'}
                </span>
                <div className="flex items-center gap-2">
                  {ANNOTATION_COLORS.map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setAnnotateColor(c.color)}
                      className={`h-6 w-6 rounded-full border-2 ${
                        annotateColor === c.color ? 'border-[#C59B43] scale-110' : 'border-transparent opacity-75'
                      }`}
                      style={{ backgroundColor: c.color }}
                      title={`${isAr ? c.labelAr : c.labelEn} (${c.key})`}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => commitBoardChange({ ...value, arrows: [], annotations: [] })}
                disabled={value.arrows.length === 0 && value.annotations.length === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border studio-border studio-surface-muted px-2.5 py-1.5 font-medium hover:border-[#C59B43] disabled:opacity-40"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>{t.clearAnnotations}</span>
              </button>
              <div className="border-t studio-border pt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border studio-border studio-surface-muted px-2 py-1.5 font-medium hover:border-[#C59B43] disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تراجع' : 'Undo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border studio-border studio-surface-muted px-2 py-1.5 font-medium hover:border-[#C59B43] disabled:opacity-35"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إعادة' : 'Redo'}</span>
                </button>
              </div>
            </aside>
          )}
        </div>

        {/* Pieces Dragger Tray (normal mode + mobile fullscreen expandable/compact tray) */}
        {isFullscreen && (
          <div className="lg:hidden flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setShowMobileFsTools((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs font-medium"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C59B43]" />
              <span>
                {showMobileFsTools
                  ? isAr ? 'إخفاء القطع والأدوات' : 'Hide Pieces & Tools'
                  : isAr ? 'إظهار القطع والأدوات' : 'Pieces & Board Tools'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                commitBoardChange({
                  ...value,
                  orientation: value.orientation === 'white' ? 'black' : 'white',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 text-xs font-medium"
            >
              <FlipVertical className="h-3.5 w-3.5" />
              <span>{t.flipBoard}</span>
            </button>
          </div>
        )}
        <div
          className={
            isFullscreen
              ? `${showMobileFsTools ? 'block' : 'hidden'} lg:hidden mx-auto w-full max-w-[460px] rounded-xl border studio-border studio-surface p-2`
              : 'mx-auto w-full max-w-[460px] rounded-xl border studio-border studio-surface p-2.5 space-y-1.5'
          }
        >
          {!isFullscreen && (
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider studio-text-muted">
              <span>{isAr ? 'اسحب القطع إلى مربعات الرقعة' : 'Drag Pieces onto Board Cells'}</span>
              <span className="font-normal">12</span>
            </div>
          )}
          <div className="grid grid-cols-6 gap-1">
            {PALETTE_PIECES.map((p) => (
              <div
                key={p}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/chess-piece', p);
                }}
                onClick={() => {
                  setMode('setup');
                  setSetupBrush(p);
                }}
                title={p}
                className={`flex h-9 cursor-grab active:cursor-grabbing items-center justify-center rounded-lg border transition-colors ${
                  mode === 'setup' && setupBrush === p
                    ? 'border-[#355E4B] bg-[#355E4B]/15 ring-1 ring-[#355E4B]'
                    : 'studio-border studio-surface-muted hover:border-[#C59B43]'
                }`}
              >
                <ChessPieceSvg piece={p} pieceSet={value.pieceSet} className="h-7 w-7" />
              </div>
            ))}
          </div>
        </div>

        {/* Board Action Bar (normal mode) */}
        {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                commitBoardChange({
                  ...value,
                  orientation: value.orientation === 'white' ? 'black' : 'white',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
            >
              <FlipVertical className="h-3.5 w-3.5" />
              <span>{t.flipBoard}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const startFen = new Chess().fen();
                setFenInput(startFen);
                setPgnInput('');
                setCurrentPly(-1);
                commitBoardChange({ ...value, fen: startFen, pgn: '' });
              }}
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.startPos}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const emptyFen = '8/8/8/8/8/8/8/8 w - - 0 1';
                setFenInput(emptyFen);
                setPgnInput('');
                setCurrentPly(-1);
                commitBoardChange({ ...value, fen: emptyFen, pgn: '' });
              }}
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.emptyBoard}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
            >
              <Download className="h-3.5 w-3.5 text-[#355E4B]" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-2.5 py-1.5 font-medium hover:border-[#C59B43]"
            >
              <Download className="h-3.5 w-3.5 text-[#C59B43]" />
              <span>PNG</span>
            </button>
          </div>
        </div>
        )}

        {/* Mouse & Keyboard Shortcuts Instructions (normal mode) */}
        {!isFullscreen && (
        <div className="rounded-xl border studio-border studio-surface-muted p-3 text-[11px] space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <Keyboard className="h-3.5 w-3.5 text-[#C59B43]" />
            <span>
              {isAr
                ? 'اختصارات الماوس ولوحة المفاتيح'
                : 'Mouse & Keyboard Shortcuts'}
            </span>
          </div>
          <div className="grid gap-1 sm:grid-cols-2 studio-text-muted">
            <span>
              • {isAr ? 'سحب/نقر يسار: تحريك القطع' : 'Left-click / Drag: Move pieces'}
            </span>
            <span>
              • {isAr ? 'سحب يمين أو Shift+سحب: رسم سهم' : 'Right-drag / Shift+Drag: Draw arrow'}
            </span>
            <span>
              • {isAr ? 'نقر يمين: تظليل مربع' : 'Right-click square: Highlight'}
            </span>
            <span>
              • {isAr ? 'Alt + نقر: رسم دائرة' : 'Alt + Click square: Circle'}
            </span>
            <span>
              • {isAr ? 'الأسهم ◀ ▶: التنقل بين النقلات' : '◀ / ▶ Keys: Step move history'}
            </span>
            <span>
              • {isAr ? 'F قلب الرقعة · C مسح العلامات · 1-4 الألوان' : 'F Flip · C Clear Marks · 1–4 Colors'}
            </span>
          </div>
        </div>
        )}
      </div>

      {/* Right: Categorized Study Library, Setup Palette, Styling, FEN/PGN & History */}
      {!isFullscreen && (
      <div className="min-w-0 w-full lg:col-span-5 space-y-4">
        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Setup Piece Palette */}
        {mode === 'setup' && (
          <div className="rounded-xl border studio-border studio-surface p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider studio-text-muted">
                {isAr ? 'لوحة القطع' : 'Piece Palette'}
              </span>
              <select
                value={turn}
                onChange={(e) => {
                  const map = parseFenPlacement(value.fen);
                  const nextFen = buildFenFromPlacement(
                    map,
                    e.target.value as 'w' | 'b'
                  );
                  setFenInput(nextFen);
                  onChange({ ...value, fen: nextFen });
                }}
                className="rounded border studio-border bg-transparent px-2 py-1 text-xs"
              >
                <option value="w">{isAr ? 'الدور للأبيض' : 'White to move'}</option>
                <option value="b">{isAr ? 'الدور للأسود' : 'Black to move'}</option>
              </select>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {PALETTE_PIECES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSetupBrush(p)}
                  className={`flex h-10 items-center justify-center rounded-lg border text-2xl transition-colors ${
                    setupBrush === p
                      ? 'border-[#355E4B] bg-[#355E4B]/15 ring-1 ring-[#355E4B]'
                      : 'studio-border hover:border-[#C59B43]'
                  }`}
                >
                  {PIECE_UNICODE[p]}
                </button>
              ))}
              <button
                type="button"
                title="Eraser"
                onClick={() => setSetupBrush('erase')}
                className={`flex h-10 items-center justify-center rounded-lg border transition-colors ${
                  setupBrush === 'erase'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'studio-border hover:border-[#C59B43]'
                }`}
              >
                <Eraser className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Categorized Study Library: Openings, Middlegames, Endgames, Master Games */}
        <div className="rounded-xl border studio-border studio-surface p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['openings', isAr ? 'الافتتاحيات' : 'Openings'],
                  ['middlegames', isAr ? 'وسط اللعب' : 'Middlegames'],
                  ['endgames', isAr ? 'النهايات' : 'Endgames'],
                  ['games', isAr ? 'مباريات' : 'Master Games'],
                ] as const
              ).map(([catId, label]) => (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setStudyCat(catId)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    studyCat === catId
                      ? 'bg-[#355E4B] text-white'
                      : 'studio-surface-muted studio-text-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="rounded-full bg-[#355E4B]/12 px-2.5 py-1 text-[11px] font-semibold text-[#355E4B]">
              {isAr ? 'توازن القطع:' : 'Material:'} {materialBalance}
            </span>
          </div>

          <select
            defaultValue=""
            onChange={(e) => {
              const item = categoryItems.find((i) => i.id === e.target.value);
              if (!item) return;
              setIsAutoPlaying(false);
              setStudyNote(isAr ? item.notesAr : item.notesEn);
              if (item.pgn) {
                try {
                  const c = new Chess();
                  c.loadPgn(item.pgn);
                  const nextPgn = c.pgn();
                  const nextFen = c.fen();
                  setPgnInput(nextPgn);
                  setFenInput(nextFen);
                  setCurrentPly(c.history().length - 1);
                  commitBoardChange({ ...value, fen: nextFen, pgn: nextPgn });
                  return;
                } catch {
                  // fallback to fen
                }
              }
              setPgnInput('');
              setFenInput(item.fen);
              setCurrentPly(-1);
              onChange({ ...value, fen: item.fen, pgn: '' });
            }}
            className="w-full rounded-md border studio-border bg-transparent px-2.5 py-1.5 text-xs"
          >
            <option value="" disabled>
              {isAr ? 'اختر وضعية أو درسًا للتحميل…' : 'Select a position or study to load…'}
            </option>
            {categoryItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.eco ? `[${item.eco}] ` : ''}
                {isAr ? item.titleAr : item.titleEn}
              </option>
            ))}
          </select>

          {studyNote && (
            <div className="rounded-lg studio-surface-muted border studio-border px-3 py-2 text-[11px] studio-text-muted">
              {studyNote}
            </div>
          )}
        </div>

        {/* Board Styling */}
        <div className="rounded-xl border studio-border studio-surface p-3.5 grid grid-cols-3 gap-3">
          <label className="text-[11px] font-medium">
            {t.boardThemeLabel}
            <select
              value={value.boardTheme}
              onChange={(e) =>
                onChange({
                  ...value,
                  boardTheme: e.target.value as BoardThemeId,
                })
              }
              className="mt-1 w-full rounded-md border studio-border bg-transparent px-2 py-1 text-xs"
            >
              {Object.entries(BOARD_THEMES).map(([id, theme]) => (
                <option key={id} value={id}>
                  {theme.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-[11px] font-medium">
            {t.pieceSetLabel}
            <select
              value={value.pieceSet}
              onChange={(e) =>
                onChange({
                  ...value,
                  pieceSet: e.target.value as PieceSetId,
                })
              }
              className="mt-1 w-full rounded-md border studio-border bg-transparent px-2 py-1 text-xs"
            >
              <option value="classic">Classic Serif</option>
              <option value="modern">Modern Minimal</option>
            </select>
          </label>

          <label className="flex items-end gap-2 pb-1 text-xs font-medium">
            <input
              type="checkbox"
              checked={value.showCoordinates}
              onChange={(e) =>
                onChange({ ...value, showCoordinates: e.target.checked })
              }
            />
            <span>{t.showCoords}</span>
          </label>
        </div>

        {/* Move History & Replay Controls (hidden in Book Editor diagramOnly mode) */}
        {!diagramOnly && moveHistory.length > 0 && (
          <div className="rounded-xl border studio-border studio-surface p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider studio-text-muted">
                {t.moveHistoryTitle}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    jumpToPly(-1);
                  }}
                  className="rounded border studio-border p-1 hover:border-[#C59B43]"
                  title="Start"
                >
                  <ChevronFirst className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    jumpToPly(currentPly - 1);
                  }}
                  className="rounded border studio-border p-1 hover:border-[#C59B43]"
                  title="Previous"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentPly >= moveHistory.length - 1) {
                      jumpToPly(-1);
                    }
                    setIsAutoPlaying((v) => !v);
                  }}
                  className="rounded bg-[#1C221E] px-2 py-1 text-white hover:bg-[#2E3832]"
                  title={isAutoPlaying ? 'Pause' : 'Auto Replay'}
                >
                  {isAutoPlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    jumpToPly(currentPly + 1);
                  }}
                  className="rounded border studio-border p-1 hover:border-[#C59B43]"
                  title="Next"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    jumpToPly(moveHistory.length - 1);
                  }}
                  className="rounded border studio-border p-1 hover:border-[#C59B43]"
                  title="End"
                >
                  <ChevronLast className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto font-mono text-xs">
              {moveHistory.map((m, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    jumpToPly(idx);
                  }}
                  className={`rounded px-1.5 py-0.5 ${
                    currentPly === idx
                      ? 'bg-[#355E4B] text-white'
                      : 'hover:bg-[#355E4B]/15'
                  }`}
                >
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                  {m.san}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FEN & PGN Import/Export */}
        <div className="rounded-xl border studio-border studio-surface p-3.5 space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-medium">
              <span>{t.fenLabel}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(value.fen);
                  setCopiedFen(true);
                  setTimeout(() => setCopiedFen(false), 1500);
                }}
                className="inline-flex items-center gap-1 text-[#355E4B] hover:underline"
              >
                {copiedFen ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedFen ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
                className="flex-1 rounded-md border studio-border bg-transparent px-2.5 py-1 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={handleLoadFen}
                className="rounded-md bg-[#1C221E] px-3 py-1 text-xs font-medium text-white hover:bg-[#2E3832]"
              >
                {t.loadFen}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium">
              {t.pgnLabel}
            </label>
            <textarea
              rows={2}
              value={pgnInput}
              onChange={(e) => setPgnInput(e.target.value)}
              placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"
              className="w-full rounded-md border studio-border bg-transparent p-2 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={handleLoadPgn}
              className="mt-1.5 rounded-md border studio-border px-3 py-1 text-xs font-medium hover:border-[#C59B43]"
            >
              {t.loadPgn}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Compact Piece Tray in Fullscreen Setup Mode */}
      {isFullscreen && mode === 'setup' && (
        <div className="mx-auto w-full max-w-4xl rounded-xl border studio-border studio-surface p-3">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PALETTE_PIECES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSetupBrush(p)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xl transition-colors ${
                  setupBrush === p
                    ? 'border-[#355E4B] bg-[#355E4B]/15 ring-1 ring-[#355E4B]'
                    : 'studio-border hover:border-[#C59B43]'
                }`}
              >
                {PIECE_UNICODE[p]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSetupBrush('erase')}
              aria-label={isAr ? 'مسح قطعة' : 'Erase piece'}
              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                setupBrush === 'erase'
                  ? 'border-[#B84A39] bg-[#B84A39]/15 text-[#B84A39]'
                  : 'studio-border hover:border-[#C59B43]'
              }`}
            >
              <Eraser className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <PromotionModal
        locale={locale}
        pending={pendingPromotion}
        pieceSet={value.pieceSet}
        onSelect={(piece) => {
          if (pendingPromotion) {
            executePlayMove(pendingPromotion.from, pendingPromotion.to, piece);
          }
        }}
        onCancel={() => {
          setPendingPromotion(null);
          setSelectedSquare(null);
        }}
      />
    </div>
  );
}
