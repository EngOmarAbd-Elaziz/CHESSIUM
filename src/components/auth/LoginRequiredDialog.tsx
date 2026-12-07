'use client';

import Link from 'next/link';
import { Lock, X } from 'lucide-react';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { Locale } from '@/types/studio';

interface LoginRequiredDialogProps {
  locale: Locale;
  next: string;
  ownerRequired?: boolean;
  onClose: () => void;
}

export function LoginRequiredDialog({ locale, next, ownerRequired, onClose }: LoginRequiredDialogProps) {
  const isAr = locale === 'ar';
  useOverlayLock('login-required-dialog', true, onClose);

  return (
    <ModalPortal>
      <div className="no-print chessium-modal-nested fixed inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="auth-required-title" className="chessium-modal-panel w-full max-w-md rounded-2xl border studio-border studio-surface p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-[#C59B43]/15 p-2 text-[#9A762D]"><Lock className="h-5 w-5" /></span>
            <div>
              <h2 id="auth-required-title" className="font-serif text-lg font-semibold">
                {ownerRequired ? (isAr ? 'صلاحيات المالك مطلوبة' : 'Project owner access required') : (isAr ? 'تسجيل الدخول مطلوب' : 'Sign in required')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed studio-text-muted">
                {ownerRequired
                  ? (isAr ? 'القسم ده متاح لحساب المالك الموثّق فقط.' : 'This section is available only to the trusted project owner account.')
                  : (isAr ? 'سجّل الدخول أو أكمل التحقق بخطوتين عشان تفتح مساحة العمل. هنرجّعك للمكان المطلوب بعد التحقق.' : 'Sign in or complete two-factor verification to open your workspace. We will return you to the requested section after verification.')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={isAr ? 'إغلاق' : 'Close'} className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border studio-border px-3.5 py-2 text-sm font-medium">{isAr ? 'إلغاء' : 'Cancel'}</button>
          {!ownerRequired && (
            <Link href={`/login?next=${encodeURIComponent(next)}${isAr ? '&lang=ar' : ''}`} className="chessium-interactive rounded-xl bg-[#C59B43] px-4 py-2 text-sm font-semibold text-[#0B1626] shadow-xs hover:bg-[#D4AF61]">
              {isAr ? 'الذهاب لتسجيل الدخول' : 'Go to sign in'}
            </Link>
          )}
        </div>
      </section>
      </div>
    </ModalPortal>
  );
}
