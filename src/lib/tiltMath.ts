export interface TiltResult {
  rotateX: number;
  rotateY: number;
  glowX: number;
  glowY: number;
}

/**
 * Computes bounded 3D tilt angles and directional specular highlight coordinates
 * from pointer position inside a card bounding box.
 */
export function computeTiltFromPointer(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDeg = 5
): TiltResult {
  if (rect.width <= 0 || rect.height <= 0) {
    return { rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 };
  }
  const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const relY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  // Pressing top lifts bottom (positive rotateX), pressing right tilts right (positive rotateY)
  const rotateX = Number((((0.5 - relY) * 2) * maxDeg).toFixed(2));
  const rotateY = Number((((relX - 0.5) * 2) * maxDeg).toFixed(2));
  return {
    rotateX,
    rotateY,
    glowX: Number((relX * 100).toFixed(1)),
    glowY: Number((relY * 100).toFixed(1)),
  };
}

export interface HeroBoardTiltState {
  rx: number;
  ry: number;
  tx: number;
  ty: number;
  gx: number;
  gy: number;
}

export const HERO_TILT_REST: HeroBoardTiltState = {
  rx: 0,
  ry: 0,
  tx: 0,
  ty: 0,
  gx: 50,
  gy: 50,
};

export function computeHeroBoardTiltTarget(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDeg = 7,
  maxShiftPx = 6
): HeroBoardTiltState {
  if (rect.width <= 0 || rect.height <= 0) return { ...HERO_TILT_REST };
  const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const relY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  const nx = (relX - 0.5) * 2; // -1..1
  const ny = (relY - 0.5) * 2; // -1..1
  return {
    rx: -ny * maxDeg,
    ry: nx * maxDeg,
    tx: nx * maxShiftPx,
    ty: ny * maxShiftPx,
    gx: relX * 100,
    gy: relY * 100,
  };
}

export function stepHeroTiltLerp(
  current: HeroBoardTiltState,
  target: HeroBoardTiltState,
  factor = 0.14
): { next: HeroBoardTiltState; settled: boolean } {
  const lerp = (a: number, b: number) => a + (b - a) * factor;
  const next: HeroBoardTiltState = {
    rx: lerp(current.rx, target.rx),
    ry: lerp(current.ry, target.ry),
    tx: lerp(current.tx, target.tx),
    ty: lerp(current.ty, target.ty),
    gx: lerp(current.gx, target.gx),
    gy: lerp(current.gy, target.gy),
  };
  const settled =
    Math.abs(next.rx - target.rx) < 0.01 &&
    Math.abs(next.ry - target.ry) < 0.01 &&
    Math.abs(next.tx - target.tx) < 0.02 &&
    Math.abs(next.ty - target.ty) < 0.02;
  if (settled) {
    return { next: { ...target }, settled: true };
  }
  return { next, settled: false };
}
