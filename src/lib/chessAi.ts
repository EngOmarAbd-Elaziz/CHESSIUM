import { Chess, Move } from 'chess.js';

export interface AiBotProfile {
  id: string;
  nameEn: string;
  nameAr: string;
  elo: number;
  title: string;
  descEn: string;
  descAr: string;
  depth: number;
  noiseCp: number;
  blunderRate: number;
}

export const AI_BOTS: AiBotProfile[] = [
  {
    id: 'bot_400',
    nameEn: 'Mariam (Novice)',
    nameAr: 'مريم (مبتدئة)',
    elo: 400,
    title: 'Novice',
    descEn: 'Learning piece movement and basic captures.',
    descAr: 'تتعلم حركة القطع والأخذ البسيط.',
    depth: 1,
    noiseCp: 240,
    blunderRate: 0.32,
  },
  {
    id: 'bot_800',
    nameEn: 'Nijar (Casual)',
    nameAr: 'نيجار (هاوٍ)',
    elo: 800,
    title: 'Casual',
    descEn: 'Spots one-move threats but misses deeper tactics.',
    descAr: 'يلاحظ التهديدات المباشرة لكنه يفوت التكتيكات العميقة.',
    depth: 1,
    noiseCp: 130,
    blunderRate: 0.18,
  },
  {
    id: 'bot_1200',
    nameEn: 'Ahmed (Club Player)',
    nameAr: 'أحمد (لاعب نادي)',
    elo: 1200,
    title: 'Club',
    descEn: 'Balanced opening development and solid tactical awareness.',
    descAr: 'انتشار متوازن في الافتتاح ووعي تكتيكي جيد.',
    depth: 2,
    noiseCp: 65,
    blunderRate: 0.08,
  },
  {
    id: 'bot_1500',
    nameEn: 'Omar (Intermediate)',
    nameAr: 'عمر (متوسط)',
    elo: 1500,
    title: 'Intermediate',
    descEn: 'Punishes loose pieces and fights for central control.',
    descAr: 'يعاقب القطع غير المحمية ويقاتل على الوسط.',
    depth: 2,
    noiseCp: 30,
    blunderRate: 0.03,
  },
  {
    id: 'bot_1800',
    nameEn: 'Ali (Advanced)',
    nameAr: 'علي (متقدم)',
    elo: 1800,
    title: 'Advanced',
    descEn: 'Strong positional play and sharp tactical calculation.',
    descAr: 'لعب موضعي قوي وحسابات تكتيكية حادة.',
    depth: 2,
    noiseCp: 12,
    blunderRate: 0,
  },
  {
    id: 'bot_2100',
    nameEn: 'Alaa (Master)',
    nameAr: 'الاء (ماستر)',
    elo: 2100,
    title: 'Master',
    descEn: 'Deep 3-ply search with trained opening repertoire.',
    descAr: 'بحث عميق مع ذخيرة افتتاحيات مدربة.',
    depth: 3,
    noiseCp: 4,
    blunderRate: 0,
  },
  {
    id: 'bot_2400',
    nameEn: 'Layla (Grandmaster)',
    nameAr: 'ليلى (أستاذة كبيرة)',
    elo: 2400,
    title: 'GM',
    descEn: 'Maximum tactical precision and endgame technique.',
    descAr: 'أقصى دقة تكتيكية وتقنية نهايات عالية.',
    depth: 3,
    noiseCp: 0,
    blunderRate: 0,
  },
];

export interface AiTrainingState {
  gamesTrained: number;
  videoGamesTrained: number;
  selfPlayGames: number;
  userGamesTrained: number;
  positionsLearned: number;
  openingBook: Record<string, string[]>;
  lastTrainedAt?: string;
}

export interface EloRecord {
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  history: { date: string; elo: number; opponent: string; result: 'W' | 'L' | 'D' }[];
}

