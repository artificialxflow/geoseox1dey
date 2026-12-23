'use client';

import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  itemLabel: string;
  description?: string;
}

export function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
  title = 'تأیید حذف مورد',
  itemLabel,
  description,
}: ConfirmDeleteModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-error-soft text-error flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </span>
        <div className="text-[13px] leading-relaxed text-text-secondary">
          <p className="text-text-primary font-medium">
            آیا از حذف «{itemLabel}» اطمینان دارید؟
          </p>
          <p className="mt-1">
            {description || 'این عملیات روی داده‌های ذخیره‌شدهٔ مرورگر اعمال می‌شود و قابل بازگشت نیست.'}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-medium text-text-primary transition-colors cursor-pointer"
        >
          انصراف
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="px-4 py-2 rounded-xl bg-error hover:opacity-90 text-on-error text-[13px] font-medium transition-opacity cursor-pointer"
        >
          تأیید و حذف
        </button>
      </div>
    </Modal>
  );
}
