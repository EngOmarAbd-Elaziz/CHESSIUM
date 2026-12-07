'use client';

import React, { useState } from 'react';
import { Chess } from 'chess.js';
import {
  BookmarkPlus,
  BookOpen,
  Check,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ChessboardState,
  ChessboardStudio,
} from '@/components/chess/ChessboardStudio';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { UI_STRINGS } from '@/lib/i18n';
import { Book, ChessPosition, Locale } from '@/types/studio';

interface ChessLabWorkspaceProps {
  locale: Locale;
  books: Book[];
  positions: ChessPosition[];
  onSavePosition: (pos: ChessPosition) => void;
  onDeletePosition: (posId: string) => void;
  onInsertIntoBookPage: (
    bookId: string,
    pageId: string,
    state: ChessboardState,
    caption?: string
  ) => void;
}

export function ChessLabWorkspace({
  locale,
  books,
  positions,
  onSavePosition,
  onDeletePosition,
  onInsertIntoBookPage,
}: ChessLabWorkspaceProps) {
  const t = UI_STRINGS[locale];

  const [boardState, setBoardState] = useState<ChessboardState>(() => ({
    fen: positions[0]?.fen ?? new Chess().fen(),
    pgn: positions[0]?.pgn ?? '',
    orientation: positions[0]?.orientation ?? 'white',
    boardTheme: positions[0]?.boardTheme ?? 'sage',
    pieceSet: positions[0]?.pieceSet ?? 'classic',
    showCoordinates: positions[0]?.showCoordinates ?? true,
    arrows: positions[0]?.arrows ?? [],
    annotations: positions[0]?.annotations ?? [],
  }));

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>(
    positions[0]?.title ?? 'New Study Position'
  );
  const [notes, setNotes] = useState<string>(positions[0]?.description ?? '');
  const [tagsInput, setTagsInput] = useState<string>(
    positions[0]?.tags.join(', ') ?? 'study'
  );
  const [isExercise, setIsExercise] = useState<boolean>(
    positions[0]?.isExercise ?? false
  );
  const [targetBookId, setTargetBookId] = useState<string>(books[0]?.id ?? '');
  const selectedBook = books.find((b) => b.id === targetBookId) ?? books[0];
  const [targetPageId, setTargetPageId] = useState<string>(
    selectedBook?.pages[0]?.id ?? ''
  );
  const [savedToast, setSavedToast] = useState(false);

  const handleLoadSaved = (pos: ChessPosition) => {
    setEditingId(pos.id);
    setTitle(pos.title);
    setNotes(pos.description);
    setTagsInput(pos.tags.join(', '));
    setIsExercise(Boolean(pos.isExercise));
    setBoardState({
      fen: pos.fen,
      pgn: pos.pgn ?? '',
      orientation: pos.orientation,
      boardTheme: pos.boardTheme,
      pieceSet: pos.pieceSet,
      showCoordinates: pos.showCoordinates,
      arrows: pos.arrows ?? [],
      annotations: pos.annotations ?? [],
    });
  };

  const handleSave = () => {
    const now = new Date().toISOString();
    const pos: ChessPosition = {
      id:
        editingId ??
        `pos_${Math.random().toString(36).slice(2, 10)}`,
      ownerId: 'local-user',
      title: title.trim() || 'Untitled Position',
      description: notes.trim(),
      fen: boardState.fen,
      pgn: boardState.pgn || undefined,
      orientation: boardState.orientation,
      boardTheme: boardState.boardTheme,
      pieceSet: boardState.pieceSet,
      showCoordinates: boardState.showCoordinates,
      arrows: boardState.arrows,
      annotations: boardState.annotations,
      tags: tagsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isExercise,
      createdAt: now,
      updatedAt: now,
    };
    onSavePosition(pos);
    setEditingId(pos.id);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const isAr = locale === 'ar';

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#355E4B]/12 px-3 py-1 text-[11px] font-semibold text-[#355E4B]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{isAr ? 'التحليل التفاعلي' : 'Interactive Analysis'}</span>
        </div>
        <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
          {t.chessLabTitle}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#646D67]">{t.chessLabSubtitle}</p>
      </div>

      <div className="rounded-2xl border border-[#DFD8C8] studio-surface p-3 sm:p-6 shadow-sm overflow-hidden">
        <ChessboardStudio
          locale={locale}
          value={boardState}
          onChange={setBoardState}
        />

        {/* Save Position & Insert into Book */}
        <div className="mt-6 grid gap-6 border-t border-[#E6E0D4] pt-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                {t.positionTitleLabel}
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D0C0] bg-transparent px-3 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium">
                {isAr ? 'الوسوم (مفصولة بفاصلة)' : 'Tags (comma-separated)'}
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D0C0] bg-transparent px-3 py-1.5 text-xs"
                />
              </label>
            </div>
            <label className="block text-xs font-medium">
              {t.positionNotesLabel}
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8D0C0] bg-transparent p-2 text-xs"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={isExercise}
                  onChange={(e) => setIsExercise(e.target.checked)}
                />
                <span>{t.markAsExercise}</span>
              </label>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#2E3832]"
              >
                {savedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#6EB28D]" />
                    <span>{isAr ? 'تم الحفظ' : 'Saved'}</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5 text-[#D4AF61]" />
                    <span>{t.savePosition}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Insert into Book Page */}
          <div className="lg:col-span-5 rounded-xl border border-[#E2DCCF] studio-surface-muted p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <BookOpen className="h-4 w-4 text-[#355E4B]" />
              <span>{t.insertIntoBook}</span>
            </div>

            <label className="block text-[11px] font-medium">
              {t.selectTargetBook}
              <select
                value={selectedBook?.id ?? ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setTargetBookId(nextId);
                  const nextBook = books.find((b) => b.id === nextId);
                  setTargetPageId(nextBook?.pages[0]?.id ?? '');
                }}
                className="mt-1 w-full rounded-lg border border-[#D8D0C0] bg-transparent px-2.5 py-1.5 text-xs"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </label>

            {selectedBook && (
              <label className="block text-[11px] font-medium">
                {t.selectTargetPage}
                <select
                  value={targetPageId || selectedBook.pages[0]?.id || ''}
                  onChange={(e) => setTargetPageId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D0C0] bg-transparent px-2.5 py-1.5 text-xs"
                >
                  {selectedBook.pages.map((p, idx) => (
                    <option key={p.id} value={p.id}>
                      {idx + 1}. {p.title}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              disabled={!selectedBook}
              onClick={() => {
                if (!selectedBook) return;
                const pageId = targetPageId || selectedBook.pages[0]?.id;
                if (!pageId) return;
                onInsertIntoBookPage(
                  selectedBook.id,
                  pageId,
                  boardState,
                  title.trim() || undefined
                );
              }}
              className="w-full rounded-lg bg-[#355E4B] py-2 text-xs font-semibold text-white hover:bg-[#2B4E3E] disabled:opacity-40"
            >
              {t.insertIntoBook}
            </button>
          </div>
        </div>
      </div>

      {/* Saved Positions Library */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold">
          {t.savedPositionsTitle} ({positions.length})
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {positions.map((pos) => (
            <div
              key={pos.id}
              onClick={() => handleLoadSaved(pos)}
              className="group cursor-pointer rounded-2xl border border-[#DFD8C8] studio-surface p-4 shadow-2xs transition-all hover:border-[#C59B43] hover:shadow-md"
            >
              <div className="mx-auto max-w-[200px]">
                <ChessboardView
                  fen={pos.fen}
                  orientation={pos.orientation}
                  boardTheme={pos.boardTheme}
                  pieceSet={pos.pieceSet}
                  showCoordinates={pos.showCoordinates}
                  arrows={pos.arrows}
                  annotations={pos.annotations}
                />
              </div>
              <div className="mt-3 flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-sm font-semibold line-clamp-1">
                    {pos.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#646D67] line-clamp-2">
                    {pos.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePosition(pos.id);
                  }}
                  className="rounded p-1 text-[#8A4B4B] opacity-60 hover:bg-red-50 hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {pos.isExercise && (
                  <span className="rounded-full bg-[#C59B43]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8B6F32]">
                    {isAr ? 'تمرين' : 'Puzzle'}
                  </span>
                )}
                {pos.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#355E4B]/10 px-2 py-0.5 text-[10px] text-[#355E4B]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
