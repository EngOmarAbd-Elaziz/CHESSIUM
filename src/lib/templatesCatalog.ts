import type {
  BookTemplateId,
  ChessboardElement,
  Locale,
  Page,
  PageElement,
  PageOrientation,
  ShapeElement,
  TableElement,
  TextElement,
  TextElementStyle,
} from '@/types/studio';

export interface PageTemplateCatalogItem {
  id: BookTemplateId;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  categoryEn: string;
  categoryAr: string;
}

export const ALL_PAGE_TEMPLATES: PageTemplateCatalogItem[] = [
  {
    id: 'chapter-cover',
    titleEn: 'Chapter Cover',
    titleAr: 'غلاف فصل',
    descEn: 'Editorial chapter title, gold rule, and opening epigraph.',
    descAr: 'عنوان فصل تحريري مع فاصل ذهبي ومقدمة.',
    categoryEn: 'Editorial',
    categoryAr: 'تحريري',
  },
  {
    id: 'historical-timeline',
    titleEn: 'Historical Timeline',
    titleAr: 'خط زمني تاريخي',
    descEn: 'Chronological milestones of chess eras and world champions.',
    descAr: 'تسلسل زمني لأهم محطات تاريخ الشطرنج وأبطال العالم.',
    categoryEn: 'History',
    categoryAr: 'تاريخ',
  },
  {
    id: 'chess-history',
    titleEn: 'Chess History Article',
    titleAr: 'مقال تاريخ الشطرنج',
    descEn: 'Two-column scholarly article layout with pull-quote callout.',
    descAr: 'مقال أكاديمي من عمودين مع صندوق اقتباس.',
    categoryEn: 'History',
    categoryAr: 'تاريخ',
  },
  {
    id: 'piece-explanation',
    titleEn: 'Chess Piece Explanation',
    titleAr: 'شرح قطع الشطرنج',
    descEn: 'Piece anatomy, point values, and strategic movement guide.',
    descAr: 'جدول تفصيلي للقطع وقيمتها وحركتها الاستراتيجية.',
    categoryEn: 'Fundamentals',
    categoryAr: 'أساسيات',
  },
  {
    id: 'opening-theory',
    titleEn: 'Opening Theory Page',
    titleAr: 'صفحة نظرية الافتتاحيات',
    descEn: 'Tabiya chessboard diagram alongside key opening plans & lines.',
    descAr: 'رقعة الافتتاح مع الخطوط الرئيسية والأفكار الاستراتيجية.',
    categoryEn: 'Theory',
    categoryAr: 'نظرية',
  },
  {
    id: 'annotated-game',
    titleEn: 'Annotated Chess Game',
    titleAr: 'مباراة شطرنج مشروحة',
    descEn: 'Diagram, algebraic moves table, and critical game commentary.',
    descAr: 'رقعة الموقف الحرج وجدول النقلات والتحليل.',
    categoryEn: 'Analysis',
    categoryAr: 'تحليل',
  },
  {
    id: 'chess-exercise',
    titleEn: 'Chessboard Exercise',
    titleAr: 'تمرين رقعة شطرنج',
    descEn: 'Tactical puzzle board with student candidate-move box.',
    descAr: 'رقعة تمرين تكتيكي مع مساحة لكتابة الحل.',
    categoryEn: 'Workbook',
    categoryAr: 'تمارين',
  },
  {
    id: 'empty-worksheet',
    titleEn: 'Empty Chessboard Worksheet',
    titleAr: 'ورقة عمل رقعة فارغة',
    descEn: 'Clean empty 8×8 board for manual diagramming and drills.',
    descAr: 'رقعة فارغة 8×8 للرسم والتدريب اليدوي.',
    categoryEn: 'Workbook',
    categoryAr: 'تمارين',
  },
  {
    id: 'notation-sheet',
    titleEn: 'Chess Notation Table',
    titleAr: 'جدول تدوين النقلات',
    descEn: 'Structured algebraic scoresheet with evaluation & note columns.',
    descAr: 'سجل تدوين جبري منسق مع أعمدة التقييم والملاحظات.',
    categoryEn: 'Scoresheet',
    categoryAr: 'تدوين',
  },
  {
    id: 'comparison-table',
    titleEn: 'Comparison Table',
    titleAr: 'جدول مقارنة',
    descEn: 'Compare openings, endgames, or strategic concepts side by side.',
    descAr: 'مقارنة الافتتاحيات أو النهايات أو المفاهيم جنبًا إلى جنب.',
    categoryEn: 'Reference',
    categoryAr: 'مرجع',
  },
  {
    id: 'player-biography',
    titleEn: 'Player Biography',
    titleAr: 'سيرة لاعب',
    descEn: 'Grandmaster profile, career highlights, and signature style.',
    descAr: 'ملف تعريفي بأستاذ كبير وإنجازاته وأسلوب لعبه.',
    categoryEn: 'History',
    categoryAr: 'تاريخ',
  },
  {
    id: 'tournament-doc',
    titleEn: 'Tournament Documentation',
    titleAr: 'توثيق بطولة',
    descEn: 'Event metadata, standings table, and round summary.',
    descAr: 'بيانات البطولة وجدول الترتيب وملخص الجولات.',
    categoryEn: 'Reference',
    categoryAr: 'مرجع',
  },
  {
    id: 'notes-page',
    titleEn: 'Notes Page',
    titleAr: 'صفحة ملاحظات',
    descEn: 'Ruled study notebook page for reflections and game takeaways.',
    descAr: 'صفحة ملاحظات مسطرة لتدوين الفوائد والدروس.',
    categoryEn: 'Workbook',
    categoryAr: 'تمارين',
  },
  {
    id: 'references-page',
    titleEn: 'References & Bibliography',
    titleAr: 'المصادر والمراجع',
    descEn: 'Academic bibliography for books, articles, and video lectures.',
    descAr: 'قائمة مراجع أكاديمية للكتب والمقالات والمحاضرات.',
    categoryEn: 'Editorial',
    categoryAr: 'تحريري',
  },
];

