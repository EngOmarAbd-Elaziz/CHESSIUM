export interface FloatingPiece {
  id: number;
  glyph: string;
  color: 'w' | 'b';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number;
  alpha: number;
  captured?: boolean;
}

export interface CaptureBurst {
  x: number;
  y: number;
  progress: number;
}

const WHITE_GLYPHS = ['♔', '♕', '♖', '♗', '♘', '♙'] as const;
const BLACK_GLYPHS = ['♚', '♛', '♜', '♝', '♞', '♟'] as const;

export function createFloatingPieces(
  count: number,
  width: number,
  height: number
): FloatingPiece[] {
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 480);
  const list: FloatingPiece[] = [];
  for (let i = 0; i < count; i++) {
    const color: 'w' | 'b' = i % 2 === 0 ? 'w' : 'b';
    const glyphs = color === 'w' ? WHITE_GLYPHS : BLACK_GLYPHS;
    const depth = 0.45 + ((i * 11) % 13) * 0.08;
    const angle = ((i * 53) % 360) * (Math.PI / 180);
    const speed = 0.12 + ((i * 5) % 7) * 0.035;
    const size = Math.round(16 + (depth - 0.45) * 26);
    const alpha = Number((0.05 + (depth - 0.45) * 0.18).toFixed(3));
    list.push({
      id: i + 1,
      glyph: glyphs[i % glyphs.length],
      color,
      x: ((i * 197 + 40) % Math.max(safeW - 60, 1)) + 30,
      y: ((i * 149 + 50) % Math.max(safeH - 80, 1)) + 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size,
      depth,
      alpha,
    });
  }
  return list;
}

export function stepFloatingPieces(
  pieces: FloatingPiece[],
  width: number,
  height: number,
  draggedId: number | null
): void {
  for (const p of pieces) {
    if (p.captured || p.id === draggedId) continue;
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 18 || p.x > width - 18) {
      p.vx *= -1;
      p.x = Math.max(18, Math.min(width - 18, p.x));
    }
    if (p.y < 18 || p.y > height - 18) {
      p.vy *= -1;
      p.y = Math.max(18, Math.min(height - 18, p.y));
    }
  }
}

/**
 * Checks whether a dragged piece collides with an opposing-color piece.
 * Returns the captured piece if a valid capture occurs.
 */
export function detectPieceCapture(
  dragged: FloatingPiece,
  pieces: FloatingPiece[],
  hitRadius = 28
): FloatingPiece | null {
  for (const target of pieces) {
    if (target.captured || target.id === dragged.id) continue;
    if (target.color === dragged.color) continue;
    const dx = target.x - dragged.x;
    const dy = target.y - dragged.y;
    if (dx * dx + dy * dy <= hitRadius * hitRadius) {
      target.captured = true;
      return target;
    }
  }
  return null;
}
