'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronLeft, ChevronRight, Layers, SlidersHorizontal } from 'lucide-react';
import { A4Canvas } from '@/components/editor/A4Canvas';
import { ChessboardEditorModal } from '@/components/editor/ChessboardEditorModal';
import { EditorTopBar } from '@/components/editor/EditorTopBar';
import { InsertToolbar } from '@/components/editor/InsertToolbar';
import { InspectorPanel } from '@/components/editor/InspectorPanel';
import { PagesSidebar } from '@/components/editor/PagesSidebar';
import { PrintExportModal } from '@/components/editor/PrintExportModal';
import { UI_STRINGS } from '@/lib/i18n';
import { createBlankPage } from '@/lib/seedData';
import {
  getRecoveryDraft,
  saveRecoveryDraft,
  upsertBook,
} from '@/lib/storage';
import {
  A4_DIMENSIONS,
  Book,
  ChessboardElement,
  ChessPieceElement,
  ChessPosition,
  ImageElement,
  Locale,
  Page,
  PageElement,
  SaveStatus,
  ShapeElement,
  ShapeKind,
  TableElement,
  TextElement,
} from '@/types/studio';

interface BookEditorProps {
  initialBook: Book;
  locale: Locale;
  savedPositions: ChessPosition[];
  onToggleLocale: () => void;
  onOpenThemeEditor: () => void;
  onBackToLibrary: (latestBook: Book) => void;
  onBookPersisted: (book: Book) => void;
}

