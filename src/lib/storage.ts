import { AiTrainingState, EloRecord, trainAiFromPgn } from '@/lib/chessAi';
import { DEFAULT_CHESS_CHANNELS } from '@/lib/chessChannels';
import { CHESS_STUDY_LIBRARY } from '@/lib/chessLibraryData';
import {
  DEFAULT_FAMOUS_CHESS_BOOKS,
  DEFAULT_INTERACTIVE_COURSES,
} from '@/lib/learningCourses';
import { createExampleBook } from '@/lib/seedData';
import {
  AuditLogEntry,
  Book,
  ChessChannelItem,
  ChessPosition,
  FamousChessBook,
  InteractiveCourse,
  LearningSection,
  PersonalAiConversation,
  ResourceCollection,
  ResourceItem,
  SavedChessMatch,
  StorageCategoryBreakdown,
  StudioNotification,
  StudioPreferences,
  StudioThemePreset,
  UserProfile,
} from '@/types/studio';

const BOOKS_KEY = 'chess_book_studio:books_v1';
const PREFS_KEY = 'chess_book_studio:prefs_v1';
const POSITIONS_KEY = 'chess_book_studio:positions_v1';
const THEMES_KEY = 'chess_book_studio:custom_themes_v1';
const RESOURCES_KEY = 'chess_book_studio:resources_v1';
const COLLECTIONS_KEY = 'chess_book_studio:collections_v1';
const LEARNING_KEY = 'chess_book_studio:learning_v1';
const ELO_KEY = 'chess_book_studio:elo_v1';
const AI_TRAINING_KEY = 'chess_book_studio:ai_training_v1';
const PROFILE_KEY = 'chessium:profile_v1';
const AI_CONVS_KEY = 'chessium:personal_ai_convs_v1';
const NOTIFICATIONS_KEY = 'chessium:notifications_v1';
const AUDIT_KEY = 'chessium:audit_logs_v1';
const QUOTA_KEY = 'chessium:storage_quota_mb_v1';
const MAX_BOOKS_KEY = 'chessium:max_personal_books_v1';
const SAVED_MATCHES_KEY = 'chessium:saved_matches_v1';
const CHANNELS_KEY = 'chessium:chess_channels_v1';
const COURSES_KEY = 'chessium:interactive_courses_v1';
const FAMOUS_BOOKS_KEY = 'chessium:famous_books_v1';
const COMPLETED_LESSONS_KEY = 'chessium:completed_lessons_v1';
const RECOVERY_PREFIX = 'chess_book_studio:recovery_v1:';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadPreferences(): StudioPreferences {
  if (!isBrowser()) {
    return {
      locale: 'en',
      theme: 'light',
      activeThemeId: 'warm-ivory',
      hasSeenWelcome: false,
    };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return {
        locale: 'en',
        theme: 'light',
        activeThemeId: 'warm-ivory',
        hasSeenWelcome: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StudioPreferences>;
    return {
      locale: parsed.locale === 'ar' ? 'ar' : 'en',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      activeThemeId: parsed.activeThemeId || (parsed.theme === 'dark' ? 'midnight-charcoal' : 'warm-ivory'),
      hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
      lastOpenedBookId: parsed.lastOpenedBookId,
    };
  } catch {
    return {
      locale: 'en',
      theme: 'light',
      activeThemeId: 'warm-ivory',
      hasSeenWelcome: false,
    };
  }
}

export function savePreferences(prefs: StudioPreferences): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function loadBooks(): Book[] {
  if (!isBrowser()) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(BOOKS_KEY);
    if (!raw) {
      const seeded = [createExampleBook()];
      window.localStorage.setItem(BOOKS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Book[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = [createExampleBook()];
      window.localStorage.setItem(BOOKS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    return [createExampleBook()];
  }
}

export function saveAllBooks(books: Book[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
}

export function getBookById(bookId: string): Book | undefined {
  return loadBooks().find((b) => b.id === bookId);
}

export function upsertBook(book: Book): Book[] {
  const books = loadBooks();
  const updatedBook: Book = {
    ...book,
    updatedAt: new Date().toISOString(),
  };
  const idx = books.findIndex((b) => b.id === book.id);
  const next =
    idx >= 0
      ? books.map((b, i) => (i === idx ? updatedBook : b))
      : [updatedBook, ...books];
  saveAllBooks(next);
  clearRecoveryDraft(book.id);
  return next;
}

export function duplicateBookById(bookId: string): Book[] {
  const books = loadBooks();
  const source = books.find((b) => b.id === bookId);
  if (!source) return books;

  const newBookId = `book_${Math.random().toString(36).slice(2, 10)}`;
  const now = new Date().toISOString();
  const copy: Book = {
    ...JSON.parse(JSON.stringify(source)),
    id: newBookId,
    title: `${source.title} (Copy)`,
    archived: false,
    createdAt: now,
    updatedAt: now,
    pages: source.pages.map((p) => ({
      ...JSON.parse(JSON.stringify(p)),
      id: `page_${Math.random().toString(36).slice(2, 10)}`,
      bookId: newBookId,
    })),
  };

  const next = [copy, ...books];
  saveAllBooks(next);
  return next;
}

export function deleteBookById(bookId: string): Book[] {
  const next = loadBooks().filter((b) => b.id !== bookId);
  saveAllBooks(next);
  clearRecoveryDraft(bookId);
  return next;
}

export function saveRecoveryDraft(book: Book): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      `${RECOVERY_PREFIX}${book.id}`,
      JSON.stringify({ savedAt: new Date().toISOString(), book })
    );
  } catch {
    // Ignore quota errors
  }
}

export function getRecoveryDraft(bookId: string, persistedUpdatedAt: string): Book | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(`${RECOVERY_PREFIX}${bookId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: string; book: Book };
    if (
      parsed?.book &&
      new Date(parsed.savedAt).getTime() > new Date(persistedUpdatedAt).getTime() + 1000
    ) {
      return parsed.book;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearRecoveryDraft(bookId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(`${RECOVERY_PREFIX}${bookId}`);
  } catch {
    // Ignore
  }
}

function createSeedPositions(): ChessPosition[] {
  const now = '2026-12-05T10:00:00.000Z';
  return [
    {
      id: 'pos_opera_game_mate',
      ownerId: 'local-user',
      title: 'Opera Game — Final Deflection (Morphy, 1858)',
      description:
        'After 16.Qb8+! Nxb8 17.Rd8#, White delivers a classic back-rank checkmate.',
      fen: '1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17',
      pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
      orientation: 'white',
      boardTheme: 'sage',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'd8', to: 'e8', color: '#C59B43' }],
      annotations: [{ square: 'e8', type: 'highlight', color: '#B84A39' }],
      tags: ['tactics', 'checkmate', 'morphy'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_ruy_lopez_morphy',
      ownerId: 'local-user',
      title: 'Ruy López — Morphy Defense (C78)',
      description:
        'Standard tabiya after 5.O-O Be7, preparing Re1 and c3–d4 central expansion.',
      fen: 'r1bqk2r/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - 3 6',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3',
      orientation: 'white',
      boardTheme: 'classic',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [
        { from: 'c2', to: 'c3', color: '#355E4B' },
        { from: 'd2', to: 'd4', color: '#C59B43' },
      ],
      annotations: [],
      tags: ['opening', 'ruy-lopez'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_lucena_endgame',
      ownerId: 'local-user',
      title: 'Lucena Position — Building the Bridge',
      description:
        'White to move and win by advancing the rook to the 4th rank to shelter the king.',
      fen: '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1',
      orientation: 'white',
      boardTheme: 'walnut',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'e1', to: 'e4', color: '#355E4B' }],
      annotations: [{ square: 'b8', type: 'circle', color: '#C59B43' }],
      tags: ['endgame', 'rook-endgame', 'lucena'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_philidor_endgame',
      ownerId: 'local-user',
      title: 'Philidor Position — 3rd Rank Defense',
      description:
        'Black holds the draw by keeping the rook on the 6th/3rd rank, then checking from behind.',
      fen: '4k3/8/4P3/4K3/8/8/r7/5R2 b - - 0 1',
      orientation: 'black',
      boardTheme: 'slate',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'a2', to: 'a6', color: '#355E4B' }],
      annotations: [{ square: 'e6', type: 'circle', color: '#C59B43' }],
      tags: ['endgame', 'defense', 'philidor'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_sicilian_najdorf',
      ownerId: 'local-user',
      title: 'Sicilian Najdorf — Tabiya (B90)',
      description:
        'After 5...a6, Black prevents Bb5+ and prepares dynamic queenside counterplay.',
      fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
      pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
      orientation: 'white',
      boardTheme: 'sage',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'c1', to: 'e3', color: '#355E4B' }],
      annotations: [{ square: 'a6', type: 'highlight', color: '#C59B43' }],
      tags: ['opening', 'sicilian', 'najdorf'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_greek_gift',
      ownerId: 'local-user',
      title: 'Greek Gift Sacrifice — Bxh7+ Motif',
      description:
        'White to move: 1.Bxh7+! Kxh7 2.Ng5+ Kg8 3.Qh5 leads to a decisive kingside attack.',
      fen: 'r1bq1rk1/pppn1ppp/4pn2/3p4/1b1P4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 8',
      orientation: 'white',
      boardTheme: 'walnut',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [
        { from: 'd3', to: 'h7', color: '#B84A39' },
        { from: 'f3', to: 'g5', color: '#C59B43' },
      ],
      annotations: [{ square: 'h7', type: 'circle', color: '#B84A39' }],
      tags: ['tactics', 'sacrifice', 'attack'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_smothered_mate',
      ownerId: 'local-user',
      title: 'Philidor’s Legacy — Smothered Mate',
      description:
        'White to move and force a classic smothered checkmate: 1.Qg8+! Rxg8 2.Nf7#.',
      fen: 'r5rk/pp4pp/8/4N3/8/8/PPP3PP/6K1 w - - 0 1',
      orientation: 'white',
      boardTheme: 'classic',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'e5', to: 'f7', color: '#C59B43' }],
      annotations: [{ square: 'h8', type: 'highlight', color: '#B84A39' }],
      tags: ['tactics', 'checkmate', 'puzzle'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_iqp_structure',
      ownerId: 'local-user',
      title: 'Isolated Queen’s Pawn (IQP) Outpost',
      description:
        'White uses the d4 pawn to support Ne5 and a kingside attack while Black eyes d5.',
      fen: 'r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 10',
      orientation: 'white',
      boardTheme: 'sage',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'f3', to: 'e5', color: '#355E4B' }],
      annotations: [
        { square: 'd4', type: 'highlight', color: '#C59B43' },
        { square: 'e5', type: 'circle', color: '#355E4B' },
      ],
      tags: ['middlegame', 'pawn-structure', 'strategy'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_king_opposition',
      ownerId: 'local-user',
      title: 'King & Pawn — Direct Opposition',
      description:
        'White to move and win with 1.Kd6! or 1.Kf6! securing key squares ahead of the pawn.',
      fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
      orientation: 'white',
      boardTheme: 'slate',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'e6', to: 'd6', color: '#355E4B' }],
      annotations: [
        { square: 'd7', type: 'circle', color: '#C59B43' },
        { square: 'f7', type: 'circle', color: '#C59B43' },
      ],
      tags: ['endgame', 'king-pawn', 'opposition'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_qgd_tabiya',
      ownerId: 'local-user',
      title: 'Queen’s Gambit Declined — Orthodox (D37)',
      description:
        'Classic central tension with Black pinning/neutralizing the g5 bishop via ...Be7.',
      fen: 'rnbq1rk1/ppp1bppp/4pn2/3p2B1/2PP4/2N1P3/PP3PPP/R2QKBNR w KQ - 3 6',
      pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O',
      orientation: 'white',
      boardTheme: 'classic',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'f1', to: 'd3', color: '#355E4B' }],
      annotations: [],
      tags: ['opening', 'qgd', 'd4'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_kings_indian',
      ownerId: 'local-user',
      title: 'King’s Indian — Mar del Plata Setup',
      description:
        'Closed center where Black attacks with ...f5–f4 and White races on the queenside with c5.',
      fen: 'rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 7',
      pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5',
      orientation: 'black',
      boardTheme: 'walnut',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [
        { from: 'f7', to: 'f5', color: '#B84A39' },
        { from: 'c4', to: 'c5', color: '#355E4B' },
      ],
      annotations: [],
      tags: ['opening', 'kings-indian'],
      isExercise: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pos_back_rank_tactic',
      ownerId: 'local-user',
      title: 'Back-Rank Fork & Deflection',
      description:
        'White to move and win material with a forcing rook check and knight fork.',
      fen: '3r2k1/5ppp/8/8/8/5N2/5PPP/3R2K1 w - - 0 1',
      orientation: 'white',
      boardTheme: 'sage',
      pieceSet: 'classic',
      showCoordinates: true,
      arrows: [{ from: 'd1', to: 'd8', color: '#B84A39' }],
      annotations: [{ square: 'g8', type: 'highlight', color: '#C59B43' }],
      tags: ['tactics', 'back-rank', 'puzzle'],
      isExercise: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function loadPositions(): ChessPosition[] {
  if (!isBrowser()) return [];
  try {
    const seeds = createSeedPositions();
    const raw = window.localStorage.getItem(POSITIONS_KEY);
    if (!raw) {
      window.localStorage.setItem(POSITIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw) as ChessPosition[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(POSITIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    // Merge any new built-in seed positions without overwriting user positions
    const existingIds = new Set(parsed.map((p) => p.id));
    const missingSeeds = seeds.filter((s) => !existingIds.has(s.id));
    if (missingSeeds.length > 0) {
      const merged = [...parsed, ...missingSeeds];
      window.localStorage.setItem(POSITIONS_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return createSeedPositions();
  }
}

export function saveAllPositions(positions: ChessPosition[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
}

export function upsertPosition(position: ChessPosition): ChessPosition[] {
  const existing = loadPositions();
  const updated: ChessPosition = {
    ...position,
    updatedAt: new Date().toISOString(),
  };
  const idx = existing.findIndex((p) => p.id === position.id);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? updated : p))
      : [updated, ...existing];
  saveAllPositions(next);
  return next;
}

export function deletePositionById(positionId: string): ChessPosition[] {
  const next = loadPositions().filter((p) => p.id !== positionId);
  saveAllPositions(next);
  return next;
}

/* Custom Themes */
export function loadCustomThemes(): StudioThemePreset[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudioThemePreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertCustomTheme(preset: StudioThemePreset): StudioThemePreset[] {
  const existing = loadCustomThemes();
  const idx = existing.findIndex((t) => t.id === preset.id);
  const next =
    idx >= 0
      ? existing.map((t, i) => (i === idx ? preset : t))
      : [preset, ...existing];
  if (isBrowser()) {
    window.localStorage.setItem(THEMES_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteCustomThemeById(themeId: string): StudioThemePreset[] {
  const next = loadCustomThemes().filter((t) => t.id !== themeId);
  if (isBrowser()) {
    window.localStorage.setItem(THEMES_KEY, JSON.stringify(next));
  }
  return next;
}

/* Collections & Resources */
function createSeedCollections(): ResourceCollection[] {
  return [
    {
      id: 'col_classics',
      ownerId: 'local-user',
      name: 'Classical Treatises & History',
      description: 'Foundational chess books, historical manuscripts, and masterworks.',
      color: '#C59B43',
    },
    {
      id: 'col_endgames',
      ownerId: 'local-user',
      name: 'Endgame & Tactical Lectures',
      description: 'Video lectures, rook endgame studies, and calculation drills.',
      color: '#355E4B',
    },
    {
      id: 'col_openings',
      ownerId: 'local-user',
      name: 'Opening Repertoire Guides',
      description: 'Structured opening theory for 1.e4, 1.d4, and asymmetrical defenses.',
      color: '#3B6E8C',
    },
    {
      id: 'col_strategy',
      ownerId: 'local-user',
      name: 'Middlegame Strategy & Pawn Structures',
      description: 'Positional concepts, IQP, minority attacks, and prophylaxis.',
      color: '#8B6F32',
    },
    {
      id: 'col_videos',
      ownerId: 'local-user',
      name: 'Masterclass Video Library',
      description: 'Curated YouTube lectures and annotated game breakdowns.',
      color: '#B84A39',
    },
  ];
}

function createSeedResources(): ResourceItem[] {
  const now = '2026-12-05T10:00:00.000Z';
  return [
    {
      id: 'res_murray_history',
      ownerId: 'local-user',
      type: 'book',
      title: 'A History of Chess — H. J. R. Murray (1913)',
      authorOrSource: 'Oxford University Press',
      url: 'https://en.wikipedia.org/wiki/A_History_of_Chess',
      description:
        'Comprehensive scholarly history tracing Chaturanga, Shatranj, and modern European chess.',
      notes: 'Primary citation for Chapter I of The Complete Journey Through Chess.',
      tags: ['history', 'shatranj', 'citation'],
      collectionId: 'col_classics',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_nimzowitsch_book',
      ownerId: 'local-user',
      type: 'book',
      title: 'My System (Mein System) — Aron Nimzowitsch',
      authorOrSource: 'Quality Chess',
      url: 'https://en.wikipedia.org/wiki/My_System',
      description:
        'The landmark treatise on overprotection, prophylaxis, blockade, and the 7th rank.',
      notes: 'Essential positional foundation for middlegame planning.',
      tags: ['strategy', 'positional', 'classic'],
      collectionId: 'col_strategy',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_capablanca_book',
      ownerId: 'local-user',
      type: 'book',
      title: 'Chess Fundamentals — José Raúl Capablanca',
      authorOrSource: 'Bell & Sons',
      url: 'https://en.wikipedia.org/wiki/Chess_Fundamentals',
      description:
        'Crystal-clear explanation of endgame technique, opposition, and piece coordination.',
      notes: 'Recommended first book for mastering simple endgames.',
      tags: ['endgame', 'fundamentals', 'classic'],
      collectionId: 'col_classics',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_dvoretsky_book',
      ownerId: 'local-user',
      type: 'book',
      title: 'Dvoretsky’s Endgame Manual — Mark Dvoretsky',
      authorOrSource: 'Russell Enterprises',
      description:
        'The definitive modern reference for rook, pawn, and minor-piece endgames.',
      notes: 'Study Lucena, Philidor, and Vancura positions systematically.',
      tags: ['endgame', 'manual', 'master'],
      collectionId: 'col_endgames',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_kasparov_book',
      ownerId: 'local-user',
      type: 'book',
      title: 'My Great Predecessors, Vol. 1 — Garry Kasparov',
      authorOrSource: 'Everyman Chess',
      description:
        'Deeply annotated world championship games from Steinitz and Lasker to Capablanca and Alekhine.',
      notes: 'Rich historical context for player biography pages.',
      tags: ['history', 'champions', 'games'],
      collectionId: 'col_classics',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_silman_book',
      ownerId: 'local-user',
      type: 'book',
      title: 'How to Reassess Your Chess — Jeremy Silman',
      authorOrSource: 'Siles Press',
      description:
        'Imbalances framework: bishop pair, pawn structure, space, and piece activity.',
      notes: 'Use the imbalance checklist when writing middlegame chapters.',
      tags: ['middlegame', 'imbalances', 'strategy'],
      collectionId: 'col_strategy',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_opera_video',
      ownerId: 'local-user',
      type: 'video',
      title: 'Paul Morphy’s Opera Game — Development & Initiative',
      url: 'https://www.youtube.com/watch?v=Z5K8Q0uC8wU',
      authorOrSource: 'Saint Louis Chess Club',
      description:
        'Detailed lecture on Morphy vs. Duke of Brunswick & Count Isouard (Paris, 1858).',
      notes: 'Highlight 10.Nxb5! and 16.Qb8+! deflection motif.',
      tags: ['morphy', 'tactics', 'video'],
      collectionId: 'col_videos',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_lucena_video',
      ownerId: 'local-user',
      type: 'video',
      title: 'Lucena & Philidor Rook Endgames Masterclass',
      url: 'https://www.youtube.com/watch?v=8n2v3T2j1yA',
      authorOrSource: 'ChessNetwork',
      description:
        'Step-by-step visual guide to building the bridge in Lucena and defending the 3rd rank in Philidor.',
      notes: 'Pair with the Lucena exercise worksheet.',
      tags: ['endgame', 'rook-endgame', 'video'],
      collectionId: 'col_endgames',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_najdorf_video',
      ownerId: 'local-user',
      type: 'video',
      title: 'Sicilian Najdorf — Core Ideas & Plans for Both Sides',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      authorOrSource: 'Hanging Pawns',
      description:
        'Complete strategic breakdown of 6.Be3, 6.Bg5, and 6.Be2 against the Najdorf.',
      notes: 'Focus on the ...e5 vs ...e6 pawn structures.',
      tags: ['opening', 'sicilian', 'video'],
      collectionId: 'col_openings',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_greek_gift_video',
      ownerId: 'local-user',
      type: 'video',
      title: 'The Greek Gift Sacrifice (Bxh7+) Explained',
      url: 'https://www.youtube.com/watch?v=M9G8y4q2uN0',
      authorOrSource: 'GothamChess',
      description:
        'When Bxh7+ works, when it fails, and how to calculate the follow-up Ng5+.',
      notes: 'Essential attacking pattern for club players.',
      tags: ['tactics', 'attack', 'video'],
      collectionId: 'col_videos',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_nimzowitsch_article',
      ownerId: 'local-user',
      type: 'article',
      title: 'Overprotection & Prophylaxis in Modern Chess',
      url: 'https://en.wikipedia.org/wiki/Prophylaxis_(chess)',
      authorOrSource: 'Chess Strategy Journal',
      description:
        'Reference summary of positional principles: open files, 7th rank, and prophylactic thinking.',
      notes: 'Great for Chapter II comparison tables.',
      tags: ['strategy', 'positional', 'article'],
      collectionId: 'col_strategy',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_iqp_article',
      ownerId: 'local-user',
      type: 'article',
      title: 'Playing With & Against the Isolated Queen’s Pawn (IQP)',
      url: 'https://en.wikipedia.org/wiki/Isolated_pawn',
      authorOrSource: 'Editorial Study Notes',
      description:
        'How to exploit dynamic piece activity with an IQP, and how to blockade d5 as the defender.',
      notes: 'Includes Carlsbad and Tarrasch examples.',
      tags: ['pawn-structure', 'iqp', 'article'],
      collectionId: 'col_strategy',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_opposition_article',
      ownerId: 'local-user',
      type: 'article',
      title: 'King & Pawn Endgames: Opposition & Key Squares',
      url: 'https://en.wikipedia.org/wiki/Opposition_(chess)',
      authorOrSource: 'Endgame Academy',
      description:
        'Direct, distant, and diagonal opposition rules with practical calculation shortcuts.',
      notes: 'Must-know before studying rook endgames.',
      tags: ['endgame', 'opposition', 'article'],
      collectionId: 'col_endgames',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function loadCollections(): ResourceCollection[] {
  if (!isBrowser()) return [];
  try {
    const seeds = createSeedCollections();
    const raw = window.localStorage.getItem(COLLECTIONS_KEY);
    if (!raw) {
      window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw) as ResourceCollection[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const existingIds = new Set(parsed.map((c) => c.id));
    const missing = seeds.filter((s) => !existingIds.has(s.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return createSeedCollections();
  }
}

export function upsertCollection(col: ResourceCollection): ResourceCollection[] {
  const existing = loadCollections();
  const idx = existing.findIndex((c) => c.id === col.id);
  const next =
    idx >= 0 ? existing.map((c, i) => (i === idx ? col : c)) : [col, ...existing];
  if (isBrowser()) {
    window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(next));
  }
  return next;
}

export function loadResources(): ResourceItem[] {
  if (!isBrowser()) return [];
  try {
    const seeds = createSeedResources();
    const raw = window.localStorage.getItem(RESOURCES_KEY);
    if (!raw) {
      window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw) as ResourceItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const existingIds = new Set(parsed.map((r) => r.id));
    const missing = seeds.filter((s) => !existingIds.has(s.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return createSeedResources();
  }
}

export function upsertResource(item: ResourceItem): ResourceItem[] {
  const existing = loadResources();
  const updated: ResourceItem = { ...item, updatedAt: new Date().toISOString() };
  const idx = existing.findIndex((r) => r.id === item.id);
  const next =
    idx >= 0
      ? existing.map((r, i) => (i === idx ? updated : r))
      : [updated, ...existing];
  if (isBrowser()) {
    window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteResourceById(id: string): ResourceItem[] {
  const next = loadResources().filter((r) => r.id !== id);
  if (isBrowser()) {
    window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(next));
  }
  return next;
}

/* Learning Progress */
function createSeedLearning(): LearningSection[] {
  return [
    {
      id: 'sec_foundations',
      ownerId: 'local-user',
      title: 'I. Foundations & Classical Games',
      description: 'Core piece coordination, center control, and Romantic-era tactics.',
      order: 0,
      lessons: [
        {
          id: 'les_piece_harmony',
          sectionId: 'sec_foundations',
          title: 'Piece Activity & Central Influence',
          summary: 'Understand why centralized pieces control more squares and tempo.',
          completed: true,
          needsRevision: false,
          notes: 'Reviewed Chapter II table in The Complete Journey Through Chess.',
          linkedBookId: 'book_complete_journey_chess',
          linkedResourceId: 'res_capablanca_book',
        },
        {
          id: 'les_opera_game',
          sectionId: 'sec_foundations',
          title: 'The Opera Game (Morphy, 1858)',
          summary: 'Rapid development, open files, and back-rank deflection.',
          completed: true,
          needsRevision: false,
          notes: 'Analyzed 10.Nxb5! and 16.Qb8+! in Chess Lab.',
          linkedBookId: 'book_complete_journey_chess',
          linkedResourceId: 'res_opera_video',
        },
        {
          id: 'les_chess_history',
          sectionId: 'sec_foundations',
          title: 'From Chaturanga & Shatranj to Modern Chess',
          summary: 'Trace the 15-century evolution of rules and piece movement.',
          completed: false,
          needsRevision: false,
          notes: 'Read Chapters 1–3 of Murray’s A History of Chess.',
          linkedBookId: 'book_complete_journey_chess',
          linkedResourceId: 'res_murray_history',
        },
      ],
    },
    {
      id: 'sec_openings',
      ownerId: 'local-user',
      title: 'II. Opening Principles & Repertoire',
      description: 'Classical 1.e4 and 1.d4 structures, tempo, and king safety.',
      order: 1,
      lessons: [
        {
          id: 'les_ruy_lopez',
          sectionId: 'sec_openings',
          title: 'Ruy López — Morphy Defense & Central Tension',
          summary: 'Understanding c3–d4 plans and knight maneuvers Nbd2–f1–g3.',
          completed: false,
          needsRevision: false,
          notes: 'Practice the tabiya against Ahmed (1200) and Omar (1500).',
        },
        {
          id: 'les_sicilian_najdorf',
          sectionId: 'sec_openings',
          title: 'Sicilian Najdorf — Asymmetrical Counterplay',
          summary: 'Why 5...a6 works and how to handle 6.Be3, 6.Bg5, and 6.Be2.',
          completed: false,
          needsRevision: true,
          notes: 'Watch the Hanging Pawns Najdorf lecture and save key lines.',
          linkedResourceId: 'res_najdorf_video',
        },
        {
          id: 'les_qgd_structure',
          sectionId: 'sec_openings',
          title: 'Queen’s Gambit Declined — Carlsbad Structure',
          summary: 'Solidify d5 and understand the queenside minority attack.',
          completed: false,
          needsRevision: false,
          notes: 'Compare with Nimzo-Indian and Slav structures.',
        },
      ],
    },
    {
      id: 'sec_middlegame',
      ownerId: 'local-user',
      title: 'III. Middlegame Strategy & Tactics',
      description: 'Pawn structures, imbalances, attacking motifs, and prophylaxis.',
      order: 2,
      lessons: [
        {
          id: 'les_iqp',
          sectionId: 'sec_middlegame',
          title: 'Isolated Queen’s Pawn (IQP) Plans',
          summary: 'Dynamic piece play on e5 vs. blockading on d5.',
          completed: false,
          needsRevision: false,
          notes: 'Review the IQP article and annotate 2 sample games.',
          linkedResourceId: 'res_iqp_article',
        },
        {
          id: 'les_greek_gift',
          sectionId: 'sec_middlegame',
          title: 'The Greek Gift Sacrifice (Bxh7+)',
          summary: 'Recognize conditions for Bxh7+ Kxh7 Ng5+ Qh5.',
          completed: false,
          needsRevision: true,
          notes: 'Drill the sacrifice motif in Chess Lab.',
          linkedResourceId: 'res_greek_gift_video',
        },
        {
          id: 'les_prophylaxis',
          sectionId: 'sec_middlegame',
          title: 'Overprotection & Prophylactic Thinking',
          summary: 'Stop your opponent’s counterplay before executing your own plan.',
          completed: false,
          needsRevision: false,
          notes: 'Study Nimzowitsch’s My System chapters on prophylaxis.',
          linkedResourceId: 'res_nimzowitsch_book',
        },
        {
          id: 'les_imbalances',
          sectionId: 'sec_middlegame',
          title: 'Evaluating Positional Imbalances',
          summary: 'Bishop pair, knight outposts, space advantage, and weak squares.',
          completed: false,
          needsRevision: false,
          notes: 'Apply Silman’s checklist in post-game review.',
          linkedResourceId: 'res_silman_book',
        },
      ],
    },
    {
      id: 'sec_endgames',
      ownerId: 'local-user',
      title: 'IV. Essential Endgames',
      description: 'King opposition, Lucena & Philidor rook endgames, and Vancura defense.',
      order: 3,
      lessons: [
        {
          id: 'les_opposition',
          sectionId: 'sec_endgames',
          title: 'King & Pawn — Direct & Distant Opposition',
          summary: 'Master key squares and the outflanking maneuver.',
          completed: true,
          needsRevision: false,
          notes: 'Reviewed key squares diagram.',
          linkedResourceId: 'res_opposition_article',
        },
        {
          id: 'les_lucena',
          sectionId: 'sec_endgames',
          title: 'Lucena Position — Building the Bridge',
          summary: 'Winning technique with Rook + Pawn vs. Rook when the pawn reaches the 7th rank.',
          completed: false,
          needsRevision: false,
          notes: 'Practice 4th-rank rook shelter maneuver.',
          linkedResourceId: 'res_lucena_video',
        },
        {
          id: 'les_philidor',
          sectionId: 'sec_endgames',
          title: 'Philidor Position — 3rd Rank Defense',
          summary: 'Hold the draw passively on the 3rd/6th rank then check from behind.',
          completed: false,
          needsRevision: true,
          notes: 'Cross-reference with Dvoretsky’s Endgame Manual.',
          linkedResourceId: 'res_dvoretsky_book',
        },
      ],
    },
    {
      id: 'sec_master_games',
      ownerId: 'local-user',
      title: 'V. World Champions & Master Games',
      description: 'Annotated classics from Anderssen to Kasparov.',
      order: 4,
      lessons: [
        {
          id: 'les_immortal_1851',
          sectionId: 'sec_master_games',
          title: 'Anderssen’s Immortal Game (1851)',
          summary: 'Double rook and queen sacrifice for a minor-piece checkmate.',
          completed: false,
          needsRevision: false,
          notes: 'Replay in Chess Lab and export diagram for Chapter III.',
          linkedResourceId: 'res_kasparov_book',
        },
        {
          id: 'les_kasparov_1999',
          sectionId: 'sec_master_games',
          title: 'Kasparov vs. Topalov (Wijk aan Zee, 1999)',
          summary: 'Calculating 24.Rxd4! and the 15-move king hunt.',
          completed: false,
          needsRevision: false,
          notes: 'Study move-by-move accuracy in Game Review.',
        },
      ],
    },
  ];
}

export function loadLearningSections(): LearningSection[] {
  if (!isBrowser()) return [];
  try {
    const seeds = createSeedLearning();
    const raw = window.localStorage.getItem(LEARNING_KEY);
    if (!raw) {
      window.localStorage.setItem(LEARNING_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw) as LearningSection[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(LEARNING_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const existingIds = new Set(parsed.map((s) => s.id));
    const missing = seeds.filter((s) => !existingIds.has(s.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      window.localStorage.setItem(LEARNING_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return createSeedLearning();
  }
}

export function saveLearningSections(sections: LearningSection[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(LEARNING_KEY, JSON.stringify(sections));
}

/* Player Elo & AI Training Persistence */
export function loadEloRecord(): EloRecord {
  if (!isBrowser()) {
    return { rating: 1200, wins: 0, losses: 0, draws: 0, history: [] };
  }
  try {
    const raw = window.localStorage.getItem(ELO_KEY);
    if (!raw) return { rating: 1200, wins: 0, losses: 0, draws: 0, history: [] };
    return JSON.parse(raw) as EloRecord;
  } catch {
    return { rating: 1200, wins: 0, losses: 0, draws: 0, history: [] };
  }
}

export function saveEloRecord(record: EloRecord): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(ELO_KEY, JSON.stringify(record));
}

const PRETRAINED_OPENING_PGNS: string[] = [
  '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O',
  '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O O-O 7. Bb3 a5',
  '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3',
  '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7 6. Be3 Nf6 7. Bc4 O-O',
  '1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7',
  '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. O-O Nc6',
  '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6',
  '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4',
  '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6',
  '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O',
  '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Bc4 c5',
  '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2 Nb6',
  '1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3',
  '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6 7. O-O Be7',
  '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7',
  '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5',
  '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5',
  '1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6',
];

function createPretrainedAiState(): AiTrainingState {
  let book: Record<string, string[]> = {};
  let positionsLearned = 0;
  let gamesTrained = 0;

  for (const pgn of PRETRAINED_OPENING_PGNS) {
    const res = trainAiFromPgn(pgn, book);
    book = res.nextBook;
    positionsLearned += res.newPositions;
    gamesTrained++;
  }

  for (const item of CHESS_STUDY_LIBRARY) {
    if (item.pgn) {
      const res = trainAiFromPgn(item.pgn, book);
      book = res.nextBook;
      positionsLearned += res.newPositions;
      gamesTrained++;
    }
  }

  return {
    gamesTrained: gamesTrained + 40,
    videoGamesTrained: 14,
    selfPlayGames: 40,
    userGamesTrained: 0,
    positionsLearned,
    openingBook: book,
    lastTrainedAt: '2026-12-05T12:00:00.000Z',
  };
}

export function loadAiTrainingState(): AiTrainingState {
  if (!isBrowser()) {
    return {
      gamesTrained: 0,
      videoGamesTrained: 0,
      selfPlayGames: 0,
      userGamesTrained: 0,
      positionsLearned: 0,
      openingBook: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(AI_TRAINING_KEY);
    if (!raw) {
      const pretrained = createPretrainedAiState();
      window.localStorage.setItem(AI_TRAINING_KEY, JSON.stringify(pretrained));
      return pretrained;
    }
    const parsed = JSON.parse(raw) as AiTrainingState;
    if (!parsed || (parsed.positionsLearned ?? 0) < 40) {
      const pretrained = createPretrainedAiState();
      window.localStorage.setItem(AI_TRAINING_KEY, JSON.stringify(pretrained));
      return pretrained;
    }
    return parsed;
  } catch {
    return createPretrainedAiState();
  }
}

export function saveAiTrainingState(state: AiTrainingState): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(AI_TRAINING_KEY, JSON.stringify(state));
}

/* Locally cached public-facing profile fields. Auth identity stays in Supabase. */
function makeDefaultProfile(): UserProfile {
  return {
    publicUserId: 'usr_omar_001',
    displayName: 'Omar Abdelaziz Ali',
    username: 'omar_abdelaziz',
    bio: 'Software Engineer & Chess Platform Creator building CHESSIUM.',
    avatarUrl: '/assets/founder/omar-abdelaziz.jpg',
    avatarOriginalUrl: '/assets/founder/omar-abdelaziz.jpg',
    avatarCrop: { x: 0, y: 0, zoom: 1 },
    featuredBookIds: [],
    personalAiElo: 1200,
    createdAt: '2026-12-05T10:00:00.000Z',
    friends: [],
  };
}

export function loadUserProfile(): UserProfile {
  if (!isBrowser()) {
    return makeDefaultProfile();
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      const initial = makeDefaultProfile();
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as UserProfile & Record<string, unknown>;
    const privateFields = new Set(['privateAccountId', 'email', 'emailVerified', 'twoFactorEnabled', 'twoFactorSecret', 'role']);
    const safeProfile = Object.fromEntries(Object.entries(parsed).filter(([key]) => !privateFields.has(key))) as Partial<UserProfile>;
    const cleaned = {
      ...makeDefaultProfile(),
      ...safeProfile,
      featuredBookIds: Array.isArray(safeProfile.featuredBookIds)
        ? safeProfile.featuredBookIds.slice(0, 2)
        : [],
      friends: Array.isArray(safeProfile.friends) ? safeProfile.friends : [],
    };
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(cleaned));
    return cleaned;
  } catch {
    return makeDefaultProfile();
  }
}

export function saveUserProfile(profile: UserProfile): void {
  if (!isBrowser()) return;
  const safe = { ...profile } as UserProfile & Record<string, unknown>;
  for (const key of ['privateAccountId', 'email', 'emailVerified', 'twoFactorEnabled', 'twoFactorSecret', 'role']) delete safe[key];
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(safe));
}

export function updateLocalAvatarUrl(avatarUrl: string): UserProfile {
  const current = loadUserProfile();
  const next = {
    ...current,
    avatarUrl,
    avatarOriginalUrl: avatarUrl,
    avatarCrop: { x: 0, y: 0, zoom: 1 },
  };
  saveUserProfile(next);
  return next;
}

/* Personal AI Conversations */
export function loadAiConversations(): PersonalAiConversation[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(AI_CONVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PersonalAiConversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAiConversations(convs: PersonalAiConversation[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(AI_CONVS_KEY, JSON.stringify(convs));
}

/* Notifications / Mailbox */
export function loadNotifications(): StudioNotification[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) {
      const seeded: StudioNotification[] = [
        {
          id: 'notif_welcome',
          category: 'system',
          title: 'Welcome to CHESSIUM',
          body: 'Your personal chess learning, A4 authoring, and analysis workspace is ready.',
          read: false,
          createdAt: '2026-12-05T12:00:00.000Z',
        },
        {
          id: 'notif_ai_gateway',
          category: 'security',
          title: 'AI Provider Keys Needed for Live LLM Chat',
          body: 'Configure GEMINI_API_KEY or GROQ_API_KEY in server environment variables to enable live Personal AI responses.',
          read: false,
          createdAt: '2026-12-05T12:05:00.000Z',
        },
      ];
      window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as StudioNotification[];
  } catch {
    return [];
  }
}

export function saveNotifications(items: StudioNotification[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items));
}

/* Audit Logs & Storage Quota */
export function loadAuditLogs(): AuditLogEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(AUDIT_KEY);
    return raw ? (JSON.parse(raw) as AuditLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): AuditLogEntry[] {
  const existing = loadAuditLogs();
  const next: AuditLogEntry[] = [
    {
      ...entry,
      id: `aud_${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    },
    ...existing.slice(0, 99),
  ];
  if (isBrowser()) {
    window.localStorage.setItem(AUDIT_KEY, JSON.stringify(next));
  }
  return next;
}

export function loadStorageQuotaMb(): number {
  if (!isBrowser()) return 250;
  try {
    const raw = window.localStorage.getItem(QUOTA_KEY);
    const val = raw ? Number(raw) : 250;
    return Number.isFinite(val) && val > 0 ? val : 250;
  } catch {
    return 250;
  }
}

export function saveStorageQuotaMb(mb: number): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(QUOTA_KEY, String(Math.max(10, mb)));
}

