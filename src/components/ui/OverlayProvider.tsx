'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

interface OverlayEntry {
  id: string;
  onClose?: () => void;
}

interface OverlayContextValue {
  activeCount: number;
  registerOverlay: (id: string, onClose?: () => void) => void;
  unregisterOverlay: (id: string) => void;
}

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<OverlayEntry[]>([]);
  const savedScrollY = useRef<number>(0);
  const wasLocked = useRef<boolean>(false);
  const savedOverflow = useRef<string>('');
  const savedHtmlOverflow = useRef<string>('');
  const savedOverscroll = useRef<string>('');

  const registerOverlay = useCallback((id: string, onClose?: () => void) => {
    setStack((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [...filtered, { id, onClose }];
    });
  }, []);

  const unregisterOverlay = useCallback((id: string) => {
    setStack((prev) =>
      prev.some((item) => item.id === id)
        ? prev.filter((item) => item.id !== id)
        : prev
    );
  }, []);

  // Centralized scroll lock & restoration (desktop + mobile touch)
  useEffect(() => {
    if (stack.length > 0 && !wasLocked.current) {
      savedScrollY.current = window.scrollY;
      savedOverflow.current = document.body.style.overflow;
      savedHtmlOverflow.current = document.documentElement.style.overflow;
      savedOverscroll.current = document.body.style.overscrollBehavior;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
      wasLocked.current = true;
    } else if (stack.length === 0 && wasLocked.current) {
      document.documentElement.style.overflow = savedHtmlOverflow.current;
      document.body.style.overflow = savedOverflow.current;
      document.body.style.overscrollBehavior = savedOverscroll.current;
      window.scrollTo(0, savedScrollY.current);
      wasLocked.current = false;
    }
  }, [stack.length]);

  // Global Escape handler for top-most blocking overlay only
  useEffect(() => {
    if (stack.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const top = stack[stack.length - 1];
        if (top?.onClose) {
          e.preventDefault();
          e.stopPropagation();
          top.onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [stack]);

  const contextValue = useMemo(
    () => ({
      activeCount: stack.length,
      registerOverlay,
      unregisterOverlay,
    }),
    [stack.length, registerOverlay, unregisterOverlay]
  );

  return (
    <OverlayContext.Provider value={contextValue}>
      {children}
    </OverlayContext.Provider>
  );
}

export function useOverlayLock(
  id: string,
  isOpen: boolean,
  onClose?: () => void
): void {
  const ctx = useContext(OverlayContext);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const registerOverlay = ctx?.registerOverlay;
  const unregisterOverlay = ctx?.unregisterOverlay;

  useEffect(() => {
    if (!registerOverlay || !unregisterOverlay || !isOpen) return;
    const previouslyFocused =
      typeof document !== 'undefined'
        ? (document.activeElement as HTMLElement | null)
        : null;
    registerOverlay(id, () => onCloseRef.current?.());
    return () => {
      unregisterOverlay(id);
      if (
        previouslyFocused &&
        typeof previouslyFocused.focus === 'function' &&
        document.contains(previouslyFocused)
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [registerOverlay, unregisterOverlay, id, isOpen]);
}
