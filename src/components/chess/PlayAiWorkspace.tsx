'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  Award,
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import {
  isPromotionMove,
  PendingPromotion,
  PromotionModal,
  PromotionPiece,
} from '@/components/chess/PromotionModal';
import {
  AI_BOTS,
  AiBotProfile,
  AiTrainingState,
  analyzePlayedGameAsync,
  calculateNewElo,
  EloRecord,
  GameAnalysisResult,
  MoveClassification,
  pickAiMove,
  trainAiFromPgn,
} from '@/lib/chessAi';
import { Locale, ResourceItem, SavedChessMatch } from '@/types/studio';

interface PlayAiWorkspaceProps {
  locale: Locale;
  eloRecord: EloRecord;
  aiTraining: AiTrainingState;
  resources: ResourceItem[];
  onUpdateElo: (next: EloRecord) => void;
  onUpdateAiTraining: (next: AiTrainingState) => void;
  onSaveMatch?: (match: SavedChessMatch) => void;
}

const CLASS_BADGE: Record<
  MoveClassification,
  { labelEn: string; labelAr: string; symbol: string; color: string }
> = {
  brilliant: { labelEn: 'Brilliant', labelAr: 'مذهلة', symbol: '!!', color: '#1BADA6' },
  best: { labelEn: 'Best', labelAr: 'الأفضل', symbol: '★', color: '#355E4B' },
  excellent: { labelEn: 'Excellent', labelAr: 'ممتازة', symbol: '!', color: '#5C8A4B' },
  good: { labelEn: 'Good', labelAr: 'جيدة', symbol: '✓', color: '#7D9668' },
  inaccuracy: { labelEn: 'Inaccuracy', labelAr: 'غير دقيقة', symbol: '?!', color: '#D4A024' },
  mistake: { labelEn: 'Mistake', labelAr: 'خطأ', symbol: '?', color: '#D97724' },
  blunder: { labelEn: 'Blunder', labelAr: 'خطأ فادح', symbol: '??', color: '#B84A39' },
};

