import {
  Book,
  BookTemplateId,
  BookTemplateOption,
  Locale,
  Page,
  PageElement,
  PageOrientation,
  ShapeElement,
  TableElement,
  TextElement,
  TextElementStyle,
} from '@/types/studio';

function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const BOOK_TEMPLATES: BookTemplateOption[] = [
  {
    id: 'blank-a4',
    titleEn: 'Blank A4 Manuscript',
    titleAr: 'مخطوطة A4 فارغة',
    descriptionEn: 'Clean editorial A4 page with subtle margins, ready for freeform authoring.',
    descriptionAr: 'صفحة A4 تحريرية نظيفة بهوامش متوازنة للبدء الحر في التأليف.',
    badgeEn: 'Minimal',
    badgeAr: 'بسيط',
    orientation: 'portrait',
    coverColor: '#1E2421',
    coverAccent: '#C59B43',
  },
  {
    id: 'chapter-cover',
    titleEn: 'Chapter Cover & Essay',
    titleAr: 'غلاف فصل ومقال',
    descriptionEn: 'Editorial title block, gold divider, and structured two-paragraph commentary.',
    descriptionAr: 'كتلة عنوان تحريرية مع فاصل ذهبي ونص تعليقي منسق.',
    badgeEn: 'Editorial',
    badgeAr: 'تحريري',
    orientation: 'portrait',
    coverColor: '#2B3A32',
    coverAccent: '#D4AF61',
  },
  {
    id: 'annotated-game',
    titleEn: 'Annotated Game Study',
    titleAr: 'دراسة مباراة مشروحة',
    descriptionEn: 'Game header, diagram frame, move notation table, and critical analysis notes.',
    descriptionAr: 'ترويسة المباراة، إطار الرقعة، جدول النقلات، وملاحظات التحليل.',
    badgeEn: 'Analysis',
    badgeAr: 'تحليل',
    orientation: 'portrait',
    coverColor: '#24292E',
    coverAccent: '#B89242',
  },
  {
    id: 'chess-exercise',
    titleEn: 'Tactical Exercise Worksheet',
    titleAr: 'ورقة تمرين تكتيكي',
    descriptionEn: 'Structured puzzle sheet with board diagram area and student solution box.',
    descriptionAr: 'ورقة عمل للتمارين تحتوي على مساحة للرقعة وصندوق للحل.',
    badgeEn: 'Workbook',
    badgeAr: 'تمارين',
    orientation: 'portrait',
    coverColor: '#312A24',
    coverAccent: '#C99E48',
  },
  {
    id: 'notation-sheet',
    titleEn: 'Chess Notation Ledger',
    titleAr: 'سجل تدوين النقلات',
    descriptionEn: 'Clean algebraic scoresheet table for recording and reviewing classic games.',
    descriptionAr: 'جدول تدوين جبري أنيق لتسجيل ومراجعة المباريات الكلاسيكية.',
    badgeEn: 'Scoresheet',
    badgeAr: 'تدوين',
    orientation: 'portrait',
    coverColor: '#1E262C',
    coverAccent: '#7C9A82',
  },
];

function makeText(
  partial: Omit<Partial<TextElement>, 'style'> &
    Pick<TextElement, 'x' | 'y' | 'width' | 'height' | 'content'> & {
      style?: Partial<TextElementStyle>;
    }
): TextElement {
  return {
    id: uid('el'),
    type: 'text',
    rotation: 0,
    zIndex: partial.zIndex ?? 1,
    opacity: partial.opacity ?? 1,
    locked: partial.locked ?? false,
    ...partial,
    style: {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: 14,
      fontWeight: 'normal',
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      color: '#1F2421',
      backgroundColor: 'transparent',
      lineHeight: 1.6,
      letterSpacing: 0,
      padding: 8,
      direction: 'auto',
      ...partial.style,
    },
  };
}

function makeShape(
  partial: Partial<ShapeElement> & Pick<ShapeElement, 'x' | 'y' | 'width' | 'height' | 'shapeKind'>
): ShapeElement {
  return {
    id: uid('el'),
    type: 'shape',
    rotation: 0,
    zIndex: partial.zIndex ?? 1,
    opacity: partial.opacity ?? 1,
    locked: partial.locked ?? false,
    fill: '#F3EFE6',
    stroke: '#C59B43',
    strokeWidth: 1.5,
    borderRadius: 4,
    ...partial,
  };
}

