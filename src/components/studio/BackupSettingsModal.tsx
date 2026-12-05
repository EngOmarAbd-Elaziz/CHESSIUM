'use client';

import React, { useRef, useState } from 'react';
import { Database, Download, Upload, X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { exportStudioBackupJson, importStudioBackupJson } from '@/lib/storage';
import { Locale } from '@/types/studio';

interface BackupSettingsModalProps {
  locale: Locale;
  onRestored: () => void;
  onClose: () => void;
}

export function BackupSettingsModal({
  locale,
  onRestored,
  onClose,
}: BackupSettingsModalProps) {
  useOverlayLock('backup-settings-modal', true, onClose);
  const isAr = locale === 'ar';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleDownloadBackup = () => {
    const json = exportStudioBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-book-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({
      ok: true,
      msg: isAr ? 'تم تنزيل النسخة الاحتياطية بنجاح.' : 'Backup file downloaded.',
    });
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = importStudioBackupJson(reader.result);
        setStatus({ ok: res.ok, msg: res.message });
        if (res.ok) {
          onRestored();
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="chessium-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="chessium-modal-panel max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border studio-border studio-surface shadow-2xl">
        <div className="flex items-center justify-between border-b studio-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C221E] text-[#D4AF61]">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-lg font-semibold">
              {isAr ? 'النسخ الاحتياطي والاستعادة' : 'Backup & Studio Data'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 studio-text-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs leading-relaxed studio-text-muted">
            {isAr
              ? 'صدّر جميع كتبك ووضعيات الشطرنج والمصادر والدروس والمظاهر المخصصة كملف JSON، أو استعد نسخة سابقة.'
              : 'Export all your books, saved chess positions, resources, learning curriculum, and custom themes as a portable JSON archive, or restore from a previous backup.'}
          </p>

          {status && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                status.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-red-300 bg-red-50 text-red-700'
              }`}
            >
              {status.msg}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C221E] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:opacity-90"
            >
              <Download className="h-4 w-4 text-[#D4AF61]" />
              <span>{isAr ? 'تصدير نسخة احتياطية' : 'Export Backup'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border studio-border px-4 py-2.5 text-xs font-semibold hover:border-[#C59B43]"
            >
              <Upload className="h-4 w-4 text-[#355E4B]" />
              <span>{isAr ? 'استعادة من ملف' : 'Import Backup'}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
