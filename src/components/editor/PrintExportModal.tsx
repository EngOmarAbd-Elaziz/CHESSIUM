'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  FileText,
  FileUp,
  Printer,
  Upload,
  X,
} from 'lucide-react';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import {
  buildBookDocumentHtml,
  GoogleDocsImportPreview,
  parseGoogleDocsExportToPages,
  sanitizeFilename,
} from '@/lib/documentExchange';
import { A4_DIMENSIONS, Book, Locale, MM_TO_PX, Page } from '@/types/studio';

interface PrintExportModalProps {
  locale: Locale;
  book: Book;
  currentPageIndex: number;
  onImportPages?: (pages: Page[]) => void;
  onClose: () => void;
}

function parsePageRange(rangeStr: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = rangeStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(totalPages, Math.max(a, b));
        for (let i = start; i <= end; i++) result.add(i - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= totalPages) {
        result.add(n - 1);
      }
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function PrintExportModal({
  locale,
  book,
  currentPageIndex,
  onImportPages,
  onClose,
}: PrintExportModalProps) {
  useOverlayLock('print-export-modal', true, onClose);
  const isAr = locale === 'ar';
  const [tab, setTab] = useState<'print' | 'exchange'>('print');
  const [scope, setScope] = useState<'all' | 'current' | 'range'>('all');
  const [rangeText, setRangeText] = useState(`1-${book.pages.length}`);
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [filename, setFilename] = useState(() => sanitizeFilename(book.title));

  // Google Docs import state
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<GoogleDocsImportPreview | null>(
    null
  );
  const [importError, setImportError] = useState('');
  const [exchangeNotice, setExchangeNotice] = useState('');

  const selectedIndices = useMemo(() => {
    if (scope === 'current') return [currentPageIndex];
    if (scope === 'range') {
      const parsed = parsePageRange(rangeText, book.pages.length);
      return parsed.length > 0 ? parsed : [currentPageIndex];
    }
    return book.pages.map((_, idx) => idx);
  }, [scope, rangeText, book.pages, currentPageIndex]);

  const selectedPages = useMemo(
    () =>
      selectedIndices
        .map((idx) => book.pages[idx])
        .filter((p): p is Page => Boolean(p)),
    [selectedIndices, book.pages]
  );

  useEffect(() => {
    const originalTitle = document.title;
    const handleAfterPrint = () => {
      document.title = originalTitle;
      document.body.classList.remove('chessium-print-active');
      onClose();
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('chessium-print-active');
      document.title = originalTitle;
    };
  }, [onClose]);

  const handlePrint = () => {
    const safeName = sanitizeFilename(filename || book.title);
    document.title = safeName;
    document.body.classList.add('chessium-print-active');
    requestAnimationFrame(() => window.print());
  };

  const triggerDownload = (content: string, mime: string, ext: string) => {
    const safeName = sanitizeFilename(filename || book.title);
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportWord = () => {
    const html = buildBookDocumentHtml(book, selectedPages);
    triggerDownload(html, 'application/msword;charset=utf-8', 'doc');
    setExchangeNotice(
      isAr
        ? 'تم تنزيل نسخة Word مستقلة. التغييرات في الملف الخارجي لا تعدّل كتابك في CHESSIUM تلقائياً.'
        : 'Independent Word copy downloaded. External edits will not automatically modify your CHESSIUM book.'
    );
  };

  const handleExportGoogleDocs = () => {
    const html = buildBookDocumentHtml(book, selectedPages);
    triggerDownload(html, 'text/html;charset=utf-8', 'html');
    setExchangeNotice(
      isAr
        ? 'تم تنزيل نسخة HTML متوافقة مع مستندات Google. ارفعها إلى Google Drive وافتحها بمستندات Google كنسخة مستقلة.'
        : 'Independent Google Docs-ready HTML copy downloaded. Upload to Google Drive and open with Google Docs as a separate copy.'
    );
  };

  const handleGoogleDocsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    setImportPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseGoogleDocsExportToPages({
        bookId: book.id,
        startOrder: book.pages.length,
        fileName: file.name,
        content,
        fileSizeBytes: file.size,
      });
      if (result.error) {
        setImportError(result.error);
      } else if (result.preview) {
        setImportPreview(result.preview);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderPrintPage = (page: Page, pageIdx: number) => {
    const dims = A4_DIMENSIONS[page.orientation];
    const marginPx = Math.round(page.marginMm * MM_TO_PX);
    const sorted = [...page.elements].sort((a, b) => a.zIndex - b.zIndex);

    return (
      <div
        key={page.id}
        className="print-a4-page relative overflow-hidden"
        style={{
          width: dims.width,
          height: dims.height,
          backgroundColor: page.backgroundColor,
        }}
      >
        {includeHeaders && page.showHeader && (
          <div
            className="absolute inset-x-0 top-6 flex items-center justify-between border-b border-[#E7E1D4] pb-1.5 text-[10px] tracking-wider text-[#7A827C] uppercase"
            style={{ paddingLeft: marginPx, paddingRight: marginPx }}
          >
            <span>{page.headerText}</span>
            <span>{book.title}</span>
          </div>
        )}

        {(page.showFooter || (includePageNumbers && page.showPageNumber)) && (
          <div
            className="absolute inset-x-0 bottom-5 flex items-center justify-between border-t border-[#E7E1D4] pt-1.5 text-[10px] text-[#7A827C]"
            style={{ paddingLeft: marginPx, paddingRight: marginPx }}
          >
            <span>{page.showFooter ? page.footerText : ''}</span>
            <span className="font-mono">
              {includePageNumbers && page.showPageNumber ? pageIdx + 1 : ''}
            </span>
          </div>
        )}

        {sorted.map((el) => (
          <div
            key={el.id}
            className="absolute"
            style={{
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.height,
              opacity: el.opacity,
              zIndex: el.zIndex,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            }}
          >
            {el.type === 'text' && (
              <div
                dir={el.style.direction ?? 'auto'}
                className="h-full w-full whitespace-pre-wrap break-words"
                style={{
                  fontFamily: el.style.fontFamily,
                  fontSize: el.style.fontSize,
                  fontWeight: el.style.fontWeight,
                  fontStyle: el.style.fontStyle,
                  textDecoration: el.style.textDecoration ?? 'none',
                  textAlign: el.style.textAlign,
                  color: el.style.color,
                  backgroundColor: el.style.backgroundColor,
                  lineHeight: el.style.lineHeight,
                  letterSpacing: `${el.style.letterSpacing}px`,
                  padding: el.style.padding,
                }}
              >
                {el.content}
              </div>
            )}
            {el.type === 'image' && (
              <div
                className="h-full w-full overflow-hidden"
                style={{ borderRadius: el.borderRadius }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={el.src}
                  alt={el.alt}
                  className="h-full w-full"
                  style={{ objectFit: el.objectFit }}
                />
              </div>
            )}
            {el.type === 'shape' && (
              <div
                className="h-full w-full"
                style={{
                  backgroundColor: el.fill,
                  border: `${el.strokeWidth}px solid ${el.stroke}`,
                  borderRadius: el.shapeKind === 'circle' ? '9999px' : el.borderRadius,
                }}
              />
            )}
            {el.type === 'table' && (
              <table
                className="h-full w-full border-collapse table-fixed"
                style={{ fontSize: el.fontSize }}
              >
                <tbody>
                  {el.cells.map((row, rIdx) => {
                    const isHeader = el.hasHeaderRow && rIdx === 0;
                    return (
                      <tr
                        key={rIdx}
                        style={{
                          backgroundColor: isHeader
                            ? el.headerBg
                            : rIdx % 2 === 1
                              ? el.altRowBg
                              : el.cellBg,
                          color: isHeader ? el.headerColor : el.textColor,
                        }}
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="border px-2 py-1 align-middle"
                            style={{
                              borderColor: el.borderColor,
                              fontWeight: isHeader ? 600 : 400,
                            }}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {el.type === 'chessboard' && (
              <div className="flex h-full w-full flex-col items-center justify-between">
                <div className="w-full flex-1 flex items-center justify-center">
                  <div className="w-full max-h-full aspect-square">
                    <ChessboardView
                      fen={el.fen}
                      orientation={el.orientation}
                      boardTheme={el.boardTheme}
                      pieceSet={el.pieceSet}
                      showCoordinates={el.showCoordinates}
                      arrows={el.arrows}
                      annotations={el.annotations}
                    />
                  </div>
                </div>
                {el.caption && (
                  <div className="mt-1 w-full truncate text-center font-serif text-[11px] italic text-[#3C443E]">
                    {el.caption}
                  </div>
                )}
              </div>
            )}
            {el.type === 'piece' && (
              <div className="flex h-full w-full items-center justify-center">
                <ChessPieceSvg
                  piece={el.piece}
                  pieceSet={el.pieceSet}
                  className="h-full w-full"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const printPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <div className="hidden print-only-container">
            {selectedIndices.map((idx) => {
              const p = book.pages[idx];
              return p ? renderPrintPage(p, idx) : null;
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="no-print chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
        <div className="chessium-modal-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl">
          {/* Pinned Header */}
          <div className="flex shrink-0 items-center justify-between border-b studio-border studio-surface px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
                <Printer className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-lg font-semibold">
                {isAr ? 'الطباعة وتبادل المستندات' : 'Print, Export & Document Exchange'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 studio-text-muted hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="flex shrink-0 gap-1 border-b studio-border studio-surface-muted px-6 py-2 text-xs">
            <button
              type="button"
              onClick={() => setTab('print')}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                tab === 'print' ? 'bg-[#1C221E] text-[#FAF7F0]' : 'studio-text-muted'
              }`}
            >
              {isAr ? 'طباعة / PDF' : 'Print / PDF'}
            </button>
            <button
              type="button"
              onClick={() => setTab('exchange')}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                tab === 'exchange' ? 'bg-[#1C221E] text-[#FAF7F0]' : 'studio-text-muted'
              }`}
            >
              {isAr ? 'Word و مستندات Google' : 'Word & Google Docs'}
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold uppercase tracking-wider studio-text-muted">
                {isAr ? 'اسم الملف' : 'Export / Print Filename'}
              </span>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-xs"
              />
            </label>

            {tab === 'print' ? (
              <>
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider studio-text-muted">
                    {isAr ? 'نطاق الصفحات' : 'Page Range'}
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="radio"
                      checked={scope === 'all'}
                      onChange={() => setScope('all')}
                    />
                    <span>
                      {isAr ? 'الكتاب كاملًا' : 'Entire Book'} ({book.pages.length}{' '}
                      {isAr ? 'صفحات' : 'pages'})
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="radio"
                      checked={scope === 'current'}
                      onChange={() => setScope('current')}
                    />
                    <span>
                      {isAr ? 'الصفحة الحالية فقط' : 'Current Page Only'} (#
                      {currentPageIndex + 1})
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="radio"
                      checked={scope === 'range'}
                      onChange={() => setScope('range')}
                    />
                    <span>{isAr ? 'نطاق مخصص:' : 'Custom Range:'}</span>
                    <input
                      type="text"
                      value={rangeText}
                      onChange={(e) => {
                        setScope('range');
                        setRangeText(e.target.value);
                      }}
                      placeholder="1-3, 5"
                      className="w-32 rounded border studio-border bg-transparent px-2 py-1 text-xs"
                    />
                  </label>
                </div>

                <div className="space-y-2 border-t studio-border pt-4">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={includeHeaders}
                      onChange={(e) => setIncludeHeaders(e.target.checked)}
                    />
                    <span>{isAr ? 'تضمين الرأس في الطباعة' : 'Include Page Headers'}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={includePageNumbers}
                      onChange={(e) => setIncludePageNumbers(e.target.checked)}
                    />
                    <span>{isAr ? 'تضمين أرقام الصفحات' : 'Include Page Numbers'}</span>
                  </label>
                </div>

                <div className="rounded-xl studio-surface-muted border studio-border p-3 text-[11px] studio-text-muted">
                  {isAr
                    ? `سيتم تجهيز ${selectedIndices.length} صفحة كاملة بمقاس الطباعة القياسي. ستغلق هذه النافذة تلقائياً بعد انتهاء الطباعة.`
                    : `Ready to print ${selectedIndices.length} page(s) with preserved layout, diagrams, and page breaks. This dialog will close automatically after printing.`}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border studio-border px-4 py-2 text-xs font-medium"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-5 py-2 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>{isAr ? 'طباعة / حفظ كـ PDF' : 'Print / Save as PDF'}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-5 text-xs">
                {/* Independent Copy Export */}
                <div className="rounded-xl border studio-border studio-surface-muted p-4 space-y-3">
                  <div className="font-semibold flex items-center gap-2">
                    <Download className="h-4 w-4 text-[#C59B43]" />
                    <span>
                      {isAr
                        ? 'تصدير نسخة مستقلة (Word / مستندات Google)'
                        : 'Export Independent Copy (Word / Google Docs)'}
                    </span>
                  </div>
                  <p className="text-[11px] studio-text-muted">
                    {isAr
                      ? 'ينشئ نسخة مستقلة تماماً عن كتابك في CHESSIUM بدون مزامنة تلقائية.'
                      : 'Creates a separate, independent copy. Edits made externally will never overwrite your CHESSIUM book.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportWord}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C221E] px-3.5 py-2 font-medium text-[#FAF7F0] hover:bg-[#2B352F]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#D4AF61]" />
                      <span>{isAr ? 'تصدير Word (.doc)' : 'Export Word (.doc)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportGoogleDocs}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-3.5 py-2 font-medium text-white hover:opacity-95"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      <span>{isAr ? 'تصدير لمستندات Google' : 'Export for Google Docs'}</span>
                    </button>
                  </div>
                  {exchangeNotice && (
                    <p className="text-[11px] text-[#355E4B] font-medium">
                      {exchangeNotice}
                    </p>
                  )}
                </div>

                {/* Google Docs Import with Preview & Limits */}
                {onImportPages && (
                  <div className="rounded-xl border studio-border studio-surface-muted p-4 space-y-3">
                    <div className="font-semibold flex items-center gap-2">
                      <Upload className="h-4 w-4 text-[#355E4B]" />
                      <span>
                        {isAr ? 'استيراد من مستندات Google' : 'Import from Google Docs'}
                      </span>
                    </div>
                    <p className="text-[11px] studio-text-muted">
                      {isAr
                        ? 'في مستندات Google اختر: ملف ← تنزيل ← صفحة ويب (.html) أو نص عادي (.txt)، ثم ارفعه هنا للمعاينة قبل الاستيراد (الحد: 5 MB، حتى 40 صفحة).'
                        : 'In Google Docs choose File → Download → Web Page (.html) or Plain Text (.txt), then select it below to preview before importing (limits: 5 MB, 40 pages).'}
                    </p>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".html,.htm,.txt,.md"
                      onChange={handleGoogleDocsFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-3.5 py-2 font-medium hover:border-[#C59B43]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#C59B43]" />
                      <span>
                        {isAr ? 'اختيار ملف مستندات Google' : 'Choose Google Docs Export'}
                      </span>
                    </button>

                    {importError && (
                      <p className="text-[11px] text-red-600">{importError}</p>
                    )}

                    {importPreview && (
                      <div className="rounded-lg border studio-border studio-surface p-3 space-y-2">
                        <div className="font-semibold text-[11px]">
                          {isAr ? 'معاينة قبل الاستيراد:' : 'Pre-Import Preview:'}
                        </div>
                        <div className="text-[11px] studio-text-muted">
                          {importPreview.pages.length} pages · {importPreview.headingCount}{' '}
                          headings · {importPreview.paragraphCount} paragraphs ·{' '}
                          {importPreview.tableCount} tables · {importPreview.imageCount} images
                        </div>
                        {importPreview.warnings.map((w, i) => (
                          <p key={i} className="text-[11px] text-amber-700">
                            {w}
                          </p>
                        ))}
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setImportPreview(null)}
                            className="rounded-md border studio-border px-2.5 py-1 text-[11px]"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onImportPages(importPreview.pages);
                              setImportPreview(null);
                              onClose();
                            }}
                            className="rounded-md bg-[#355E4B] px-3 py-1 text-[11px] font-semibold text-white"
                          >
                            {isAr ? 'تأكيد وإضافة الصفحات' : 'Confirm & Import Pages'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {printPortal}
    </>
  );
}