function makeTable(
  partial: Partial<TableElement> & Pick<TableElement, 'x' | 'y' | 'width' | 'height' | 'cells'>
): TableElement {
  const rows = partial.cells.length;
  const cols = partial.cells[0]?.length ?? 1;
  return {
    id: uid('el'),
    type: 'table',
    rotation: 0,
    zIndex: partial.zIndex ?? 1,
    opacity: partial.opacity ?? 1,
    locked: partial.locked ?? false,
    rows,
    cols,
    hasHeaderRow: partial.hasHeaderRow ?? true,
    headerBg: partial.headerBg ?? '#242A27',
    headerColor: partial.headerColor ?? '#FAF7F0',
    cellBg: partial.cellBg ?? '#FFFFFF',
    altRowBg: partial.altRowBg ?? '#F7F4EC',
    borderColor: partial.borderColor ?? '#D8D0C0',
    textColor: partial.textColor ?? '#1F2421',
    fontSize: partial.fontSize ?? 12,
    ...partial,
  };
}

export function createBlankPage(
  bookId: string,
  order: number,
  orientation: PageOrientation = 'portrait',
  title = `Page ${order + 1}`
): Page {
  return {
    id: uid('page'),
    bookId,
    order,
    title,
    orientation,
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'Chess Book Studio',
    showFooter: true,
    footerText: 'Personal Study Edition',
    showPageNumber: true,
    marginMm: 16,
    elements: [],
  };
}

