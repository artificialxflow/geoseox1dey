'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Upload,
  ListChecks,
  Search,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Check,
  Download,
  FileSpreadsheet,
  Info,
  BarChart3,
  X,
  ShieldAlert,
  GitMerge,
  Sparkle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { CollapsibleAdvanced, StepRoleBadge } from '@/components/shared/SimpleModeUI';
import { useApp } from '@/context/AppContext';
import type { KeywordIntent, KeywordItem, KeywordSource, KeywordStatus } from '@/types';
import {
  difficultyMeta,
  formatNumber,
  normalizePersianText,
  parseNumericInput,
  toPersianDigits,
} from '@/utils/format';
import { checkTitleAgainstExisting, suggestReangledTitle } from '@/utils/doorwayGuard';
import {
  GSC_TEMPLATES,
  downloadGscTemplate,
  parseGscCsvFiles,
  type GscChartSummary,
  type GscParsedFileReport,
  type GscTemplateKind,
} from '@/utils/gscCsv';

type AdvancedSourceTab = 'csv' | 'preset';

interface KeywordFormState {
  keyword: string;
  volume: string;
  difficulty: string;
  intent: KeywordIntent;
  category: string;
  status: KeywordStatus;
  source: KeywordSource;
}

const EMPTY_FORM: KeywordFormState = {
  keyword: '',
  volume: '2500',
  difficulty: '35',
  intent: 'تجاری',
  category: 'لپ‌تاپ > راهنمای خرید',
  status: 'نیاز به محتوا',
  source: 'manual',
};