function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function txt(
  x: number,
  y: number,
  width: number,
  height: number,
  content: string,
  style: Partial<TextElementStyle> = {}
): TextElement {
  return {
    id: uid('txt'),
    type: 'text',
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex: 2,
    opacity: 1,
    locked: false,
    content,
    style: {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: 14,
      fontWeight: 'normal',
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      color: '#1C221E',
      backgroundColor: 'transparent',
      lineHeight: 1.65,
      letterSpacing: 0,
      padding: 6,
      direction: 'auto',
      ...style,
    },
  };
}

function shp(
  x: number,
  y: number,
  width: number,
  height: number,
  shapeKind: ShapeElement['shapeKind'] = 'rectangle',
  fill = '#F4F0E6',
  stroke = '#C59B43'
): ShapeElement {
  return {
    id: uid('shp'),
    type: 'shape',
    shapeKind,
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex: 1,
    opacity: 1,
    locked: false,
    fill,
    stroke,
    strokeWidth: 1.5,
    borderRadius: 4,
  };
}

function tbl(
  x: number,
  y: number,
  width: number,
  height: number,
  cells: string[][]
): TableElement {
  return {
    id: uid('tbl'),
    type: 'table',
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex: 2,
    opacity: 1,
    locked: false,
    rows: cells.length,
    cols: cells[0]?.length ?? 1,
    cells,
    hasHeaderRow: true,
    headerBg: '#242A27',
    headerColor: '#FAF7F0',
    cellBg: '#FFFFFF',
    altRowBg: '#F7F4EC',
    borderColor: '#D8D0C0',
    textColor: '#1F2421',
    fontSize: 12,
  };
}

function brd(
  x: number,
  y: number,
  size: number,
  fen: string,
  caption?: string
): ChessboardElement {
  return {
    id: uid('brd'),
    type: 'chessboard',
    x,
    y,
    width: size,
    height: caption ? size + 24 : size,
    rotation: 0,
    zIndex: 2,
    opacity: 1,
    locked: false,
    fen,
    orientation: 'white',
    boardTheme: 'sage',
    pieceSet: 'classic',
    showCoordinates: true,
    caption,
    arrows: [],
    annotations: [],
  };
}

