'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS,
  JALALI_WEEKDAYS_FULL,
  formatJalaliDisplay,
  formatJalaliKey,
  getDynamicJalaliYearRange,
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
  minYear?: number;
  maxYear?: number;
}

export function JalaliDatePicker({
  value,
  onChange,
  label,
  placeholder = 'انتخاب تاریخ شمسی',
  className = '',
  minYear,
  maxYear,
}: JalaliDatePickerProps) {
  const today = useMemo(() => getTodayJalaliTehran(), []);
  const selected = useMemo(() => parseJalaliKey(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selected?.jy ?? today.jy);
  const [viewMonth, setViewMonth] = useState(selected?.jm ?? today.jm);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const yearBounds = useMemo(() => {
    const dyn = getDynamicJalaliYearRange(today.jy, 15, 15);
    let minY = minYear ?? dyn.minYear;
    let maxY = maxYear ?? dyn.maxYear;
    if (selected?.jy) {
      if (selected.jy < minY) minY = selected.jy;
      if (selected.jy > maxY) maxY = selected.jy;
    }
    if (viewYear < minY) minY = viewYear;
    if (viewYear > maxY) maxY = viewYear;
    if (minY > maxY) {
      const tmp = minY;
      minY = maxY;
      maxY = tmp;
    }
    return { minYear: minY, maxYear: maxY };
  }, [today.jy, minYear, maxYear, selected?.jy, viewYear]);

  const yearOptions = useMemo(() => {
    const list: number[] = [];
    for (let y = yearBounds.minYear; y <= yearBounds.maxYear; y += 1) {
      list.push(y);
    }
    return list;
  }, [yearBounds.minYear, yearBounds.maxYear]);

  const closeAndRestoreFocus = () => {
    setOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeAndRestoreFocus();
      }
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
      if (viewYear > yearBounds.minYear) {
        setViewMonth(12);
        setViewYear((y) => y - 1);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      if (viewYear < yearBounds.maxYear) {
        setViewMonth(1);
        setViewYear((y) => y + 1);
      }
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
    closeAndRestoreFocus();
  };

  const selectToday = () => {
    setViewYear(today.jy);
    setViewMonth(today.jm);
    onChange(formatJalaliKey(today));
    closeAndRestoreFocus();
  };

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && <span className="text-[12px] font-medium text-text-primary">{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpenToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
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
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="ماه قبل"
              className="p-2 rounded-lg border border-border bg-canvas hover:bg-surface-subtle text-text-primary cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 min-w-0 flex-1">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="انتخاب ماه شمسی"
                className="px-2 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-bold text-text-primary focus:border-primary focus:outline-none cursor-pointer"
              >
                {JALALI_MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="انتخاب سال شمسی"
                className="px-2 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-bold tabular-nums text-text-primary focus:border-primary focus:outline-none cursor-pointer"
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {toPersianDigits(yr)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="ماه بعد"
              className="p-2 rounded-lg border border-border bg-canvas hover:bg-surface-subtle text-text-primary cursor-pointer shrink-0"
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
