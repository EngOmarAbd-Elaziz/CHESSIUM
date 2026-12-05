'use client';

import React, { useState } from 'react';
import { Check, Palette, Plus, Trash2, X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { BUILTIN_THEME_PRESETS } from '@/lib/themes';
import { Locale, StudioThemeColors, StudioThemePreset } from '@/types/studio';

interface ThemeEditorModalProps {
  locale: Locale;
  activeThemeId: string;
  customThemes: StudioThemePreset[];
  onSelectTheme: (preset: StudioThemePreset) => void;
  onSaveCustomTheme: (preset: StudioThemePreset) => void;
  onDeleteCustomTheme: (themeId: string) => void;
  onClose: () => void;
}

const COLOR_FIELDS: { key: keyof StudioThemeColors; labelEn: string; labelAr: string }[] = [
  { key: 'paper', labelEn: 'Workspace Background', labelAr: 'خلفية مساحة العمل' },
  { key: 'surface', labelEn: 'Card & Panel Surface', labelAr: 'سطح البطاقات واللوحات' },
  { key: 'surfaceMuted', labelEn: 'Secondary Surface', labelAr: 'السطح الثانوي' },
  { key: 'text', labelEn: 'Primary Text', labelAr: 'النص الأساسي' },
  { key: 'textMuted', labelEn: 'Muted Text', labelAr: 'النص الفرعي' },
  { key: 'border', labelEn: 'Borders & Dividers', labelAr: 'الحدود والفواصل' },
  { key: 'accent', labelEn: 'Gold / Accent', labelAr: 'اللون المميز / الذهبي' },
  { key: 'secondary', labelEn: 'Editorial Green', labelAr: 'الأخضر التحريري' },
  { key: 'canvasDesk', labelEn: 'Editor Desk Backdrop', labelAr: 'خلفية طاولة المحرر' },
];

function createThemeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `theme_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `theme_${Date.now().toString(36)}`;
}

export function ThemeEditorModal({
  locale,
  activeThemeId,
  customThemes,
  onSelectTheme,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  onClose,
}: ThemeEditorModalProps) {
  useOverlayLock('theme-editor-modal', true, onClose);
  const isAr = locale === 'ar';
  const allPresets = [...BUILTIN_THEME_PRESETS, ...customThemes];
  const current =
    allPresets.find((p) => p.id === activeThemeId) ?? BUILTIN_THEME_PRESETS[0];

  const [draftName, setDraftName] = useState(
    current.isCustom ? current.name : `${current.name} Custom`
  );
  const [draftIsDark, setDraftIsDark] = useState(current.isDark);
  const [draftColors, setDraftColors] = useState<StudioThemeColors>(
    current.colors
  );

  const handleLoadPresetToDraft = (preset: StudioThemePreset) => {
    onSelectTheme(preset);
    setDraftName(preset.isCustom ? preset.name : `${preset.name} Custom`);
    setDraftIsDark(preset.isDark);
    setDraftColors(preset.colors);
  };

  const handleSaveAsNew = () => {
    const newPreset: StudioThemePreset = {
      id: createThemeId(),
      name: draftName.trim() || (isAr ? 'مظهر مخصص' : 'Custom Theme'),
      isDark: draftIsDark,
      isCustom: true,
      colors: { ...draftColors },
    };
    onSaveCustomTheme(newPreset);
    onSelectTheme(newPreset);
  };

  const handleUpdateCurrentCustom = () => {
    if (!current.isCustom) {
      handleSaveAsNew();
      return;
    }
    const updated: StudioThemePreset = {
      ...current,
      name: draftName.trim() || current.name,
      isDark: draftIsDark,
      colors: { ...draftColors },
    };
    onSaveCustomTheme(updated);
    onSelectTheme(updated);
  };

  return (
    <div className="chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="chessium-modal-panel max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border studio-surface shadow-2xl">
        <div className="flex items-center justify-between border-b studio-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold">
                {isAr ? 'محرر المظهر والألوان' : 'Studio Theme & Preset Editor'}
              </h2>
              <p className="text-[11px] studio-text-muted">
                {isAr
                  ? 'اختر مظهرًا جاهزًا أو خصص الألوان واحفظها كقالب خاص.'
                  : 'Choose a curated preset or customize every surface color and save your own.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 studio-text-muted hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Presets Grid */}
          <div>
            <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider studio-text-muted">
              {isAr ? 'القوالب المتاحة' : 'Saved & Built-in Presets'}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {allPresets.map((preset) => {
                const isActive = preset.id === activeThemeId;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleLoadPresetToDraft(preset)}
                    className={`group relative cursor-pointer rounded-xl border p-3 transition-all ${
                      isActive ? 'ring-2 ring-[#C59B43]' : ''
                    }`}
                    style={{
                      backgroundColor: preset.colors.surface,
                      borderColor: preset.colors.border,
                      color: preset.colors.text,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold truncate">
                        {preset.name}
                      </span>
                      {isActive && <Check className="h-3.5 w-3.5 text-[#C59B43]" />}
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      {[
                        preset.colors.paper,
                        preset.colors.surfaceMuted,
                        preset.colors.accent,
                        preset.colors.secondary,
                        preset.colors.text,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      {preset.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomTheme(preset.id);
                          }}
                          className="ms-auto rounded p-1 text-red-500 opacity-70 hover:opacity-100"
                          title="Delete preset"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customizer Controls */}
          <div className="rounded-xl border studio-border studio-surface-muted p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-medium studio-text-muted">
                  {isAr ? 'اسم القالب' : 'Preset Name'}
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="mt-1 w-full rounded-lg border studio-border bg-transparent px-3 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 pt-4 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={draftIsDark}
                  onChange={(e) => setDraftIsDark(e.target.checked)}
                />
                <span>{isAr ? 'وضع داكن' : 'Dark Mode Base'}</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {COLOR_FIELDS.map((field) => (
                <label
                  key={field.key}
                  className="flex items-center justify-between gap-2 rounded-lg border studio-border studio-surface px-3 py-2 text-xs"
                >
                  <span className="truncate">
                    {isAr ? field.labelAr : field.labelEn}
                  </span>
                  <input
                    type="color"
                    value={draftColors[field.key]}
                    onChange={(e) => {
                      const nextColors = {
                        ...draftColors,
                        [field.key]: e.target.value,
                      };
                      setDraftColors(nextColors);
                      onSelectTheme({
                        id: current.id,
                        name: draftName,
                        isDark: draftIsDark,
                        isCustom: true,
                        colors: nextColors,
                      });
                    }}
                    className="h-6 w-8 shrink-0 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              {current.isCustom && (
                <button
                  type="button"
                  onClick={handleUpdateCurrentCustom}
                  className="rounded-lg border studio-border px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
                >
                  {isAr ? 'تحديث القالب الحالي' : 'Update Current Preset'}
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveAsNew}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'حفظ كقالب جديد' : 'Save as New Preset'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
