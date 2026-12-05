'use client';

import React, { useState } from 'react';
import { BookPlus, Check, X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { UI_STRINGS } from '@/lib/i18n';
import { BOOK_TEMPLATES } from '@/lib/seedData';
import { BookTemplateId, Locale, PageOrientation } from '@/types/studio';

interface CreateBookModalProps {
  locale: Locale;
  initialTemplateId?: BookTemplateId;
  onClose: () => void;
  onCreate: (data: {
    title: string;
    subtitle?: string;
    description: string;
    author: string;
    language: Locale;
    orientation: PageOrientation;
    templateId: BookTemplateId;
  }) => void;
}

export function CreateBookModal({
  locale,
  initialTemplateId = 'blank-a4',
  onClose,
  onCreate,
}: CreateBookModalProps) {
  useOverlayLock('create-book-modal', true, onClose);
  const t = UI_STRINGS[locale];
  const isAr = locale === 'ar';

  const [title, setTitle] = useState(
    isAr ? 'مخطوطة شطرنج جديدة' : 'Untitled Chess Study'
  );
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState(isAr ? 'المؤلف الشخصي' : 'Personal Edition');
  const [description, setDescription] = useState('');
  const [bookLang, setBookLang] = useState<Locale>(locale);
  const [orientation, setOrientation] = useState<PageOrientation>('portrait');
  const [templateId, setTemplateId] = useState<BookTemplateId>(initialTemplateId);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(isAr ? 'يرجى إدخال عنوان الكتاب.' : 'Please enter a book title.');
      return;
    }
    onCreate({
      title: trimmed,
      subtitle: subtitle.trim() || undefined,
      description:
        description.trim() ||
        (bookLang === 'ar'
          ? 'مخطوطة شطرنج شخصية منسقة بمقاس A4.'
          : 'A personal A4 chess study manuscript.'),
      author: author.trim() || 'Chess Book Studio',
      language: bookLang,
      orientation,
      templateId,
    });
  };

  return (
    <div className="chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="chessium-modal-panel max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DFD8C8] studio-surface bg-[#FFFDF8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6E0D4] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
              <BookPlus className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-lg font-semibold text-[#1C221E]">
              {t.createBookModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#646D67] hover:bg-[#F4F1EA] hover:text-[#1C221E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookTitleLabel}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookSubtitleLabel}
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookAuthorLabel}
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookDescLabel}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookLangLabel}
              </label>
              <select
                value={bookLang}
                onChange={(e) => setBookLang(e.target.value as Locale)}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
              >
                <option value="en">English (LTR)</option>
                <option value="ar">العربية (RTL)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3C443E]">
                {t.bookOrientationLabel}
              </label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as PageOrientation)}
                className="w-full rounded-lg border border-[#D8D0C0] bg-white px-3 py-2 text-sm text-[#1C221E] focus:border-[#355E4B] focus:outline-none"
              >
                <option value="portrait">{t.portrait}</option>
                <option value="landscape">{t.landscape}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#3C443E]">
              {t.chooseTemplate}
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {BOOK_TEMPLATES.map((tpl) => {
                const active = tpl.id === templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`flex items-start justify-between rounded-xl border p-3 text-start transition-all ${
                      active
                        ? 'border-[#355E4B] bg-[#355E4B]/10 ring-1 ring-[#355E4B]'
                        : 'studio-border studio-surface-muted hover:border-[#C59B43]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">
                        {isAr ? tpl.titleAr : tpl.titleEn}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug studio-text-muted">
                        {isAr ? tpl.descriptionAr : tpl.descriptionEn}
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-[#355E4B]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6E0D4] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D8D0C0] px-4 py-2 text-xs font-medium text-[#3C443E] hover:bg-[#F4F1EA]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1C221E] px-5 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs hover:bg-[#2E3832]"
            >
              {t.createAndOpen}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