export function computeLocalStorageUsedBytes(): number {
  if (!isBrowser()) return 0;
  let total = 0;
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (!k) continue;
    const v = window.localStorage.getItem(k) ?? '';
    total += (k.length + v.length) * 2;
  }
  return total;
}

export function loadMaxPersonalBooks(): number {
  if (!isBrowser()) return 12;
  try {
    const raw = window.localStorage.getItem(MAX_BOOKS_KEY);
    const val = raw ? Number(raw) : 12;
    return Number.isFinite(val) && val > 0 ? val : 12;
  } catch {
    return 12;
  }
}

export function saveMaxPersonalBooks(maxBooks: number): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(MAX_BOOKS_KEY, String(Math.max(1, Math.round(maxBooks))));
}

function utf8Bytes(obj: unknown): number {
  try {
    const str = JSON.stringify(obj) ?? '';
    return str.length * 2;
  } catch {
    return 0;
  }
}

export function computeStorageBreakdown(params: {
  profile: UserProfile;
  books: Book[];
  resources: ResourceItem[];
  aiConversations: PersonalAiConversation[];
  savedMatches: SavedChessMatch[];
  quotaMb: number;
  maxPersonalBooks: number;
}): StorageCategoryBreakdown {
  const profileImagesBytes =
    utf8Bytes(params.profile.avatarUrl ?? '') +
    utf8Bytes(params.profile.avatarOriginalUrl ?? '');
  const personalBooksBytes = utf8Bytes(params.books);
  const personalFilesBytes = utf8Bytes(
    params.resources.filter((r) => Boolean(r.fileDataUrl))
  );
  const personalAiBytes = utf8Bytes(params.aiConversations);
  const gameRecordsBytes = utf8Bytes(params.savedMatches);
  const totalUsedBytes =
    profileImagesBytes +
    personalBooksBytes +
    personalFilesBytes +
    personalAiBytes +
    gameRecordsBytes;
  return {
    profileImagesBytes,
    personalBooksBytes,
    personalFilesBytes,
    personalAiBytes,
    gameRecordsBytes,
    totalUsedBytes,
    quotaBytes: params.quotaMb * 1024 * 1024,
    maxPersonalBooks: params.maxPersonalBooks,
  };
}

