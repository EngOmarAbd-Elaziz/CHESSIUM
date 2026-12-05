export type Locale = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';

export interface StudioThemeColors {
  paper: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  secondary: string;
  canvasDesk: string;
}

export interface StudioThemePreset {
  id: string;
  name: string;
  isDark: boolean;
  isCustom?: boolean;
  colors: StudioThemeColors;
}
export type TextDirection = 'ltr' | 'rtl';
export type PageOrientation = 'portrait' | 'landscape';
export type ElementType =
  | 'text'
  | 'image'
  | 'shape'
  | 'table'
  | 'chessboard'
  | 'piece';
export type ShapeKind = 'rectangle' | 'circle' | 'line' | 'arrow' | 'divider';
export type BoardThemeId = 'classic' | 'sage' | 'walnut' | 'slate';
export type PieceSetId = 'classic' | 'modern';

export interface BoardArrow {
  from: string;
  to: string;
  color: string;
}

export interface BoardAnnotation {
  square: string;
  type: 'circle' | 'highlight';
  color: string;
  label?: string;
}

/** Canonical A4 dimensions at 96 DPI (210mm x 297mm) */
export const A4_DIMENSIONS = {
  portrait: { width: 794, height: 1123, widthMm: 210, heightMm: 297 },
  landscape: { width: 1123, height: 794, widthMm: 297, heightMm: 210 },
} as const;

export const MM_TO_PX = 96 / 25.4;

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  locked: boolean;
  groupId?: string;
}

export interface TextElementStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'medium' | 'semibold' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  textAlign: 'left' | 'center' | 'right' | 'justify';
  color: string;
  backgroundColor: string;
  lineHeight: number;
  letterSpacing: number;
  padding: number;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  direction?: 'ltr' | 'rtl' | 'auto';
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  style: TextElementStyle;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  alt: string;
  objectFit: 'cover' | 'contain' | 'fill';
  crop: {
    x: number;
    y: number;
    scale: number;
  };
  borderRadius: number;
  borderColor?: string;
  borderWidth?: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeKind: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
}

export interface TableElement extends BaseElement {
  type: 'table';
  rows: number;
  cols: number;
  cells: string[][];
  hasHeaderRow: boolean;
  headerBg: string;
  headerColor: string;
  cellBg: string;
  altRowBg: string;
  borderColor: string;
  textColor: string;
  fontSize: number;
}

export interface ChessboardElement extends BaseElement {
  type: 'chessboard';
  fen: string;
  pgn?: string;
  orientation: 'white' | 'black';
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  caption?: string;
  arrows: BoardArrow[];
  annotations: BoardAnnotation[];
  savedPositionId?: string;
}