const PRESET_PACKS: Array<{
  title: string;
  desc: string;
  items: Array<Omit<KeywordItem, 'id'>>;
}> = [
  {
    title: 'بسته آماده لپ‌تاپ دانشجویی',
    desc: '۳ عبارت پرتقاضا برای مقایسه و خرید',
    items: [
      {
        keyword: 'لپ‌تاپ سبک برای دانشگاه زیر ۴۰ میلیون',
        volume: 3900,
        difficulty: 29,
        intent: 'تجاری',
        category: 'لپ‌تاپ > دانشجویی',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
      {
        keyword: 'مقایسه رم ۱۶ و ۳۲ گیگابایت در لپ‌تاپ',
        volume: 2800,
        difficulty: 24,
        intent: 'اطلاعاتی',
        category: 'راهنمای خرید > سخت‌افزار',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
      {
        keyword: 'بهترین لپ‌تاپ ایسوس برای کارهای دانشجویی',
        volume: 4600,
        difficulty: 36,
        intent: 'تجاری',
        category: 'لپ‌تاپ > ایسوس',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
    ],
  },
  {
    title: 'بسته آماده فروشگاه آنلاین',
    desc: '۲ عبارت تبدیل‌محور و خرید مستقیم',
    items: [
      {
        keyword: 'خرید قسطی لپ‌تاپ با گارانتی معتبر',
        volume: 6100,
        difficulty: 42,
        intent: 'تراکنشی',
        category: 'فروش > شرایط خرید',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
      {
        keyword: 'تفاوت لپ‌تاپ گیمینگ و مهندسی چیست',
        volume: 3200,
        difficulty: 27,
        intent: 'اطلاعاتی',
        category: 'راهنمای خرید > مقایسه',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
    ],
  },
  {
    title: 'بسته آماده لوازم جانبی',
    desc: '۲ عبارت برای لینک‌سازی داخلی محصولات',
    items: [
      {
        keyword: 'راهنمای خرید کوله‌پشتی ضدآب لپ‌تاپ',
        volume: 2450,
        difficulty: 21,
        intent: 'تجاری',
        category: 'لوازم جانبی > کیف و کوله',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
      {
        keyword: 'بهترین کول‌پد برای لپ‌تاپ گیمینگ',
        volume: 1950,
        difficulty: 23,
        intent: 'تجاری',
        category: 'لوازم جانبی > خنک‌کننده',
        status: 'نیاز به محتوا',
        selected: true,
        source: 'google',
      },
    ],
  },
];

function generateAiKeywordIdeas(prompt: string): Array<Omit<KeywordItem, 'id'>> {
  const topic = prompt.trim() || 'لپ‌تاپ دانشجویی';
  return [
    {
      keyword: `راهنمای کامل خرید ${topic} در سال ۱۴۰۵`,
      volume: 5400,
      difficulty: 34,
      intent: 'اطلاعاتی',
      category: `ایده هوش مصنوعی > ${topic}`,
      status: 'نیاز به محتوا',
      selected: true,
      source: 'ai',
    },
    {
      keyword: `مقایسه بهترین مدل‌های ${topic} بر اساس بودجه`,
      volume: 4100,
      difficulty: 31,
      intent: 'تجاری',
      category: `ایده هوش مصنوعی > ${topic}`,
      status: 'نیاز به محتوا',
      selected: true,
      source: 'ai',
    },
    {
      keyword: `قیمت روز و شرایط گارانتی ${topic}`,
      volume: 3300,
      difficulty: 28,
      intent: 'تراکنشی',
      category: `ایده هوش مصنوعی > ${topic}`,
      status: 'نیاز به محتوا',
      selected: true,
      source: 'ai',
    },
    {
      keyword: `نکات مهم پیش از انتخاب ${topic}`,
      volume: 2250,
      difficulty: 19,
      intent: 'اطلاعاتی',
      category: `ایده هوش مصنوعی > ${topic}`,
      status: 'نیاز به محتوا',
      selected: true,
      source: 'ai',
    },
  ];
}

export default function KeywordsPage() {
  const router = useRouter();
  const {
    state,
    addKeyword,
    addKeywordsBulk,
    updateKeyword,
    deleteKeyword,
    toggleKeywordSelect,
    syncSearchConsole,
    recordGscUpload,
    notify,
  } = useApp();

  const activeBrand = state.brandBooks[state.activeProjectId];
  const activeProject = state.projects[state.activeProjectId];

  // Simple Mode: Auto-Pilot AI Suggestions (Default)
  const [aiPrompt, setAiPrompt] = useState(activeBrand?.siteName || activeProject?.name || '');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<Array<Omit<KeywordItem, 'id'>>>([]);

  // Collapsible Advanced: GSC CSV & Presets
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedTab, setAdvancedTab] = useState<AdvancedSourceTab>('csv');
  const [csvReports, setCsvReports] = useState<GscParsedFileReport[]>([]);
  const [csvParsed, setCsvParsed] = useState<Array<Omit<KeywordItem, 'id'>>>([]);
  const [emptyFileNotice, setEmptyFileNotice] = useState<string | null>(null);
  const [chartSummary, setChartSummary] = useState<GscChartSummary | null>(null);

  // Analysis Table Filter & CRUD Modal
  const [search, setSearch] = useState('');
  const [intentFilter, setIntentFilter] = useState<'all' | KeywordIntent>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KeywordItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<KeywordItem | null>(null);
  const [form, setForm] = useState<KeywordFormState>(EMPTY_FORM);

  const filteredKeywords = useMemo(() => {
    const q = normalizePersianText(search);
    return state.keywords.filter((kw) => {
      const matchSearch =
        !q ||
        normalizePersianText(kw.keyword).includes(q) ||
        normalizePersianText(kw.category).includes(q) ||
        normalizePersianText(String(kw.volume)).includes(q);
      const matchIntent = intentFilter === 'all' || kw.intent === intentFilter;
      return matchSearch && matchIntent;
    });
  }, [state.keywords, search, intentFilter]);

  const keywordDoorwayWarning = useMemo(
    () => (modalOpen ? checkTitleAgainstExisting(form.keyword, state.folders) : null),
    [modalOpen, form.keyword, state.folders]
  );

  const selectedCount = useMemo(
    () => state.keywords.filter((k) => k.selected).length,
    [state.keywords]
  );

  const handleGenerateAi = () => {
    setAiLoading(true);
    window.setTimeout(() => {
      const topicSeed = aiPrompt.trim() || activeBrand?.siteName || activeProject?.name || 'کسب‌وکار شما';
      setAiSuggestions(generateAiKeywordIdeas(topicSeed));
      setAiLoading(false);
      notify('پیشنهادهای خودکار کلیدواژه آماده شد؛ با یک کلیک به لیست اضافه کنید.', 'info');
    }, 260);
  };

  const handleDownloadTemplate = (kind: GscTemplateKind) => {
    downloadGscTemplate(kind);
    notify(`فایل نمونه ${GSC_TEMPLATES[kind].fileName} با فرمت سرچ کنسول دانلود شد.`, 'success');
  };

  const handleMultiCsvUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const filesArray = Array.from(fileList);
    const loaded = await Promise.all(
      filesArray.map(
        (file) =>
          new Promise<{ name: string; text: string }>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, text: String(reader.result || '') });
            reader.onerror = () => resolve({ name: file.name, text: '' });
            reader.readAsText(file, 'utf-8');
          })
      )
    );

    const result = parseGscCsvFiles(loaded);
    setCsvReports(result.reports);

    if (result.chartSummary) {
      setChartSummary(result.chartSummary);
    }

    if (result.keywords.length > 0) {
      setCsvParsed(result.keywords);
    } else {
      setCsvParsed([]);
    }

    if (result.emptyFiles.length > 0 && result.keywords.length === 0 && !result.chartSummary) {
      setEmptyFileNotice(
        'این فایل داده‌ای ندارد (۰ عبارت)؛ می‌توانید از پیشنهاد خودکار کلیدواژه در بالا یا بسته‌های آماده استفاده کنید.'
      );
      notify(
        'این فایل داده‌ای ندارد (۰ عبارت)؛ می‌توانید از پیشنهاد خودکار کلیدواژه یا بسته‌های آماده استفاده کنید.',
        'info'
      );
      return;
    }

    if (result.emptyFiles.length > 0) {
      setEmptyFileNotice(
        `فایل ${result.emptyFiles.join('، ')} داده‌ای ندارد (۰ عبارت)؛ سایر فایل‌های معتبر پردازش شدند.`
      );
    } else {
      setEmptyFileNotice(null);
    }

    const detectedFiles: Array<'Queries.csv' | 'Pages.csv' | 'Chart.csv'> = [];
    result.reports.forEach((rep) => {
      if (rep.kind === 'queries' && !detectedFiles.includes('Queries.csv')) {
        detectedFiles.push('Queries.csv');
      } else if (rep.kind === 'pages' && !detectedFiles.includes('Pages.csv')) {
        detectedFiles.push('Pages.csv');
      } else if (rep.kind === 'chart' && !detectedFiles.includes('Chart.csv')) {
        detectedFiles.push('Chart.csv');
      }
    });
    if (detectedFiles.length > 0) {
      recordGscUpload(
        detectedFiles,
        result.chartSummary
          ? {
              totalClicks: result.chartSummary.totalClicks,
              totalImpressions: result.chartSummary.totalImpressions,
            }
          : undefined
      );
    }

    if (result.keywords.length > 0 && result.chartSummary) {
      notify(
        `${toPersianDigits(result.keywords.length)} موضوع استخراج و کارت خلاصه آمار سرچ کنسول به‌روزرسانی شد.`,
        'success'
      );
    } else if (result.keywords.length > 0) {
      notify(
        `${toPersianDigits(result.keywords.length)} عبارت/موضوع از فایل‌های سرچ کنسول خوانده شد.`,
        'success'
      );
    } else if (result.chartSummary) {
      notify('آمار فایل Chart.csv خوانده شد و در کارت خلاصه آمار نمایش داده می‌شود.', 'success');
    }
  };

  const handleLoadSampleGsc = () => {
    syncSearchConsole();
    const sampleResult = parseGscCsvFiles([
      { name: 'Queries.csv', text: GSC_TEMPLATES.queries.content },
      { name: 'Pages.csv', text: GSC_TEMPLATES.pages.content },
      { name: 'Chart.csv', text: GSC_TEMPLATES.chart.content },
    ]);
    setCsvReports(sampleResult.reports);
    setCsvParsed(sampleResult.keywords);
    setChartSummary(sampleResult.chartSummary);
    setEmptyFileNotice(null);
    recordGscUpload(
      ['Queries.csv', 'Pages.csv', 'Chart.csv'],
      sampleResult.chartSummary
        ? {
            totalClicks: sampleResult.chartSummary.totalClicks,
            totalImpressions: sampleResult.chartSummary.totalImpressions,
          }
        : undefined
    );
  };

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: KeywordItem) => {
    setEditingItem(item);
    setForm({
      keyword: item.keyword,
      volume: String(item.volume),
      difficulty: String(item.difficulty),
      intent: item.intent,
      category: item.category,
      status: item.status,
      source: item.source,
    });
    setModalOpen(true);
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.keyword.trim()) return;
    const payload = {
      keyword: form.keyword.trim(),
      volume: Math.max(0, Math.round(parseNumericInput(form.volume))),
      difficulty: Math.min(100, Math.max(0, Math.round(parseNumericInput(form.difficulty)))),
      intent: form.intent,
      category: form.category.trim() || 'عمومی',
      status: form.status,
      source: form.source,
      selected: editingItem?.selected ?? true,
    };
    if (editingItem) {
      updateKeyword(editingItem.id, payload);
    } else {
      addKeyword(payload);
    }
    setModalOpen(false);
  };

  const handleApproveAndGoClusters = () => {
    if (aiSuggestions.length > 0) {
      addKeywordsBulk(aiSuggestions);
      setAiSuggestions([]);
    }
    router.push('/clusters');
  };

  const hasActiveFilter = search.trim().length > 0 || intentFilter !== 'all';

  return (
    <AppShell
      title="کلیدواژه و سرچ کنسول"
      mobileTitle="کلیدواژه‌ها"
      stepText="گام ۲ از ۶"
      subtitle="کلیدواژه‌های پربازده به‌صورت خودکار پیشنهاد می‌شوند؛ فایل سرچ کنسول (CSV) اختیاری است."
    >
      {/* Simple Mode (Auto-Pilot Default): Only Auto Keyword Suggestions + Single Primary CTA */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-bold text-[17px] text-text-primary">
              پیشنهاد خودکار کلیدواژه‌ها
            </h2>
            <p className="text-[13px] text-text-secondary mt-0.5 leading-relaxed">
              موضوع اصلی کسب‌وکار را تأیید کنید تا عبارت‌های پرتقاضا در گوگل خودکار پیشنهاد شوند.
            </p>
          </div>
          <StepRoleBadge role="auto" extraText="گام ۲ از ۶ · خودکار انجام می‌شود" />
        </div>

        <div className="rounded-2xl bg-primary-soft/45 border border-primary/25 p-4 flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="موضوع یا محصول اصلی را بنویسید (مثلاً: لپ‌تاپ دانشجویی)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleGenerateAi}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-primary/35 bg-surface hover:bg-primary-soft text-primary text-[13px] font-bold cursor-pointer whitespace-nowrap disabled:opacity-70"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>به‌روزرسانی پیشنهادها</span>
            </button>
          </div>

          {aiSuggestions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-primary/20">
              {aiSuggestions.map((item) => (
                <div
                  key={item.keyword}
                  className="p-3 rounded-xl bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[12.5px]"
                >
                  <span className="font-bold text-text-primary leading-snug">{item.keyword}</span>
                  <span className="text-[11.5px] text-text-secondary tabular-nums shrink-0">
                    حجم {formatNumber(item.volume)} · {item.intent}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-primary/15">
              {state.keywords.slice(0, 4).map((kw) => (
                <div
                  key={kw.id}
                  className="p-3 rounded-xl bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[12.5px]"
                >
                  <span className="font-bold text-text-primary leading-snug">{kw.keyword}</span>
                  <span className="text-[11.5px] text-text-secondary tabular-nums shrink-0">
                    حجم {formatNumber(kw.volume)} · {kw.intent}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Single Primary CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
          <span className="text-[12.5px] text-text-secondary tabular-nums">
            <strong className="text-text-primary">
              {formatNumber(selectedCount + aiSuggestions.length)}
            </strong>{' '}
            کلیدواژه آمادهٔ ساخت ساختار درخت موضوعی است.
          </span>
          <button
            type="button"
            onClick={handleApproveAndGoClusters}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13.5px] font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>تأیید پیشنهادها و رفتن به درخت</span>
          </button>
        </div>
      </section>

      {/* Collapsible Advanced: Full Table, Filters, GSC Multi-File CSV, Presets, Manual Add */}
      <CollapsibleAdvanced
        title="منابع و مدیریت پیشرفته"
        subtitle="جدول کامل کلیدواژه‌ها، فیلترها، بارگذاری فایل جدول سرچ کنسول (CSV)، بسته‌های آماده و افزودن دستی"
        badgeText={`تنظیم دستی (${formatNumber(state.keywords.length)} کلیدواژه)`}
        open={advancedOpen}
        onToggle={setAdvancedOpen}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdvancedTab('csv')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold border transition-colors cursor-pointer ${
                advancedTab === 'csv'
                  ? 'bg-primary-soft border-primary text-primary'
                  : 'bg-canvas border-border text-text-secondary hover:text-text-primary'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>فایل سرچ کنسول (CSV — جدول داده‌های گوگل)</span>
            </button>
            <button
              type="button"
              onClick={() => setAdvancedTab('preset')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold border transition-colors cursor-pointer ${
                advancedTab === 'preset'
                  ? 'bg-primary-soft border-primary text-primary'
                  : 'bg-canvas border-border text-text-secondary hover:text-text-primary'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>بسته‌های آماده موضوعی</span>
            </button>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-[12.5px] font-bold text-text-primary cursor-pointer"
          >
            <Plus className="w-4 h-4 text-primary" />
            <span>افزودن دستی کلیدواژه</span>
          </button>
        </div>

        {advancedTab === 'csv' && (
          <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="text-[13px] text-text-secondary leading-relaxed">
                می‌توانید یک فایل یا{' '}
                <strong className="text-text-primary">
                  هم‌زمان چند فایل جدول خروجی (CSV)
                </strong>{' '}
                از گوگل سرچ کنسول (
                <code className="text-text-primary font-mono text-[12px]">Queries.csv</code>،{' '}
                <code className="text-text-primary font-mono text-[12px]">Pages.csv</code> و{' '}
                <code className="text-text-primary font-mono text-[12px]">Chart.csv</code>) را
                انتخاب کنید.
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer whitespace-nowrap">
                  <Upload className="w-4 h-4" />
                  <span>آپلود فایل یا چند فایل CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleMultiCsvUpload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSampleGsc}
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[12.5px] font-medium text-text-primary cursor-pointer whitespace-nowrap"
                >
                  بارگذاری نمونه ۳ فایلی سرچ کنسول
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-surface border border-border p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-text-primary">
                <FileSpreadsheet className="w-4 h-4 text-primary shrink-0" />
                <span>دانلود فایل نمونه آماده با فرمت دقیق سرچ کنسول گوگل</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {(['queries', 'pages', 'chart'] as GscTemplateKind[]).map((kind) => {
                  const tpl = GSC_TEMPLATES[kind];
                  return (
                    <div
                      key={kind}
                      className="rounded-xl bg-canvas border border-border p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[12.5px] text-text-primary" dir="ltr">
                          {tpl.fileName}
                        </p>
                        <p
                          className="text-[10.5px] text-text-secondary font-mono truncate mt-0.5"
                          dir="ltr"
                          title={tpl.header}
                        >
                          {tpl.header}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadTemplate(kind)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[11.5px] font-bold transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>دانلود {tpl.fileName}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {emptyFileNotice && (
              <div className="rounded-xl bg-warning-soft/65 border border-warning/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-[12.5px] text-on-warning-soft leading-relaxed">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{emptyFileNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdvancedTab('preset')}
                  className="px-2.5 py-1.5 rounded-lg bg-surface border border-border text-[11.5px] font-bold text-text-primary hover:border-primary cursor-pointer shrink-0"
                >
                  مشاهده بسته‌های آماده
                </button>
              </div>
            )}

            {csvReports.length > 0 && csvParsed.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  {csvReports.map((rep) => (
                    <span
                      key={rep.fileName}
                      className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold ${
                        rep.emptyData
                          ? 'bg-warning-soft/60 border-warning/30 text-on-warning-soft'
                          : 'bg-primary-soft border-primary/25 text-on-primary-soft'
                      }`}
                    >
                      <span dir="ltr">{rep.fileName}</span> ({formatNumber(rep.rowsCount)} ردیف)
                    </span>
                  ))}
                  <span className="text-text-secondary">
                    · مجموع{' '}
                    <strong className="text-text-primary">{formatNumber(csvParsed.length)}</strong>{' '}
                    موضوع آماده افزودن
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addKeywordsBulk(csvParsed);
                    setCsvParsed([]);
                    setCsvReports([]);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>افزودن به جدول تحلیل</span>
                </button>
              </div>
            )}
          </div>
        )}

        {advancedTab === 'preset' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PRESET_PACKS.map((pack) => (
              <div
                key={pack.title}
                className="rounded-xl bg-canvas border border-border p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-[13.5px] text-text-primary">{pack.title}</p>
                  <p className="text-[12px] text-text-secondary mt-1">{pack.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addKeywordsBulk(pack.items)}
                  className="w-full py-2 rounded-xl border border-primary/30 bg-surface hover:bg-primary hover:text-on-primary text-primary text-[12px] font-bold transition-colors cursor-pointer"
                >
                  افزودن این بسته
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Compact GSC Chart.csv Summary Card */}
        {chartSummary && (
          <div className="bg-canvas border border-primary/30 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-[14px] text-text-primary">
                    خلاصه آمار سرچ کنسول ({chartSummary.fileName})
                  </h3>
                  <p className="text-[11.5px] text-text-secondary tabular-nums">
                    بازه {toPersianDigits(chartSummary.daysCount)} روزه:{' '}
                    <span dir="ltr">
                      {chartSummary.startDate} → {chartSummary.endDate}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChartSummary(null)}
                aria-label="بستن کارت آمار سرچ کنسول"
                className="p-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-surface border border-border p-3">
                <span className="text-[11px] text-text-secondary">مجموع کلیک</span>
                <p className="font-bold text-[17px] text-primary tabular-nums mt-0.5">
                  {formatNumber(chartSummary.totalClicks)}
                </p>
              </div>
              <div className="rounded-xl bg-surface border border-border p-3">
                <span className="text-[11px] text-text-secondary">مجموع نمایش</span>
                <p className="font-bold text-[17px] text-text-primary tabular-nums mt-0.5">
                  {formatNumber(chartSummary.totalImpressions)}
                </p>
              </div>
              <div className="rounded-xl bg-surface border border-border p-3">
                <span className="text-[11px] text-text-secondary">نرخ کلیک میانگین</span>
                <p className="font-bold text-[17px] text-geo-teal tabular-nums mt-0.5">
                  {toPersianDigits(chartSummary.avgCtrPct)}٪
                </p>
              </div>
              <div className="rounded-xl bg-surface border border-border p-3">
                <span className="text-[11px] text-text-secondary">میانگین رتبه گوگل</span>
                <p className="font-bold text-[17px] text-text-primary tabular-nums mt-0.5">
                  {toPersianDigits(chartSummary.avgPosition)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Full Keyword Management Table + Search & Filters */}
        <div className="flex flex-col gap-3 pt-3 border-t border-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-[15px] text-text-primary">
                فهرست کامل کلیدواژه‌های پروژه ({formatNumber(filteredKeywords.length)} از{' '}
                {formatNumber(state.keywords.length)} مورد)
              </h3>
              <p className="text-[12px] text-text-secondary mt-0.5 tabular-nums">
                {formatNumber(selectedCount)} کلیدواژه برای ساخت درخت موضوعی انتخاب شده است
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-text-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جست‌وجوی عبارت یا حجم..."
                  className="w-44 sm:w-52 pr-9 pl-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>

              <select
                value={intentFilter}
                onChange={(e) => setIntentFilter(e.target.value as 'all' | KeywordIntent)}
                aria-label="فیلتر هدف جست‌وجو"
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="all">همه هدف‌ها</option>
                <option value="اطلاعاتی">اطلاعاتی</option>
                <option value="تجاری">تجاری</option>
                <option value="تراکنشی">تراکنشی</option>
              </select>
            </div>
          </div>

          {filteredKeywords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center flex flex-col items-center gap-3">
              <p className="text-[13px] text-text-secondary">
                {state.keywords.length === 0
                  ? 'هنوز کلیدواژه‌ای ثبت نشده است. با دکمه «به‌روزرسانی پیشنهادها» در بالا شروع کنید.'
                  : 'کلیدواژه‌ای مطابق با جست‌وجو یا فیلتر فعلی پیدا نشد.'}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setIntentFilter('all');
                  }}
                  className="px-3.5 py-1.5 rounded-xl border border-border bg-surface text-[12px] font-bold text-primary hover:border-primary cursor-pointer"
                >
                  پاک‌سازی جست‌وجو و فیلترها
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-right border-collapse min-w-[600px]">
                <thead className="bg-canvas border-b border-border text-[12px] text-text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-bold w-10">انتخاب</th>
                    <th className="px-4 py-3 font-bold">عبارت کلیدی / موضوع</th>
                    <th className="px-4 py-3 font-bold">حجم / نمایش</th>
                    <th className="px-4 py-3 font-bold">دشواری</th>
                    <th className="px-4 py-3 font-bold">هدف جست‌وجو</th>
                    <th className="px-4 py-3 font-bold text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface text-[13px]">
                  {filteredKeywords.map((kw) => {
                    const diff = difficultyMeta(kw.difficulty);
                    return (
                      <tr key={kw.id} className="hover:bg-canvas/70 transition-colors">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={kw.selected}
                            onChange={() => toggleKeywordSelect(kw.id)}
                            aria-label={`انتخاب ${kw.keyword}`}
                            className="accent-primary w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-text-primary">{kw.keyword}</p>
                          <p className="text-[11px] text-text-muted">{kw.category}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums font-bold text-text-primary">
                          {formatNumber(kw.volume)}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span
                            className={`font-bold ${
                              diff.tone === 'teal'
                                ? 'text-geo-teal'
                                : diff.tone === 'warning'
                                  ? 'text-on-warning-soft'
                                  : 'text-error'
                            }`}
                          >
                            {toPersianDigits(kw.difficulty)} · {diff.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{kw.intent}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(kw)}
                              aria-label={`ویرایش ${kw.keyword}`}
                              className="p-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-text-secondary hover:text-primary cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingItem(kw)}
                              aria-label={`حذف ${kw.keyword}`}
                              className="p-1.5 rounded-lg border border-border bg-canvas hover:bg-error-soft text-error cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CollapsibleAdvanced>

      {/* Add / Edit Keyword Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'ویرایش کلیدواژه' : 'افزودن کلیدواژه جدید'}
      >
        <form onSubmit={handleSaveManual} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عبارت کلیدی</span>
            <input
              type="text"
              required
              autoFocus
              value={form.keyword}
              onChange={(e) => setForm({ ...form, keyword: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          {keywordDoorwayWarning && (
            <div className="rounded-xl border border-warning/45 bg-warning-soft/55 p-3 flex flex-col gap-2.5">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-on-warning-soft shrink-0 mt-0.5" />
                <div className="text-[11.5px] leading-relaxed text-on-warning-soft min-w-0">
                  <p className="font-bold">
                    احتمال صفحهٔ تکراری / درگاهی ({toPersianDigits(keywordDoorwayWarning.similarityPct)}٪ شباهت)
                  </p>
                  <p className="mt-0.5">
                    مشابه صفحهٔ موجود «{keywordDoorwayWarning.matchedTitle}»
                    {keywordDoorwayWarning.detectedPattern
                      ? ` · ${keywordDoorwayWarning.detectedPattern}`
                      : ''}
                    . ساخت صفحهٔ مجزا می‌تواند باعث رقابت داخلی شود.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    notify(
                      `از ساخت کلیدواژهٔ تکراری صرف‌نظر شد؛ پیشنهاد می‌شود محتوای «${keywordDoorwayWarning.matchedTitle}» را تقویت کنید.`,
                      'success'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-warning/45 text-on-warning-soft text-[11.5px] font-bold hover:border-primary hover:text-primary cursor-pointer"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>ادغام با صفحهٔ موجود</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      keyword: suggestReangledTitle(prev.keyword, 1),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11.5px] font-bold hover:bg-primary-hover cursor-pointer"
                >
                  <Sparkle className="w-3.5 h-3.5" />
                  <span>نگه‌داشتن با تغییر زاویهٔ موضوع</span>
                </button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">حجم جست‌وجو</span>
              <input
                type="text"
                inputMode="numeric"
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: e.target.value })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">دشواری (۰ تا ۱۰۰)</span>
              <input
                type="text"
                inputMode="numeric"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">هدف جست‌وجو</span>
              <select
                value={form.intent}
                onChange={(e) => setForm({ ...form, intent: e.target.value as KeywordIntent })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="اطلاعاتی">اطلاعاتی</option>
                <option value="تجاری">تجاری</option>
                <option value="تراکنشی">تراکنشی</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => deletingItem && deleteKeyword(deletingItem.id)}
        title="تأیید حذف کلیدواژه"
        itemLabel={deletingItem?.keyword ?? ''}
      />
    </AppShell>
  );
}