function uid(prefix = 'el'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function BookEditor({
  initialBook,
  locale,
  savedPositions,
  onToggleLocale,
  onOpenThemeEditor,
  onBackToLibrary,
  onBookPersisted,
}: BookEditorProps) {
  const t = UI_STRINGS[locale];
  const [editingChessboardId, setEditingChessboardId] = useState<string | null>(
    null
  );
  const [showPrintExport, setShowPrintExport] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'pages' | 'inspector'>('none');
  const [pagesCollapsed, setPagesCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const pageContainerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const deskRef = useRef<HTMLDivElement>(null);

  const [initialDraft] = useState<Book | null>(() =>
    getRecoveryDraft(initialBook.id, initialBook.updatedAt)
  );
  const [book, setBook] = useState<Book>(() => initialDraft ?? initialBook);
  const [activePageId, setActivePageId] = useState<string>(
    () => (initialDraft ?? initialBook).pages[0]?.id ?? ''
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.72);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [showMargins, setShowMargins] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(() =>
    initialDraft ? 'unsaved' : 'saved'
  );
  const [recoveredNotice, setRecoveredNotice] = useState<boolean>(() =>
    Boolean(initialDraft)
  );

  // Undo/Redo stacks
  const [history, setHistory] = useState<Book[]>([]);
  const [redoStack, setRedoStack] = useState<Book[]>([]);
  const lastCommittedRef = useRef<Book>(initialDraft ?? initialBook);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Autosave effect
  const scheduleAutosave = useCallback(
    (nextBook: Book) => {
      setSaveStatus('saving');
      saveRecoveryDraft(nextBook);
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        try {
          upsertBook(nextBook);
          onBookPersisted(nextBook);
          setSaveStatus('saved');
        } catch {
          setSaveStatus('error');
        }
      }, 450);
    },
    [onBookPersisted]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const applyBookChange = useCallback(
    (updater: (prev: Book) => Book, commitHistory = true) => {
      setBook((prev) => {
        const next = updater(prev);
        if (commitHistory) {
          setHistory((h) => [...h.slice(-39), lastCommittedRef.current]);
          setRedoStack([]);
          lastCommittedRef.current = next;
        }
        scheduleAutosave(next);
        return next;
      });
    },
    [scheduleAutosave]
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setRedoStack((r) => [...r, book]);
      setBook(previous);
      lastCommittedRef.current = previous;
      scheduleAutosave(previous);
      return h.slice(0, -1);
    });
  }, [book, scheduleAutosave]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setHistory((h) => [...h, book]);
      setBook(next);
      lastCommittedRef.current = next;
      scheduleAutosave(next);
      return r.slice(0, -1);
    });
  }, [book, scheduleAutosave]);

  const activePageIndex = useMemo(() => {
    const idx = book.pages.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [book.pages, activePageId]);

  const activePage = book.pages[activePageIndex] ?? book.pages[0];

  const selectedElement = useMemo(
    () =>
      activePage?.elements.find((el) => el.id === selectedElementId) ?? null,
    [activePage, selectedElementId]
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<PageElement>, commitHistory = true) => {
      const targetPageId = activePage.id;
      applyBookChange(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === targetPageId
              ? {
                  ...p,
                  elements: p.elements.map((el) =>
                    el.id === id ? ({ ...el, ...patch } as PageElement) : el
                  ),
                }
              : p
          ),
        }),
        commitHistory
      );
    },
    [activePage.id, applyBookChange]
  );

  const handleDeleteElement = useCallback(
    (id: string) => {
      const targetPageId = activePage.id;
      applyBookChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === targetPageId
            ? { ...p, elements: p.elements.filter((el) => el.id !== id) }
            : p
        ),
      }));
      if (selectedElementId === id) {
        setSelectedElementId(null);
      }
    },
    [activePage.id, applyBookChange, selectedElementId]
  );

  const handleDuplicateElement = useCallback(
    (id: string) => {
      const source = activePage?.elements.find((el) => el.id === id);
      if (!source) return;
      const maxZ = activePage.elements.reduce(
        (m, el) => Math.max(m, el.zIndex),
        1
      );
      const copy: PageElement = {
        ...JSON.parse(JSON.stringify(source)),
        id: uid('el'),
        x: source.x + 20,
        y: source.y + 20,
        zIndex: maxZ + 1,
        locked: false,
      };
      applyBookChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, elements: [...p.elements, copy] }
            : p
        ),
      }));
      setSelectedElementId(copy.id);
    },
    [activePage, applyBookChange]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isInput) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selectedElementId) {
        if (isInput) return;
        e.preventDefault();
        handleDuplicateElement(selectedElementId);
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && !isInput) {
        const el = activePage?.elements.find((item) => item.id === selectedElementId);
        if (el && !el.locked) {
          e.preventDefault();
          handleDeleteElement(selectedElementId);
        }
        return;
      }

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) &&
        selectedElementId &&
        !isInput
      ) {
        const el = activePage?.elements.find((item) => item.id === selectedElementId);
        if (!el || el.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleUpdateElement(el.id, { x: el.x + dx, y: el.y + dy }, true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePage?.elements,
    handleDeleteElement,
    handleDuplicateElement,
    handleRedo,
    handleUndo,
    handleUpdateElement,
    selectedElementId,
  ]);

  const insertElement = (el: PageElement) => {
    applyBookChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id ? { ...p, elements: [...p.elements, el] } : p
      ),
    }));
    setSelectedElementId(el.id);
  };

  const getNextZ = () =>
    (activePage?.elements.reduce((m, el) => Math.max(m, el.zIndex), 1) ?? 1) + 1;

  const handleAddText = (variant: 'heading' | 'body') => {
    const isAr = book.language === 'ar';
    const el: TextElement = {
      id: uid('txt'),
      type: 'text',
      x: 80,
      y: 120,
      width: 480,
      height: variant === 'heading' ? 64 : 140,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
      content:
        variant === 'heading'
          ? isAr
            ? 'عنوان تحريري جديد'
            : 'New Editorial Heading'
          : isAr
            ? 'انقر مرتين لتحرير هذا النص وإضافة شروحات الشطرنج.'
            : 'Double-click to edit this text block and compose your chess commentary.',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: variant === 'heading' ? 28 : 14,
        fontWeight: variant === 'heading' ? 'bold' : 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        textAlign: isAr ? 'right' : 'left',
        color: '#1C221E',
        backgroundColor: 'transparent',
        lineHeight: variant === 'heading' ? 1.25 : 1.65,
        letterSpacing: 0,
        padding: 8,
        direction: isAr ? 'rtl' : 'ltr',
      },
    };
    insertElement(el);
  };

  const handleAddImage = (src: string, alt: string) => {
    const el: ImageElement = {
      id: uid('img'),
      type: 'image',
      x: 110,
      y: 160,
      width: 320,
      height: 220,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
      src,
      alt,
      objectFit: 'cover',
      crop: { x: 50, y: 50, scale: 1 },
      borderRadius: 4,
    };
    insertElement(el);
  };

  const handleAddShape = (kind: ShapeKind) => {
    const el: ShapeElement = {
      id: uid('shp'),
      type: 'shape',
      shapeKind: kind,
      x: 140,
      y: 220,
      width: kind === 'line' || kind === 'arrow' || kind === 'divider' ? 260 : 180,
      height: kind === 'line' || kind === 'arrow' || kind === 'divider' ? 24 : 120,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
      fill: kind === 'divider' ? '#C59B43' : '#F3EFE6',
      stroke: kind === 'divider' ? '#C59B43' : '#355E4B',
      strokeWidth: kind === 'line' || kind === 'arrow' ? 2.5 : 1.5,
      borderRadius: kind === 'circle' ? 999 : 4,
    };
    insertElement(el);
  };

  const handleAddTable = () => {
    const isAr = book.language === 'ar';
    const el: TableElement = {
      id: uid('tbl'),
      type: 'table',
      x: 90,
      y: 200,
      width: 520,
      height: 180,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
      rows: 4,
      cols: 3,
      cells: isAr
        ? [
            ['#', 'الأبيض', 'الأسود'],
            ['1', 'e4', 'e5'],
            ['2', 'Nf3', 'Nc6'],
            ['3', 'Bb5', 'a6'],
          ]
        : [
            ['#', 'White', 'Black'],
            ['1', 'e4', 'e5'],
            ['2', 'Nf3', 'Nc6'],
            ['3', 'Bb5', 'a6'],
          ],
      hasHeaderRow: true,
      headerBg: '#242A27',
      headerColor: '#FAF7F0',
      cellBg: '#FFFFFF',
      altRowBg: '#F7F4EC',
      borderColor: '#D8D0C0',
      textColor: '#1F2421',
      fontSize: 12,
    };
    insertElement(el);
  };

  const handleAddChessboard = (position?: ChessPosition, empty = false) => {
    const startFen = empty
      ? '8/8/8/8/8/8/8/8 w - - 0 1'
      : (position?.fen ?? new Chess().fen());
    const el: ChessboardElement = {
      id: uid('brd'),
      type: 'chessboard',
      x: 110,
      y: 170,
      width: 300,
      height: position?.title ? 324 : 300,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
      fen: startFen,
      pgn: position?.pgn,
      orientation: position?.orientation ?? 'white',
      boardTheme: position?.boardTheme ?? 'sage',
      pieceSet: position?.pieceSet ?? 'classic',
      showCoordinates: position?.showCoordinates ?? true,
      caption: position?.title,
      arrows: position?.arrows ? [...position.arrows] : [],
      annotations: position?.annotations ? [...position.annotations] : [],
      savedPositionId: position?.id,
    };
    insertElement(el);
  };

  const handleAddPiece = (piece: string, x = 180, y = 220) => {
    const el: ChessPieceElement = {
      id: uid('pc'),
      type: 'piece',
      piece,
      pieceSet: 'classic',
      x,
      y,
      width: 56,
      height: 56,
      rotation: 0,
      zIndex: getNextZ(),
      opacity: 1,
      locked: false,
    };
    insertElement(el);
  };

  const handleLayerAction = (
    id: string,
    action: 'forward' | 'backward' | 'front' | 'back'
  ) => {
    const el = activePage.elements.find((item) => item.id === id);
    if (!el) return;
    const zValues = activePage.elements.map((item) => item.zIndex);
    const maxZ = Math.max(...zValues, 1);
    const minZ = Math.min(...zValues, 1);
    const nextZ =
      action === 'forward'
        ? el.zIndex + 1
        : action === 'backward'
          ? Math.max(0, el.zIndex - 1)
          : action === 'front'
            ? maxZ + 1
            : Math.max(0, minZ - 1);
    handleUpdateElement(id, { zIndex: nextZ }, true);
  };

  const handleAlignOnPage = (id: string, align: 'left' | 'center' | 'right') => {
    const el = activePage.elements.find((item) => item.id === id);
    if (!el) return;
    const pageW = A4_DIMENSIONS[activePage.orientation].width;
    const marginPx = 60;
    const nextX =
      align === 'left'
        ? marginPx
        : align === 'center'
          ? Math.round((pageW - el.width) / 2)
          : pageW - marginPx - el.width;
    handleUpdateElement(id, { x: nextX }, true);
  };

  const computeFitZoom = useCallback(() => {
    const deskWidth = deskRef.current?.clientWidth ?? 0;
    const pageW = A4_DIMENSIONS[activePage.orientation].width;
    if (deskWidth <= 0) return 0.72;
    const pad = window.innerWidth < 640 ? 24 : 64;
    return Math.max(0.32, Math.min(0.95, Number(((deskWidth - pad) / pageW).toFixed(2))));
  }, [activePage.orientation]);

  useEffect(() => {
    const el = deskRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const applyMobileAutoZoom = () => {
      if (window.innerWidth < 1024) {
        setZoom(computeFitZoom());
      }
    };
    applyMobileAutoZoom();
    const observer = new ResizeObserver(() => applyMobileAutoZoom());
    observer.observe(el);
    return () => observer.disconnect();
  }, [computeFitZoom]);

  const handleUpdatePage = (patch: Partial<Page>) => {
    applyBookChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleAddPage = () => {
    const newPage = createBlankPage(
      book.id,
      book.pages.length,
      book.defaultOrientation,
      `Page ${book.pages.length + 1}`
    );
    applyBookChange((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setSelectedElementId(null);
  };

  const handleDuplicatePage = (pageId: string) => {
    const idx = book.pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const source = book.pages[idx];
    const copy: Page = {
      ...JSON.parse(JSON.stringify(source)),
      id: uid('page'),
      title: `${source.title} (Copy)`,
      elements: source.elements.map((el) => ({
        ...JSON.parse(JSON.stringify(el)),
        id: uid('el'),
      })),
    };
    applyBookChange((prev) => {
      const nextPages = [...prev.pages];
      nextPages.splice(idx + 1, 0, copy);
      return {
        ...prev,
        pages: nextPages.map((p, i) => ({ ...p, order: i })),
      };
    });
    setActivePageId(copy.id);
  };

  const handleDeletePage = (pageId: string) => {
    if (book.pages.length <= 1) return;
    const idx = book.pages.findIndex((p) => p.id === pageId);
    const nextPages = book.pages
      .filter((p) => p.id !== pageId)
      .map((p, i) => ({ ...p, order: i }));
    applyBookChange((prev) => ({ ...prev, pages: nextPages }));
    if (activePageId === pageId) {
      const fallback = nextPages[Math.max(0, idx - 1)] ?? nextPages[0];
      setActivePageId(fallback.id);
      setSelectedElementId(null);
    }
  };

  const handleMovePage = (pageId: string, direction: 'up' | 'down') => {
    const idx = book.pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= book.pages.length) return;
    applyBookChange((prev) => {
      const next = [...prev.pages];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return {
        ...prev,
        pages: next.map((p, i) => ({ ...p, order: i })),
      };
    });
  };

  if (!activePage) return null;

  const editingChessboard =
    editingChessboardId
      ? (activePage.elements.find(
          (el) => el.id === editingChessboardId && el.type === 'chessboard'
        ) as ChessboardElement | undefined)
      : undefined;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F4F1EA] studio-bg">
      <div className="no-print flex flex-col flex-1 min-h-0 overflow-hidden">
        <EditorTopBar
          locale={locale}
          bookTitle={book.title}
          saveStatus={saveStatus}
          canUndo={history.length > 0}
          canRedo={redoStack.length > 0}
          zoom={zoom}
          showGrid={showGrid}
          showGuides={showGuides}
          showMargins={showMargins}
          onBackToLibrary={() => {
            upsertBook(book);
            onBackToLibrary(book);
          }}
          onRenameBook={(title) =>
            applyBookChange((prev) => ({ ...prev, title }), false)
          }
          onUndo={handleUndo}
          onRedo={handleRedo}
          onZoomChange={setZoom}
          onFitZoom={() => setZoom(computeFitZoom())}
          onToggleGrid={() => setShowGrid((v) => !v)}
          onToggleGuides={() => setShowGuides((v) => !v)}
          onToggleMargins={() => setShowMargins((v) => !v)}
          onToggleLocale={onToggleLocale}
          onOpenThemeEditor={onOpenThemeEditor}
          onOpenPrintExport={() => setShowPrintExport(true)}
        />

        {recoveredNotice && (
          <div className="flex items-center justify-between bg-[#355E4B] px-4 py-1.5 text-xs text-white">
            <span>{t.recoveryRestored}</span>
            <button
              type="button"
              onClick={() => setRecoveredNotice(false)}
              className="underline hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        )}

        <InsertToolbar
          locale={locale}
          savedPositions={savedPositions}
          onAddText={handleAddText}
          onAddImage={handleAddImage}
          onAddShape={handleAddShape}
          onAddTable={handleAddTable}
          onAddChessboard={handleAddChessboard}
          onAddPiece={(piece) => handleAddPiece(piece)}
        />

        {/* Mobile/Tablet Drawer Bar */}
        <div className="flex lg:hidden items-center justify-between border-b studio-border studio-surface-muted px-3 py-1.5 text-xs">
          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'pages' ? 'none' : 'pages'))
            }
            className="inline-flex items-center gap-1.5 rounded-md border studio-border studio-surface px-2.5 py-1 font-medium"
          >
            <Layers className="h-3.5 w-3.5 text-[#355E4B]" />
            <span>{t.pagesSidebarTitle} ({book.pages.length})</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'inspector' ? 'none' : 'inspector'))
            }
            className="inline-flex items-center gap-1.5 rounded-md border studio-border studio-surface px-2.5 py-1 font-medium"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C59B43]" />
            <span>{t.propertiesTitle}</span>
          </button>
        </div>

        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {/* Left Pages Sidebar (Independently Collapsible) */}
          <div className="relative flex">
            <div
              className={`transition-all duration-200 overflow-hidden ${
                mobilePanel === 'pages'
                  ? 'absolute inset-y-0 start-0 z-30 flex shadow-2xl'
                  : pagesCollapsed
                    ? 'hidden'
                    : 'hidden lg:flex'
              }`}
            >
              <PagesSidebar
                locale={locale}
                pages={book.pages}
                activePageId={activePage.id}
                onSelectPage={(id) => {
                  setActivePageId(id);
                  setSelectedElementId(null);
                  setMobilePanel('none');
                  const target = pageContainerRefs.current[id];
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                onAddPage={handleAddPage}
                onDuplicatePage={handleDuplicatePage}
                onDeletePage={handleDeletePage}
                onMovePage={handleMovePage}
              />
            </div>
            <button
              type="button"
              onClick={() => setPagesCollapsed((v) => !v)}
              title={pagesCollapsed ? 'Expand Pages Sidebar' : 'Collapse Pages Sidebar'}
              className="hidden lg:flex items-center justify-center w-5 border-e studio-border studio-surface-muted hover:bg-[#C59B43]/15 transition-colors z-10"
            >
              {pagesCollapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Vertical Stacked Pages Workspace */}
          <div ref={deskRef} className="flex-1 overflow-auto studio-desk p-3 sm:p-8 space-y-6 sm:space-y-8 flex flex-col items-center">
            {book.pages.map((p, idx) => {
              const isActive = p.id === activePage.id;
              return (
                <div
                  key={p.id}
                  ref={(el) => {
                    pageContainerRefs.current[p.id] = el;
                  }}
                  onMouseDown={() => {
                    if (!isActive) {
                      setActivePageId(p.id);
                      setSelectedElementId(null);
                    }
                  }}
                  className={`transition-shadow rounded-sm ${
                    isActive ? 'ring-2 ring-[#C59B43]/70 shadow-2xl' : 'opacity-95 hover:opacity-100'
                  }`}
                >
                  <A4Canvas
                    page={p}
                    pageNumber={idx + 1}
                    selectedElementId={isActive ? selectedElementId : null}
                    zoom={zoom}
                    showGrid={showGrid}
                    showGuides={showGuides}
                    showMargins={showMargins}
                    onSelectElement={(elId) => {
                      if (!isActive) setActivePageId(p.id);
                      setSelectedElementId(elId);
                    }}
                    onUpdateElement={(elId, patch, commit) => {
                      if (!isActive) setActivePageId(p.id);
                      handleUpdateElement(elId, patch, commit);
                    }}
                    onEditChessboard={(el) => {
                      if (!isActive) setActivePageId(p.id);
                      setEditingChessboardId(el.id);
                    }}
                    onDropPieceOnPage={(piece, x, y) => {
                      if (!isActive) setActivePageId(p.id);
                      handleAddPiece(piece, x, y);
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Right Inspector Sidebar (Independently Collapsible) */}
          <div className="relative flex">
            <button
              type="button"
              onClick={() => setInspectorCollapsed((v) => !v)}
              title={inspectorCollapsed ? 'Expand Inspector' : 'Collapse Inspector'}
              className="hidden lg:flex items-center justify-center w-5 border-s studio-border studio-surface-muted hover:bg-[#C59B43]/15 transition-colors z-10"
            >
              {inspectorCollapsed ? (
                <ChevronLeft className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            <div
              className={`transition-all duration-200 overflow-hidden ${
                mobilePanel === 'inspector'
                  ? 'absolute inset-y-0 end-0 z-30 flex shadow-2xl'
                  : inspectorCollapsed
                    ? 'hidden'
                    : 'hidden lg:flex'
              }`}
            >
              <InspectorPanel
                locale={locale}
                page={activePage}
                selectedElement={selectedElement}
                onUpdateElement={handleUpdateElement}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                onLayerAction={handleLayerAction}
                onAlignOnPage={handleAlignOnPage}
                onUpdatePage={handleUpdatePage}
                onEditChessboard={(el) => setEditingChessboardId(el.id)}
              />
            </div>
          </div>
        </div>
      </div>

      {editingChessboard && (
        <ChessboardEditorModal
          locale={locale}
          element={editingChessboard}
          onClose={() => setEditingChessboardId(null)}
          onSave={(patch) =>
            handleUpdateElement(editingChessboard.id, patch, true)
          }
        />
      )}

      {showPrintExport && (
        <PrintExportModal
          locale={locale}
          book={book}
          currentPageIndex={activePageIndex}
          onImportPages={(importedPages) => {
            if (importedPages.length === 0) return;
            applyBookChange((prev) => ({
              ...prev,
              pages: [...prev.pages, ...importedPages],
            }));
            setActivePageId(importedPages[0].id);
            setSelectedElementId(null);
          }}
          onClose={() => setShowPrintExport(false)}
        />
      )}
    </div>
  );
}
