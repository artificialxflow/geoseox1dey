'use client';

import React, { useState } from 'react';
import { ChevronDown, Sparkles, CheckCircle2, SlidersHorizontal } from 'lucide-react';

export type StepRoleKind = 'auto' | 'confirm' | 'optional';

const ROLE_META: Record<
  StepRoleKind,
  { label: string; toneClass: string; icon: typeof Sparkles }
> = {
  auto: {
    label: 'خودکار انجام می‌شود',
    toneClass: 'text-primary',
    icon: Sparkles,
  },
  confirm: {
    label: 'نیاز به تأیید شما',
    toneClass: 'text-geo-teal',
    icon: CheckCircle2,
  },
  optional: {
    label: 'تنظیم دستی (اختیاری)',
    toneClass: 'text-text-secondary',
    icon: SlidersHorizontal,
  },
};

export function StepRoleBadge({
  role,
  extraText,
  className = '',
}: {
  role: StepRoleKind;
  extraText?: string;
  className?: string;
}) {
  const meta = ROLE_META[role];
  const Icon = meta.icon;
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 text-[12px] font-bold ${meta.toneClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
      {extraText && (
        <>
          <span aria-hidden="true" className="text-text-muted font-normal">
            ·
          </span>
          <span className="text-text-secondary font-medium">{extraText}</span>
        </>
      )}
    </div>
  );
}

interface CollapsibleAdvancedProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  id?: string;
  children: React.ReactNode;
}

export function CollapsibleAdvanced({
  title,
  subtitle,
  badgeText = 'تنظیم دستی (اختیاری)',
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  id,
  children,
}: CollapsibleAdvancedProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <section
      id={id}
      className="bg-surface border border-border rounded-2xl card-elevated overflow-hidden"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-right hover:bg-canvas/70 transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-text-secondary shrink-0" aria-hidden="true" />
            <span className="font-bold text-[14px] sm:text-[15px] text-text-primary">
              {title}
            </span>
            {badgeText && (
              <span className="text-[11.5px] font-medium text-text-muted">
                · {badgeText}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[12px] text-text-secondary leading-relaxed">{subtitle}</p>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[12px] font-bold text-primary whitespace-nowrap shrink-0">
          <span>{isOpen ? 'بستن' : 'باز کردن'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="px-4 sm:px-6 pb-5 pt-3 border-t border-border flex flex-col gap-4">
          {children}
        </div>
      )}
    </section>
  );
}
