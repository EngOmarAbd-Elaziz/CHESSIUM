'use client';

import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Italic,
  Lock,
  Trash2,
  Underline,
  Unlock,
  Upload,
} from 'lucide-react';
import { BOARD_THEMES, PIECE_UNICODE } from '@/lib/chessThemes';
import { UI_STRINGS } from '@/lib/i18n';
import {
  A4_DIMENSIONS,
  BoardThemeId,
  ChessboardElement,
  Locale,
  Page,
  PageElement,
  PageOrientation,
  PieceSetId,
} from '@/types/studio';

interface InspectorPanelProps {
  locale: Locale;
  page: Page;
  selectedElement: PageElement | null;
  onUpdateElement: (id: string, patch: Partial<PageElement>, commitHistory?: boolean) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onLayerAction: (id: string, action: 'forward' | 'backward' | 'front' | 'back') => void;
  onAlignOnPage: (id: string, align: 'left' | 'center' | 'right') => void;
  onUpdatePage: (patch: Partial<Page>) => void;
  onEditChessboard?: (el: ChessboardElement) => void;
}

const PAPER_PRESETS = [
  { label: 'Ivory', color: '#FFFDF8' },
  { label: 'Warm Cream', color: '#FAF3E3' },
  { label: 'Pure White', color: '#FFFFFF' },
  { label: 'Sage Mist', color: '#F2F5F2' },
];