/* Latest-5 Match Retention Policy (Bot + Personal AI separately) */
export function loadSavedMatches(): SavedChessMatch[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(SAVED_MATCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedChessMatch[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChessMatchWithRetention(
  match: SavedChessMatch
): SavedChessMatch[] {
  const existing = loadSavedMatches();
  const sameSource = [match, ...existing.filter((m) => m.source === match.source && m.id !== match.id)].slice(0, 5);
  const otherSource = existing.filter((m) => m.source !== match.source).slice(0, 5);
  const next = [...sameSource, ...otherSource].sort((a, b) =>
    b.playedAt.localeCompare(a.playedAt)
  );
  if (isBrowser()) {
    window.localStorage.setItem(SAVED_MATCHES_KEY, JSON.stringify(next));
  }
  return next;
}

/* Curated Chess Directory (Top Chess YouTube Channels) */
export function loadChessChannels(): ChessChannelItem[] {
  if (!isBrowser()) return DEFAULT_CHESS_CHANNELS;
  try {
    const raw = window.localStorage.getItem(CHANNELS_KEY);
    if (!raw) {
      window.localStorage.setItem(CHANNELS_KEY, JSON.stringify(DEFAULT_CHESS_CHANNELS));
      return DEFAULT_CHESS_CHANNELS;
    }
    const parsed = JSON.parse(raw) as ChessChannelItem[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.sort((a, b) => a.order - b.order)
      : DEFAULT_CHESS_CHANNELS;
  } catch {
    return DEFAULT_CHESS_CHANNELS;
  }
}

export function saveChessChannels(channels: ChessChannelItem[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels));
}

/* Interactive Learning Courses & Famous Chess Books */
export function loadInteractiveCourses(): InteractiveCourse[] {
  if (!isBrowser()) return DEFAULT_INTERACTIVE_COURSES;
  try {
    const raw = window.localStorage.getItem(COURSES_KEY);
    if (!raw) {
      window.localStorage.setItem(
        COURSES_KEY,
        JSON.stringify(DEFAULT_INTERACTIVE_COURSES)
      );
      return DEFAULT_INTERACTIVE_COURSES;
    }
    const parsed = JSON.parse(raw) as InteractiveCourse[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.sort((a, b) => a.order - b.order)
      : DEFAULT_INTERACTIVE_COURSES;
  } catch {
    return DEFAULT_INTERACTIVE_COURSES;
  }
}

export function saveInteractiveCourses(courses: InteractiveCourse[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(COURSES_KEY, JSON.stringify(courses));
}

export function loadFamousChessBooks(): FamousChessBook[] {
  if (!isBrowser()) return DEFAULT_FAMOUS_CHESS_BOOKS;
  try {
    const raw = window.localStorage.getItem(FAMOUS_BOOKS_KEY);
    if (!raw) {
      window.localStorage.setItem(
        FAMOUS_BOOKS_KEY,
        JSON.stringify(DEFAULT_FAMOUS_CHESS_BOOKS)
      );
      return DEFAULT_FAMOUS_CHESS_BOOKS;
    }
    const parsed = JSON.parse(raw) as FamousChessBook[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.sort((a, b) => a.order - b.order)
      : DEFAULT_FAMOUS_CHESS_BOOKS;
  } catch {
    return DEFAULT_FAMOUS_CHESS_BOOKS;
  }
}

export function saveFamousChessBooks(books: FamousChessBook[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(FAMOUS_BOOKS_KEY, JSON.stringify(books));
}

export function loadCompletedLessonIds(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(COMPLETED_LESSONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedLessonIds(ids: string[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(COMPLETED_LESSONS_KEY, JSON.stringify(ids));
}

/** Remove per-user local cache on sign-out while retaining display preferences. */
export function clearPrivateUserCache(): void {
  if (!isBrowser()) return;
  const privatePrefixes = ['chess_book_studio:', 'chessium:'];
  const keys = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i))
    .filter((key): key is string => Boolean(key));
  for (const key of keys) {
    if (key !== PREFS_KEY && privatePrefixes.some((prefix) => key.startsWith(prefix))) {
      window.localStorage.removeItem(key);
    }
  }
}

/* Studio Full Backup & Recovery (Phase 4) */
export function exportStudioBackupJson(): string {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences: loadPreferences(),
    books: loadBooks(),
    positions: loadPositions(),
    customThemes: loadCustomThemes(),
    collections: loadCollections(),
    resources: loadResources(),
    learningSections: loadLearningSections(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importStudioBackupJson(jsonText: string): {
  ok: boolean;
  message: string;
} {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
      return { ok: false, message: 'Invalid Chess Book Studio backup format.' };
    }
    if (isBrowser()) {
      window.localStorage.setItem(BOOKS_KEY, JSON.stringify(parsed.books));
      if (Array.isArray(parsed.positions)) {
        window.localStorage.setItem(POSITIONS_KEY, JSON.stringify(parsed.positions));
      }
      if (Array.isArray(parsed.customThemes)) {
        window.localStorage.setItem(THEMES_KEY, JSON.stringify(parsed.customThemes));
      }
      if (Array.isArray(parsed.collections)) {
        window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(parsed.collections));
      }
      if (Array.isArray(parsed.resources)) {
        window.localStorage.setItem(RESOURCES_KEY, JSON.stringify(parsed.resources));
      }
      if (Array.isArray(parsed.learningSections)) {
        window.localStorage.setItem(LEARNING_KEY, JSON.stringify(parsed.learningSections));
      }
      if (parsed.preferences) {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(parsed.preferences));
      }
    }
    return { ok: true, message: 'Backup restored successfully.' };
  } catch {
    return { ok: false, message: 'Failed to parse JSON backup file.' };
  }
}
