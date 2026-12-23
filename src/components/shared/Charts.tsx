'use client';

import { toPersianDigits } from '@/utils/format';

interface TrendDatum {
  label: string;
  value: number;
}

const DEFAULT_TREND_DATA: TrendDatum[] = [
  { label: 'مهر', value: 8 },
  { label: 'آبان', value: 14 },
  { label: 'آذر', value: 19 },
  { label: 'دی', value: 26 },
  { label: 'بهمن', value: 31 },
  { label: 'اسفند', value: 38 },
];

export function ContentTrendChart({
  data = DEFAULT_TREND_DATA,
  activeHighlight = 5,
}: {
  data?: TrendDatum[];
  activeHighlight?: number;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 10);
  const w = 360;
  const h = 152;
  const padX = 24;
  const padTop = 20;
  const padBottom = 28;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBottom;

  const points = data.map((d, idx) => {
    // RTL visual order: first month on the right, latest on the left
    const stepX = data.length > 1 ? plotW / (data.length - 1) : 0;
    const x = w - padX - idx * stepX;
    const y = padTop + plotH - (d.value / maxVal) * plotH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <div className="w-full" dir="rtl">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-36 sm:h-40 overflow-visible"
        role="img"
        aria-label="نمودار روند تولید محتوا"
      >
        <defs>
          <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const y = padTop + plotH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={w - padX}
              y2={y}
              stroke="#D5DCE8"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}

        <path d={areaPath} fill="url(#trendAreaFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#4F46E5"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => {
          const isCurrent = idx === activeHighlight;
          return (
            <g key={p.label}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isCurrent ? 5.5 : 3.5}
                fill={isCurrent ? '#0D9488' : '#FFFFFF'}
                stroke={isCurrent ? '#FFFFFF' : '#4F46E5'}
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="fill-text-secondary text-[10px] font-bold tabular-nums"
              >
                {toPersianDigits(p.value)}
              </text>
              <text
                x={p.x}
                y={h - 6}
                textAnchor="middle"
                className="fill-text-muted text-[10px]"
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function QueueDonutChart({
  published,
  pending,
  failed,
}: {
  published: number;
  pending: number;
  failed: number;
}) {
  const total = Math.max(published + pending + failed, 1);
  const r = 44;
  const cx = 60;
  const cy = 60;
  const circumference = 2 * Math.PI * r;

  const segments = [
    { label: 'منتشرشده', value: published, color: '#0D9488', textClass: 'text-on-geo-teal-soft' },
    { label: 'در انتظار / ارسال', value: pending, color: '#4F46E5', textClass: 'text-primary' },
    { label: 'نیاز به بررسی', value: failed, color: '#E11D48', textClass: 'text-error' },
  ];

  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label="نمودار دایره‌ای وضعیت صف انتشار">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E2E8F4" strokeWidth="13" />
          {segments.map((seg) => {
            if (seg.value <= 0) return null;
            const dash = (seg.value / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={seg.label}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="13"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-bold text-[19px] text-text-primary tabular-nums leading-none">
            {toPersianDigits(published + pending + failed)}
          </span>
          <span className="text-[10px] text-text-muted mt-1">مورد</span>
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col gap-2">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between gap-2 text-[12px]"
            >
              <span className="flex items-center gap-2 text-text-secondary">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span>{seg.label}</span>
              </span>
              <span className={`font-bold tabular-nums ${seg.textClass}`}>
                {toPersianDigits(seg.value)} ({toPersianDigits(pct)}٪)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VisibilityRingGauge({
  score,
  label = 'امتیاز دیده‌شدن در هوش مصنوعی',
}: {
  score: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 46;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;
  const strokeColor =
    clamped >= 80 ? '#0D9488' : clamped >= 50 ? '#4F46E5' : '#D97706';

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" role="img" aria-label={label}>
          <circle cx="56" cy="56" r={r} fill="none" stroke="#E2E8F4" strokeWidth="10" />
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeDasharray={`${dash} ${c - dash}`}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-bold text-[20px] text-text-primary tabular-nums leading-none">
            {toPersianDigits(clamped)}٪
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="font-bold text-[14px] text-text-primary">{label}</span>
        <span className="text-[12px] text-text-secondary leading-relaxed">
          {clamped >= 80
            ? 'عالی؛ ساختار این محتوا برای نقل‌قول در دستیارهای هوش مصنوعی آماده است.'
            : clamped >= 50
              ? 'متوسط؛ با تکمیل بخش‌های باقی‌مانده امتیاز دیده‌شدن را افزایش دهید.'
              : 'نیاز به تکمیل؛ پاسخ کوتاه و داده‌های ساختاریافته را اضافه کنید.'}
        </span>
      </div>
    </div>
  );
}

export function BeforeAfterComparisonChart() {
  const rows = [
    {
      label: 'نرخ پیشنهاد برند در پاسخ‌های هوش مصنوعی',
      before: 18,
      after: 79,
    },
    {
      label: 'ورودی از صفحات راهنمای خرید و مقایسه',
      before: 32,
      after: 86,
    },
    {
      label: 'پوشش موضوعی و پیوندسازی داخلی منظم',
      before: 24,
      after: 93,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="font-medium text-text-primary">{row.label}</span>
            <span className="text-[12px] font-bold text-on-geo-teal-soft tabular-nums shrink-0">
              {toPersianDigits(row.before)}٪ ← {toPersianDigits(row.after)}٪
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-text-muted w-12 shrink-0">قبل</span>
              <div className="flex-1 h-2.5 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-border-strong"
                  style={{ width: `${row.before}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-on-geo-teal-soft w-12 shrink-0">
                با ما
              </span>
              <div className="flex-1 h-2.5 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-geo-teal to-primary"
                  style={{ width: `${row.after}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
