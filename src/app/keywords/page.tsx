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
  CheckCircle2,
  Check,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { WizardStepper, WizardBottomBar } from '@/components/shared/WizardNav';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { useApp } from '@/context/AppContext';
import type { KeywordIntent, KeywordItem, KeywordSource, KeywordStatus } from '@/types';
import { difficultyMeta, formatNumber, parseNumericInput, toPersianDigits } from '@/utils/format';

type InputMethod = 'ai' | 'csv' | 'preset';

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

const METHOD_CARDS: Array<{
  id: InputMethod;
  title: string;
  desc: string;
  icon: typeof Sparkles;
}> = [
  {
    id: 'ai',
    title: 'ایده با هوش مصنوعی',
    desc: 'موضوع کسب‌وکار را بنویسید تا کلیدواژه‌های پربازده پیشنهاد شوند.',
    icon: Sparkles,
  },
  {
    id: 'csv',
    title: 'ورود فایل سرچ کنسول CSV',
    desc: 'خروجی Queries سرچ کنسول گوگل را بارگذاری و مستقیم تحلیل کنید.',
    icon: Upload,
  },
  {
    id: 'preset',
    title: 'لیست آماده',
    desc: 'از بسته‌های کلیدواژه آمادهٔ حوزه‌های پرتقاضا انتخاب کنید.',
    icon: ListChecks,
  },
];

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
    notify,
  } = useApp();

  // Only show the panel for the selected method
  const [selectedMethod, setSelectedMethod] = useState<InputMethod | null>(null);

  // Method 1: AI state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<Array<Omit<KeywordItem, 'id'>>>([]);

  // Method 2: CSV state
  const [csvFileName, setCsvFileName] = useState('');
  const [csvParsed, setCsvParsed] = useState<Array<Omit<KeywordItem, 'id'>>>([]);

  // Analysis Table Filter & CRUD Modal
  const [search, setSearch] = useState('');
  const [intentFilter, setIntentFilter] = useState<'all' | KeywordIntent>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KeywordItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<KeywordItem | null>(null);
  const [form, setForm] = useState<KeywordFormState>(EMPTY_FORM);

  const filteredKeywords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.keywords.filter((kw) => {
      const matchSearch = !q || kw.keyword.toLowerCase().includes(q);
      const matchIntent = intentFilter === 'all' || kw.intent === intentFilter;
      return matchSearch && matchIntent;
    });
  }, [state.keywords, search, intentFilter]);

  const selectedCount = useMemo(
    () => state.keywords.filter((k) => k.selected).length,
    [state.keywords]
  );

  const handleGenerateAi = () => {
    setAiLoading(true);
    window.setTimeout(() => {
      setAiSuggestions(generateAiKeywordIdeas(aiPrompt));
      setAiLoading(false);
      notify('پیشنهادهای کلیدواژه با هوش مصنوعی آماده شد.', 'info');
    }, 280);
  };

  const handleCsvUpload = (file: File | undefined) => {
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: Array<Omit<KeywordItem, 'id'>> = [];
      lines.slice(0, 20).forEach((line, idx) => {
        const cols = line.split(/[,\t;]+/).map((c) => c.replace(/^"|"$/g, '').trim());
        const query = cols[0];
        if (!query || query.toLowerCase() === 'query' || query.toLowerCase() === 'top queries') {
          return;
        }
        const impressions = Number(cols[2] || cols[1] || 0);
        const vol =
          Number.isFinite(impressions) && impressions > 0 ? Math.round(impressions) : 1400 + idx * 350;
        parsed.push({
          keyword: query,
          volume: vol,
          difficulty: Math.min(68, 22 + (idx % 6) * 7),
          intent: idx % 3 === 0 ? 'تجاری' : idx % 3 === 1 ? 'اطلاعاتی' : 'تراکنشی',
          category: 'سرچ کنسول گوگل',
          status: 'نیاز به محتوا',
          selected: true,
          source: 'gsc',
        });
      });
      if (parsed.length === 0) {
        notify('فایل CSV معتبر نبود؛ لطفاً فایل خروجی Queries سرچ کنسول را انتخاب کنید.', 'warning');
        return;
      }
      setCsvParsed(parsed);
      notify(`${toPersianDigits(parsed.length)} عبارت از فایل CSV خوانده شد.`, 'info');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleLoadSampleGsc = () => {
    syncSearchConsole();
    const mapped: Array<Omit<KeywordItem, 'id'>> = state.gscOpportunities.map((op) => ({
      keyword: op.query,
      volume: op.impressions,
      difficulty: Math.round(op.avgPosition * 3 + 18),
      intent: 'تجاری',
      category: 'فرصت سرچ کنسول',
      status: 'نیاز به محتوا',
      selected: true,
      source: 'gsc',
    }));
    setCsvFileName('gsc-sample-queries.csv');
    setCsvParsed(mapped);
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

  return (
    <AppShell
      title="کلیدواژه و تحلیل فرصت‌ها"
      stepText="گام ۳ از ۶"
      subtitle="یک روش ورودی انتخاب کنید، نتایج ۳ معیاره را بررسی کنید و به خوشه‌بندی بروید"
    >
      <WizardStepper currentStep={2} />

      {/* Step 3A: Select ONE of 3 Input Methods */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div>
          <h2 className="font-bold text-[16px] text-text-primary">
            ۱. روش دریافت کلیدواژه را انتخاب کنید
          </h2>
          <p className="text-[13px] text-text-secondary mt-0.5">
            با کلیک روی هر کارت، فقط پنل همان روش باز می‌شود.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-stretch">
          {METHOD_CARDS.map((card) => {
            const Icon = card.icon;
            const active = selectedMethod === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedMethod((prev) => (prev === card.id ? null : card.id))}
                aria-pressed={active}
                className={`text-right rounded-2xl p-4 sm:p-5 border transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-primary-soft/65 border-primary ring-1 ring-primary/20'
                    : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  {active && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
                </div>
                <div>
                  <p className="font-bold text-[14.5px] text-text-primary">{card.title}</p>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed mt-1">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Method Panel — ONLY the chosen method renders */}
        {selectedMethod === 'ai' && (
          <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-3.5">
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
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer whitespace-nowrap disabled:opacity-70"
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>پیشنهاد کلیدواژه</span>
              </button>
            </div>

            {aiSuggestions.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-text-primary">
                    {formatNumber(aiSuggestions.length)} کلیدواژه پیشنهادی آماده افزودن
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      addKeywordsBulk(aiSuggestions);
                      setAiSuggestions([]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>افزودن همه به جدول تحلیل</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {aiSuggestions.map((item) => (
                    <div
                      key={item.keyword}
                      className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-2 text-[12.5px]"
                    >
                      <span className="font-medium text-text-primary truncate">{item.keyword}</span>
                      <span className="text-text-secondary tabular-nums shrink-0">
                        حجم {formatNumber(item.volume)} · {item.intent}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {selectedMethod === 'csv' && (
          <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[13px] text-text-secondary">
                فایل <strong className="text-text-primary">Queries.csv</strong> خروجی سرچ کنسول گوگل
                را انتخاب کنید یا نمونه آماده را بارگذاری نمایید.
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer whitespace-nowrap">
                  <Upload className="w-4 h-4" />
                  <span>انتخاب فایل CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => handleCsvUpload(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSampleGsc}
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[12.5px] font-medium text-text-primary cursor-pointer whitespace-nowrap"
                >
                  بارگذاری نمونه سرچ کنسول
                </button>
              </div>
            </div>

            {csvFileName && csvParsed.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                <span className="text-[12.5px] text-text-primary">
                  فایل <strong dir="ltr">{csvFileName}</strong> · {formatNumber(csvParsed.length)} عبارت
                  استخراج شد
                </span>
                <button
                  type="button"
                  onClick={() => {
                    addKeywordsBulk(csvParsed);
                    setCsvParsed([]);
                    setCsvFileName('');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>افزودن به جدول تحلیل</span>
                </button>
              </div>
            )}
          </div>
        )}

        {selectedMethod === 'preset' && (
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
      </section>

      {/* Step 3B: Focused 3-Metric Analysis Table (Volume, Difficulty, Intent) */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[16px] text-text-primary">
              ۲. نتیجهٔ تحلیل کلیدواژه‌ها ({formatNumber(state.keywords.length)} مورد)
            </h2>
            <p className="text-[12.5px] text-text-secondary mt-0.5 tabular-nums">
              {formatNumber(selectedCount)} کلیدواژه برای خوشه‌بندی انتخاب شده است
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-text-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جست‌وجوی عبارت..."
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

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[12.5px] font-medium text-text-primary cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن دستی</span>
            </button>
          </div>
        </div>

        {filteredKeywords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center text-[13px] text-text-secondary">
            کلیدواژه‌ای با این فیلتر یافت نشد. از یکی از ۳ روش بالا کلیدواژه اضافه کنید.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-right border-collapse min-w-[600px]">
              <thead className="bg-canvas border-b border-border text-[12px] text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-bold w-10">انتخاب</th>
                  <th className="px-4 py-3 font-bold">عبارت کلیدی</th>
                  <th className="px-4 py-3 font-bold">حجم جست‌وجو</th>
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
                      <td className="px-4 py-3 font-medium text-text-primary">{kw.keyword}</td>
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
      </section>

      <WizardBottomBar
        prevHref="/setup"
        prevLabel="گام قبلی (برند)"
        onNext={() => router.push('/clusters')}
        nextLabel="تأیید و رفتن به خوشه‌بندی"
        helperText={`${formatNumber(selectedCount)} کلیدواژه انتخاب‌شده آماده ساخت پیلار و کلاستر است.`}
      />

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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">حجم جست‌وجو</span>
              <input
                type="number"
                min={0}
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: e.target.value })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">دشواری (۰ تا ۱۰۰)</span>
              <input
                type="number"
                min={0}
                max={100}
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