export function InspectorPanel({
  locale,
  page,
  selectedElement,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onLayerAction,
  onAlignOnPage,
  onUpdatePage,
  onEditChessboard,
}: InspectorPanelProps) {
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';
  const [tab, setTab] = useState<'element' | 'page'>('element');
  const replaceImgRef = useRef<HTMLInputElement | null>(null);

  const activeTab = selectedElement ? tab : 'page';

  const handleReplaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedElement || selectedElement.type !== 'image') return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateElement(selectedElement.id, { src: reader.result, alt: file.name }, true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sectionTitle =
    'mb-2 text-[11px] font-semibold uppercase tracking-wider studio-text-muted';
  const inputClass =
    'w-full rounded-md border studio-border bg-transparent px-2 py-1 text-xs focus:border-[#355E4B] focus:outline-none';
  const btnIconClass =
    'flex items-center justify-center rounded-md border studio-border studio-surface py-1.5 hover:border-[#C59B43]';

  return (
    <aside className="flex w-72 shrink-0 flex-col border-s studio-border studio-surface-muted">
      {/* Tabs */}
      <div className="flex border-b studio-border p-2 gap-1">
        <button
          type="button"
          onClick={() => setTab('element')}
          className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'element'
              ? 'bg-[#1C221E] text-[#FAF7F0]'
              : 'studio-text-muted hover:opacity-80'
          }`}
        >
          {t.tabElement}
        </button>
        <button
          type="button"
          onClick={() => setTab('page')}
          className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'page'
              ? 'bg-[#1C221E] text-[#FAF7F0]'
              : 'studio-text-muted hover:opacity-80'
          }`}
        >
          {t.tabPage}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'element' && selectedElement ? (
          <>
            {/* Arrange & Lock */}
            <div>
              <div className={sectionTitle}>{t.layerAndLock}</div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  title={t.bringToFront}
                  onClick={() => onLayerAction(selectedElement.id, 'front')}
                  className={btnIconClass}
                >
                  <ChevronsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.bringForward}
                  onClick={() => onLayerAction(selectedElement.id, 'forward')}
                  className={btnIconClass}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.sendBackward}
                  onClick={() => onLayerAction(selectedElement.id, 'backward')}
                  className={btnIconClass}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.sendToBack}
                  onClick={() => onLayerAction(selectedElement.id, 'back')}
                  className={btnIconClass}
                >
                  <ChevronsDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2 grid grid-cols-6 gap-1.5">
                <button
                  type="button"
                  title={t.alignLeft}
                  onClick={() => onAlignOnPage(selectedElement.id, 'left')}
                  className={btnIconClass}
                >
                  <AlignLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.alignCenter}
                  onClick={() => onAlignOnPage(selectedElement.id, 'center')}
                  className={btnIconClass}
                >
                  <AlignCenter className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.alignRight}
                  onClick={() => onAlignOnPage(selectedElement.id, 'right')}
                  className={btnIconClass}
                >
                  <AlignRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={selectedElement.locked ? t.unlock : t.lock}
                  onClick={() =>
                    onUpdateElement(
                      selectedElement.id,
                      { locked: !selectedElement.locked },
                      true
                    )
                  }
                  className={`flex items-center justify-center rounded-md border py-1.5 ${
                    selectedElement.locked
                      ? 'border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]'
                      : 'studio-border studio-surface'
                  }`}
                >
                  {selectedElement.locked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  title={t.duplicateEl}
                  onClick={() => onDuplicateElement(selectedElement.id)}
                  className={btnIconClass}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.deleteEl}
                  onClick={() => onDeleteElement(selectedElement.id)}
                  className="flex items-center justify-center rounded-md border border-red-300 bg-red-500/10 py-1.5 text-red-600 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Position & Size */}
            <div>
              <div className={sectionTitle}>{t.positionAndSize}</div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] studio-text-muted">
                  X
                  <input
                    type="number"
                    value={Math.round(selectedElement.x)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { x: Number(e.target.value) },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-[11px] studio-text-muted">
                  Y
                  <input
                    type="number"
                    value={Math.round(selectedElement.y)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { y: Number(e.target.value) },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-[11px] studio-text-muted">
                  {isAr ? 'العرض' : 'W'}
                  <input
                    type="number"
                    min={20}
                    value={Math.round(selectedElement.width)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { width: Math.max(20, Number(e.target.value)) },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-[11px] studio-text-muted">
                  {isAr ? 'الارتفاع' : 'H'}
                  <input
                    type="number"
                    min={10}
                    value={Math.round(selectedElement.height)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { height: Math.max(10, Number(e.target.value)) },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-[11px] studio-text-muted">
                  {isAr ? 'الدوران (°)' : 'Rot (°)'}
                  <input
                    type="number"
                    value={Math.round(selectedElement.rotation)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { rotation: Number(e.target.value) },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-[11px] studio-text-muted">
                  {isAr ? 'الشفافية' : 'Opacity'}
                  <input
                    type="number"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={selectedElement.opacity}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          opacity: Math.min(
                            1,
                            Math.max(0.1, Number(e.target.value))
                          ),
                        },
                        true
                      )
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            {/* Text Controls */}
            {selectedElement.type === 'text' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>{t.typography}</div>

                <select
                  value={selectedElement.style.fontFamily}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.id,
                      {
                        style: {
                          ...selectedElement.style,
                          fontFamily: e.target.value,
                        },
                      },
                      true
                    )
                  }
                  className={inputClass}
                >
                  <option value='Georgia, "Times New Roman", serif'>
                    {isAr ? 'خط تحريري (Serif)' : 'Editorial Serif'}
                  </option>
                  <option value="var(--font-geist-sans), system-ui, sans-serif">
                    {isAr ? 'خط حديث (Sans)' : 'Modern Sans'}
                  </option>
                  <option value="var(--font-arabic), sans-serif">
                    {isAr ? 'خط عربي واضح (Noto)' : 'Arabic Editorial (Noto)'}
                  </option>
                  <option value="var(--font-geist-mono), monospace">
                    {isAr ? 'خط التدوين (Mono)' : 'Monospace (Notation)'}
                  </option>
                </select>

                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'الحجم' : 'Size'}
                    <input
                      type="number"
                      min={8}
                      max={96}
                      value={selectedElement.style.fontSize}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              fontSize: Number(e.target.value) || 14,
                            },
                          },
                          true
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'تباعد الأسطر' : 'Line H.'}
                    <input
                      type="number"
                      min={1}
                      max={3}
                      step={0.1}
                      value={selectedElement.style.lineHeight}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              lineHeight: Number(e.target.value) || 1.5,
                            },
                          },
                          true
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'الحشو' : 'Padding'}
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={selectedElement.style.padding}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              padding: Number(e.target.value) || 0,
                            },
                          },
                          true
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                {/* Bold / Italic / Underline + Align */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          style: {
                            ...selectedElement.style,
                            fontWeight:
                              selectedElement.style.fontWeight === 'bold'
                                ? 'normal'
                                : 'bold',
                          },
                        },
                        true
                      )
                    }
                    className={`rounded border p-1.5 ${
                      selectedElement.style.fontWeight === 'bold'
                        ? 'border-[#355E4B] bg-[#355E4B] text-white'
                        : 'studio-border studio-surface'
                    }`}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          style: {
                            ...selectedElement.style,
                            fontStyle:
                              selectedElement.style.fontStyle === 'italic'
                                ? 'normal'
                                : 'italic',
                          },
                        },
                        true
                      )
                    }
                    className={`rounded border p-1.5 ${
                      selectedElement.style.fontStyle === 'italic'
                        ? 'border-[#355E4B] bg-[#355E4B] text-white'
                        : 'studio-border studio-surface'
                    }`}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          style: {
                            ...selectedElement.style,
                            textDecoration:
                              selectedElement.style.textDecoration === 'underline'
                                ? 'none'
                                : 'underline',
                          },
                        },
                        true
                      )
                    }
                    className={`rounded border p-1.5 ${
                      selectedElement.style.textDecoration === 'underline'
                        ? 'border-[#355E4B] bg-[#355E4B] text-white'
                        : 'studio-border studio-surface'
                    }`}
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>

                  <div className="mx-0.5 h-4 w-px bg-[#DFD8C8]" />

                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                      ['justify', AlignJustify],
                    ] as const
                  ).map(([alignVal, Icon]) => (
                    <button
                      key={alignVal}
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              textAlign: alignVal,
                            },
                          },
                          true
                        )
                      }
                      className={`rounded border p-1.5 ${
                        selectedElement.style.textAlign === alignVal
                          ? 'border-[#355E4B] bg-[#355E4B] text-white'
                          : 'studio-border studio-surface'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'لون النص' : 'Text Color'}
                    <input
                      type="color"
                      value={selectedElement.style.color}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              color: e.target.value,
                            },
                          },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'الاتجاه' : 'Direction'}
                    <select
                      value={selectedElement.style.direction ?? 'auto'}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              direction: e.target.value as 'auto' | 'ltr' | 'rtl',
                            },
                          },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    >
                      <option value="auto">{isAr ? 'تلقائي' : 'Auto'}</option>
                      <option value="ltr">{isAr ? 'يسار-يمين (LTR)' : 'LTR (English)'}</option>
                      <option value="rtl">{isAr ? 'يمين-يسار (RTL)' : 'RTL (Arabic)'}</option>
                    </select>
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'خلفية النص' : 'Box Fill'}
                    <div className="mt-1 flex items-center gap-1">
                      <input
                        type="color"
                        value={
                          selectedElement.style.backgroundColor === 'transparent'
                            ? '#FFFDF8'
                            : selectedElement.style.backgroundColor
                        }
                        onChange={(e) =>
                          onUpdateElement(
                            selectedElement.id,
                            {
                              style: {
                                ...selectedElement.style,
                                backgroundColor: e.target.value,
                              },
                            },
                            true
                          )
                        }
                        className="h-7 flex-1 cursor-pointer rounded border studio-border"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateElement(
                            selectedElement.id,
                            {
                              style: {
                                ...selectedElement.style,
                                backgroundColor: 'transparent',
                              },
                            },
                            true
                          )
                        }
                        className="rounded border studio-border px-1.5 py-1 text-[10px]"
                      >
                        {isAr ? 'شفاف' : 'None'}
                      </button>
                    </div>
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'سمك الإطار' : 'Border W.'}
                    <input
                      type="number"
                      min={0}
                      max={8}
                      value={selectedElement.style.borderWidth ?? 0}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            style: {
                              ...selectedElement.style,
                              borderWidth: Number(e.target.value) || 0,
                              borderColor:
                                selectedElement.style.borderColor ?? '#C59B43',
                            },
                          },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Image Controls */}
            {selectedElement.type === 'image' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>{t.appearance}</div>
                <button
                  type="button"
                  onClick={() => replaceImgRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border studio-border studio-surface py-2 text-xs font-medium hover:border-[#C59B43]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t.replaceImage}</span>
                </button>
                <input
                  ref={replaceImgRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReplaceImage}
                  className="hidden"
                />

                <label className="block text-[11px] studio-text-muted">
                  {isAr ? 'النص البديل' : 'Alt Caption'}
                  <input
                    type="text"
                    value={selectedElement.alt}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, { alt: e.target.value }, true)
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="block text-[11px] studio-text-muted">
                  {t.imageFit}
                  <select
                    value={selectedElement.objectFit}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          objectFit: e.target.value as 'cover' | 'contain' | 'fill',
                        },
                        true
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="cover">{isAr ? 'تغطية (قص)' : 'Cover (Crop)'}</option>
                    <option value="contain">{isAr ? 'احتواء' : 'Contain'}</option>
                    <option value="fill">{isAr ? 'تمديد' : 'Stretch'}</option>
                  </select>
                </label>

                <label className="block text-[11px] studio-text-muted">
                  {isAr ? 'تكبير القص' : 'Crop Zoom'} ({selectedElement.crop.scale.toFixed(1)}x)
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.1}
                    value={selectedElement.crop.scale}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        {
                          crop: {
                            ...selectedElement.crop,
                            scale: Number(e.target.value),
                          },
                        },
                        true
                      )
                    }
                    className="mt-1 w-full"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'موضع X %' : 'Pan X %'}
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={selectedElement.crop.x}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { crop: { ...selectedElement.crop, x: Number(e.target.value) } },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'موضع Y %' : 'Pan Y %'}
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={selectedElement.crop.y}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { crop: { ...selectedElement.crop, y: Number(e.target.value) } },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'استدارة الحواف' : 'Radius (px)'}
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={selectedElement.borderRadius}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { borderRadius: Number(e.target.value) || 0 },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'سمك الإطار' : 'Border W.'}
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={selectedElement.borderWidth ?? 0}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          {
                            borderWidth: Number(e.target.value) || 0,
                            borderColor: selectedElement.borderColor ?? '#C59B43',
                          },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Shape Controls */}
            {selectedElement.type === 'shape' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>{t.appearance}</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'التعبئة' : 'Fill'}
                    <input
                      type="color"
                      value={selectedElement.fill}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { fill: e.target.value },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'الحدود' : 'Stroke'}
                    <input
                      type="color"
                      value={selectedElement.stroke}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { stroke: e.target.value },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'سمك الحد' : 'Stroke W.'}
                    <input
                      type="number"
                      min={0}
                      max={16}
                      value={selectedElement.strokeWidth}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { strokeWidth: Number(e.target.value) || 0 },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'الاستدارة' : 'Radius'}
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={selectedElement.borderRadius}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { borderRadius: Number(e.target.value) || 0 },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Table Controls */}
            {selectedElement.type === 'table' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>{t.tableSettings}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const newRow = Array.from(
                        { length: selectedElement.cols },
                        () => ''
                      );
                      onUpdateElement(
                        selectedElement.id,
                        {
                          rows: selectedElement.rows + 1,
                          cells: [...selectedElement.cells, newRow],
                        },
                        true
                      );
                    }}
                    className="rounded-md border studio-border studio-surface py-1 text-xs font-medium hover:border-[#C59B43]"
                  >
                    {t.addRow}
                  </button>
                  <button
                    type="button"
                    disabled={selectedElement.rows <= 1}
                    onClick={() => {
                      onUpdateElement(
                        selectedElement.id,
                        {
                          rows: selectedElement.rows - 1,
                          cells: selectedElement.cells.slice(0, -1),
                        },
                        true
                      );
                    }}
                    className="rounded-md border studio-border studio-surface py-1 text-xs font-medium hover:border-[#C59B43] disabled:opacity-40"
                  >
                    {t.removeRow}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateElement(
                        selectedElement.id,
                        {
                          cols: selectedElement.cols + 1,
                          cells: selectedElement.cells.map((r) => [...r, '']),
                        },
                        true
                      );
                    }}
                    className="rounded-md border studio-border studio-surface py-1 text-xs font-medium hover:border-[#C59B43]"
                  >
                    {t.addCol}
                  </button>
                  <button
                    type="button"
                    disabled={selectedElement.cols <= 1}
                    onClick={() => {
                      onUpdateElement(
                        selectedElement.id,
                        {
                          cols: selectedElement.cols - 1,
                          cells: selectedElement.cells.map((r) =>
                            r.slice(0, -1)
                          ),
                        },
                        true
                      );
                    }}
                    className="rounded-md border studio-border studio-surface py-1 text-xs font-medium hover:border-[#C59B43] disabled:opacity-40"
                  >
                    {t.removeCol}
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={selectedElement.hasHeaderRow}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { hasHeaderRow: e.target.checked },
                        true
                      )
                    }
                  />
                  <span>{isAr ? 'صف الترويسة' : 'Header Row'}</span>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'حجم الخط' : 'Font Size'}
                    <input
                      type="number"
                      min={9}
                      max={24}
                      value={selectedElement.fontSize}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { fontSize: Number(e.target.value) || 12 },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'خلفية الترويسة' : 'Header Bg'}
                    <input
                      type="color"
                      value={selectedElement.headerBg}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { headerBg: e.target.value },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'لون الحدود' : 'Border'}
                    <input
                      type="color"
                      value={selectedElement.borderColor}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { borderColor: e.target.value },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'لون النص' : 'Text'}
                    <input
                      type="color"
                      value={selectedElement.textColor}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { textColor: e.target.value },
                          true
                        )
                      }
                      className="mt-1 h-7 w-full cursor-pointer rounded border studio-border"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Chessboard Controls */}
            {selectedElement.type === 'chessboard' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>{t.chessboardSettings}</div>

                <button
                  type="button"
                  onClick={() => onEditChessboard?.(selectedElement)}
                  className="w-full rounded-lg bg-[#1C221E] py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#2E3832]"
                >
                  {t.editBoardModalTitle}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] studio-text-muted">
                    {isAr ? 'منظور الرقعة' : 'Orientation'}
                    <select
                      value={selectedElement.orientation}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { orientation: e.target.value as 'white' | 'black' },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    >
                      <option value="white">{isAr ? 'الأبيض' : 'White'}</option>
                      <option value="black">{isAr ? 'الأسود' : 'Black'}</option>
                    </select>
                  </label>
                  <label className="text-[11px] studio-text-muted">
                    {t.boardThemeLabel}
                    <select
                      value={selectedElement.boardTheme}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          { boardTheme: e.target.value as BoardThemeId },
                          true
                        )
                      }
                      className={`mt-1 ${inputClass}`}
                    >
                      {Object.entries(BOARD_THEMES).map(([id, themeObj]) => (
                        <option key={id} value={id}>
                          {themeObj.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block text-[11px] studio-text-muted">
                  {t.pieceSetLabel}
                  <select
                    value={selectedElement.pieceSet}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { pieceSet: e.target.value as PieceSetId },
                        true
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="classic">{isAr ? 'كلاسيكي (Serif)' : 'Classic Serif'}</option>
                    <option value="modern">{isAr ? 'حديث (Modern)' : 'Modern Minimal'}</option>
                  </select>
                </label>

                <label className="block text-[11px] studio-text-muted">
                  {isAr ? 'تسمية الشكل التوضيحي' : 'Diagram Caption'}
                  <input
                    type="text"
                    value={selectedElement.caption ?? ''}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { caption: e.target.value || undefined },
                        true
                      )
                    }
                    placeholder={isAr ? 'شكل ١...' : 'Diagram 1...'}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={selectedElement.showCoordinates}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { showCoordinates: e.target.checked },
                        true
                      )
                    }
                  />
                  <span>{t.showCoords}</span>
                </label>
              </div>
            )}

            {/* Standalone Chess Piece Controls */}
            {selectedElement.type === 'piece' && (
              <div className="space-y-3 border-t studio-border pt-4">
                <div className={sectionTitle}>
                  {isAr ? 'خصائص قطعة الشطرنج' : 'Chess Piece'}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {Object.keys(PIECE_UNICODE).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          selectedElement.id,
                          { piece: code },
                          true
                        )
                      }
                      className={`flex h-8 items-center justify-center rounded border text-lg ${
                        selectedElement.piece === code
                          ? 'border-[#355E4B] bg-[#355E4B]/15 ring-1 ring-[#355E4B]'
                          : 'studio-border studio-surface'
                      }`}
                    >
                      {PIECE_UNICODE[code]}
                    </button>
                  ))}
                </div>
                <label className="block text-[11px] studio-text-muted">
                  {t.pieceSetLabel}
                  <select
                    value={selectedElement.pieceSet}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { pieceSet: e.target.value as PieceSetId },
                        true
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="classic">{isAr ? 'كلاسيكي (Serif)' : 'Classic Serif'}</option>
                    <option value="modern">{isAr ? 'حديث (Modern)' : 'Modern Minimal'}</option>
                  </select>
                </label>
              </div>
            )}
          </>
        ) : activeTab === 'element' ? (
          <p className="text-xs leading-relaxed studio-text-muted">
            {t.noSelection}
          </p>
        ) : null}

        {/* Page Settings Tab */}
        {activeTab === 'page' && (
          <div className="space-y-4">
            <div className={sectionTitle}>{t.pageSettingsTitle}</div>

            <label className="block text-[11px] studio-text-muted">
              {t.pageTitleLabel}
              <input
                type="text"
                value={page.title}
                onChange={(e) => onUpdatePage({ title: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>

            <label className="block text-[11px] studio-text-muted">
              {t.pageOrientationLabel}
              <select
                value={page.orientation}
                onChange={(e) =>
                  onUpdatePage({
                    orientation: e.target.value as PageOrientation,
                  })
                }
                className={`mt-1 ${inputClass}`}
              >
                <option value="portrait">{t.portrait}</option>
                <option value="landscape">{t.landscape}</option>
              </select>
              <span className="mt-1 block text-[10px] studio-text-muted">
                {A4_DIMENSIONS[page.orientation].widthMm} ×{' '}
                {A4_DIMENSIONS[page.orientation].heightMm} mm
              </span>
            </label>

            <div>
              <div className="mb-1.5 text-[11px] studio-text-muted">
                {t.pageBgLabel}
              </div>
              <div className="flex items-center gap-2">
                {PAPER_PRESETS.map((preset) => (
                  <button
                    key={preset.color}
                    type="button"
                    title={preset.label}
                    onClick={() =>
                      onUpdatePage({ backgroundColor: preset.color })
                    }
                    className={`h-7 w-7 rounded-full border ${
                      page.backgroundColor === preset.color
                        ? 'border-[#355E4B] ring-2 ring-[#355E4B]/30'
                        : 'border-[#CFC7B6]'
                    }`}
                    style={{ backgroundColor: preset.color }}
                  />
                ))}
                <input
                  type="color"
                  value={page.backgroundColor}
                  onChange={(e) =>
                    onUpdatePage({ backgroundColor: e.target.value })
                  }
                  className="h-7 w-8 cursor-pointer rounded border border-[#CFC7B6]"
                />
              </div>
            </div>

            <label className="block text-[11px] studio-text-muted">
              {t.pageMarginsLabel}
              <input
                type="number"
                min={6}
                max={40}
                value={page.marginMm}
                onChange={(e) =>
                  onUpdatePage({ marginMm: Number(e.target.value) || 16 })
                }
                className={`mt-1 ${inputClass}`}
              />
            </label>

            <div className="space-y-2.5 border-t studio-border pt-4">
              <div className={sectionTitle}>{t.headerFooterTitle}</div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={page.showHeader}
                  onChange={(e) =>
                    onUpdatePage({ showHeader: e.target.checked })
                  }
                />
                <span>{t.showHeader}</span>
              </label>

              {page.showHeader && (
                <input
                  type="text"
                  value={page.headerText}
                  onChange={(e) => onUpdatePage({ headerText: e.target.value })}
                  placeholder={t.headerText}
                  className={inputClass}
                />
              )}

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={page.showFooter}
                  onChange={(e) =>
                    onUpdatePage({ showFooter: e.target.checked })
                  }
                />
                <span>{t.showFooter}</span>
              </label>

              {page.showFooter && (
                <input
                  type="text"
                  value={page.footerText}
                  onChange={(e) => onUpdatePage({ footerText: e.target.value })}
                  placeholder={t.footerText}
                  className={inputClass}
                />
              )}

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={page.showPageNumber}
                  onChange={(e) =>
                    onUpdatePage({ showPageNumber: e.target.checked })
                  }
                />
                <span>{t.showPageNumber}</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
