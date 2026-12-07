'use client';

import React, { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};

/**
 * Renders modal overlays directly into document.body so parent transforms,
 * overflow clipping, or backdrop-filter containers never trap fixed dialogs.
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
