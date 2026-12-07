'use client';

import React, { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { computeTiltFromPointer } from '@/lib/tiltMath';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTiltDeg?: number;
  disabled?: boolean;
}

function subscribeMedia(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const m1 = window.matchMedia('(prefers-reduced-motion: reduce)');
  const m2 = window.matchMedia('(pointer: coarse)');
  m1.addEventListener('change', onStoreChange);
  m2.addEventListener('change', onStoreChange);
  return () => {
    m1.removeEventListener('change', onStoreChange);
    m2.removeEventListener('change', onStoreChange);
  };
}

export function TiltCard({
  children,
  className = '',
  maxTiltDeg = 4.5,
  disabled = false,
  style,
  ...rest
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({
    active: false,
    rotateX: 0,
    rotateY: 0,
    glowX: 50,
    glowY: 50,
  });

  const mediaAllowed = useSyncExternalStore(
    subscribeMedia,
    () =>
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !window.matchMedia('(pointer: coarse)').matches,
    () => false
  );

  const allowTilt = mediaAllowed && !disabled;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!allowTilt || e.pointerType === 'touch' || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const next = computeTiltFromPointer(e.clientX, e.clientY, rect, maxTiltDeg);
      setTilt({ active: true, ...next });
    },
    [allowTilt, maxTiltDeg]
  );

  const handlePointerLeave = useCallback(() => {
    setTilt((prev) =>
      prev.active
        ? { active: false, rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 }
        : prev
    );
  }, []);

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`chessium-interactive relative overflow-hidden ${className}`}
      style={{
        ...style,
        transform: allowTilt
          ? `perspective(920px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
          : undefined,
        transition: tilt.active
          ? 'transform 90ms ease-out, box-shadow 180ms ease, border-color 180ms ease'
          : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, border-color 180ms ease',
        boxShadow: tilt.active
          ? '0 16px 34px -10px rgba(0, 0, 0, 0.24), 0 0 0 1px rgba(197, 155, 67, 0.35)'
          : undefined,
      }}
      {...rest}
    >
      {allowTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(197, 155, 67, 0.14), transparent 65%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
