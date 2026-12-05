'use client';

import React, { useMemo, useState } from 'react';
import { BookPlus, Eye, FilePlus2, LayoutTemplate, SlidersHorizontal, X } from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { ALL_PAGE_TEMPLATES, buildTemplatePage } from '@/lib/templatesCatalog';
import {
  A4_DIMENSIONS,
  Book,
  BookTemplateId,
  Locale,
  Page,
  PageOrientation,
} from '@/types/studio';

export interface TemplateCustomization {
  title?: string;
  headerText?: string;
  orientation?: PageOrientation;
  primaryText?: string;
  fen?: string;
}

interface TemplatesGalleryProps {
  locale: Locale;
  books: Book[];
  embedded?: boolean;
  onInsertTemplateIntoBook: (
    bookId: string,
    templateId: BookTemplateId,
    customization?: TemplateCustomization
  ) => void;
  onCreateBookFromTemplate: (
    templateId: BookTemplateId,
    customization?: TemplateCustomization
  ) => void;
}

function MiniTemplatePreview({ page }: { page: Page }) {
  const dims = A4_DIMENSIONS[page.orientation];
  const scale = 148 / dims.width;
  const height = Math.round(dims.height * scale);

  return (
    <div
      className="relative mx-auto overflow-hidden rounded-lg border border-[#DFD8C8] shadow-2xs"
      style={{
        width: 148,
        height,
        backgroundColor: page.backgroundColor,
      }}
    >
      {page.elements.map((el) => (
        <div
          key={el.id}
          className="absolute overflow-hidden"
          style={{
            left: el.x * scale,
            top: el.y * scale,
            width: Math.max(2, el.width * scale),
            height: Math.max(2, el.height * scale),
            opacity: el.opacity,
          }}
        >
          {el.type === 'text' && (
            <div
              className="h-full w-full overflow-hidden leading-tight"
              style={{
                fontSize: Math.max(3, el.style.fontSize * scale),
                color: el.style.color,
                backgroundColor: el.style.backgroundColor,
                fontWeight: el.style.fontWeight,
                textAlign: el.style.textAlign,
              }}
            >
              {el.content.slice(0, 60)}
            </div>
          )}
          {el.type === 'chessboard' && (
            <div className="h-full w-full rounded-[1px] border border-[#355E4B]/50 bg-[#E6EFE9]" />
          )}
          {el.type === 'table' && (
            <div className="h-full w-full border border-[#C59B43]/50 bg-[#FAF6EE]" />
          )}
          {el.type === 'shape' && (
            <div
              className="h-full w-full"
              style={{
                backgroundColor: el.fill,
                border: `1px solid ${el.stroke}`,
                borderRadius: el.shapeKind === 'circle' ? '999px' : el.borderRadius * scale,
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export function TemplatesGallery({
  locale,
  books,
  embedded = false,
  onInsertTemplateIntoBook,
  onCreateBookFromTemplate,
}: TemplatesGalleryProps) {
  const isAr = locale === 'ar';
  const [targetBookId, setTargetBookId] = useState(books[0]?.id ?? '');
  const [previewTplId, setPreviewTplId] = useState<BookTemplateId | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customHeader, setCustomHeader] = useState('');
  const [customOrientation, setCustomOrientation] = useState<PageOrientation>('portrait');
  const [customPrimaryText, setCustomPrimaryText] = useState('');
  const [customFen, setCustomFen] = useState('');

  useOverlayLock('template-preview-modal', Boolean(previewTplId), () =>
    setPreviewTplId(null)
  );

  const previewMeta = useMemo(
    () => ALL_PAGE_TEMPLATES.find((t) => t.id === previewTplId) ?? null,
    [previewTplId]
  );

  const previewPage = useMemo(() => {
    if (!previewTplId) return null;
    const base = buildTemplatePage(
      'preview',
      0,
      previewTplId,
      locale,
      customOrientation
    );
    let updatedFirstText = false;
    return {
      ...base,
      title: customTitle || base.title,
      headerText: customHeader || base.headerText,
      elements: base.elements.map((el) => {
        if (el.type === 'text' && !updatedFirstText && customPrimaryText) {
          updatedFirstText = true;
          return { ...el, content: customPrimaryText };
        }
        if (el.type === 'chessboard' && customFen.trim()) {
          return { ...el, fen: customFen.trim() };
        }
        return el;
      }),
    };
  }, [
    previewTplId,
    locale,
    customOrientation,
    customTitle,
    customHeader,
    customPrimaryText,
    customFen,
  ]);

  const openPreview = (tplId: BookTemplateId) => {
    const base = buildTemplatePage('preview', 0, tplId, locale, 'portrait');
    const firstText = base.elements.find((e) => e.type === 'text');
    const firstBoard = base.elements.find((e) => e.type === 'chessboard');
    setPreviewTplId(tplId);
    setCustomTitle(base.title);
    setCustomHeader(base.headerText);
    setCustomOrientation(base.orientation);
    setCustomPrimaryText(firstText && firstText.type === 'text' ? firstText.content : '');
    setCustomFen(firstBoard && firstBoard.type === 'chessboard' ? firstBoard.fen : '');
  };

  const currentCustomization: TemplateCustomization = {
    title: customTitle.trim() || undefined,
    headerText: customHeader.trim() || undefined,
    orientation: customOrientation,
    primaryText: customPrimaryText || undefined,
    fen: customFen.trim() || undefined,
  };

  return (
    <section className={embedded ? 'space-y-6' : 'mx-auto w-full max-w-7xl px-4 sm:px-6 py-8 space-y-6'}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold tracking-tight">
            {isAr ? 'معرض قوالب صفحات الكتب' : 'Book Page Templates'}
          </h2>
          <p className="mt-1 text-sm studio-text-muted">
            {isAr
              ? '14 قالبًا تفاعليًا قابلًا للتخصيص والمعاينة والإدراج المباشر في كتبك.'
              : 'Fourteen interactive, customizable page templates for chess books, exercises, biographies, and notation.'}
          </p>
        </div>

        {books.length > 0 && (
          <label className="text-xs font-medium">
            {isAr ? 'إدراج في كتاب:' : 'Target Book:'}
            <select
              value={targetBookId || books[0]?.id}
              onChange={(e) => setTargetBookId(e.target.value)}
              className="ms-2 rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ALL_PAGE_TEMPLATES.map((tpl) => {
          const samplePage = buildTemplatePage('thumb', 0, tpl.id, locale, 'portrait');
          return (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-2xl border studio-border studio-surface p-4 shadow-2xs transition-all hover:border-[#C59B43] hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
                    <LayoutTemplate className="h-4 w-4" />
                  </div>
                  <span className="rounded-full studio-surface-muted border studio-border px-2.5 py-0.5 text-[10px] font-medium">
                    {isAr ? tpl.categoryAr : tpl.categoryEn}
                  </span>
                </div>

                <div
                  onClick={() => openPreview(tpl.id)}
                  className="cursor-pointer rounded-xl studio-surface-muted border studio-border p-3 flex items-center justify-center transition-transform hover:scale-[1.01]"
                  title={isAr ? 'معاينة وتخصيص القالب' : 'Preview & Customize Template'}
                >
                  <MiniTemplatePreview page={samplePage} />
                </div>

                <h3 className="mt-3.5 font-serif text-base font-semibold">
                  {isAr ? tpl.titleAr : tpl.titleEn}
                </h3>
                <p className="mt-1 text-xs leading-relaxed studio-text-muted">
                  {isAr ? tpl.descAr : tpl.descEn}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t studio-border pt-3">
                <button
                  type="button"
                  onClick={() => openPreview(tpl.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border studio-border px-2.5 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span>{isAr ? 'معاينة' : 'Preview'}</span>
                </button>
                {books.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onInsertTemplateIntoBook(targetBookId || books[0].id, tpl.id)
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#355E4B] px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-95"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إضافة صفحة' : 'Add Page'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onCreateBookFromTemplate(tpl.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border studio-border px-2.5 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <BookPlus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'كتاب' : 'Book'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Template Preview & Customize Modal */}
      {previewMeta && previewPage && (
        <div className="chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#0B1626]/70 p-3 sm:p-4 backdrop-blur-xs">
          <div className="chessium-modal-panel relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl">
            {/* Pinned Header */}
            <div className="flex shrink-0 items-center justify-between border-b studio-border studio-surface px-6 py-4">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 text-[#C59B43]" />
                <div>
                  <h3 className="font-serif text-lg font-semibold">
                    {isAr ? previewMeta.titleAr : previewMeta.titleEn}
                  </h3>
                  <p className="text-xs studio-text-muted">
                    {isAr ? previewMeta.descAr : previewMeta.descEn}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTplId(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 studio-text-muted hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid gap-6 lg:grid-cols-[1fr_320px] items-start">
                {/* Live Scaled Preview */}
                <div className="flex justify-center rounded-2xl studio-canvas-desk p-5 overflow-auto">
                  {(() => {
                    const dims = A4_DIMENSIONS[previewPage.orientation];
                    const scale = previewPage.orientation === 'portrait' ? 0.56 : 0.48;
                    return (
                      <div
                        className="relative overflow-hidden rounded-xs shadow-lg border border-[#DFD8C8]"
                        style={{
                          width: dims.width * scale,
                          height: dims.height * scale,
                          backgroundColor: previewPage.backgroundColor,
                        }}
                      >
                        <div
                          style={{
                            width: dims.width,
                            height: dims.height,
                            transform: `scale(${scale})`,
                            transformOrigin: 'top left',
                          }}
                          className="relative"
                        >
                          {previewPage.elements.map((el) => (
                            <div
                              key={el.id}
                              className="absolute"
                              style={{
                                left: el.x,
                                top: el.y,
                                width: el.width,
                                height: el.height,
                                opacity: el.opacity,
                              }}
                            >
                              {el.type === 'text' && (
                                <div
                                  className="h-full w-full whitespace-pre-wrap"
                                  style={{
                                    fontFamily: el.style.fontFamily,
                                    fontSize: el.style.fontSize,
                                    fontWeight: el.style.fontWeight,
                                    color: el.style.color,
                                    backgroundColor: el.style.backgroundColor,
                                    textAlign: el.style.textAlign,
                                    padding: el.style.padding,
                                    border: el.style.borderWidth
                                      ? `${el.style.borderWidth}px solid ${el.style.borderColor ?? '#D8D0C0'}`
                                      : undefined,
                                    borderRadius: el.style.borderRadius,
                                  }}
                                >
                                  {el.content}
                                </div>
                              )}
                              {el.type === 'chessboard' && (
                                <div className="h-full w-full">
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
                              )}
                              {el.type === 'table' && (
                                <table className="w-full h-full border-collapse text-xs">
                                  <tbody>
                                    {el.cells.map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        {row.map((cell, cIdx) => (
                                          <td
                                            key={cIdx}
                                            className="border p-1.5"
                                            style={{
                                              borderColor: el.borderColor,
                                              backgroundColor:
                                                rIdx === 0 && el.hasHeaderRow
                                                  ? el.headerBg
                                                  : rIdx % 2 === 1
                                                    ? el.altRowBg
                                                    : el.cellBg,
                                              color:
                                                rIdx === 0 && el.hasHeaderRow
                                                  ? el.headerColor
                                                  : el.textColor,
                                            }}
                                          >
                                            {cell}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                              {el.type === 'shape' && (
                                <div
                                  className="h-full w-full"
                                  style={{
                                    backgroundColor: el.fill,
                                    border: `${el.strokeWidth}px solid ${el.stroke}`,
                                    borderRadius:
                                      el.shapeKind === 'circle' ? '999px' : el.borderRadius,
                                  }}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Customization Controls */}
                <div className="space-y-4 rounded-xl border studio-border studio-surface-muted p-4 text-xs">
                  <div className="font-semibold text-sm">
                    {isAr ? 'تخصيص قبل الاستخدام' : 'Customize Before Using'}
                  </div>
                  <label className="block space-y-1">
                    <span className="font-medium studio-text-muted">
                      {isAr ? 'عنوان الصفحة' : 'Page Title'}
                    </span>
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="w-full rounded-lg border px-2.5 py-1.5"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium studio-text-muted">
                      {isAr ? 'ترويسة الصفحة' : 'Page Header'}
                    </span>
                    <input
                      type="text"
                      value={customHeader}
                      onChange={(e) => setCustomHeader(e.target.value)}
                      className="w-full rounded-lg border px-2.5 py-1.5"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium studio-text-muted">
                      {isAr ? 'الاتجاه' : 'Orientation'}
                    </span>
                    <select
                      value={customOrientation}
                      onChange={(e) =>
                        setCustomOrientation(e.target.value as PageOrientation)
                      }
                      className="w-full rounded-lg border px-2.5 py-1.5"
                    >
                      <option value="portrait">{isAr ? 'عمودي' : 'Portrait'}</option>
                      <option value="landscape">{isAr ? 'أفقي' : 'Landscape'}</option>
                    </select>
                  </label>
                  {customPrimaryText && (
                    <label className="block space-y-1">
                      <span className="font-medium studio-text-muted">
                        {isAr ? 'النص الرئيسي' : 'Primary Text'}
                      </span>
                      <textarea
                        rows={3}
                        value={customPrimaryText}
                        onChange={(e) => setCustomPrimaryText(e.target.value)}
                        className="w-full rounded-lg border px-2.5 py-1.5"
                      />
                    </label>
                  )}
                  {customFen && (
                    <label className="block space-y-1">
                      <span className="font-medium studio-text-muted">FEN</span>
                      <input
                        type="text"
                        value={customFen}
                        onChange={(e) => setCustomFen(e.target.value)}
                        className="w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px]"
                      />
                    </label>
                  )}

                  <div className="pt-2 flex flex-col gap-2">
                    {books.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onInsertTemplateIntoBook(
                            targetBookId || books[0].id,
                            previewMeta.id,
                            currentCustomization
                          );
                          setPreviewTplId(null);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#355E4B] px-3 py-2 font-semibold text-white hover:opacity-95"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إدراج في الكتاب المحدد' : 'Insert Page into Book'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onCreateBookFromTemplate(previewMeta.id, currentCustomization);
                        setPreviewTplId(null);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1C221E] px-3 py-2 font-semibold text-[#FAF7F0] hover:bg-[#2B352F]"
                    >
                      <BookPlus className="h-3.5 w-3.5 text-[#D4AF61]" />
                      <span>{isAr ? 'إنشاء كتاب جديد بهذا القالب' : 'Create New Book'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
