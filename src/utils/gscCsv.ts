import type { KeywordItem } from '@/types';

export type GscTemplateKind = 'queries' | 'pages' | 'chart';

export interface GscChartSummary {
  fileName: string;
  daysCount: number;
  startDate: string;
  endDate: string;
  totalClicks: number;
  totalImpressions: number;
  avgCtrPct: number;
  avgPosition: number;
}

export interface GscParsedFileReport {
  fileName: string;
  kind: GscTemplateKind | 'unknown';
  rowsCount: number;
  emptyData: boolean;
}

export interface GscMultiParseResult {
  keywords: Array<Omit<KeywordItem, 'id'>>;
  chartSummary: GscChartSummary | null;
  reports: GscParsedFileReport[];
  emptyFiles: string[];
}

export const GSC_TEMPLATES: Record<
  GscTemplateKind,
  { fileName: string; label: string; header: string; content: string }
> = {
  queries: {
    fileName: 'Queries.csv',
    label: 'قالب Queries.csv',
    header: 'Top queries,Clicks,Impressions,CTR,Position',
    content: [
      'Top queries,Clicks,Impressions,CTR,Position',
      'خرید لپ تاپ دانشجویی سبک,420,6800,6.18%,4.3',
      'مقایسه لپ تاپ ایسوس و لنوو ۱۴۰۵,295,5400,5.46%,6.1',
      'بهترین لپ تاپ برای برنامه نویسی تا ۵۰ میلیون,188,4950,3.80%,8.4',
      'تفاوت صفحه نمایش OLED و IPS در لپ تاپ,142,3600,3.94%,7.2',
    ].join('\n'),
  },
  pages: {
    fileName: 'Pages.csv',
    label: 'قالب Pages.csv',
    header: 'Top pages,Clicks,Impressions,CTR,Position',
    content: [
      'Top pages,Clicks,Impressions,CTR,Position',
      'https://laptopmarket.ir/blog/student-laptop-guide-1405,610,11200,5.45%,4.8',
      'https://laptopmarket.ir/category/gaming-laptop-under-50m,380,8900,4.27%,7.5',
      'https://laptopmarket.ir/blog/asus-vivobook-vs-lenovo-ideapad,245,6200,3.95%,6.9',
      'https://laptopmarket.ir/blog/laptop-battery-care-tips,130,3400,3.82%,9.2',
    ].join('\n'),
  },
  chart: {
    fileName: 'Chart.csv',
    label: 'قالب Chart.csv',
    header: 'Date,Clicks,Impressions,CTR,Position',
    content: [
      'Date,Clicks,Impressions,CTR,Position',
      '2026-03-01,148,3420,4.33%,7.8',
      '2026-03-02,162,3690,4.39%,7.4',
      '2026-03-03,174,3910,4.45%,7.1',
      '2026-03-04,195,4180,4.67%,6.6',
      '2026-03-05,210,4450,4.72%,6.2',
    ].join('\n'),
  },
};

export function downloadGscTemplate(kind: GscTemplateKind): void {
  const tpl = GSC_TEMPLATES[kind];
  const blob = new Blob([`\uFEFF${tpl.content}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = tpl.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumberSafe(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[%,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function extractReadableTopicFromUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://example.ir/${trimmed}`);
    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 0) {
      return `صفحه اصلی ${parsed.hostname.replace(/^www\./, '')}`;
    }

    // Prefer the most descriptive last segment (skip purely numeric IDs if possible)
    let chosen = segments[segments.length - 1];
    if (/^\d+$/.test(chosen) && segments.length > 1) {
      chosen = segments[segments.length - 2];
    }

    let decoded = chosen;
    try {
      decoded = decodeURIComponent(chosen);
    } catch {
      decoded = chosen;
    }

    const readable = decoded
      .replace(/\.(html?|php|aspx?)$/i, '')
      .replace(/[-_+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!readable) {
      return `صفحه ${parsed.hostname}`;
    }
    return readable;
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, '')
      .replace(/[-_/]+/g, ' ')
      .trim();
  }
}

function detectFileKind(headerCols: string[], fileName: string): GscTemplateKind | 'unknown' {
  const first = (headerCols[0] ?? '').replace(/^\uFEFF/, '').trim().toLowerCase();
  const lowerName = fileName.toLowerCase();

  if (first === 'top queries' || first === 'query' || first === 'queries' || first.includes('عبارت')) {
    return 'queries';
  }
  if (first === 'top pages' || first === 'page' || first === 'pages' || first === 'url') {
    return 'pages';
  }
  if (first === 'date' || first === 'تاریخ') {
    return 'chart';
  }
  if (lowerName.includes('query') || lowerName.includes('queries')) return 'queries';
  if (lowerName.includes('page')) return 'pages';
  if (lowerName.includes('chart') || lowerName.includes('date')) return 'chart';
  return 'unknown';
}