export interface ChessPosition {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  fen: string;
  pgn?: string;
  orientation: 'white' | 'black';
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  arrows: BoardArrow[];
  annotations: BoardAnnotation[];
  tags: string[];
  isExercise?: boolean;
  linkedBookId?: string;
  linkedPageId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChessPieceElement extends BaseElement {
  type: 'piece';
  piece: string; // e.g. 'wK', 'wQ', 'bN', 'bP'
  pieceSet: PieceSetId;
}

export type PageElement =
  | TextElement
  | ImageElement
  | ShapeElement
  | TableElement
  | ChessboardElement
  | ChessPieceElement;

export interface Page {
  id: string;
  bookId: string;
  order: number;
  title: string;
  orientation: PageOrientation;
  backgroundColor: string;
  showHeader: boolean;
  headerText: string;
  showFooter: boolean;
  footerText: string;
  showPageNumber: boolean;
  marginMm: number;
  elements: PageElement[];
}

export interface Book {
  id: string;
  ownerId: string;
  title: string;
  subtitle?: string;
  description: string;
  author: string;
  coverColor: string;
  coverAccent: string;
  language: Locale;
  defaultOrientation: PageOrientation;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  pages: Page[];
}

export interface StudioPreferences {
  locale: Locale;
  theme: ThemeMode;
  activeThemeId: string;
  hasSeenWelcome: boolean;
  lastOpenedBookId?: string;
}

export interface ResourceItem {
  id: string;
  ownerId: string;
  type: 'video' | 'article' | 'book' | 'document' | 'image';
  title: string;
  url?: string;
  authorOrSource?: string;
  description: string;
  notes: string;
  tags: string[];
  collectionId?: string;
  linkedBookId?: string;
  linkedPageId?: string;
  fileDataUrl?: string;
  moderationStatus?: 'approved' | 'pending' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  publicUserId: string;
  privateAccountId?: string;
  email?: string;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl?: string;
  avatarOriginalUrl?: string;
  avatarCrop?: {
    x: number;
    y: number;
    zoom: number;
  };
  featuredBookIds?: string[];
  personalAiElo?: number;
  role: 'owner' | 'user';
  createdAt: string;
  friends: string[];
}

export type PersonalAiMode = 'chat' | 'play' | 'coach' | 'analyst';

export interface SavedChessMatch {
  id: string;
  source: 'bot' | 'personal-ai';
  opponentName: string;
  opponentElo: number;
  playerColor: 'w' | 'b';
  result: 'win' | 'loss' | 'draw';
  pgn: string;
  finalFen: string;
  movesCount: number;
  playedAt: string;
}

export interface StorageCategoryBreakdown {
  profileImagesBytes: number;
  personalBooksBytes: number;
  personalFilesBytes: number;
  personalAiBytes: number;
  gameRecordsBytes: number;
  totalUsedBytes: number;
  quotaBytes: number;
  maxPersonalBooks: number;
}

export interface ChessChannelItem {
  id: string;
  name: string;
  handle: string;
  url: string;
  imageUrl?: string;
  category: 'instruction' | 'grandmaster' | 'entertainment' | 'news' | 'analysis';
  order: number;
  visible: boolean;
}

export interface LessonStep {
  id: string;
  speakerName: string;
  dialogue: string;
  dialogueAr?: string;
  fen: string;
  highlightSquares?: string[];
  arrow?: BoardArrow;
  requiredMove?: {
    from: string;
    to: string;
    hint?: string;
  };
}

export interface InteractiveLesson {
  id: string;
  levelId: string;
  title: string;
  titleAr?: string;
  summary: string;
  summaryAr?: string;
  order: number;
  steps: LessonStep[];
}

export interface InteractiveLevel {
  id: string;
  courseId: string;
  title: string;
  titleAr?: string;
  description: string;
  order: number;
  lessons: InteractiveLesson[];
}

export interface InteractiveCourse {
  id: string;
  title: string;
  titleAr?: string;
  description: string;
  descriptionAr?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  order: number;
  levels: InteractiveLevel[];
}

export interface FamousChessBook {
  id: string;
  title: string;
  author: string;
  publicationYear: number;
  category: 'strategy' | 'endgame' | 'openings' | 'tactics' | 'history' | 'biography';
  copyrightStatus: 'public-domain' | 'copyrighted';
  sourceLabel: string;
  url: string;
  description: string;
  coverColor: string;
  coverAccent: string;
  order: number;
  visible: boolean;
}

export interface SpotifyPlayerState {
  url: string;
  isExpanded: boolean;
}

export interface PersonalAiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  fen?: string;
  createdAt: string;
}

export interface PersonalAiConversation {
  id: string;
  title: string;
  mode: PersonalAiMode;
  modelId: string;
  messages: PersonalAiMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioNotification {
  id: string;
  category: 'moderation' | 'learning' | 'community' | 'security' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  details?: string;
  createdAt: string;
}

export interface ResourceCollection {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  color: string;
}

export interface LearningLesson {
  id: string;
  sectionId: string;
  title: string;
  summary: string;
  completed: boolean;
  needsRevision: boolean;
  notes: string;
  linkedBookId?: string;
  linkedPageId?: string;
  linkedResourceId?: string;
}

export interface LearningSection {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  order: number;
  lessons: LearningLesson[];
}

export type BookTemplateId =
  | 'blank-a4'
  | 'chapter-cover'
  | 'historical-timeline'
  | 'chess-history'
  | 'piece-explanation'
  | 'opening-theory'
  | 'annotated-game'
  | 'chess-exercise'
  | 'empty-worksheet'
  | 'notation-sheet'
  | 'comparison-table'
  | 'player-biography'
  | 'tournament-doc'
  | 'notes-page'
  | 'references-page';

export interface BookTemplateOption {
  id: BookTemplateId;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  badgeEn: string;
  badgeAr: string;
  orientation: PageOrientation;
  coverColor: string;
  coverAccent: string;
}

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
