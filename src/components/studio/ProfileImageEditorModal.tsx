'use client';

import React, { useRef, useState } from 'react';
import { Monitor, RotateCcw, Smartphone, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { Locale } from '@/types/studio';

interface ProfileImageEditorModalProps {
  locale: Locale;
  initialImageUrl?: string;
  initialOriginalUrl?: string;
  initialCrop?: { x: number; y: number; zoom: number };
  onSave: (result: {
    avatarUrl: string;
    avatarOriginalUrl: string;
    avatarCrop: { x: number; y: number; zoom: number };
  }) => void | Promise<void>;
  onClose: () => void;
}

export function ProfileImageEditorModal({
  locale,
  initialImageUrl,
  initialOriginalUrl,
  initialCrop,
  onSave,
  onClose,
}: ProfileImageEditorModalProps) {
  useOverlayLock('profile-image-editor', true, onClose);
  const isAr = locale === 'ar';
  const fileRef = useRef<HTMLInputElement>(null);

  const [sourceUrl, setSourceUrl] = useState(
    initialOriginalUrl || initialImageUrl || '/assets/founder/omar-abdelaziz.jpg'
  );
  const [cropX, setCropX] = useState(initialCrop?.x ?? 0);
  const [cropY, setCropY] = useState(initialCrop?.y ?? 0);
  const [zoom, setZoom] = useState(initialCrop?.zoom ?? 1);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dragStartRef = useRef<{ px: number; py: number; x: number; y: number }>({
    px: 0,
    py: 0,
    x: 0,
    y: 0,
  });

  React.useEffect(() => {
    const image = new Image();
    image.onload = () => setNaturalSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => setNaturalSize(null);
    image.src = sourceUrl;
    return () => { image.onload = null; image.onerror = null; };
  }, [sourceUrl]);

  const baseScale = naturalSize ? 220 / Math.min(naturalSize.width, naturalSize.height) : 1;
  const renderedWidth = naturalSize ? naturalSize.width * baseScale * zoom : 220 * zoom;
  const renderedHeight = naturalSize ? naturalSize.height * baseScale * zoom : 220 * zoom;
  const maxOffsetX = Math.max(0, (renderedWidth - 220) / 2);
  const maxOffsetY = Math.max(0, (renderedHeight - 220) / 2);
  const clampCrop = (x: number, y: number) => ({
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, y)),
  });

  React.useEffect(() => {
    const clamped = clampCrop(cropX, cropY);
    // Keep crop coordinates inside the source image after zoom/dimension changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (clamped.x !== cropX) setCropX(clamped.x);
    if (clamped.y !== cropY) setCropY(clamped.y);
  // Clamp the saved position whenever the zoom or image dimensions change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, naturalSize]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(isAr ? 'اختر ملف صورة صالح.' : 'Please select a valid image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError(isAr ? 'الحد الأقصى لحجم الصورة 4 ميجابايت.' : 'Maximum image size is 4 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setCropX(0);
        setCropY(0);
        setZoom(1);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      px: e.clientX,
      py: e.clientY,
      x: cropX,
      y: cropY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.px;
    const dy = e.clientY - dragStartRef.current.py;
    const clamped = clampCrop(dragStartRef.current.x + dx, dragStartRef.current.y + dy);
    setCropX(clamped.x);
    setCropY(clamped.y);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleRestoreOriginal = () => {
    if (initialOriginalUrl) {
      setSourceUrl(initialOriginalUrl);
    }
    setCropX(0);
    setCropY(0);
    setZoom(1);
  };

  const handleCommitSave = async () => {
    setSaving(true);
    setError('');
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image for crop'));
        img.src = sourceUrl;
      });

      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      const minSide = Math.min(img.width, img.height);
      const scale = (size / minSide) * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (size - drawW) / 2 + cropX * (size / 220);
      const offsetY = (size - drawH) / 2 + cropY * (size / 220);

      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      if (!croppedDataUrl) {
        throw new Error('Failed to encode cropped avatar');
      }

      // Save only after the server confirms Storage upload and profile reference update.
      await onSave({
        avatarUrl: croppedDataUrl,
        avatarOriginalUrl: sourceUrl,
        avatarCrop: { x: cropX, y: cropY, zoom },
      });
      onClose();
    } catch {
      setError(isAr ? 'تعذر تجهيز القص النهائي. جرّب رفع الصورة مرة أخرى.' : 'Could not create the final crop. Please upload the image again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs overscroll-none touch-none"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
        <div className="flex max-h-[min(90dvh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl overscroll-contain touch-auto">
        {/* Fixed Header with non-scrolling Close X */}
        <div className="flex shrink-0 items-center justify-between border-b studio-border px-5 py-3.5">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              {isAr ? 'محرر الصورة الشخصية' : 'Profile Image Editor'}
            </h2>
            <p className="text-[11px] studio-text-muted">
              {isAr
                ? 'اسحب الصورة للتحريك واستخدم التكبير للمعاينة على سطح المكتب والهاتف.'
                : 'Drag to reposition, zoom, and preview Desktop & Mobile appearances.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="grid gap-6 md:grid-cols-[240px_1fr] items-start">
            {/* Interactive Crop Frame */}
            <div className="space-y-3">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative h-[220px] w-[220px] mx-auto overflow-hidden rounded-2xl border-2 border-[#C59B43] bg-[#121614] cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y select-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sourceUrl}
                  alt="Crop preview"
                  draggable={false}
                  className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                  style={{
                    width: renderedWidth,
                    height: renderedHeight,
                    transform: `translate(calc(-50% + ${cropX}px), calc(-50% + ${cropY}px))`,
                  }}
                />
                <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                  className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43]"
                  title={isAr ? 'تصغير' : 'Zoom out'}
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="flex-1 accent-[#C59B43]"
                />
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                  className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43]"
                  title={isAr ? 'تكبير' : 'Zoom in'}
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Live Desktop & Mobile Appearance Previews */}
            <div className="space-y-4">
              <div className="rounded-xl border studio-border p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Monitor className="h-3.5 w-3.5 text-[#355E4B]" />
                  <span>{isAr ? 'معاينة سطح المكتب' : 'Desktop Appearance'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-16 overflow-hidden rounded-2xl border-2 border-[#C59B43] bg-[#121614] shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sourceUrl}
                      alt="Desktop preview"
                      className="absolute left-1/2 top-1/2 max-w-none"
                      style={{
                        width: renderedWidth * (64 / 220),
                        height: renderedHeight * (64 / 220),
                        transform: `translate(calc(-50% + ${cropX * (64 / 220)}px), calc(-50% + ${cropY * (64 / 220)}px))`,
                      }}
                    />
                  </div>
                  <div className="text-xs studio-text-muted">
                    {isAr
                      ? 'تظهر بهذا الشكل في بطاقة الملف الشخصي وصفحة المجتمع.'
                      : 'Shown in your Profile header & Public Profile card.'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border studio-border p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Smartphone className="h-3.5 w-3.5 text-[#C59B43]" />
                  <span>{isAr ? 'معاينة الهاتف' : 'Mobile Appearance'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 overflow-hidden rounded-full border border-[#C59B43] bg-[#121614] shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sourceUrl}
                      alt="Mobile preview"
                      className="absolute left-1/2 top-1/2 max-w-none"
                      style={{
                        width: renderedWidth * (40 / 220),
                        height: renderedHeight * (40 / 220),
                        transform: `translate(calc(-50% + ${cropX * (40 / 220)}px), calc(-50% + ${cropY * (40 / 220)}px))`,
                      }}
                    />
                  </div>
                  <div className="text-xs studio-text-muted">
                    {isAr
                      ? 'تظهر دائرية مدمجة في شريط التنقل وقوائم الأصدقاء.'
                      : 'Compact circular avatar in mobile cards & friend lists.'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isAr ? 'رفع صورة جديدة' : 'Upload New Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreOriginal}
                  className="inline-flex items-center gap-1.5 rounded-lg border studio-border px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'استعادة الأصلية' : 'Restore Original'}</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {error && <p className="text-xs text-[#B84A39]">{error}</p>}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t studio-border px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border studio-border px-4 py-1.5 text-xs font-medium"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleCommitSave}
            className="rounded-lg bg-[#355E4B] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {saving
              ? isAr
                ? 'جارٍ الحفظ...'
                : 'Saving...'
              : isAr
                ? 'حفظ الصورة المقصوصة'
                : 'Save Cropped Photo'}
          </button>
        </div>
      </div>
    </div>
  );
}