const TIME_CONTROL_MINUTES = [3, 5, 10, 15, 20, 30, 45, 60] as const;

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function PlayAiWorkspace({
  locale,
  eloRecord,
  aiTraining,
  onUpdateElo,
  onUpdateAiTraining,
  onSaveMatch,
}: PlayAiWorkspaceProps) {
  const isAr = locale === 'ar';

  const [selectedBot, setSelectedBot] = useState<AiBotProfile>(AI_BOTS[2]);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [fen, setFen] = useState<string>(() => new Chess().fen());
  const [pgn, setPgn] = useState<string>('');
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [matchStarted, setMatchStarted] = useState<boolean>(false);
  const [matchPaused, setMatchPaused] = useState<boolean>(false);
  const [gameActive, setGameActive] = useState<boolean>(false);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [gameResult, setGameResult] = useState<{
    outcome: 'win' | 'loss' | 'draw';
    reason: string;
    eloDelta: number;
    newElo: number;
  } | null>(null);

  // Post-game analysis state
  const [analysis, setAnalysis] = useState<GameAnalysisResult | null>(null);
  const [reviewPly, setReviewPly] = useState<number>(-1);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisError, setAnalysisError] = useState('');
  const analysisAbortRef = useRef<AbortController | null>(null);

  // Game Time Control state (3, 5, 10, 15, 20, 30, 45, 60 min)
  const [timeMinutes, setTimeMinutes] = useState<number>(10);
  const [whiteSeconds, setWhiteSeconds] = useState<number>(10 * 60);
  const [blackSeconds, setBlackSeconds] = useState<number>(10 * 60);

  const chess = useMemo(() => {
    const c = new Chess();
    try {
      c.load(fen);
    } catch {
      // default
    }
    return c;
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!matchStarted || matchPaused || !gameActive || !selectedSquare || chess.turn() !== playerColor) return [];
    return chess
      .moves({ square: selectedSquare as Square, verbose: true })
      .map((m) => m.to);
  }, [matchStarted, matchPaused, gameActive, selectedSquare, chess, playerColor]);

  const finishGame = (
    outcome: 'win' | 'loss' | 'draw',
    reason: string,
    finalPgn: string
  ) => {
    setGameActive(false);
    const score = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
    const { newElo, delta } = calculateNewElo(
      eloRecord.rating,
      selectedBot.elo,
      score
    );
    const nextRecord: EloRecord = {
      rating: newElo,
      wins: eloRecord.wins + (outcome === 'win' ? 1 : 0),
      losses: eloRecord.losses + (outcome === 'loss' ? 1 : 0),
      draws: eloRecord.draws + (outcome === 'draw' ? 1 : 0),
      history: [
        {
          date: new Date().toISOString().slice(0, 10),
          elo: newElo,
          opponent: `${selectedBot.nameEn} (${selectedBot.elo})`,
          result: outcome === 'win' ? 'W' : outcome === 'loss' ? 'L' : 'D',
        },
        ...eloRecord.history.slice(0, 19),
      ],
    };
    onUpdateElo(nextRecord);
    setGameResult({ outcome, reason, eloDelta: delta, newElo });

    if (onSaveMatch) {
      const endBoard = new Chess();
      try {
        if (finalPgn) endBoard.loadPgn(finalPgn);
      } catch {
        // fallback
      }
      onSaveMatch({
        id: `bot_match_${Date.now().toString(36)}`,
        source: 'bot',
        opponentName: selectedBot.nameEn,
        opponentElo: selectedBot.elo,
        playerColor,
        result: outcome,
        pgn: finalPgn,
        finalFen: endBoard.fen(),
        movesCount: endBoard.history().length,
        playedAt: new Date().toISOString(),
      });
    }

    // Automatically train AI from the user's finished game
    const { nextBook, newPositions } = trainAiFromPgn(
      finalPgn,
      aiTraining.openingBook
    );
    onUpdateAiTraining({
      ...aiTraining,
      gamesTrained: aiTraining.gamesTrained + 1,
      userGamesTrained: aiTraining.userGamesTrained + 1,
      positionsLearned: aiTraining.positionsLearned + newPositions,
      openingBook: nextBook,
      lastTrainedAt: new Date().toISOString(),
    });
  };

  // AI Turn Effect — only runs after explicit Start Playing & when not paused
  useEffect(() => {
    if (!matchStarted || matchPaused || !gameActive) return;
    if (chess.isGameOver()) return;
    if (chess.turn() === playerColor) return;

    const timer = setTimeout(() => {
      const game = new Chess();
      if (pgn) {
        try {
          game.loadPgn(pgn);
        } catch {
          game.load(fen);
        }
      } else {
        game.load(fen);
      }

      const aiMove = pickAiMove(game, selectedBot, aiTraining.openingBook);
      if (!aiMove) return;

      game.move(aiMove);
      const nextFen = game.fen();
      const nextPgn = game.pgn();
      setFen(nextFen);
      setPgn(nextPgn);
      setLastMove({ from: aiMove.from, to: aiMove.to });

      if (game.isCheckmate()) {
        finishGame(
          'loss',
          isAr ? 'كش مات لصالح البوت' : 'Checkmate by AI',
          nextPgn
        );
      } else if (game.isDraw() || game.isStalemate()) {
        finishGame('draw', isAr ? 'تعادل' : 'Draw / Stalemate', nextPgn);
      }
    }, 320);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, matchStarted, matchPaused, gameActive, playerColor, selectedBot]);

  const executePlayerMove = (
    from: string,
    to: string,
    promotion?: PromotionPiece
  ) => {
    if (!matchStarted || matchPaused || !gameActive || chess.turn() !== playerColor) return;
    const game = new Chess();
    if (pgn) {
      try {
        game.loadPgn(pgn);
      } catch {
        game.load(fen);
      }
    } else {
      game.load(fen);
    }

    if (!promotion && isPromotionMove(game, from, to)) {
      setPendingPromotion({ from, to, color: playerColor });
      return;
    }

    try {
      const move = game.move({ from, to, promotion: promotion ?? 'q' });
      if (!move) return;
      const nextFen = game.fen();
      const nextPgn = game.pgn();
      setFen(nextFen);
      setPgn(nextPgn);
      setLastMove({ from: move.from, to: move.to });
      setSelectedSquare(null);
      setPendingPromotion(null);

      if (game.isCheckmate()) {
        finishGame('win', isAr ? 'فوز بكش مات!' : 'You won by Checkmate!', nextPgn);
      } else if (game.isDraw() || game.isStalemate()) {
        finishGame('draw', isAr ? 'تعادل' : 'Draw / Stalemate', nextPgn);
      }
    } catch {
      // illegal move
    }
  };

  const tryPlayerMove = (from: string, to: string) => {
    executePlayerMove(from, to);
  };

  const handleSquareClick = (square: string) => {
    if (!matchStarted || matchPaused || !gameActive || chess.turn() !== playerColor) return;
    if (selectedSquare && legalTargets.includes(square as Square)) {
      tryPlayerMove(selectedSquare, square);
      return;
    }
    const piece = chess.get(square as Square);
    if (piece && piece.color === playerColor) {
      setSelectedSquare(square === selectedSquare ? null : square);
    } else {
      setSelectedSquare(null);
    }
  };

  const startNewGame = (color: 'w' | 'b' = playerColor, mins: number = timeMinutes) => {
    setPlayerColor(color);
    setTimeMinutes(mins);
    setWhiteSeconds(mins * 60);
    setBlackSeconds(mins * 60);
    setFen(new Chess().fen());
    setPgn('');
    setSelectedSquare(null);
    setLastMove(null);
    setPendingPromotion(null);
    setGameResult(null);
    setAnalysis(null);
    setReviewPly(-1);
    setMatchPaused(false);
    setMatchStarted(false);
    setGameActive(false);
  };

  const handleBeginMatch = () => {
    if (gameResult) return;
    setMatchPaused(false);
    setMatchStarted(true);
    setGameActive(true);
  };

  // Turn-based clock countdown + timeout detection (never runs before Start Playing or while paused)
  useEffect(() => {
    if (!matchStarted || matchPaused || !gameActive || chess.isGameOver()) return;
    const activeTurn = chess.turn();
    const timer = setInterval(() => {
      if (activeTurn === 'w') {
        setWhiteSeconds((prev) => {
          if (prev <= 1) {
            const outcome = playerColor === 'w' ? 'loss' : 'win';
            finishGame(
              outcome,
              isAr ? 'انتهى وقت الأبيض' : 'White ran out of time',
              pgn
            );
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackSeconds((prev) => {
          if (prev <= 1) {
            const outcome = playerColor === 'b' ? 'loss' : 'win';
            finishGame(
              outcome,
              isAr ? 'انتهى وقت الأسود' : 'Black ran out of time',
              pgn
            );
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchStarted, matchPaused, gameActive, fen, playerColor]);

  const handleRunAnalysis = async () => {
    if (!pgn || analyzing) return;
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;
    setAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisError('');
    try {
      const res = await analyzePlayedGameAsync(pgn, {
        signal: controller.signal,
        onProgress: (pct) => setAnalysisProgress(pct),
      });
      setAnalysis(res);
      if (res.moves.length > 0) {
        setReviewPly(0);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setAnalysisError(
          isAr
            ? 'تعذر إكمال تحليل المباراة. يمكنك المحاولة مجدداً.'
            : 'Could not complete match analysis. Please try again.'
        );
      }
    } finally {
      setAnalyzing(false);
      analysisAbortRef.current = null;
    }
  };

  const handleCancelAnalysis = () => {
    analysisAbortRef.current?.abort();
    analysisAbortRef.current = null;
    setAnalyzing(false);
  };

  const reviewedMove =
    analysis && reviewPly >= 0 ? analysis.moves[reviewPly] : null;
  const displayFen = reviewedMove ? reviewedMove.fenAfter : fen;
  const displayArrows = reviewedMove
    ? [
        {
          from: reviewedMove.bestFrom,
          to: reviewedMove.bestTo,
          color: '#355E4B',
        },
      ]
    : [];

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header + Player Elo Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'اللعب ضد البوتات والتحليل' : 'Play vs Bots & Game Review'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted">
            {isAr
              ? 'اختر مستوى البوت المناسب لتقييمك، حدد وقت المباراة، واحصل على تحليل احترافي بعد كل مباراة.'
              : 'Challenge our 7 Elo-calibrated bots with time controls, track your rating, and review games move-by-move.'}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border studio-border studio-surface px-4 py-3 shadow-2xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C221E] text-[#D4AF61]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] studio-text-muted">
              {isAr ? 'تقييمك الحالي (Elo)' : 'Your Studio Elo'}
            </div>
            <div className="font-serif text-xl font-bold">{eloRecord.rating}</div>
          </div>
          <div className="ms-3 border-s studio-border ps-3 text-xs studio-text-muted">
            <div>
              {eloRecord.wins}W · {eloRecord.draws}D · {eloRecord.losses}L
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Board + Post-Game Result + Evaluation Graph */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border studio-border studio-surface p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <Bot className="h-4 w-4 text-[#C59B43]" />
                <span>
                  {isAr ? selectedBot.nameAr : selectedBot.nameEn} ({selectedBot.elo})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border studio-border studio-surface-muted px-2 py-0.5 font-mono text-xs font-semibold">
                  {playerColor === 'w' ? formatClock(blackSeconds) : formatClock(whiteSeconds)}
                </span>
                <span className="rounded-full studio-surface-muted border studio-border px-2.5 py-0.5 text-[11px]">
                  {!matchStarted && !gameResult
                    ? isAr
                      ? 'بانتظار البدء'
                      : 'Ready to start'
                    : matchPaused
                      ? isAr
                        ? 'متوقف مؤقتاً'
                        : 'Paused'
                      : gameActive
                        ? chess.turn() === playerColor
                          ? isAr
                            ? 'دورك للعب'
                            : 'Your turn'
                          : isAr
                            ? 'البوت يفكر…'
                            : 'Bot thinking…'
                        : isAr
                          ? 'انتهت المباراة'
                          : 'Game Over'}
                </span>
              </div>
            </div>

            <div className="relative mx-auto max-w-[460px]">
              <div
                className={
                  !matchStarted && !gameResult
                    ? 'blur-[3px] pointer-events-none select-none transition-all duration-300'
                    : 'transition-all duration-300'
                }
              >
                <ChessboardView
                  fen={displayFen}
                  orientation={playerColor === 'w' ? 'white' : 'black'}
                  boardTheme="sage"
                  pieceSet="classic"
                  showCoordinates
                  interactive={matchStarted && !matchPaused && gameActive && !analysis}
                  selectedSquare={selectedSquare}
                  legalTargets={legalTargets}
                  lastMove={
                    reviewedMove
                      ? { from: reviewedMove.from, to: reviewedMove.to }
                      : lastMove
                  }
                  arrows={displayArrows}
                  onSquareClick={handleSquareClick}
                  onPieceDrop={tryPlayerMove}
                />
              </div>

              {!matchStarted && !gameResult && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-[#0B1626]/45 p-4 text-center backdrop-blur-[2px]">
                  <div className="rounded-2xl border border-[#C59B43]/50 bg-[#122033]/95 px-6 py-5 shadow-2xl space-y-3 max-w-xs">
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#D4AF61]">
                      {isAr ? selectedBot.nameAr : selectedBot.nameEn} · {selectedBot.elo} Elo
                    </div>
                    <p className="text-xs text-[#CBD3DC]">
                      {isAr
                        ? `اللون: ${playerColor === 'w' ? 'الأبيض' : 'الأسود'} · المؤقت: ${timeMinutes} د`
                        : `Playing ${playerColor === 'w' ? 'White' : 'Black'} · ${timeMinutes} min clock`}
                    </p>
                    <button
                      type="button"
                      onClick={handleBeginMatch}
                      className="chessium-interactive inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C59B43] px-5 py-2.5 text-sm font-bold text-[#0B1626] shadow-lg hover:bg-[#D4AF61]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>{isAr ? 'ابدأ اللعب' : 'Start Playing'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Player Clock & Time Control Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t studio-border pt-2">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#355E4B]" />
                <select
                  value={timeMinutes}
                  onChange={(e) => {
                    const mins = Number(e.target.value);
                    startNewGame(playerColor, mins);
                  }}
                  className="rounded-md border studio-border px-2 py-1 text-xs font-medium"
                >
                  {TIME_CONTROL_MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m} {isAr ? 'دقائق' : 'min'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="studio-text-muted">
                  {isAr ? 'وقتك:' : 'Your Clock:'}
                </span>
                <span className="rounded-md bg-[#1C221E] px-2.5 py-1 font-mono text-xs font-bold text-[#FAF7F0]">
                  {playerColor === 'w' ? formatClock(whiteSeconds) : formatClock(blackSeconds)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startNewGame('w')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C221E] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#D4AF61]" />
                  <span>{isAr ? 'مباراة جديدة (أبيض)' : 'New Game (White)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewGame('b')}
                  className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <span>{isAr ? 'العب بالأسود' : 'Play Black'}</span>
                </button>
              </div>

              {matchStarted && gameActive && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMatchPaused((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                  >
                    {matchPaused ? (
                      <>
                        <Play className="h-3.5 w-3.5 text-[#355E4B]" />
                        <span>{isAr ? 'استئناف' : 'Resume'}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5 text-[#C59B43]" />
                        <span>{isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      finishGame(
                        'loss',
                        isAr ? 'استسلام' : 'Resigned',
                        pgn
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{isAr ? 'استسلام' : 'Resign'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Post-Game Result & Elo Delta Card */}
          {gameResult && (
            <div className="rounded-2xl border border-[#C59B43] studio-surface p-5 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Award className="h-6 w-6 text-[#C59B43]" />
                  <div>
                    <div className="font-serif text-lg font-semibold">
                      {gameResult.reason}
                    </div>
                    <div className="text-xs studio-text-muted">
                      {isAr ? 'التقييم الجديد:' : 'Updated Elo:'}{' '}
                      <strong>{gameResult.newElo}</strong> (
                      <span
                        className={
                          gameResult.eloDelta >= 0
                            ? 'text-emerald-600 font-semibold'
                            : 'text-red-600 font-semibold'
                        }
                      >
                        {gameResult.eloDelta >= 0 ? '+' : ''}
                        {gameResult.eloDelta}
                      </span>
                      )
                    </div>
                  </div>
                </div>

                {pgn && !analysis && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRunAnalysis()}
                      disabled={analyzing}
                      className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                    >
                      <BarChart3 className="h-4 w-4" />
                      <span>
                        {analyzing
                          ? isAr
                            ? `جارٍ التحليل (${analysisProgress}%)…`
                            : `Analyzing (${analysisProgress}%)…`
                          : isAr
                            ? 'تحليل المباراة الكامل'
                            : 'Game Review & Analysis'}
                      </span>
                    </button>
                    {analyzing && (
                      <button
                        type="button"
                        onClick={handleCancelAnalysis}
                        className="inline-flex items-center gap-1 rounded-xl border studio-border px-3 py-2 text-xs font-medium hover:border-[#B84A39] text-[#B84A39]"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                      </button>
                    )}
                  </div>
                )}
                {analyzing && (
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full bg-[#C59B43] transition-all duration-150"
                        style={{ width: `${analysisProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                {analysisError && (
                  <p role="alert" className="mt-2 text-xs text-[#B84A39]">
                    {analysisError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Bots Selector, AI Training Lab & Post-Game Review Panel */}
        <div className="lg:col-span-6 space-y-5">
          {/* Post-Game Chess.com-style Review Panel */}
          {analysis && (
            <div className="rounded-2xl border border-[#355E4B] studio-surface p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C59B43]" />
                  <span>
                    {isAr ? 'تقرير تحليل المباراة' : 'Premium Game Review'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setAnalysis(null)}
                  className="text-xs studio-text-muted hover:underline"
                >
                  {isAr ? 'إغلاق التحليل' : 'Close Review'}
                </button>
              </div>

              {/* Accuracy Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl studio-surface-muted border studio-border p-3 text-center">
                  <div className="text-[11px] studio-text-muted">
                    {isAr ? 'دقة الأبيض' : 'White Accuracy'}
                  </div>
                  <div className="mt-1 font-serif text-2xl font-bold text-[#355E4B]">
                    {analysis.whiteAccuracy}%
                  </div>
                </div>
                <div className="rounded-xl studio-surface-muted border studio-border p-3 text-center">
                  <div className="text-[11px] studio-text-muted">
                    {isAr ? 'دقة الأسود' : 'Black Accuracy'}
                  </div>
                  <div className="mt-1 font-serif text-2xl font-bold text-[#C59B43]">
                    {analysis.blackAccuracy}%
                  </div>
                </div>
              </div>

              {/* Evaluation Graph */}
              <div className="h-16 flex items-end gap-0.5 rounded-lg studio-surface-muted border studio-border p-2 overflow-hidden">
                {analysis.moves.map((m, idx) => {
                  const pct = Math.max(
                    8,
                    Math.min(92, 50 + m.evalAfterCp / 30)
                  );
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReviewPly(idx)}
                      title={`${m.san} (${(m.evalAfterCp / 100).toFixed(1)})`}
                      className={`flex-1 rounded-t-xs transition-all ${
                        reviewPly === idx ? 'ring-1 ring-[#C59B43]' : 'opacity-80'
                      }`}
                      style={{
                        height: `${pct}%`,
                        backgroundColor:
                          m.evalAfterCp >= 0 ? '#355E4B' : '#262928',
                      }}
                    />
                  );
                })}
              </div>

              {/* Selected Move Inspector */}
              {reviewedMove && (
                <div className="rounded-xl studio-surface-muted border studio-border p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold me-2">
                        {Math.floor(reviewedMove.ply / 2) + 1}
                        {reviewedMove.color === 'w' ? '.' : '...'} {reviewedMove.san}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                        style={{
                          backgroundColor:
                            CLASS_BADGE[reviewedMove.classification].color,
                        }}
                      >
                        {CLASS_BADGE[reviewedMove.classification].symbol}{' '}
                        {isAr
                          ? CLASS_BADGE[reviewedMove.classification].labelAr
                          : CLASS_BADGE[reviewedMove.classification].labelEn}
                      </span>
                    </div>
                    <div className="studio-text-muted">
                      {isAr ? 'الأفضل:' : 'Best:'}{' '}
                      <span className="font-mono font-semibold text-[#355E4B]">
                        {reviewedMove.bestMoveSan}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed studio-text-muted">
                    {isAr ? reviewedMove.explanationAr : reviewedMove.explanationEn}
                  </p>
                </div>
              )}

              {/* Clickable Classified Move List + Navigation Controls */}
              <div className="flex items-center justify-between gap-2 border-t studio-border pt-3">
                <span className="text-[11px] font-medium studio-text-muted">
                  {isAr ? 'التنقل بين النقلات' : 'Move Navigation'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setReviewPly(0)}
                    disabled={reviewPly <= 0}
                    aria-label={isAr ? 'النقلة الأولى' : 'First move'}
                    className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43] disabled:opacity-40"
                  >
                    <ChevronsLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewPly((p) => Math.max(0, p - 1))}
                    disabled={reviewPly <= 0}
                    aria-label={isAr ? 'النقلة السابقة' : 'Previous move'}
                    className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43] disabled:opacity-40"
                  >
                    <ChevronLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewPly((p) => Math.min(analysis.moves.length - 1, p + 1))
                    }
                    disabled={reviewPly >= analysis.moves.length - 1}
                    aria-label={isAr ? 'النقلة التالية' : 'Next move'}
                    className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43] disabled:opacity-40"
                  >
                    <ChevronRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewPly(analysis.moves.length - 1)}
                    disabled={reviewPly >= analysis.moves.length - 1}
                    aria-label={isAr ? 'النقلة الأخيرة' : 'Last move'}
                    className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43] disabled:opacity-40"
                  >
                    <ChevronsRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="max-h-40 overflow-y-auto flex flex-wrap gap-1.5 font-mono text-xs">
                {analysis.moves.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setReviewPly(idx)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                      reviewPly === idx
                        ? 'bg-[#C59B43] text-[#141815] font-bold shadow-2xs'
                        : 'studio-surface-muted hover:bg-[#C59B43]/15'
                    }`}
                  >
                    <span>
                      {m.color === 'w' ? `${Math.floor(idx / 2) + 1}.` : ''}
                      {m.san}
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{
                        color:
                          reviewPly === idx
                            ? '#141815'
                            : CLASS_BADGE[m.classification].color,
                      }}
                    >
                      {CLASS_BADGE[m.classification].symbol}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bots by Elo */}
          <div className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
            <div className="flex items-center gap-2 font-serif text-lg font-semibold">
              <Swords className="h-4 w-4 text-[#C59B43]" />
              <span>{isAr ? 'اختر البوت حسب التقييم (Elo)' : 'Select Bot by Elo'}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {AI_BOTS.map((bot) => {
                const active = bot.id === selectedBot.id;
                return (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => {
                      setSelectedBot(bot);
                      startNewGame(playerColor);
                    }}
                    className={`rounded-xl border p-3 text-start transition-all ${
                      active
                        ? 'border-[#C59B43] ring-1 ring-[#C59B43] studio-surface-muted'
                        : 'studio-border hover:border-[#C59B43]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        {isAr ? bot.nameAr : bot.nameEn}
                      </span>
                      <span className="rounded-full bg-[#1C221E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D4AF61]">
                        {bot.elo}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] studio-text-muted line-clamp-1">
                      {isAr ? bot.descAr : bot.descEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <PromotionModal
        locale={locale}
        pending={pendingPromotion}
        onSelect={(piece) => {
          if (pendingPromotion) {
            executePlayerMove(pendingPromotion.from, pendingPromotion.to, piece);
          }
        }}
        onCancel={() => {
          setPendingPromotion(null);
          setSelectedSquare(null);
        }}
      />
    </main>
  );
}
