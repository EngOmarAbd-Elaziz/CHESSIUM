'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AlertCircle,
  Brain,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Edit3,
  Film,
  Flag,
  MessageSquare,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import {
  AI_BOTS,
  analyzePlayedGame,
  calculateNewElo,
  evaluateBoard,
  pickAiMove,
} from '@/lib/chessAi';
import {
  Locale,
  PersonalAiConversation,
  PersonalAiMessage,
  PersonalAiMode,
  SavedChessMatch,
} from '@/types/studio';

interface PersonalAiWorkspaceProps {
  locale: Locale;
  conversations: PersonalAiConversation[];
  savedMatches: SavedChessMatch[];
  personalAiElo: number;
  onSaveConversations: (next: PersonalAiConversation[]) => void;
  onSaveMatch: (match: SavedChessMatch) => void;
  onUpdatePersonalAiElo: (nextElo: number) => void;
}

interface GatewayModel {
  id: string;
  provider: string;
  label: string;
  tier: string;
  configured: boolean;
}

type AnalystSource = 'video' | 'bot-games' | 'ai-games' | 'pgn-fen';

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

export function PersonalAiWorkspace({
  locale,
  conversations,
  savedMatches,
  personalAiElo,
  onSaveConversations,
  onSaveMatch,
  onUpdatePersonalAiElo,
}: PersonalAiWorkspaceProps) {
  const isAr = locale === 'ar';

  const [activeConvId, setActiveConvId] = useState<string>(
    conversations[0]?.id ?? ''
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mode, setMode] = useState<Exclude<PersonalAiMode, 'play'>>('chat');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [gatewayError, setGatewayError] = useState('');
  const [availableModels, setAvailableModels] = useState<GatewayModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [showTrainingTab, setShowTrainingTab] = useState(false);

  // Analyst source state
  const [analystSource, setAnalystSource] = useState<AnalystSource>('pgn-fen');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoNotice, setVideoNotice] = useState('');
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState('');
  const [analystError, setAnalystError] = useState('');

  // Interactive Chessboard & Play-vs-Personal-AI state
  const [fen, setFen] = useState<string>(() => new Chess().fen());
  const [pgnHistory, setPgnHistory] = useState<string>('');
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [isPlayingMatch, setIsPlayingMatch] = useState(false);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [matchStatusText, setMatchStatusText] = useState<string>('');

  // Fetch server-side configured models
  useEffect(() => {
    let active = true;
    fetch('/api/ai/chat')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.available) ? data.available : [];
        setAvailableModels(list);
        if (list.length > 0) {
          setSelectedModelId(list[0].id);
        }
      })
      .catch(() => {
        // ignore network error
      });
    return () => {
      active = false;
    };
  }, []);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) ?? conversations[0] ?? null;

  const botMatches = useMemo(
    () => savedMatches.filter((m) => m.source === 'bot').slice(0, 5),
    [savedMatches]
  );
  const aiMatches = useMemo(
    () => savedMatches.filter((m) => m.source === 'personal-ai').slice(0, 5),
    [savedMatches]
  );

  const chess = useMemo(() => {
    const c = new Chess();
    try {
      c.load(fen);
    } catch {
      // default
    }
    return c;
  }, [fen]);

  const staticEvalCp = useMemo(() => evaluateBoard(chess), [chess]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return [];
    if (isPlayingMatch && chess.turn() !== playerColor) return [];
    return chess
      .moves({ square: selectedSquare as Square, verbose: true })
      .map((m) => m.to);
  }, [selectedSquare, chess, isPlayingMatch, playerColor]);

  const createConversation = (
    targetMode: PersonalAiMode = mode,
    customTitle?: string,
    initialMessages: PersonalAiMessage[] = []
  ): { conv: PersonalAiConversation; list: PersonalAiConversation[] } => {
    const now = new Date().toISOString();
    const conv: PersonalAiConversation = {
      id: makeId('conv'),
      title:
        customTitle ??
        (isAr ? 'محادثة شطرنج جديدة' : 'New Chess Study Session'),
      mode: targetMode,
      modelId: selectedModelId || 'gemini-2.5-flash',
      messages: initialMessages,
      createdAt: now,
      updatedAt: now,
    };
    const next = [conv, ...conversations];
    onSaveConversations(next);
    setActiveConvId(conv.id);
    if (targetMode !== 'play') setMode(targetMode);
    return { conv, list: next };
  };

  const handleDeleteConversation = (id: string) => {
    const next = conversations.filter((c) => c.id !== id);
    onSaveConversations(next);
    if (activeConvId === id) {
      setActiveConvId(next[0]?.id ?? '');
    }
  };

  const handleCommitRename = (id: string) => {
    const trimmed = renameText.trim();
    if (trimmed) {
      onSaveConversations(
        conversations.map((c) => (c.id === id ? { ...c, title: trimmed } : c))
      );
    }
    setRenamingId(null);
  };

  const sendPromptToAi = async (
    text: string,
    overrideMode?: PersonalAiMode,
    overrideFen?: string,
    overrideTitle?: string
  ) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setGatewayError('');

    let targetConv = activeConv;
    let list = conversations;
    if (!targetConv) {
      const created = createConversation(overrideMode ?? mode, overrideTitle);
      targetConv = created.conv;
      list = created.list;
    }

    const userMsg: PersonalAiMessage = {
      id: makeId('msg'),
      role: 'user',
      content: trimmed,
      fen: overrideFen ?? fen,
      createdAt: new Date().toISOString(),
    };

    const withUser = list.map((c) =>
      c.id === targetConv!.id
        ? {
            ...c,
            mode: overrideMode ?? mode,
            messages: [...c.messages, userMsg],
            updatedAt: new Date().toISOString(),
          }
        : c
    );
    onSaveConversations(withUser);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModelId,
          mode: overrideMode ?? mode,
          fen: overrideFen ?? fen,
          messages: [...targetConv.messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGatewayError(
          data?.error || 'AI provider unavailable. Conversation saved.'
        );
      } else if (data?.reply) {
        const aiMsg: PersonalAiMessage = {
          id: makeId('msg_ai'),
          role: 'assistant',
          content: data.reply,
          createdAt: new Date().toISOString(),
        };
        const withAi = withUser.map((c) =>
          c.id === targetConv!.id
            ? {
                ...c,
                messages: [...c.messages, aiMsg],
                updatedAt: new Date().toISOString(),
              }
            : c
        );
        onSaveConversations(withAi);
      }
    } catch {
      setGatewayError(
        isAr
          ? 'تعذر الاتصال ببوابة الذكاء الاصطناعي. تم حفظ رسالتك محليًا.'
          : 'Failed to reach AI Gateway. Your message was saved locally.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendPromptToAi(input);
  };

  // Coach Mode: 3 Suggested Topics
  const coachSuggestions = [
    {
      id: 'fundamentals',
      labelEn: 'Chess Fundamentals',
      labelAr: 'أساسيات الشطرنج',
      prompt: isAr
        ? 'علّمني أساسيات الشطرنج خطوة بخطوة: قيمة القطع، السيطرة على الوسط، وأمان الملك.'
        : 'Teach me chess fundamentals step by step: piece values, center control, and king safety.',
    },
    {
      id: 'openings',
      labelEn: 'Important Openings',
      labelAr: 'أهم الافتتاحيات',
      prompt: isAr
        ? 'اشرح لي أهم مبادئ الافتتاحيات في الشطرنج مع أمثلة عملية على الافتتاح الإيطالي والدفاع الصقلي.'
        : 'Explain the most important chess openings and core opening principles with practical examples.',
    },
    {
      id: 'endgames',
      labelEn: 'Important Endgames',
      labelAr: 'أهم النهايات',
      prompt: isAr
        ? 'اشرح لي أهم نهايات الشطرنج التي يجب على كل لاعب إتقانها مثل نهاية الملك والبيدق ونهايات الرخ.'
        : 'Teach me the most important chess endgames every player should master, including king-and-pawn and rook endgames.',
    },
  ];

  // Engine-grounded post-game or PGN analysis helper
  const buildLocalAnalysisSummary = (
    pgnStr: string,
    finalFenStr: string,
    outcomeLabel?: string
  ): string => {
    const analysis = analyzePlayedGame(pgnStr);
    const mistakes = analysis.moves.filter(
      (m) => m.classification === 'mistake' || m.classification === 'blunder'
    );
    const bestMoves = analysis.moves.filter(
      (m) => m.classification === 'brilliant' || m.classification === 'best'
    );
    const lines = [
      outcomeLabel ? `**${outcomeLabel}**` : null,
      `• **White Accuracy:** ${analysis.whiteAccuracy}% | **Black Accuracy:** ${analysis.blackAccuracy}%`,
      `• **Strong Moves:** ${
        bestMoves.length > 0
          ? bestMoves
              .slice(0, 5)
              .map((m) => `${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '...'}${m.san}`)
              .join(', ')
          : 'Solid positional play'
      }`,
      `• **Key Mistakes / Missed Opportunities:** ${
        mistakes.length > 0
          ? mistakes
              .slice(0, 5)
              .map(
                (m) =>
                  `${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '...'}${m.san} (${m.classification})`
              )
              .join(', ')
          : 'No major blunders detected'
      }`,
      `• **Recommended Practice:** ${
        mistakes.length > 0
          ? 'Review tactical patterns around your critical turns and double-check undefended pieces before moving.'
          : 'Practice endgame conversion and calculation depth.'
      }`,
      `• **Position FEN:** \`${finalFenStr}\``,
    ].filter(Boolean);
    return lines.join('\n');
  };

  // Analyst Mode handlers
  const handleAnalyzeSavedMatch = async (match: SavedChessMatch) => {
    setAnalystError('');
    setFen(match.finalFen);
    setPgnHistory(match.pgn);
    const summary = buildLocalAnalysisSummary(
      match.pgn,
      match.finalFen,
      `${match.source === 'bot' ? 'Bot Match' : 'Personal AI Match'} vs ${match.opponentName} (${match.result.toUpperCase()})`
    );

    const aiSummaryMsg: PersonalAiMessage = {
      id: makeId('msg_eng'),
      role: 'assistant',
      content: summary,
      fen: match.finalFen,
      createdAt: new Date().toISOString(),
    };
    const { conv, list } = createConversation(
      'analyst',
      `Analysis: vs ${match.opponentName}`,
      [aiSummaryMsg]
    );
    setActiveConvId(conv.id);

    // Also ask configured LLM (if available) to provide deeper coaching commentary
    if (availableModels.length > 0) {
      setSending(true);
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            modelId: selectedModelId,
            mode: 'analyst',
            fen: match.finalFen,
            messages: [
              {
                role: 'user',
                content: `Explain this engine-evaluated chess game and give improvement advice:\n${summary}\nPGN: ${match.pgn}`,
              },
            ],
          }),
        });
        const data = await res.json();
        if (res.ok && data?.reply) {
          const llmMsg: PersonalAiMessage = {
            id: makeId('msg_llm'),
            role: 'assistant',
            content: data.reply,
            createdAt: new Date().toISOString(),
          };
          onSaveConversations(
            list.map((c) =>
              c.id === conv.id ? { ...c, messages: [...c.messages, llmMsg] } : c
            )
          );
        }
      } catch {
        // local engine summary is already saved
      } finally {
        setSending(false);
      }
    }
  };

  const handleAnalyzePgnOrFen = async (kind: 'pgn' | 'fen') => {
    setAnalystError('');
    if (kind === 'pgn') {
      const trimmed = pgnInput.trim();
      if (!trimmed) {
        setAnalystError(isAr ? 'أدخل نص PGN أولاً.' : 'Please enter a PGN string.');
        return;
      }
      const c = new Chess();
      try {
        c.loadPgn(trimmed);
      } catch {
        setAnalystError(
          isAr ? 'صيغة PGN غير صالحة.' : 'Invalid PGN format. Please check the moves.'
        );
        return;
      }
      setFen(c.fen());
      const summary = buildLocalAnalysisSummary(trimmed, c.fen(), 'PGN Game Analysis');
      const engineMsg: PersonalAiMessage = {
        id: makeId('msg_pgn'),
        role: 'assistant',
        content: summary,
        fen: c.fen(),
        createdAt: new Date().toISOString(),
      };
      createConversation('analyst', 'PGN Analysis', [engineMsg]);
    } else {
      const trimmed = fenInput.trim();
      if (!trimmed) {
        setAnalystError(isAr ? 'أدخل رمز FEN أولاً.' : 'Please enter a FEN string.');
        return;
      }
      const c = new Chess();
      try {
        c.load(trimmed);
      } catch {
        setAnalystError(
          isAr ? 'صيغة FEN غير صالحة.' : 'Invalid FEN string. Please verify all 6 fields.'
        );
        return;
      }
      setFen(c.fen());
      const evalCp = evaluateBoard(c);
      const evalMsg: PersonalAiMessage = {
        id: makeId('msg_fen'),
        role: 'assistant',
        content: `**FEN Position Evaluation**\n• **Static Engine Score:** ${(evalCp / 100).toFixed(2)} (${evalCp >= 0 ? 'White advantage' : 'Black advantage'})\n• **Turn:** ${c.turn() === 'w' ? 'White' : 'Black'}\n• **Legal Moves:** ${c.moves().length}\n• **FEN:** \`${c.fen()}\``,
        fen: c.fen(),
        createdAt: new Date().toISOString(),
      };
      createConversation('analyst', 'FEN Position Analysis', [evalMsg]);
    }
  };

  const handleCheckVideoUrl = () => {
    setVideoNotice('');
    const trimmed = videoUrl.trim();
    if (!trimmed) {
      setVideoNotice(
        isAr ? 'أدخل رابط فيديو أولاً.' : 'Please paste a chess video URL first.'
      );
      return;
    }
    try {
      const parsed = new URL(trimmed);
      setVideoNotice(
        isAr
          ? `تم التحقق من الرابط (${parsed.hostname}). استخراج النقلات تلقائياً من الفيديو غير متاح حالياً بدون خدمة رؤية حاسوبية مخصصة — يرجى لصق PGN أو FEN أدناه للحصول على تحليل دقيق بالمحرك.`
          : `Link verified (${parsed.hostname}). Automatic move extraction from raw video frames is not available without an external vision pipeline — please paste the game's PGN or FEN below for exact engine analysis.`
      );
      setAnalystSource('pgn-fen');
    } catch {
      setVideoNotice(
        isAr ? 'الرابط غير صالح.' : 'Please enter a valid http/https video URL.'
      );
    }
  };

  // Play Mode (underneath the chessboard)
  const finishPersonalAiMatch = (
    outcome: 'win' | 'loss' | 'draw',
    reason: string,
    finalGame: Chess
  ) => {
    setIsPlayingMatch(false);
    setMatchStatusText(reason);
    const finalPgn = finalGame.pgn();
    const finalFen = finalGame.fen();
    const score = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
    const { newElo } = calculateNewElo(personalAiElo, 1450, score);
    onUpdatePersonalAiElo(newElo);

    const saved: SavedChessMatch = {
      id: makeId('pai_match'),
      source: 'personal-ai',
      opponentName: 'Personal AI',
      opponentElo: 1450,
      playerColor,
      result: outcome,
      pgn: finalPgn,
      finalFen,
      movesCount: finalGame.history().length,
      playedAt: new Date().toISOString(),
    };
    onSaveMatch(saved);

    // Automatically start a post-game analysis conversation
    const summary = buildLocalAnalysisSummary(
      finalPgn,
      finalFen,
      `Post-Game Analysis — ${reason} (Personal AI Elo: ${newElo})`
    );
    const postMsg: PersonalAiMessage = {
      id: makeId('msg_post'),
      role: 'assistant',
      content: summary,
      fen: finalFen,
      createdAt: new Date().toISOString(),
    };
    createConversation('analyst', `Post-Game: ${reason}`, [postMsg]);
  };

  const runAiReplyMove = (gameAfterUser: Chess, userSide: 'w' | 'b') => {
    const aiSide = userSide === 'w' ? 'b' : 'w';
    if (gameAfterUser.isGameOver() || gameAfterUser.turn() !== aiSide) return;

    const aiBot = AI_BOTS[3]; // ~1500 Elo calibrated engine for Personal AI play
    setTimeout(() => {
      const move = pickAiMove(gameAfterUser, aiBot, {});
      if (!move) return;
      const nextGame = new Chess();
      try {
        if (gameAfterUser.pgn()) nextGame.loadPgn(gameAfterUser.pgn());
        else nextGame.load(gameAfterUser.fen());
      } catch {
        nextGame.load(gameAfterUser.fen());
      }
      const played = nextGame.move(move);
      if (!played) return;
      setFen(nextGame.fen());
      setPgnHistory(nextGame.pgn());
      setLastMove({ from: played.from, to: played.to });

      if (nextGame.isCheckmate()) {
        finishPersonalAiMatch(
          'loss',
          isAr ? 'فاز الذكاء الشخصي بكش مات' : 'Personal AI won by Checkmate',
          nextGame
        );
      } else if (nextGame.isDraw()) {
        finishPersonalAiMatch('draw', isAr ? 'تعادل' : 'Draw / Stalemate', nextGame);
      }
    }, 320);
  };

  const handleStartPlaying = () => {
    const fresh = new Chess();
    setFen(fresh.fen());
    setPgnHistory('');
    setSelectedSquare(null);
    setLastMove(null);
    setMatchStatusText(
      isAr ? 'المباراة جارية ضد الذكاء الشخصي' : 'Match active vs Personal AI'
    );
    setIsPlayingMatch(true);
    if (playerColor === 'b') {
      runAiReplyMove(fresh, 'b');
    }
  };

  const handleResign = () => {
    if (!isPlayingMatch) return;
    const g = new Chess();
    try {
      if (pgnHistory) g.loadPgn(pgnHistory);
      else g.load(fen);
    } catch {
      g.load(fen);
    }
    finishPersonalAiMatch(
      'loss',
      isAr ? 'انسحبت من المباراة' : 'You resigned',
      g
    );
  };

  const handleBoardMove = (from: string, to: string) => {
    const game = new Chess();
    try {
      if (pgnHistory) game.loadPgn(pgnHistory);
      else game.load(fen);
    } catch {
      game.load(fen);
    }

    if (isPlayingMatch && game.turn() !== playerColor) return;

    try {
      const move = game.move({ from, to, promotion: 'q' });
      if (!move) return;
      setFen(game.fen());
      setPgnHistory(game.pgn());
      setSelectedSquare(null);
      setLastMove({ from: move.from, to: move.to });

      if (isPlayingMatch) {
        if (game.isCheckmate()) {
          finishPersonalAiMatch(
            'win',
            isAr ? 'فزت بكش مات!' : 'You won by Checkmate!',
            game
          );
          return;
        }
        if (game.isDraw()) {
          finishPersonalAiMatch('draw', isAr ? 'تعادل' : 'Draw / Stalemate', game);
          return;
        }
        runAiReplyMove(game, playerColor);
      }
    } catch {
      // illegal move
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C59B43]/15 px-3 py-1 text-[11px] font-semibold text-[#C59B43]">
            <Brain className="h-3.5 w-3.5" />
            <span>
              {isAr
                ? 'الذكاء الشخصي (منفصل عن الروبوتات السبعة)'
                : 'Personal Chess AI (Separate from 7 Bots)'}
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'مساعد الشطرنج الشخصي' : 'Personal Chess AI'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs font-medium">
            {isAr ? 'تصنيف AI الشخصي:' : 'Personal AI Elo:'}{' '}
            <strong className="text-[#C59B43]">{personalAiElo}</strong>
          </span>
          {availableModels.length > 0 && (
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className="rounded-lg border px-3 py-1.5 text-xs"
            >
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.tier})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowTrainingTab((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              showTrainingTab
                ? 'border-[#355E4B] bg-[#355E4B] text-white'
                : 'studio-border studio-surface'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>{isAr ? 'تدريب النموذج' : 'Neural Engine'}</span>
          </button>
        </div>
      </div>

      {showTrainingTab ? (
        <section className="rounded-2xl border studio-border studio-surface p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">
            {isAr
              ? 'بنية النموذج العصبي للشطرنج (RTX 3050)'
              : 'Chess Neural Model Architecture (RTX 3050)'}
          </h2>
          <p className="text-sm studio-text-muted max-w-3xl">
            {isAr
              ? 'يعتمد اللعب والتحليل على محرك شطرنج فعلي وقواعد قانونية صارمة، بينما تتولى النماذج اللغوية الشرح والمحادثة فقط.'
              : 'Move generation and position evaluation rely on deterministic chess engine logic rather than LLM guesswork, while configured LLMs handle natural-language coaching and explanations.'}
          </p>
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Left + Center: Visually Connected Conversations Sidebar + Chat Workspace */}
          <div className="lg:col-span-8 flex overflow-hidden rounded-2xl border studio-border studio-surface shadow-xs min-h-[580px]">
            {/* Collapsible Conversations Sidebar */}
            <aside
              className={`flex flex-col border-e studio-border studio-surface-muted transition-all duration-200 ${
                sidebarOpen ? 'w-60 shrink-0' : 'w-11 shrink-0 items-center'
              }`}
            >
              <div className="flex items-center justify-between border-b studio-border p-2.5">
                {sidebarOpen && (
                  <span className="text-xs font-semibold truncate">
                    {isAr ? 'المحادثات' : 'Conversations'}
                  </span>
                )}
                <div className="flex items-center gap-1">
                  {sidebarOpen && (
                    <button
                      type="button"
                      onClick={() => createConversation(mode)}
                      title={isAr ? 'محادثة جديدة' : 'New Conversation'}
                      className="rounded-md bg-[#1C221E] p-1.5 text-[#FAF7F0] hover:bg-[#2E3832]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSidebarOpen((v) => !v)}
                    title={sidebarOpen ? 'Collapse' : 'Expand'}
                    className="rounded-md p-1.5 studio-text-muted hover:bg-black/5"
                  >
                    {sidebarOpen ? (
                      <ChevronLeft className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {sidebarOpen ? (
                <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
                  {conversations.length === 0 ? (
                    <p className="py-8 text-center text-[11px] studio-text-muted">
                      {isAr ? 'لا توجد محادثات بعد.' : 'No saved sessions yet.'}
                    </p>
                  ) : (
                    conversations.map((conv) => (
                      <div
                        key={conv.id}
                        className={`group flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          activeConv?.id === conv.id
                            ? 'bg-[#355E4B]/15 font-semibold'
                            : 'hover:bg-black/5'
                        }`}
                        onClick={() => setActiveConvId(conv.id)}
                      >
                        {renamingId === conv.id ? (
                          <input
                            type="text"
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            onBlur={() => handleCommitRename(conv.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitRename(conv.id);
                            }}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            className="w-full rounded border px-1.5 py-0.5 text-xs"
                          />
                        ) : (
                          <span className="truncate flex-1">{conv.title}</span>
                        )}
                        <div
                          className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(conv.id);
                              setRenameText(conv.title);
                            }}
                            className="rounded p-1 hover:bg-black/10"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConversation(conv.id)}
                            className="rounded p-1 text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => createConversation(mode)}
                  title={isAr ? 'محادثة جديدة' : 'New Conversation'}
                  className="mt-3 rounded-lg bg-[#1C221E] p-1.5 text-[#FAF7F0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </aside>

            {/* Connected Chat Workspace */}
            <section className="flex-1 flex flex-col p-4 space-y-3 min-w-0">
              {/* 3 Chat Modes: Chat, Coach, Analyst (Play is underneath the chessboard) */}
              <div className="flex gap-1 rounded-xl studio-surface-muted border studio-border p-1">
                {(
                  [
                    ['chat', isAr ? 'محادثة' : 'Chat', MessageSquare],
                    ['coach', isAr ? 'مدرب' : 'Coach', Sparkles],
                    ['analyst', isAr ? 'محلل' : 'Analyst', Brain],
                  ] as const
                ).map(([mId, label, Icon]) => (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setMode(mId)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      mode === mId
                        ? 'bg-[#1C221E] text-[#FAF7F0]'
                        : 'studio-text-muted hover:opacity-85'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {gatewayError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50/90 p-3 text-xs text-amber-900">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{gatewayError}</span>
                </div>
              )}

              {/* Coach Mode: 3 Suggested Topics */}
              {mode === 'coach' && (
                <div className="rounded-xl border studio-border studio-surface-muted p-3 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C59B43]">
                    {isAr ? 'مواضيع تدريب مقترحة' : 'Suggested Coaching Topics'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {coachSuggestions.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => sendPromptToAi(topic.prompt, 'coach')}
                        className="rounded-full border border-[#C59B43]/50 studio-surface px-3 py-1 text-xs font-medium hover:bg-[#C59B43]/15 transition-colors"
                      >
                        {isAr ? topic.labelAr : topic.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Analyst Mode: 4 Analysis Sources */}
              {mode === 'analyst' && (
                <div className="rounded-xl border studio-border studio-surface-muted p-3 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {isAr ? 'ماذا تريد أن تحلّل؟' : 'What would you like to analyze?'}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          ['pgn-fen', 'PGN / FEN'],
                          ['bot-games', isAr ? 'مباريات الروبوتات' : 'Bot Games'],
                          ['ai-games', isAr ? 'مباريات AI' : 'Personal AI Games'],
                          ['video', isAr ? 'رابط فيديو' : 'Video Link'],
                        ] as const
                      ).map(([srcId, label]) => (
                        <button
                          key={srcId}
                          type="button"
                          onClick={() => setAnalystSource(srcId)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                            analystSource === srcId
                              ? 'bg-[#355E4B] text-white'
                              : 'studio-surface border studio-border'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {analystSource === 'video' && (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleCheckVideoUrl}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1C221E] px-3 py-1.5 text-xs font-medium text-[#FAF7F0]"
                        >
                          <Film className="h-3.5 w-3.5" />
                          <span>{isAr ? 'فحص' : 'Check'}</span>
                        </button>
                      </div>
                      {videoNotice && (
                        <p className="text-[11px] studio-text-muted">{videoNotice}</p>
                      )}
                    </div>
                  )}

                  {analystSource === 'bot-games' && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {botMatches.length === 0 ? (
                        <p className="text-[11px] studio-text-muted">
                          {isAr
                            ? 'لا توجد مباريات محفوظة ضد الروبوتات بعد (العب مباراة لحفظ آخر 5 مباريات).'
                            : 'No saved bot matches yet. Finish a game in Play vs Bots to analyze it here.'}
                        </p>
                      ) : (
                        botMatches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleAnalyzeSavedMatch(m)}
                            className="shrink-0 rounded-lg border studio-border studio-surface px-3 py-2 text-start hover:border-[#C59B43]"
                          >
                            <div className="font-semibold">
                              vs {m.opponentName} ({m.opponentElo})
                            </div>
                            <div className="text-[10px] studio-text-muted">
                              {m.result.toUpperCase()} · {m.movesCount} moves
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {analystSource === 'ai-games' && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {aiMatches.length === 0 ? (
                        <p className="text-[11px] studio-text-muted">
                          {isAr
                            ? 'لا توجد مباريات محفوظة ضد الذكاء الشخصي بعد.'
                            : 'No saved Personal AI matches yet. Use Start Playing below the board.'}
                        </p>
                      ) : (
                        aiMatches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleAnalyzeSavedMatch(m)}
                            className="shrink-0 rounded-lg border studio-border studio-surface px-3 py-2 text-start hover:border-[#C59B43]"
                          >
                            <div className="font-semibold">vs {m.opponentName}</div>
                            <div className="text-[10px] studio-text-muted">
                              {m.result.toUpperCase()} · {m.movesCount} moves
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {analystSource === 'pgn-fen' && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="space-y-1">
                        <textarea
                          rows={2}
                          value={pgnInput}
                          onChange={(e) => setPgnInput(e.target.value)}
                          placeholder="Paste PGN (e.g. 1. e4 e5 2. Nf3 Nc6...)"
                          className="w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAnalyzePgnOrFen('pgn')}
                          className="w-full rounded-lg bg-[#1C221E] px-2.5 py-1 text-[11px] font-medium text-[#FAF7F0]"
                        >
                          {isAr ? 'تحليل PGN' : 'Analyze PGN'}
                        </button>
                      </div>
                      <div className="space-y-1">
                        <textarea
                          rows={2}
                          value={fenInput}
                          onChange={(e) => setFenInput(e.target.value)}
                          placeholder="Paste FEN string..."
                          className="w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAnalyzePgnOrFen('fen')}
                          className="w-full rounded-lg bg-[#355E4B] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          {isAr ? 'تحليل FEN' : 'Analyze FEN'}
                        </button>
                      </div>
                    </div>
                  )}

                  {analystError && (
                    <p className="text-[11px] text-red-600">{analystError}</p>
                  )}
                </div>
              )}

              {/* Messages List */}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1 min-h-[260px]">
                {(!activeConv || activeConv.messages.length === 0) && (
                  <div className="py-10 text-center text-xs studio-text-muted space-y-2">
                    <Brain className="mx-auto h-8 w-8 text-[#C59B43]" />
                    <p>
                      {isAr
                        ? 'اسأل مساعدك الشخصي عن الافتتاحيات أو تحليل الوضعيات أو خطط التدريب.'
                        : 'Ask your Personal Chess AI about openings, positions, or study plans.'}
                    </p>
                  </div>
                )}
                {activeConv?.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'ms-6 bg-[#1C221E] text-[#FAF7F0]'
                        : 'me-6 studio-surface-muted border studio-border'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t studio-border">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isAr ? 'اكتب سؤالك هنا…' : 'Ask Personal Chess AI…'
                  }
                  className="flex-1 rounded-xl border px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>
          </div>

          {/* Right: Chessboard Panel + Play Controls */}
          <section className="lg:col-span-4 rounded-2xl border studio-border studio-surface p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">
                {isPlayingMatch
                  ? isAr
                    ? 'مباراة مباشرة'
                    : 'Live Match vs AI'
                  : isAr
                    ? 'الرقعة والتحليل'
                    : 'Interactive Board'}
              </span>
              <span className="rounded-full bg-[#355E4B]/15 px-2.5 py-0.5 font-mono font-semibold text-[#355E4B]">
                Eval: {(staticEvalCp / 100).toFixed(2)}
              </span>
            </div>

            {matchStatusText && (
              <div className="rounded-lg studio-surface-muted border studio-border px-2.5 py-1.5 text-[11px] font-medium">
                {matchStatusText}
              </div>
            )}

            <div className="flex items-start gap-2">
              <div className="flex-1">
                <ChessboardView
                  fen={fen}
                  orientation={playerColor === 'w' ? 'white' : 'black'}
                  boardTheme="sage"
                  pieceSet="classic"
                  showCoordinates
                  interactive
                  selectedSquare={selectedSquare}
                  legalTargets={legalTargets}
                  lastMove={lastMove}
                  onSquareClick={(sq) => {
                    if (selectedSquare && legalTargets.includes(sq as Square)) {
                      handleBoardMove(selectedSquare, sq);
                      return;
                    }
                    const p = chess.get(sq as Square);
                    if (isPlayingMatch && p && p.color !== playerColor) return;
                    setSelectedSquare(p ? sq : null);
                  }}
                  onPieceDrop={handleBoardMove}
                />
              </div>

              {/* Beside the chessboard: Resign & Rematch */}
              <div className="flex flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResign}
                  disabled={!isPlayingMatch}
                  title={isAr ? 'انسحاب' : 'Resign'}
                  className="inline-flex flex-col items-center gap-1 rounded-xl border studio-border px-2.5 py-2 text-[10px] font-medium text-[#B84A39] hover:bg-[#B84A39]/10 disabled:opacity-40"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{isAr ? 'انسحاب' : 'Resign'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartPlaying}
                  title={isAr ? 'إعادة مباراة' : 'Rematch'}
                  className="inline-flex flex-col items-center gap-1 rounded-xl border studio-border px-2.5 py-2 text-[10px] font-medium hover:border-[#C59B43]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span>{isAr ? 'إعادة' : 'Rematch'}</span>
                </button>
              </div>
            </div>

            {/* Underneath the chessboard: Start Playing */}
            <div className="flex items-center gap-2 pt-1">
              <select
                value={playerColor}
                onChange={(e) => setPlayerColor(e.target.value as 'w' | 'b')}
                disabled={isPlayingMatch}
                className="rounded-xl border px-2.5 py-2 text-xs"
              >
                <option value="w">{isAr ? 'الأبيض' : 'White'}</option>
                <option value="b">{isAr ? 'الأسود' : 'Black'}</option>
              </select>
              <button
                type="button"
                onClick={handleStartPlaying}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#2B352F]"
              >
                <Play className="h-3.5 w-3.5 text-[#D4AF61]" />
                <span>{isAr ? 'ابدأ اللعب' : 'Start Playing'}</span>
              </button>
            </div>

            <div className="text-[10px] font-mono studio-text-muted break-all">
              FEN: {fen}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