export function createExampleBook(): Book {
  const bookId = 'book_complete_journey_chess';
  const now = '2026-12-05T10:00:00.000Z';

  const page1: Page = {
    id: uid('page'),
    bookId,
    order: 0,
    title: '1. Historical Introduction',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: false,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter I · Origins & Evolution',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 84,
        width: 658,
        height: 34,
        zIndex: 2,
        content: 'CHAPTER I · HISTORICAL FOUNDATIONS',
        style: {
          fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
          fontSize: 11,
          fontWeight: 'semibold',
          letterSpacing: 2.5,
          color: '#8B6F32',
          textAlign: 'left',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 120,
        width: 658,
        height: 112,
        zIndex: 2,
        content: 'The Complete Journey Through Chess',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 38,
          fontWeight: 'bold',
          lineHeight: 1.18,
          color: '#1C221E',
          textAlign: 'left',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 236,
        width: 658,
        height: 44,
        zIndex: 2,
        content: 'From ancient Chaturanga and medieval Shatranj to modern positional mastery',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 17,
          fontStyle: 'italic',
          color: '#525B55',
          textAlign: 'left',
          padding: 4,
        },
      }),
      makeShape({
        x: 68,
        y: 294,
        width: 140,
        height: 4,
        zIndex: 1,
        shapeKind: 'divider',
        fill: '#C59B43',
        stroke: '#C59B43',
        strokeWidth: 2,
        borderRadius: 2,
      }),
      makeShape({
        x: 68,
        y: 326,
        width: 658,
        height: 132,
        zIndex: 1,
        shapeKind: 'rectangle',
        fill: '#F6F1E6',
        stroke: '#DFD5C0',
        strokeWidth: 1,
        borderRadius: 6,
      }),
      makeText({
        x: 88,
        y: 342,
        width: 618,
        height: 100,
        zIndex: 2,
        content:
          '“Chess is the struggle against error.” — Johannes Zukertort\n\nAcross fifteen centuries, the royal game evolved from a four-division military simulation in 6th-century India into a universal language of logic, imagination, and quiet calculation.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 14,
          lineHeight: 1.65,
          color: '#2C332F',
          padding: 6,
        },
      }),
      makeText({
        x: 68,
        y: 488,
        width: 314,
        height: 480,
        zIndex: 2,
        content:
          '1. Chaturanga (c. 6th Century)\nOriginating in Gupta-era India, Chaturanga modeled four branches of an army: infantry (pawns), cavalry (knights), elephants (early bishops), and chariots (rooks).\n\n2. Shatranj in the Islamic Golden Age\nAdopted in Persia and refined across Baghdad, Damascus, and Córdoba, Shatranj introduced algebraic-style problem manuscripts (Mansubat) and systematic endgame studies by masters such as al-Suli.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 13.5,
          lineHeight: 1.7,
          color: '#252B27',
          padding: 6,
        },
      }),
      makeText({
        x: 412,
        y: 488,
        width: 314,
        height: 480,
        zIndex: 2,
        content:
          '3. The European Renaissance\nAround 1475 in Spain and Italy, the Queen and Bishop gained sweeping diagonal and orthogonal range, dramatically accelerating the pace of attack and inspiring early printed manuals by Lucena and Ruy López.\n\n4. The Romantic & Classical Eras\nFrom Morphy’s rapid development in 1858 to Steinitz’s laws of positional balance, chess matured into both a competitive discipline and an enduring pedagogical art.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 13.5,
          lineHeight: 1.7,
          color: '#252B27',
          padding: 6,
        },
      }),
    ],
  };

  const page2: Page = {
    id: uid('page'),
    bookId,
    order: 1,
    title: '2. Pieces & Board Geometry',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter II · The Six Pieces',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 52,
        zIndex: 2,
        content: 'The Six Chess Pieces & Their Harmony',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 26,
          fontWeight: 'bold',
          color: '#1C221E',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 136,
        width: 658,
        height: 92,
        zIndex: 2,
        content:
          'Every chess piece derives its strength not merely from its nominal point value, but from the squares it controls, the pawn structure around it, and its coordination with allied pieces.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 14,
          lineHeight: 1.65,
          color: '#434B46',
          padding: 4,
        },
      }),
      makeTable({
        x: 68,
        y: 244,
        width: 658,
        height: 410,
        zIndex: 2,
        fontSize: 13,
        cells: [
          ['Piece', 'Symbol', 'Value', 'Movement & Strategic Role'],
          ['King', '♔ / ♚', '∞', 'Moves one square in any direction; vital endgame attacker.'],
          ['Queen', '♕ / ♛', '9', 'Combines Rook and Bishop power; excels on open lines.'],
          ['Rook', '♖ / ♜', '5', 'Slides along ranks and files; thrives on open files & 7th rank.'],
          ['Bishop', '♗ / ♝', '3', 'Long-range diagonal piece; the Bishop pair dominates open boards.'],
          ['Knight', '♘ / ♞', '3', 'Leaps in an L-shape; thrives on protected central outposts.'],
          ['Pawn', '♙ / ♟', '1', 'Advances forward, captures diagonally; defines positional structure.'],
        ],
      }),
      makeShape({
        x: 68,
        y: 688,
        width: 658,
        height: 170,
        zIndex: 1,
        shapeKind: 'rectangle',
        fill: '#F3EFE6',
        stroke: '#C59B43',
        strokeWidth: 1,
        borderRadius: 6,
      }),
      makeText({
        x: 88,
        y: 706,
        width: 618,
        height: 136,
        zIndex: 2,
        content:
          'Editorial Study Note · Center Control\nThe four central squares (d4, e4, d5, e5) act as the crossroads of the 8×8 board. Pieces placed near the center radiate influence across both flanks simultaneously, whereas pieces stranded on the rim lose mobility.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 13.5,
          lineHeight: 1.65,
          color: '#252B27',
          padding: 6,
        },
      }),
    ],
  };

  const page3: Page = {
    id: uid('page'),
    bookId,
    order: 2,
    title: '3. Sample Annotated Game',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter III · Annotated Masterpiece',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 46,
        zIndex: 2,
        content: 'The Opera Game — Morphy vs. Allies (Paris, 1858)',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 23,
          fontWeight: 'bold',
          color: '#1C221E',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 126,
        width: 658,
        height: 36,
        zIndex: 2,
        content: 'Philidor Defense (C41) · Lesson in Rapid Development & Initiative',
        style: {
          fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
          fontSize: 12,
          fontWeight: 'medium',
          color: '#7A6330',
          padding: 4,
        },
      }),
      makeShape({
        x: 68,
        y: 178,
        width: 300,
        height: 300,
        zIndex: 1,
        shapeKind: 'rectangle',
        fill: '#EFEAE0',
        stroke: '#8B6F32',
        strokeWidth: 1.5,
        borderRadius: 4,
      }),
      makeText({
        x: 86,
        y: 280,
        width: 264,
        height: 96,
        zIndex: 2,
        content: 'Diagram Frame · Critical Position\nAfter 16.Qb8+! Nxb8 17.Rd8#\n(Interactive board arrives in Phase 2)',
        style: {
          fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
          fontSize: 12.5,
          textAlign: 'center',
          color: '#4E554F',
          lineHeight: 1.6,
          padding: 6,
        },
      }),
      makeTable({
        x: 388,
        y: 178,
        width: 338,
        height: 300,
        zIndex: 2,
        fontSize: 12,
        cells: [
          ['#', 'White (Morphy)', 'Black (Allies)'],
          ['1', 'e4', 'e5'],
          ['2', 'Nf3', 'd6'],
          ['3', 'd4', 'Bg4?!'],
          ['4', 'dxe5', 'Bxf3'],
          ['5', 'Qxf3', 'dxe5'],
          ['6', 'Bc4', 'Nf6'],
          ['7', 'Qb3', 'Qe7'],
          ['8', 'Nc3', 'c6'],
          ['9', 'Bg5', 'b5'],
          ['10', 'Nxb5!', 'cxb5'],
        ],
      }),
      makeText({
        x: 68,
        y: 506,
        width: 658,
        height: 410,
        zIndex: 2,
        content:
          'Key Instructional Takeaways\n\n• 10.Nxb5! — Morphy sacrifices a piece to tear open the d-file and prevent Black from castling. Notice how every single White piece enters the attack with tempo.\n\n• 13.Rxd7! — Exchanging the defending knight so the second rook can immediately swing to d1 with 14.Rd1.\n\n• 16.Qb8+! Nxb8 17.Rd8# — A classic deflection and back-rank mating pattern: the rook and bishop deliver checkmate while Black’s kingside pieces remain undeveloped.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 14,
          lineHeight: 1.7,
          color: '#252B27',
          padding: 8,
        },
      }),
    ],
  };

  const page4: Page = {
    id: uid('page'),
    bookId,
    order: 3,
    title: '4. Blank Chessboard Exercise',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter IV · Student Worksheet',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 48,
        zIndex: 2,
        content: 'Tactical Exercise Worksheet',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 25,
          fontWeight: 'bold',
          color: '#1C221E',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 130,
        width: 658,
        height: 36,
        zIndex: 2,
        content: 'Draw or place pieces on the 8×8 grid below, then record the winning continuation.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 13.5,
          fontStyle: 'italic',
          color: '#525B55',
          padding: 4,
        },
      }),
      makeTable({
        x: 157,
        y: 186,
        width: 480,
        height: 480,
        zIndex: 2,
        hasHeaderRow: false,
        cellBg: '#FFFDF8',
        altRowBg: '#EAE3D2',
        borderColor: '#7B7465',
        fontSize: 11,
        cells: Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => '')),
      }),
      makeShape({
        x: 68,
        y: 696,
        width: 658,
        height: 240,
        zIndex: 1,
        shapeKind: 'rectangle',
        fill: '#FAF7F0',
        stroke: '#CFC7B6',
        strokeWidth: 1,
        borderRadius: 6,
      }),
      makeText({
        x: 86,
        y: 710,
        width: 622,
        height: 210,
        zIndex: 2,
        content:
          'Student Analysis & Candidate Moves:\n\n1. White / Black to move: ____________________________________\n\n2. Candidate lines & tactical motif: ___________________________\n\n3. Final solution: ___________________________________________',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 13.5,
          lineHeight: 1.85,
          color: '#2B312D',
          padding: 6,
        },
      }),
    ],
  };

  const page5: Page = {
    id: uid('page'),
    bookId,
    order: 4,
    title: '5. Chess Notation Table',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter V · Algebraic Notation Ledger',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 48,
        zIndex: 2,
        content: 'Sample Chess Notation Table',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 25,
          fontWeight: 'bold',
          color: '#1C221E',
          padding: 4,
        },
      }),
      makeText({
        x: 68,
        y: 130,
        width: 658,
        height: 40,
        zIndex: 2,
        content: 'Event: Study Session · Opening: Ruy López (Morphy Defense) · Result: 1–0',
        style: {
          fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
          fontSize: 12.5,
          color: '#525B55',
          padding: 4,
        },
      }),
      makeTable({
        x: 68,
        y: 186,
        width: 658,
        height: 620,
        zIndex: 2,
        fontSize: 12.5,
        cells: [
          ['Move', 'White', 'Black', 'Eval', 'Positional Note'],
          ['1', 'e4', 'e5', '=', 'Classical open game center battle'],
          ['2', 'Nf3', 'Nc6', '=', 'Natural knight development'],
          ['3', 'Bb5', 'a6', '=', 'Ruy López, Morphy Defense'],
          ['4', 'Ba4', 'Nf6', '=', 'Maintaining tension on e5'],
          ['5', 'O-O', 'Be7', '=', 'King safety before central expansion'],
          ['6', 'Re1', 'b5', '=', 'Overprotecting e4, preparing c3–d4'],
          ['7', 'Bb3', 'd6', '=', 'Solidifying the e5 stronghold'],
          ['8', 'c3', 'O-O', '=', 'Both sides complete mobilization'],
          ['9', 'h3', 'Na5', '+=', 'Preventing Bg4 pin; Chigorin plan'],
          ['10', 'Bc2', 'c5', '=', 'Black counterplays on the queenside'],
          ['11', 'd4', 'Qc7', '=', 'Central tension reaches its peak'],
          ['12', 'Nbd2', 'cxd4', '=', 'Transferring knight via f1–g3'],
        ],
      }),
    ],
  };

  const page6: Page = {
    id: uid('page'),
    bookId,
    order: 5,
    title: '6. References & Bibliography',
    orientation: 'portrait',
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: 'The Complete Journey Through Chess',
    showFooter: true,
    footerText: 'Chapter VI · Bibliography & Sources',
    showPageNumber: true,
    marginMm: 18,
    elements: [
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 52,
        zIndex: 2,
        content: 'References & Further Reading',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 26,
          fontWeight: 'bold',
          color: '#1C221E',
          padding: 4,
        },
      }),
      makeShape({
        x: 68,
        y: 140,
        width: 110,
        height: 3,
        zIndex: 1,
        shapeKind: 'divider',
        fill: '#C59B43',
        stroke: '#C59B43',
        strokeWidth: 2,
        borderRadius: 2,
      }),
      makeText({
        x: 68,
        y: 168,
        width: 658,
        height: 700,
        zIndex: 2,
        content:
          'Foundational Treatises & History\n\n1. Murray, H. J. R. (1913). A History of Chess. Oxford University Press.\n   The definitive scholarly survey of Chaturanga, Shatranj, and European chess.\n\n2. Nimzowitsch, Aron (1925). My System (Mein System). Quality Chess.\n   Essential principles of overprotection, prophylaxis, and blockade.\n\n3. Capablanca, José Raúl (1921). Chess Fundamentals. Bell & Sons.\n   Clear endgame and middlegame logic for developing players.\n\n4. Kasparov, Garry (2003). My Great Predecessors, Vol. 1. Everyman Chess.\n   Detailed historical context and deep annotations of classic world champions.\n\n5. Dvoretsky, Mark (2003). Dvoretsky’s Endgame Manual. Russell Enterprises.\n   Systematic reference for theoretical and practical endgames.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 14,
          lineHeight: 1.75,
          color: '#252B27',
          padding: 6,
        },
      }),
    ],
  };

  return {
    id: bookId,
    ownerId: 'local-user',
    title: 'The Complete Journey Through Chess',
    subtitle: 'History, Fundamentals, Annotated Masterpieces & Study Sheets',
    description:
      'An editorial example manuscript demonstrating A4 typography, piece tables, annotated game layouts, exercise worksheets, and scholarly references.',
    author: 'Chess Book Studio',
    coverColor: '#1E2723',
    coverAccent: '#C59B43',
    language: 'en',
    defaultOrientation: 'portrait',
    archived: false,
    createdAt: now,
    updatedAt: now,
    pages: [page1, page2, page3, page4, page5, page6],
  };
}

