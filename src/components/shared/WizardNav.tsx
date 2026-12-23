'use client';

import Link from 'next/link';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { toPersianDigits } from '@/utils/format';

export const WIZARD_STEPS = [
  { id: 1, stepNum: '۱ و ۲', href: '/setup', label: 'سایت و کتابچه برند', shortLabel: 'برند' },
  { id: 2, stepNum: '۳', href: '/keywords', label: 'کلیدواژه و تحلیل', shortLabel: 'کلیدواژه' },
  { id: 3, stepNum: '۴', href: '/clusters', label: 'درخت موضوعی و پرامپت', shortLabel: 'درخت موضوعی' },
  { id: 4, stepNum: '۵', href: '/studio', label: 'استودیوی تولید محتوا', shortLabel: 'استودیو' },
  { id: 5, stepNum: '۶', href: '/publishing', label: 'تنظیم و انتشار', shortLabel: 'انتشار' },
] as const;

export function WizardStepper({ currentStep }: { currentStep: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <nav
      aria-label="مسیر ۶ گامه تولید محتوا"
      className="bg-surface border border-border rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 card-elevated overflow-x-auto"
    >
      <ol className="flex items-center justify-between gap-2 min-w-[500px] sm:min-w-0">
        {WIZARD_STEPS.map((step, index) => {
          const isActive = step.id === currentStep;
          const isDone = step.id < currentStep;
          return (
            <li key={step.href} className="flex items-center flex-1 last:flex-none min-w-0">
              <Link
                href={step.href}
                aria-current={isActive ? 'step' : undefined}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[12px] transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-primary-soft text-primary font-bold'
                    : isDone
                      ? 'text-on-geo-teal-soft font-medium hover:bg-geo-teal-soft/45'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : isDone
                        ? 'bg-geo-teal text-on-geo-teal'
                        : 'bg-surface-subtle text-text-secondary'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : toPersianDigits(step.id)}
                </span>
                <span className="hidden lg:inline">{step.label}</span>
                <span className="lg:hidden">{step.shortLabel}</span>
              </Link>
              {index < WIZARD_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`flex-1 h-px mx-2 min-w-[14px] ${
                    isDone ? 'bg-geo-teal/50' : 'bg-border'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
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
