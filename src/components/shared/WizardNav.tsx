'use client';

import Link from 'next/link';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { WORKSPACE_SIX_STEPS } from '@/components/layout/PersistentSixStepStepper';

export const WIZARD_STEPS = WORKSPACE_SIX_STEPS;

/**
 * Legacy per-page stepper wrapper kept as a no-op because AppShell now renders
 * the single shared PersistentSixStepStepper across all 6 workspace routes.
 */
export function WizardStepper(_props: { currentStep?: 1 | 2 | 3 | 4 | 5 | 6 }) {
  return null;
}

interface WizardBottomBarProps {
  prevHref?: string;
  prevLabel?: string;
  nextHref?: string;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  helperText?: string;
}

export function WizardBottomBar({
  prevHref,
  prevLabel = 'گام قبلی',
  nextHref,
  nextLabel = 'ذخیره و ادامه',
  onNext,
  nextDisabled,
  helperText,
}: WizardBottomBarProps) {
  return (
    <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {prevHref ? (
          <Link
            href={prevHref}
            className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary transition-colors whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>{prevLabel}</span>
          </Link>
        ) : (
          <span className="hidden sm:inline-block" />
        )}
        {helperText && (
          <span className="hidden md:inline text-[12px] text-text-secondary">{helperText}</span>
        )}
      </div>

      <div>
        {onNext ? (
          <button
            type="button"
            disabled={nextDisabled}
            onClick={onNext}
            className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{nextLabel}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        ) : nextHref ? (
          <Link
            href={nextHref}
            className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold transition-colors whitespace-nowrap"
          >
            <span>{nextLabel}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
