import type { BoardAnnotation, BoardArrow, BoardThemeId, PieceSetId } from '@/types/studio';

export const BOARD_THEMES: Record<
  BoardThemeId,
  {
    name: string;
    light: string;
    dark: string;
    border: string;
    coordLight: string;
    coordDark: string;
  }
> = {
  classic: {
    name: 'Classic Wood',
    light: '#F0D9B5',
    dark: '#B58863',
    border: '#7A5638',
    coordLight: '#8B6242',
    coordDark: '#F0D9B5',
  },
  sage: {
    name: 'Editorial Sage',
    light: '#EEEED2',
    dark: '#4B7359',
    border: '#2F4D3A',
    coordLight: '#4B7359',
    coordDark: '#EEEED2',
  },
  walnut: {
    name: 'Warm Walnut',
    light: '#EDE6D6',
    dark: '#8C6D4F',
    border: '#5C442E',
    coordLight: '#73573D',
    coordDark: '#EDE6D6',
  },
  slate: {
    name: 'Charcoal Slate',
    light: '#E3E5E8',
    dark: '#606B76',
    border: '#343B42',
    coordLight: '#4C555E',
    coordDark: '#E3E5E8',
  },
};

export const PIECE_UNICODE: Record<string, string> = {
  wK: '♔',
  wQ: '♕',
  wR: '♖',
  wB: '♗',
  wN: '♘',
  wP: '♙',
  bK: '♚',
  bQ: '♛',
  bR: '♜',
  bB: '♝',
  bN: '♞',
  bP: '♟',
};

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function parseFenPlacement(fen: string): Record<string, string> {
  const placement = fen.split(' ')[0] || '8/8/8/8/8/8/8/8';
  const rows = placement.split('/');
  const map: Record<string, string> = {};

  for (let r = 0; r < 8; r++) {
    const rowStr = rows[r] || '8';
    let col = 0;
    for (const ch of rowStr) {
      if (col >= 8) break;
      const num = Number(ch);
      if (!Number.isNaN(num) && num >= 1 && num <= 8) {
        col += num;
      } else {
        const isWhite = ch === ch.toUpperCase();
        const pieceCode = `${isWhite ? 'w' : 'b'}${ch.toUpperCase()}`;
        const square = `${FILES[col]}${RANKS[r]}`;
        map[square] = pieceCode;
        col++;
      }
    }
  }
  return map;
}

export function buildFenFromPlacement(
  map: Record<string, string>,
  turn: 'w' | 'b' = 'w'
): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let rowStr = '';
    let emptyCount = 0;
    for (let c = 0; c < 8; c++) {
      const sq = `${FILES[c]}${RANKS[r]}`;
      const piece = map[sq];
      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rowStr += String(emptyCount);
          emptyCount = 0;
        }
        const letter = piece[1];
        rowStr += piece[0] === 'w' ? letter.toUpperCase() : letter.toLowerCase();
      }
    }
    if (emptyCount > 0) rowStr += String(emptyCount);
    rows.push(rowStr);
  }
  return `${rows.join('/')} ${turn} - - 0 1`;
}

export function squareToCoords(
  square: string,
  orientation: 'white' | 'black'
): { col: number; row: number } {
  const fileIdx = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(square[1] as (typeof RANKS)[number]);
  if (orientation === 'white') {
    return { col: fileIdx, row: rankIdx };
  }
  return { col: 7 - fileIdx, row: 7 - rankIdx };
}

export function generateBoardSvgString(params: {
  fen: string;
  orientation: 'white' | 'black';
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  arrows: BoardArrow[];
  annotations: BoardAnnotation[];
  size?: number;
}): string {
  const size = params.size ?? 640;
  const sq = size / 8;
  const theme = BOARD_THEMES[params.boardTheme] ?? BOARD_THEMES.sage;
  const pieces = parseFenPlacement(params.fen);
  const files = params.orientation === 'white' ? [...FILES] : [...FILES].reverse();
  const ranks = params.orientation === 'white' ? [...RANKS] : [...RANKS].reverse();

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
  ];

  // Squares
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const isDark = (r + c) % 2 === 1;
      const squareName = `${files[c]}${ranks[r]}`;
      const x = c * sq;
      const y = r * sq;
      parts.push(
        `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" fill="${isDark ? theme.dark : theme.light}" />`
      );

      const ann = params.annotations.find((a) => a.square === squareName);
      if (ann?.type === 'highlight') {
        parts.push(
          `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" fill="${ann.color}" fill-opacity="0.46" />`
        );
      } else if (ann?.type === 'circle') {
        parts.push(
          `<circle cx="${x + sq / 2}" cy="${y + sq / 2}" r="${sq * 0.42}" fill="none" stroke="${ann.color}" stroke-width="${Math.max(3, sq * 0.06)}" />`
        );
      }

      if (params.showCoordinates) {
        if (c === 0) {
          parts.push(
            `<text x="${x + 4}" y="${y + 14}" font-size="11" font-family="system-ui, sans-serif" font-weight="600" fill="${isDark ? theme.coordDark : theme.coordLight}">${ranks[r]}</text>`
          );
        }
        if (r === 7) {
          parts.push(
            `<text x="${x + sq - 11}" y="${y + sq - 5}" font-size="11" font-family="system-ui, sans-serif" font-weight="600" fill="${isDark ? theme.coordDark : theme.coordLight}">${files[c]}</text>`
          );
        }
      }

      const piece = pieces[squareName];
      if (piece) {
        const symbol = PIECE_UNICODE[piece] ?? '';
        const isWhitePiece = piece[0] === 'w';
        parts.push(
          `<text x="${x + sq / 2}" y="${y + sq * 0.74}" text-anchor="middle" font-size="${sq * 0.72}" font-family="${
            params.pieceSet === 'modern'
              ? 'system-ui, sans-serif'
              : 'Georgia, serif'
          }" fill="${isWhitePiece ? '#FFFFFF' : '#181A18'}" stroke="${
            isWhitePiece ? '#1C221E' : '#F8F5EE'
          }" stroke-width="${isWhitePiece ? 1.4 : 0.6}">${symbol}</text>`
        );
      }
    }
  }

  // Arrows
  params.arrows.forEach((arrow, i) => {
    const from = squareToCoords(arrow.from, params.orientation);
    const to = squareToCoords(arrow.to, params.orientation);
    if (from.col < 0 || to.col < 0) return;
    const x1 = (from.col + 0.5) * sq;
    const y1 = (from.row + 0.5) * sq;
    const x2 = (to.col + 0.5) * sq;
    const y2 = (to.row + 0.5) * sq;
    const markerId = `svg-arrow-${i}`;
    parts.push(
      `<defs><marker id="${markerId}" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="${arrow.color}" /></marker></defs>`
    );
    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${arrow.color}" stroke-width="${sq * 0.12}" stroke-opacity="0.86" stroke-linecap="round" marker-end="url(#${markerId})" />`
    );
  });

  parts.push(
    `<rect x="0" y="0" width="${size}" height="${size}" fill="none" stroke="${theme.border}" stroke-width="4" />`
  );
  parts.push('</svg>');
  return parts.join('');
}