export function createBookFromTemplate(params: {
  title: string;
  subtitle?: string;
  description: string;
  author: string;
  language: Locale;
  orientation: PageOrientation;
  templateId: BookTemplateId;
}): Book {
  const bookId = uid('book');
  const now = new Date().toISOString();
  const tpl = BOOK_TEMPLATES.find((t) => t.id === params.templateId) ?? BOOK_TEMPLATES[0];
  const isAr = params.language === 'ar';
  const align = isAr ? 'right' : 'left';
  const dir = isAr ? 'rtl' : 'ltr';

  const elements: PageElement[] = [];

  if (params.templateId === 'chapter-cover') {
    elements.push(
      makeText({
        x: 68,
        y: 120,
        width: 658,
        height: 90,
        content: params.title,
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 34,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
          color: '#1C221E',
        },
      }),
      makeShape({
        x: isAr ? 586 : 68,
        y: 224,
        width: 140,
        height: 4,
        shapeKind: 'divider',
        fill: tpl.coverAccent,
        stroke: tpl.coverAccent,
        strokeWidth: 2,
      }),
      makeText({
        x: 68,
        y: 264,
        width: 658,
        height: 360,
        content: isAr
          ? 'اكتب مقدمة الفصل هنا. يمكنك تحرير هذا النص وتنسيقه بحرية، وإضافة صور وجداول وأشكال هندسية على صفحة A4.'
          : 'Begin your chapter commentary here. Double-click any text block to edit, adjust typography in the right inspector, and add tables or shapes.',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 15,
          lineHeight: 1.75,
          textAlign: align,
          direction: dir,
          color: '#2B312D',
        },
      })
    );
  } else if (params.templateId === 'annotated-game') {
    elements.push(
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 52,
        content: isAr ? 'دراسة مباراة مشروحة' : 'Annotated Game Study',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 26,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        },
      }),
      makeShape({
        x: 68,
        y: 156,
        width: 300,
        height: 300,
        shapeKind: 'rectangle',
        fill: '#F3EFE6',
        stroke: '#C59B43',
        strokeWidth: 1.5,
      }),
      makeTable({
        x: 390,
        y: 156,
        width: 336,
        height: 300,
        cells: [
          ['#', isAr ? 'الأبيض' : 'White', isAr ? 'الأسود' : 'Black'],
          ['1', 'e4', 'c5'],
          ['2', 'Nf3', 'd6'],
          ['3', 'd4', 'cxd4'],
          ['4', 'Nxd4', 'Nf6'],
          ['5', 'Nc3', 'a6'],
        ],
      }),
      makeText({
        x: 68,
        y: 492,
        width: 658,
        height: 340,
        content: isAr
          ? 'ملاحظات التحليل:\n\n• اكتب الأفكار الاستراتيجية والنقلات الحاسمة هنا.'
          : 'Analysis Notes:\n\n• Record key strategic plans, candidate moves, and critical moments here.',
        style: {
          fontSize: 14,
          lineHeight: 1.7,
          textAlign: align,
          direction: dir,
        },
      })
    );
  } else if (params.templateId === 'chess-exercise') {
    elements.push(
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 48,
        content: isAr ? 'ورقة تمرين تكتيكي' : 'Tactical Exercise Worksheet',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 25,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        },
      }),
      makeTable({
        x: 177,
        y: 158,
        width: 440,
        height: 440,
        hasHeaderRow: false,
        cellBg: '#FFFDF8',
        altRowBg: '#EAE3D2',
        borderColor: '#7B7465',
        cells: Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => '')),
      }),
      makeText({
        x: 68,
        y: 632,
        width: 658,
        height: 200,
        content: isAr
          ? 'الحل والملاحظات:\n_______________________________________________'
          : 'Solution & Notes:\n_______________________________________________',
        style: {
          fontSize: 14,
          lineHeight: 1.8,
          textAlign: align,
          direction: dir,
        },
      })
    );
  } else if (params.templateId === 'notation-sheet') {
    elements.push(
      makeText({
        x: 68,
        y: 78,
        width: 658,
        height: 48,
        content: isAr ? 'سجل تدوين النقلات' : 'Algebraic Notation Ledger',
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 25,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        },
      }),
      makeTable({
        x: 68,
        y: 154,
        width: 658,
        height: 700,
        cells: [
          ['#', isAr ? 'الأبيض' : 'White', isAr ? 'الأسود' : 'Black', isAr ? 'التقييم' : 'Eval', isAr ? 'ملاحظات' : 'Notes'],
          ...Array.from({ length: 12 }, (_, idx) => [`${idx + 1}`, '', '', '', '']),
        ],
      })
    );
  }

  const firstPage: Page = {
    id: uid('page'),
    bookId,
    order: 0,
    title: isAr ? 'الصفحة ١' : 'Page 1',
    orientation: params.orientation,
    backgroundColor: '#FFFDF8',
    showHeader: true,
    headerText: params.title,
    showFooter: true,
    footerText: params.author || 'Chess Book Studio',
    showPageNumber: true,
    marginMm: 16,
    elements,
  };

  return {
    id: bookId,
    ownerId: 'local-user',
    title: params.title,
    subtitle: params.subtitle,
    description: params.description,
    author: params.author,
    coverColor: tpl.coverColor,
    coverAccent: tpl.coverAccent,
    language: params.language,
    defaultOrientation: params.orientation,
    archived: false,
    createdAt: now,
    updatedAt: now,
    pages: [firstPage],
  };
}
