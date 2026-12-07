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
