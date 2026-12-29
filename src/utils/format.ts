const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function normalizeDigits(value: string): string {
  return toLatinDigits(value);
}

export function normalizePersianText(value: string): string {
  return normalizeDigits(value)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function formatNumber(value: number, usePersian = true): string {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
  }).format(safe);
  return usePersian ? toPersianDigits(formatted) : formatted;
}

export function formatToman(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(safe);
  return `${toPersianDigits(formatted)} تومان`;
}

export function formatCompactToman(value: number): string {
  if (value <= 0) return '۰ تومان';
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    const text = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(1).replace(/\.0$/, '');
    return `${toPersianDigits(text)} میلیون تومان`;
  }
  return formatToman(value);
}

export function parseNumericInput(raw: string): number {
  const cleaned = toLatinDigits(raw).replace(/[^\d.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function difficultyMeta(score: number): {
  label: string;
  tone: 'teal' | 'warning' | 'error';
} {
  if (score <= 35) return { label: `آسان (${toPersianDigits(score)})`, tone: 'teal' };
  if (score <= 60) return { label: `متوسط (${toPersianDigits(score)})`, tone: 'warning' };
  return { label: `سخت (${toPersianDigits(score)})`, tone: 'error' };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
