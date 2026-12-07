'use client';

import React from 'react';
import { AlertCircle, MailCheck, RefreshCw, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { Locale } from '@/types/studio';

export interface EmailSentModalState {
  open: boolean;
  status: 'success' | 'error';
  recipientEmail?: string;
  title?: string;
  errorMessage?: string;
}

interface EmailSentModalProps {
  open: boolean;
  locale: Locale;
  status: 'success' | 'error';
  recipientEmail?: string;
  title?: string;
  errorMessage?: string;
  onClose: () => void;
  onRetry?: () => void;
}

export function EmailSentModal({
  open,
  locale,
  status,
  recipientEmail,
  title,
  errorMessage,
  onClose,
  onRetry,
}: EmailSentModalProps) {
  const isAr = locale === 'ar';
  useOverlayLock('email-sent-modal', open, onClose);

  if (!open) return null;

  const isSuccess = status === 'success';
  const heading =
    title ??
    (isSuccess
      ? isAr
        ? 'تم إرسال البريد الإلكتروني'
        : 'Email Request Accepted'
      : isAr
        ? 'تعذّر إرسال البريد الإلكتروني'
        : 'Email Could Not Be Sent');

  return (
    <ModalPortal>
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-sent-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-md rounded-2xl border studio-border studio-surface p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  isSuccess
                    ? 'border-[#355E4B]/40 bg-[#355E4B]/15 text-[#355E4B]'
                    : 'border-red-500/40 bg-red-500/10 text-red-500'
                }`}
              >
                {isSuccess ? (
                  <MailCheck className="h-5 w-5" />
                ) : (
                  <AlertCircle className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3
                  id="email-sent-modal-title"
                  className="font-serif text-base font-semibold"
                >
                  {heading}
                </h3>
                {recipientEmail && (
                  <p className="mt-0.5 text-xs font-mono studio-text-muted break-all">
                    {recipientEmail}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {isSuccess ? (
            <div className="space-y-2 rounded-xl border studio-border studio-surface-muted p-3.5 text-xs leading-relaxed studio-text-muted">
              <p>
                {isAr
                  ? 'تم قبول طلب إرسال البريد الإلكتروني من خادم البريد بنجاح. يرجى التحقق من صندوق الوارد الخاص بك خلال لحظات.'
                  : 'Your email request was accepted by the mail server. Please check your inbox shortly.'}
              </p>
              <p className="font-medium text-[#C59B43]">
                {isAr
                  ? 'إذا لم تجد الرسالة في صندوق الوارد، يرجى فحص مجلد الرسائل غير المرغوب فيها (Spam / Junk).'
                  : 'If you do not see it in your inbox, please check your Spam or Junk folder.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300">
              {errorMessage ||
                (isAr
                  ? 'فشل خادم البريد في إرسال الرسالة. يرجى المحاولة مرة أخرى.'
                  : 'The mail server rejected or could not complete the email request. Please try again.')}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {!isSuccess && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="chessium-interactive inline-flex items-center gap-1.5 rounded-xl border border-[#C59B43] px-3.5 py-2 text-xs font-semibold text-[#C59B43] hover:bg-[#C59B43]/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="chessium-interactive rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#2B352F]"
            >
              {isAr ? 'حسناً' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
