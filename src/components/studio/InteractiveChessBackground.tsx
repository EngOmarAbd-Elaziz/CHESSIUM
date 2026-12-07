'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  CaptureBurst,
  createFloatingPieces,
  detectPieceCapture,
  FloatingPiece,
  stepFloatingPieces,
} from '@/lib/floatingChessBg';

function subscribeReducedMotion(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

export function InteractiveChessBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  );

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile =
      window.innerWidth < 768 ||
      window.matchMedia('(pointer: coarse)').matches;
    const pieceCount = isMobile ? 14 : 36;

    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const pieces: FloatingPiece[] = createFloatingPieces(pieceCount, width, height);
    const bursts: CaptureBurst[] = [];
    let draggedId: number | null = null;
    let rafId = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (isMobile || e.pointerType === 'touch') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea, [role="button"]')) {
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        if (p.captured) continue;
        const dx = px - p.x;
        const dy = py - p.y;
        if (dx * dx + dy * dy <= 28 * 28) {
          e.preventDefault();
          window.getSelection()?.removeAllRanges();
          draggedId = p.id;
          break;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggedId === null || isMobile) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const dragged = pieces.find((p) => p.id === draggedId);
      if (!dragged) return;
      dragged.x = px;
      dragged.y = py;
      const captured = detectPieceCapture(dragged, pieces, 28);
      if (captured) {
        bursts.push({ x: captured.x, y: captured.y, progress: 0 });
      }
    };

    const onPointerUp = () => {
      draggedId = null;
    };

    const draw = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      stepFloatingPieces(pieces, width, height, draggedId);

      for (const p of pieces) {
        if (p.captured) continue;
        ctx.save();
        ctx.font = `${p.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const isDragging = p.id === draggedId;
        ctx.globalAlpha = isDragging ? 0.45 : p.alpha;
        ctx.fillStyle = p.color === 'w' ? '#C59B43' : '#355E4B';
        ctx.fillText(p.glyph, p.x, p.y);
        ctx.restore();
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.progress += 0.045;
        if (b.progress >= 1) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, 10 + b.progress * 26, 0, Math.PI * 2);
        ctx.strokeStyle = '#C59B43';
        ctx.globalAlpha = (1 - b.progress) * 0.45;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    if (!isMobile) {
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    }
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (!isMobile) {
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
