'use client';

import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  // Single-slot calm Toast policy: show only the latest toast cleanly on bottom-right
  // (away from the orange floating assistant on bottom-left)
  const latest = toasts[toasts.length - 1];
  if (!latest) return null;

  const isImportant = latest.tone === 'error' || latest.tone === 'warning';

  const toneStyles =
    latest.tone === 'error'
      ? 'bg-error text-on-error border border-error'
      : latest.tone === 'warning'
        ? 'bg-warning-soft text-on-warning-soft border border-warning/40'
        : latest.tone === 'info'
          ? 'bg-text-primary text-white border border-text-primary'
          : 'bg-geo-teal text-on-geo-teal border border-geo-teal';

  const Icon =
    latest.tone === 'error'
      ? XCircle
      : latest.tone === 'warning'
        ? AlertTriangle
        : latest.tone === 'info'
          ? Info
          : CheckCircle2;

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none"
      aria-live={isImportant ? 'assertive' : 'polite'}
      role="status"
    >
      <div
        key={latest.id}
        className={`pointer-events-auto rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-[12.5px] font-medium ${toneStyles}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{latest.text}</span>
        </div>
        <button
          type="button"
          onClick={() => dismissToast(latest.id)}
          aria-label="بستن اعلان"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-opacity cursor-pointer shrink-0 ${
            isImportant
              ? 'bg-black/15 hover:bg-black/25'
              : 'opacity-80 hover:opacity-100'
          }`}
        >
          {isImportant && <span>بستن</span>}
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