export type MoveClassification =
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface AnalyzedMove {
  ply: number;
  san: string;
  from: string;
  to: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  evalAfterCp: number; // from White's perspective
  bestMoveSan: string;
  bestFrom: string;
  bestTo: string;
  cpLoss: number;
  classification: MoveClassification;
  isCheck?: boolean;
  isCheckmate?: boolean;
  missedMate?: boolean;
  explanationEn: string;
  explanationAr: string;
}

export interface GameAnalysisResult {
  moves: AnalyzedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  summary: {
    white: Record<MoveClassification, number>;
    black: Record<MoveClassification, number>;
  };
}

const PIECE_SCORE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Simple center-weighted positional bonus (8x8)
const CENTER_BONUS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, -10, -10, 10, 10, 5],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, 5, 10, 26, 26, 10, 5, 5],
  [10, 10, 20, 22, 22, 20, 10, 10],
  [15, 20, 20, 20, 20, 20, 20, 15],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

/** Static evaluation in centipawns from White's perspective */
export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const base = PIECE_SCORE[cell.type] ?? 0;
      const posRow = cell.color === 'w' ? 7 - r : r;
      const posBonus =
        cell.type === 'k' ? 0 : CENTER_BONUS[posRow]?.[c] ?? 0;
      const val = base + posBonus;
      score += cell.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA = (a.captured ? 10 : 0) + (a.promotion ? 9 : 0) + (a.san.includes('+') ? 3 : 0);
    const scoreB = (b.captured ? 10 : 0) + (b.promotion ? 9 : 0) + (b.san.includes('+') ? 3 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const ev = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const m of moves) {
      chess.move(m);
      const ev = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function pickAiMove(
  chess: Chess,
  bot: AiBotProfile,
  openingBook?: Record<string, string[]>
): Move | null {
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) return null;

  // Use trained opening book for higher-rated bots or 50% for club bots
  if (openingBook && bot.elo >= 1200) {
    const key = chess.fen().split(' ').slice(0, 2).join(' ');
    const bookMoves = openingBook[key];
    if (bookMoves && bookMoves.length > 0) {
      const candidateSan =
        bookMoves[Math.floor(Math.random() * bookMoves.length)];
      const match = legal.find((m) => m.san === candidateSan);
      if (match) return match;
    }
  }

  // Intentional blunder chance for lower-Elo bots
  if (bot.blunderRate > 0 && Math.random() < bot.blunderRate) {
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const maximizing = chess.turn() === 'w';
  const ordered = orderMoves(legal);
  let bestMove = ordered[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const m of ordered) {
    chess.move(m);
    const raw = minimax(chess, Math.max(0, bot.depth - 1), -Infinity, Infinity, !maximizing);
    chess.undo();

    const noise =
      bot.noiseCp > 0 ? (Math.random() * 2 - 1) * bot.noiseCp : 0;
    const adjusted = raw + noise;

    if (maximizing ? adjusted > bestScore : adjusted < bestScore) {
      bestScore = adjusted;
      bestMove = m;
    }
  }

  return bestMove;
}

export function calculateNewElo(
  playerElo: number,
  opponentElo: number,
  score: 1 | 0.5 | 0
): { newElo: number; delta: number } {
  const K = 32;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const delta = Math.round(K * (score - expected));
  return { newElo: Math.max(100, playerElo + delta), delta };
}

export function trainAiFromPgn(
  pgn: string,
  book: Record<string, string[]>
): { nextBook: Record<string, string[]>; newPositions: number } {
  const nextBook: Record<string, string[]> = { ...book };
  let newPositions = 0;

  try {
    const parser = new Chess();
    parser.loadPgn(pgn);
    const history = parser.history();
    const replay = new Chess();

    // Learn up to first 24 plies (opening + early middlegame)
    const limit = Math.min(history.length, 24);
    for (let i = 0; i < limit; i++) {
      const key = replay.fen().split(' ').slice(0, 2).join(' ');
      const san = history[i];
      if (!nextBook[key]) {
        nextBook[key] = [san];
        newPositions++;
      } else if (!nextBook[key].includes(san)) {
        nextBook[key] = [...nextBook[key], san];
        newPositions++;
      }
      replay.move(san);
    }
  } catch {
    // ignore invalid PGN
  }

  return { nextBook, newPositions };
}

export function runAiSelfPlayGame(
  book: Record<string, string[]>
): { pgn: string; plies: number; nextBook: Record<string, string[]>; newPositions: number } {
  const game = new Chess();
  const fastBot = AI_BOTS[3]; // 1500-level fast search for instant browser self-play
  let plies = 0;

  while (!game.isGameOver() && plies < 40) {
    const move = pickAiMove(game, fastBot, book);
    if (!move) break;
    game.move(move);
    plies++;
  }

  const pgn = game.pgn();
  const { nextBook, newPositions } = trainAiFromPgn(pgn, book);
  return { pgn, plies, nextBook, newPositions };
}

function classifyMove(cpLoss: number, isBest: boolean, isSacrifice: boolean): MoveClassification {
  if (isBest && isSacrifice) return 'brilliant';
  if (isBest || cpLoss <= 10) return 'best';
  if (cpLoss <= 28) return 'excellent';
  if (cpLoss <= 65) return 'good';
  if (cpLoss <= 130) return 'inaccuracy';
  if (cpLoss <= 260) return 'mistake';
  return 'blunder';
}

function emptyCounts(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

function buildMoveExplanation(params: {
  played: Move;
  classification: MoveClassification;
  bestMoveSan: string;
  cpLoss: number;
  isCheck: boolean;
  isCheckmate: boolean;
  missedMate: boolean;
}): { en: string; ar: string } {
  const { played, classification, bestMoveSan, cpLoss, isCheck, isCheckmate, missedMate } = params;
  const pawnLoss = (cpLoss / 100).toFixed(2);

  if (isCheckmate) {
    return {
      en: `${played.san} delivers checkmate and ends the game immediately.`,
      ar: `النقلة ${played.san} تنفذ كش مات وتنهي المباراة فوراً.`,
    };
  }
  if (missedMate) {
    return {
      en: `Missed a forced checkmate! ${bestMoveSan} would have finished the game.`,
      ar: `فوّتّ كش مات إجباري! كانت النقلة ${bestMoveSan} ستحسم المباراة.`,
    };
  }
  if (classification === 'brilliant') {
    return {
      en: `${played.san} is a strong tactical sacrifice onto an attacked square while keeping the advantage.`,
      ar: `النقلة ${played.san} تضحية تكتيكية قوية على مربع مهدد مع الحفاظ على الأفضلية.`,
    };
  }
  if (classification === 'blunder') {
    return {
      en: `${played.san} loses significant advantage (~${pawnLoss} pawns). Prefer ${bestMoveSan} to keep your position solid.`,
      ar: `النقلة ${played.san} تفقد أفضلية كبيرة (~${pawnLoss} بيدق). الأفضل كان ${bestMoveSan}.`,
    };
  }
  if (classification === 'mistake') {
    return {
      en: `${played.san} concedes ~${pawnLoss} pawns of evaluation. ${bestMoveSan} was stronger here.`,
      ar: `النقلة ${played.san} تسمح للخصم بتقدم (~${pawnLoss} بيدق). كانت ${bestMoveSan} أقوى.`,
    };
  }
  if (classification === 'inaccuracy') {
    return {
      en: `${played.san} is slightly imprecise (~${pawnLoss} pawns). ${bestMoveSan} keeps tighter control.`,
      ar: `النقلة ${played.san} غير دقيقة قليلاً (~${pawnLoss} بيدق). ${bestMoveSan} تحافظ على سيطرة أفضل.`,
    };
  }
  if (played.flags.includes('k') || played.flags.includes('q')) {
    return {
      en: `${played.san} castles to safeguard the King and connect the rooks.`,
      ar: `النقلة ${played.san} تبييت لحماية الملك وربط القلاع.`,
    };
  }
  if (played.promotion) {
    return {
      en: `${played.san} promotes the pawn, creating decisive material pressure.`,
      ar: `النقلة ${played.san} ترقي البيدق وتصنع ضغطاً مادياً حاسماً.`,
    };
  }
  if (isCheck) {
    return {
      en: `${played.san} gives check with tempo while maintaining a strong position.`,
      ar: `النقلة ${played.san} تعطي كشاً نشطاً مع الحفاظ على متانة الموقف.`,
    };
  }
  if (classification === 'best') {
    return {
      en: `${played.san} is the strongest continuation in this position.`,
      ar: `النقلة ${played.san} هي أقوى استمرار متاح في هذا الموضع.`,
    };
  }
  return {
    en: `${played.san} is a solid developing/positional move (top choice: ${bestMoveSan}).`,
    ar: `النقلة ${played.san} نقلة متزنة وجيدة (الخيار الأول: ${bestMoveSan}).`,
  };
}

/** Chess.com-style post-game move-by-move review & accuracy calculation */
function analyzeSinglePly(
  replay: Chess,
  played: Move,
  ply: number
): AnalyzedMove {
  const fenBefore = replay.fen();
  const maximizingWhite = replay.turn() === 'w';

  const legal = orderMoves(replay.moves({ verbose: true }));
  let bestMove = legal[0];
  let bestEval = maximizingWhite ? -Infinity : Infinity;

  for (const cand of legal) {
    replay.move(cand);
    const ev = minimax(replay, 1, -Infinity, Infinity, !maximizingWhite);
    replay.undo();
    if (maximizingWhite ? ev > bestEval : ev < bestEval) {
      bestEval = ev;
      bestMove = cand;
    }
  }

  replay.move(played);
  const fenAfter = replay.fen();
  const isCheckmate = replay.isCheckmate();
  const isCheck = replay.inCheck();
  const evalAfter = minimax(replay, 1, -Infinity, Infinity, !maximizingWhite);

  const rawLoss = isCheckmate
    ? 0
    : maximizingWhite
      ? bestEval - evalAfter
      : evalAfter - bestEval;
  const cpLoss = Math.max(0, Math.round(rawLoss));
  const isBest = isCheckmate || played.san === bestMove?.san;
  const missedMate =
    !isCheckmate &&
    Math.abs(bestEval) >= 90000 &&
    Math.abs(evalAfter) < 90000 &&
    (maximizingWhite ? bestEval > 0 : bestEval < 0);

  const opponentColor = played.color === 'w' ? 'b' : 'w';
  const movedValue = PIECE_SCORE[played.piece] ?? 0;
  const capturedValue = played.captured ? (PIECE_SCORE[played.captured] ?? 0) : 0;
  const landsUnderAttack =
    played.piece !== 'k' && replay.isAttacked(played.to, opponentColor);
  const isSacrifice = Boolean(
    isBest &&
      landsUnderAttack &&
      movedValue > capturedValue &&
      cpLoss <= 10 &&
      Math.abs(evalAfter) < 90000
  );

  const classification: MoveClassification = missedMate
    ? 'blunder'
    : classifyMove(cpLoss, isBest, isSacrifice);

  const bestMoveSan = bestMove?.san ?? played.san;
  const exp = buildMoveExplanation({
    played,
    classification,
    bestMoveSan,
    cpLoss,
    isCheck,
    isCheckmate,
    missedMate,
  });

  return {
    ply,
    san: played.san,
    from: played.from,
    to: played.to,
    color: played.color,
    fenBefore,
    fenAfter,
    evalAfterCp: Math.max(-1500, Math.min(1500, evalAfter)),
    bestMoveSan,
    bestFrom: bestMove?.from ?? played.from,
    bestTo: bestMove?.to ?? played.to,
    cpLoss,
    classification,
    isCheck,
    isCheckmate,
    missedMate,
    explanationEn: exp.en,
    explanationAr: exp.ar,
  };
}

function finalizeAnalysisResult(analyzed: AnalyzedMove[]): GameAnalysisResult {
  const summary = {
    white: emptyCounts(),
    black: emptyCounts(),
  };
  let whiteAccSum = 0;
  let whiteCount = 0;
  let blackAccSum = 0;
  let blackCount = 0;

  for (const m of analyzed) {
    const moveAcc = Math.max(0, Math.min(100, 100 - m.cpLoss * 0.28));
    if (m.color === 'w') {
      summary.white[m.classification]++;
      whiteAccSum += moveAcc;
      whiteCount++;
    } else {
      summary.black[m.classification]++;
      blackAccSum += moveAcc;
      blackCount++;
    }
  }

  return {
    moves: analyzed,
    whiteAccuracy: whiteCount ? Math.round(whiteAccSum / whiteCount) : 100,
    blackAccuracy: blackCount ? Math.round(blackAccSum / blackCount) : 100,
    summary,
  };
}

const analysisCache = new Map<string, GameAnalysisResult>();
const inFlightAnalysis = new Map<string, Promise<GameAnalysisResult>>();

function parseValidatedPgnMoves(pgn: string): Move[] {
  if (!pgn || !pgn.trim()) {
    throw new Error('Empty PGN: no moves to analyze.');
  }
  const parser = new Chess();
  try {
    parser.loadPgn(pgn);
  } catch {
    throw new Error('Invalid PGN: unable to parse game moves.');
  }
  return parser.history({ verbose: true });
}

export function analyzePlayedGame(pgn: string): GameAnalysisResult {
  const cached = analysisCache.get(pgn);
  if (cached) return cached;

  const history = parseValidatedPgnMoves(pgn);
  const replay = new Chess();
  const analyzed: AnalyzedMove[] = [];

  for (let i = 0; i < history.length; i++) {
    analyzed.push(analyzeSinglePly(replay, history[i], i));
  }

  const result = finalizeAnalysisResult(analyzed);
  analysisCache.set(pgn, result);
  return result;
}

export async function analyzePlayedGameAsync(
  pgn: string,
  options?: {
    signal?: AbortSignal;
    onProgress?: (pct: number) => void;
    timeoutMs?: number;
  }
): Promise<GameAnalysisResult> {
  const cached = analysisCache.get(pgn);
  if (cached) {
    options?.onProgress?.(100);
    return cached;
  }

  if (!options?.signal && !options?.onProgress) {
    const existing = inFlightAnalysis.get(pgn);
    if (existing) return existing;
  }

  const run = async (): Promise<GameAnalysisResult> => {
    const history = parseValidatedPgnMoves(pgn);
    const replay = new Chess();
    const analyzed: AnalyzedMove[] = [];
    const total = history.length;
    const deadline = Date.now() + (options?.timeoutMs ?? 25_000);

    for (let i = 0; i < total; i++) {
      if (options?.signal?.aborted) {
        throw new DOMException('Analysis cancelled', 'AbortError');
      }
      if (Date.now() > deadline) {
        throw new Error('Analysis timed out.');
      }
      analyzed.push(analyzeSinglePly(replay, history[i], i));
      options?.onProgress?.(Math.round(((i + 1) / Math.max(1, total)) * 100));
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }

    const result = finalizeAnalysisResult(analyzed);
    analysisCache.set(pgn, result);
    return result;
  };

  const promise = run();
  if (!options?.signal && !options?.onProgress) {
    inFlightAnalysis.set(pgn, promise);
  }
  try {
    return await promise;
  } finally {
    inFlightAnalysis.delete(pgn);
  }
}
