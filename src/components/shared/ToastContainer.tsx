'use client';

import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:right-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === 'error'
            ? 'bg-error text-on-error'
            : toast.tone === 'warning'
              ? 'bg-warning-soft text-on-warning-soft border border-warning/30'
              : toast.tone === 'info'
                ? 'bg-text-primary text-white'
                : 'bg-geo-teal text-on-geo-teal';

        const Icon =
          toast.tone === 'error'
            ? XCircle
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'info'
                ? Info
                : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-2.5 text-[13px] font-medium ${toneStyles}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-snug">{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="بستن پیام"
              className="p-0.5 rounded opacity-80 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