function inferIntent(text: string): KeywordItem['intent'] {
  const lower = text.toLowerCase();
  if (/(خرید|قیمت|فروش|سفارش|قسطی|ارزان|buy|price|shop|product|category)/i.test(lower)) {
    return 'تراکنشی';
  }
  if (/(مقایسه|بهترین|بررسی|vs|best|compare|review|راهنما)/i.test(lower)) {
    return 'تجاری';
  }
  return 'اطلاعاتی';
}

export function parseGscCsvFiles(
  files: Array<{ name: string; text: string }>
): GscMultiParseResult {
  const keywords: Array<Omit<KeywordItem, 'id'>> = [];
  const reports: GscParsedFileReport[] = [];
  const emptyFiles: string[] = [];
  let chartSummary: GscChartSummary | null = null;

  const seenKeywords = new Set<string>();

  files.forEach((file) => {
    const cleanText = file.text.replace(/^\uFEFF/, '');
    const rawLines = cleanText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (rawLines.length === 0) {
      reports.push({ fileName: file.name, kind: 'unknown', rowsCount: 0, emptyData: true });
      emptyFiles.push(file.name);
      return;
    }

    const headerCols = parseCsvLine(rawLines[0]);
    const kind = detectFileKind(headerCols, file.name);
    const dataLines = rawLines.slice(1);

    if (dataLines.length === 0) {
      reports.push({ fileName: file.name, kind, rowsCount: 0, emptyData: true });
      emptyFiles.push(file.name);
      return;
    }

    if (kind === 'chart') {
      let totalClicks = 0;
      let totalImpressions = 0;
      let positionSum = 0;
      let validRows = 0;
      const dates: string[] = [];

      dataLines.forEach((line) => {
        const cols = parseCsvLine(line);
        const dateVal = (cols[0] ?? '').trim();
        if (!dateVal) return;
        const clicks = parseNumberSafe(cols[1]);
        const impressions = parseNumberSafe(cols[2]);
        const pos = parseNumberSafe(cols[4]);
        dates.push(dateVal);
        totalClicks += clicks;
        totalImpressions += impressions;
        positionSum += pos;
        validRows += 1;
      });

      if (validRows === 0) {
        reports.push({ fileName: file.name, kind: 'chart', rowsCount: 0, emptyData: true });
        emptyFiles.push(file.name);
        return;
      }

      const avgCtrPct =
        totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;
      const avgPosition = Number((positionSum / validRows).toFixed(1));
      const sortedDates = [...dates].sort();

      chartSummary = {
        fileName: file.name,
        daysCount: validRows,
        startDate: sortedDates[0] ?? '',
        endDate: sortedDates[sortedDates.length - 1] ?? '',
        totalClicks: Math.round(totalClicks),
        totalImpressions: Math.round(totalImpressions),
        avgCtrPct,
        avgPosition,
      };
      reports.push({ fileName: file.name, kind: 'chart', rowsCount: validRows, emptyData: false });
      return;
    }

    // Queries or Pages (or fallback CSV with query/url in col 0)
    let addedForFile = 0;
    dataLines.slice(0, 80).forEach((line, idx) => {
      const cols = parseCsvLine(line);
      const rawFirst = (cols[0] ?? '').trim();
      if (!rawFirst) return;

      const isPageFile = kind === 'pages' || /^https?:\/\//i.test(rawFirst);
      const keyword = isPageFile ? extractReadableTopicFromUrl(rawFirst) : rawFirst;
      const norm = keyword.toLowerCase();
      if (!keyword || seenKeywords.has(norm)) return;
      seenKeywords.add(norm);

      const clicks = parseNumberSafe(cols[1]);
      const impressions = parseNumberSafe(cols[2]);
      const pos = parseNumberSafe(cols[4]);

      const volume =
        impressions > 0
          ? Math.round(impressions)
          : clicks > 0
            ? Math.round(clicks * 12)
            : 1200 + idx * 250;

      const difficulty =
        pos > 0
          ? Math.min(78, Math.max(14, Math.round(pos * 3.2 + 12)))
          : Math.min(68, 22 + (idx % 6) * 7);

      keywords.push({
        keyword,
        volume,
        difficulty,
        intent: inferIntent(keyword),
        category: isPageFile ? 'سرچ کنسول (Pages.csv)' : 'سرچ کنسول (Queries.csv)',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'gsc',
      });
      addedForFile += 1;
    });

    reports.push({
      fileName: file.name,
      kind,
      rowsCount: addedForFile,
      emptyData: addedForFile === 0,
    });
    if (addedForFile === 0) {
      emptyFiles.push(file.name);
    }
  });

  return { keywords, chartSummary, reports, emptyFiles };
}
