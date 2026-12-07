'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Copy,
  Crown,
  Edit3,
  LayoutTemplate,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  TemplateCustomization,
  TemplatesGallery,
} from '@/components/studio/TemplatesGallery';
import { UI_STRINGS } from '@/lib/i18n';
import {
  Book,
  BookTemplateId,
  Locale,
  StorageCategoryBreakdown,
} from '@/types/studio';

interface LibraryDashboardProps {
  locale: Locale;
  books: Book[];
  storageBreakdown: StorageCategoryBreakdown;
  onOpenBook: (bookId: string) => void;
  onCreateNew: () => void;
  onCreateBookFromTemplate: (
    templateId: BookTemplateId,
    customization?: TemplateCustomization
  ) => void;
  onInsertTemplateIntoBook: (
    bookId: string,
    templateId: BookTemplateId,
    customization?: TemplateCustomization
  ) => void;
  onRenameBook: (bookId: string, newTitle: string) => void;
  onDuplicateBook: (bookId: string) => void;
  onToggleArchiveBook: (bookId: string) => void;
  onDeleteBook: (bookId: string) => void;
}

type SortKey = 'updated' | 'created' | 'title';
type FilterKey = 'active' | 'archived' | 'all';

export function LibraryDashboard({
  locale,
  books,
  storageBreakdown,
  onOpenBook,
  onCreateNew,
  onCreateBookFromTemplate,
  onInsertTemplateIntoBook,
  onRenameBook,
  onDuplicateBook,
  onToggleArchiveBook,
  onDeleteBook,
}: LibraryDashboardProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const [sectionTab, setSectionTab] = useState<'books' | 'templates'>('books');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [filterBy, setFilterBy] = useState<FilterKey>('active');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  const atBookLimit = books.length >= storageBreakdown.maxPersonalBooks;
  const atStorageLimit =
    storageBreakdown.totalUsedBytes >= storageBreakdown.quotaBytes;

  const guardLimitAndRun = (action: () => void) => {
    if (atBookLimit) {
      setLimitNotice(
        isAr
          ? `وصلت إلى الحد الأقصى لعدد الكتب الشخصية (${storageBreakdown.maxPersonalBooks}). خطة CHESSIUM Premium ستتوفر في تحديث قادم.`
          : `Personal book limit reached (${books.length}/${storageBreakdown.maxPersonalBooks} books). CHESSIUM Premium will unlock higher limits in a future update — payments are not currently available.`
      );
      return;
    }
    if (atStorageLimit) {
      setLimitNotice(
        isAr
          ? 'وصلت إلى الحد الأقصى لمساحة التخزين الشخصية. خطة CHESSIUM Premium ستتوفر في تحديث قادم.'
          : 'Personal storage quota reached. CHESSIUM Premium will unlock additional storage in a future update — payments are not currently available.'
      );
      return;
    }
    setLimitNotice(null);
    action();
  };

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books
      .filter((b) => {
        if (filterBy === 'active' && b.archived) return false;
        if (filterBy === 'archived' && !b.archived) return false;
        if (!q) return true;
        return (
          b.title.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'created') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [books, search, sortBy, filterBy]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const commitRename = (bookId: string) => {
    const trimmed = renameValue.trim();
    if (trimmed) {
      onRenameBook(bookId, trimmed);
    }
    setRenamingId(null);
  };

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {t.libraryTitle}
          </h1>
          <p className="mt-1 text-sm studio-text-muted">{t.librarySubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border studio-border studio-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setSectionTab('books')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                sectionTab === 'books'
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'studio-text-muted'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isAr ? 'كتبي' : 'My Books'} ({books.length}/{storageBreakdown.maxPersonalBooks})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('templates')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                sectionTab === 'templates'
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'studio-text-muted'
              }`}
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-[#D4AF61]" />
              <span>{isAr ? 'القوالب' : 'Templates'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => guardLimitAndRun(onCreateNew)}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-[#1C221E] px-4 py-2.5 text-sm font-medium text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#2B352F]"
          >
            <Plus className="h-4 w-4 text-[#D4AF61]" />
            <span>{t.newBook}</span>
          </button>
        </div>
      </div>

      {limitNotice && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#C59B43]/60 bg-[#C59B43]/12 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <Crown className="h-4 w-4 shrink-0 text-[#C59B43] mt-0.5" />
            <div>
              <div className="font-semibold">
                {isAr ? 'تم بلوغ الحد المتاح' : 'Limit Reached — CHESSIUM Premium'}
              </div>
              <p className="mt-0.5 studio-text-muted">{limitNotice}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLimitNotice(null)}
            className="rounded-md px-2 py-1 text-[11px] font-medium hover:bg-black/5"
          >
            {isAr ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      )}

      {sectionTab === 'templates' ? (
        <TemplatesGallery
          locale={locale}
          books={books}
          embedded
          onInsertTemplateIntoBook={onInsertTemplateIntoBook}
          onCreateBookFromTemplate={(tplId, custom) =>
            guardLimitAndRun(() => onCreateBookFromTemplate(tplId, custom))
          }
        />
      ) : (
        <>

      {/* Controls Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-xl border studio-border studio-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 studio-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border py-2 ps-9 pe-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border studio-border studio-surface-muted p-0.5">
            {(['active', 'archived', 'all'] as FilterKey[]).map((key) => {
              const label =
                key === 'active'
                  ? t.filterActive
                  : key === 'archived'
                    ? t.filterArchived
                    : t.filterAll;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterBy(key)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    filterBy === key
                      ? 'studio-surface shadow-2xs font-semibold'
                      : 'studio-text-muted hover:opacity-80'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border px-3 py-1.5 text-xs font-medium"
          >
            <option value="updated">{t.sortUpdated}</option>
            <option value="created">{t.sortCreated}</option>
            <option value="title">{t.sortTitle}</option>
          </select>
        </div>
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#D8D0C0] bg-[#FFFDF8] p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#9B9486]" />
          <h3 className="mt-3 font-serif text-lg font-semibold text-[#1C221E]">
            {t.emptyLibraryTitle}
          </h3>
          <p className="mt-1 text-sm text-[#646D67]">{t.emptyLibraryDesc}</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => {
            const isRenaming = renamingId === book.id;
            const pageLabel =
              book.pages.length === 1 ? t.pageCountSingular : t.pagesCount;

            return (
              <article
                key={book.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DFD8C8] studio-surface bg-[#FFFDF8] shadow-2xs transition-all hover:border-[#C59B43] hover:shadow-md"
              >
                {/* Book Cover Banner */}
                <div
                  onClick={() => !isRenaming && onOpenBook(book.id)}
                  className="relative cursor-pointer p-6 text-[#FAF7F0]"
                  style={{ backgroundColor: book.coverColor }}
                >
                  <div
                    className="absolute inset-y-0 start-0 w-2 opacity-90"
                    style={{ backgroundColor: book.coverAccent }}
                  />
                  <div className="flex items-center justify-between text-[11px] text-[#CFCAC0]">
                    <span className="uppercase tracking-widest">
                      {book.language === 'ar' ? 'AR' : 'EN'}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                      {book.pages.length} {pageLabel}
                    </span>
                  </div>

                  {isRenaming ? (
                    <div
                      className="mt-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(book.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(book.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        autoFocus
                        className="w-full rounded-md border border-[#C59B43] bg-[#141815] px-2.5 py-1.5 font-serif text-lg font-semibold text-white focus:outline-none"
                      />
                    </div>
                  ) : (
                    <h2 className="mt-4 font-serif text-xl font-semibold leading-snug text-[#FFFDF8] line-clamp-2">
                      {book.title}
                    </h2>
                  )}

                  {book.subtitle && (
                    <p className="mt-1 text-xs text-[#CFCAC0] line-clamp-1">
                      {book.subtitle}
                    </p>
                  )}
                </div>

                {/* Body & Metadata */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-xs leading-relaxed text-[#565F59] line-clamp-3">
                      {book.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#7A827C]">
                      <span>
                        {t.lastEdited}: {formatDate(book.updatedAt)}
                      </span>
                      <span>
                        {t.created}: {formatDate(book.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE0] pt-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenBook(book.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-3.5 py-1.5 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-[#2B4E3E]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{t.openEditor}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={t.rename}
                        onClick={() => {
                          setRenamingId(book.id);
                          setRenameValue(book.title);
                        }}
                        className="rounded-md p-1.5 text-[#646D67] hover:bg-[#F4F1EA] hover:text-[#1C221E]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={t.duplicate}
                        onClick={() => guardLimitAndRun(() => onDuplicateBook(book.id))}
                        className="rounded-md p-1.5 text-[#646D67] hover:bg-[#F4F1EA] hover:text-[#1C221E]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={book.archived ? t.unarchive : t.archive}
                        onClick={() => onToggleArchiveBook(book.id)}
                        className="rounded-md p-1.5 text-[#646D67] hover:bg-[#F4F1EA] hover:text-[#1C221E]"
                      >
                        {book.archived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        title={t.delete}
                        onClick={() => {
                          if (window.confirm(t.confirmDeleteBook)) {
                            onDeleteBook(book.id);
                          }
                        }}
                        className="rounded-md p-1.5 text-[#8A4B4B] hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </>
      )}
    </main>
  );
}
