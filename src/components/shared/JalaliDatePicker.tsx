'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS,
  JALALI_WEEKDAYS_FULL,
  formatJalaliDisplay,
  formatJalaliKey,
  getJalaliFirstWeekday,
  getJalaliMonthLength,
  getTodayJalaliTehran,
  parseJalaliKey,
} from '@/utils/jalali';
import { toPersianDigits } from '@/utils/format';

interface JalaliDatePickerProps {
  value: string;
  onChange: (jalaliKey: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export function JalaliDatePicker({
  value,
  onChange,
  label,
  placeholder = 'انتخاب تاریخ شمسی',
  className = '',
}: JalaliDatePickerProps) {
  const today = useMemo(() => getTodayJalaliTehran(), []);
  const selected = useMemo(() => parseJalaliKey(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selected?.jy ?? today.jy);
  const [viewMonth, setViewMonth] = useState(selected?.jm ?? today.jm);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleOpenToggle = () => {
    if (!open) {
      setViewYear(selected?.jy ?? today.jy);
      setViewMonth(selected?.jm ?? today.jm);
    }
    setOpen((v) => !v);
  };

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstWeekday = getJalaliFirstWeekday(viewYear, viewMonth);
  const monthLength = getJalaliMonthLength(viewYear, viewMonth);
  const leadingEmpty = Array.from({ length: firstWeekday }, (_, i) => i);
  const days = Array.from({ length: monthLength }, (_, i) => i + 1);

  const selectDate = (jd: number) => {
    onChange(formatJalaliKey({ jy: viewYear, jm: viewMonth, jd }));
    setOpen(false);
  };

  const selectToday = () => {
    setViewYear(today.jy);
    setViewMonth(today.jm);
    onChange(formatJalaliKey(today));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && <span className="text-[12px] font-medium text-text-primary">{label}</span>}
      <button
        type="button"
        onClick={handleOpenToggle}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-border bg-canvas hover:border-border-strong text-[13px] text-text-primary text-right transition-colors cursor-pointer"
      >
        <span className={selected ? 'tabular-nums text-text-primary' : 'text-text-muted'}>
          {selected ? formatJalaliDisplay(value) : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-primary shrink-0" />
      </button>

      {open && (
        <div
          className="fixed inset-x-3 top-20 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-surface border border-border rounded-2xl p-3.5 card-elevated-lg flex flex-col gap-3"
          role="dialog"
          aria-label="تقویم شمسی به وقت تهران"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="ماه قبل"
              className="p-2 rounded-lg border border-border bg-canvas hover:bg-surface-subtle text-text-primary cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-[13px] font-bold text-text-primary tabular-nums text-center">
              {JALALI_MONTH_NAMES[viewMonth - 1]} {toPersianDigits(viewYear)}
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="ماه بعد"
              className="p-2 rounded-lg border border-border bg-canvas hover:bg-surface-subtle text-text-primary cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {JALALI_WEEKDAYS.map((day, idx) => (
              <span
                key={day}
                title={JALALI_WEEKDAYS_FULL[idx]}
                className="text-[10px] sm:text-[11px] font-bold text-text-secondary py-1.5 whitespace-nowrap"
              >
                <span className="hidden sm:inline">
                  {idx === 0 || idx === 6 ? JALALI_WEEKDAYS_FULL[idx] : day}
                </span>
                <span className="sm:hidden">{day}</span>
              </span>
            ))}

            {leadingEmpty.map((idx) => (
              <span key={`empty-${idx}`} className="h-9" />
            ))}

            {days.map((d) => {
              const isSelected =
                selected &&
                selected.jy === viewYear &&
                selected.jm === viewMonth &&
                selected.jd === d;
              const isToday =
                today.jy === viewYear && today.jm === viewMonth && today.jd === d;

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => selectDate(d)}
                  className={`h-9 rounded-lg text-[12px] tabular-nums transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : isToday
                        ? 'border border-geo-teal bg-geo-teal-soft text-on-geo-teal-soft font-bold'
                        : 'hover:bg-surface-subtle text-text-primary'
                  }`}
                >
                  {toPersianDigits(d)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-border gap-2">
            <span className="text-[11px] font-medium text-text-secondary">
              تقویم رسمی · به وقت تهران
            </span>
            <button
              type="button"
              onClick={selectToday}
              className="px-3 py-1.5 rounded-lg bg-primary-soft text-on-primary-soft hover:bg-primary hover:text-on-primary text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              انتخاب امروز
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