export function buildTemplatePage(
  bookId: string,
  order: number,
  templateId: BookTemplateId,
  locale: Locale,
  orientation: PageOrientation = 'portrait'
): Page {
  const isAr = locale === 'ar';
  const align = isAr ? 'right' : 'left';
  const dir = isAr ? 'rtl' : 'ltr';
  const meta = ALL_PAGE_TEMPLATES.find((t) => t.id === templateId);
  const title = (isAr ? meta?.titleAr : meta?.titleEn) ?? `Page ${order + 1}`;
  let elements: PageElement[] = [];

  switch (templateId) {
    case 'chapter-cover':
      elements = [
        txt(68, 120, 658, 90, isAr ? 'الفصل الأول: عنوان الفصل' : 'Chapter I: Title of Study', {
          fontSize: 34,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        }),
        shp(isAr ? 586 : 68, 226, 140, 4, 'divider', '#C59B43', '#C59B43'),
        txt(
          68,
          264,
          658,
          220,
          isAr
            ? 'مقدمة موجزة للفصل تلخص الأهداف التعليمية والمحاور الأساسية.'
            : 'An editorial introduction framing the central ideas, historical context, and practical objectives of this chapter.',
          { fontSize: 15, textAlign: align, direction: dir }
        ),
      ];
      break;

    case 'historical-timeline':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 26, fontWeight: 'bold', textAlign: align, direction: dir }),
        tbl(68, 150, 658, 520, [
          [isAr ? 'الحقبة' : 'Era', isAr ? 'الفترة' : 'Period', isAr ? 'أبرز التطورات' : 'Key Milestones'],
          ['Chaturanga', 'c. 6th Century', 'Four-division military board game in Gupta India'],
          ['Shatranj', '7th–14th Century', 'Mansubat puzzles & al-Suli endgame treatises'],
          ['Renaissance', 'c. 1475', 'Modern Queen and Bishop movement introduced in Spain/Italy'],
          ['Romantic Era', '1800–1880', 'Morphy & Anderssen tactical brilliance'],
          ['Classical Era', '1886–1945', 'Steinitz, Lasker, Capablanca, Alekhine'],
        ]),
      ];
      break;

    case 'opening-theory':
      elements = [
        txt(68, 78, 658, 48, isAr ? 'نظرية الافتتاح: روي لوبيز' : 'Opening Theory: Ruy López (C78)', {
          fontSize: 24,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        }),
        brd(
          68,
          152,
          290,
          'r1bqk2r/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - 3 6',
          '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3'
        ),
        txt(
          380,
          152,
          346,
          320,
          isAr
            ? 'الخطط الأساسية:\n• تحضير c3 و d4 للسيطرة على الوسط.\n• حماية بيدق e4 عبر Re1.\n• نقل الحصان عبر Nbd2–f1–g3.'
            : 'Core Strategic Plans:\n• Prepare c3 and d4 to challenge Black’s center.\n• Overprotect e4 with Re1.\n• Maneuver Nbd2–f1–g3 toward the kingside.',
          { fontSize: 13.5, textAlign: align, direction: dir }
        ),
      ];
      break;

    case 'chess-exercise':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        brd(197, 154, 400, '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1', 'White to play and win (Lucena Position)'),
        shp(68, 610, 658, 220, 'rectangle', '#FAF7F0', '#CFC7B6'),
        txt(86, 628, 622, 180, isAr ? 'الحل والتحليل:\n1. ______________\n2. ______________' : 'Solution & Analysis:\n1. _________________________\n2. _________________________', {
          fontSize: 14,
          lineHeight: 1.9,
          textAlign: align,
          direction: dir,
        }),
      ];
      break;

    case 'empty-worksheet':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        brd(177, 158, 440, '8/8/8/8/8/8/8/8 w - - 0 1', 'Empty 8×8 Diagram'),
      ];
      break;

    case 'comparison-table':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        tbl(68, 152, 658, 420, [
          [isAr ? 'المعيار' : 'Criterion', isAr ? 'الخيار أ' : 'Concept A', isAr ? 'الخيار ب' : 'Concept B'],
          ['Pawn Structure', 'Symmetrical / Classical', 'Asymmetrical / Dynamic'],
          ['Piece Activity', 'Long-term outposts', 'Immediate tactical initiative'],
          ['King Safety', 'Early castling', 'Flexible king placement'],
        ]),
      ];
      break;

    case 'player-biography':
      elements = [
        txt(68, 78, 658, 48, isAr ? 'سيرة لاعب: بول مورفي' : 'Player Biography: Paul Morphy (1837–1884)', {
          fontSize: 24,
          fontWeight: 'bold',
          textAlign: align,
          direction: dir,
        }),
        shp(68, 148, 658, 110, 'rectangle', '#F3EFE6', '#C59B43'),
        txt(86, 164, 622, 80, 'Era: Romantic Chess · Peak: 1857–1859 · Famous for rapid piece development and open-file attacks.', {
          fontSize: 13.5,
          textAlign: align,
          direction: dir,
        }),
        txt(68, 286, 658, 420, 'Biographical Notes & Legacy:\nWrite a concise overview of the player’s competitive milestones, signature openings, and lasting contributions to chess theory.', {
          fontSize: 14,
          textAlign: align,
          direction: dir,
        }),
      ];
      break;

    case 'tournament-doc':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        tbl(68, 152, 658, 420, [
          ['Rank', 'Player', 'Score', 'TPR', 'Notable Game'],
          ['1', 'Player A', '7.5 / 9', '2810', 'Round 5 vs. Player B'],
          ['2', 'Player B', '6.5 / 9', '2745', 'Round 7 vs. Player C'],
          ['3', 'Player C', '6.0 / 9', '2710', 'Round 2 vs. Player A'],
        ]),
      ];
      break;

    case 'notes-page':
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        shp(68, 148, 658, 760, 'rectangle', '#FFFDF8', '#D8D0C0'),
        txt(88, 168, 618, 720, isAr ? 'ملاحظات الدراسة:\n\n•' : 'Study Notes:\n\n•', {
          fontSize: 14,
          lineHeight: 2.1,
          textAlign: align,
          direction: dir,
        }),
      ];
      break;

    default:
      elements = [
        txt(68, 78, 658, 48, title, { fontSize: 25, fontWeight: 'bold', textAlign: align, direction: dir }),
        txt(
          68,
          150,
          658,
          360,
          isAr
            ? 'صفحة قالب جاهزة للتحرير. انقر مرتين لتعديل النص أو أضف عناصر جديدة.'
            : 'Ready-to-edit A4 template page. Double-click any text block or insert chessboards, tables, and images.',
          { fontSize: 14, textAlign: align, direction: dir }
        ),
      ];
      break;
  }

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
    footerText: title,
    showPageNumber: true,
    marginMm: 16,
    elements,
  };
}
