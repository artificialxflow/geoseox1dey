'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  SlidersHorizontal,
  SearchCheck,
  FolderTree,
  FileEdit,
  Send,
  ArrowLeft,
  Wrench,
  Clock,
  CheckCircle2,
  Compass,
  TrendingUp,
  Database,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ContentTrendChart, QueueDonutChart } from '@/components/shared/Charts';
import { useApp } from '@/context/AppContext';
import { formatNumber, formatToman, toPersianDigits } from '@/utils/format';
import { formatJalaliDisplay } from '@/utils/jalali';
import { dispatchOpenAssistant, getProjectMemorySources } from '@/utils/ragEngine';

export default function DashboardPage() {
  const router = useRouter();
  const { state, loadTopicIntoStudio } = useApp();
  const activeProject = state.projects[state.activeProjectId];
  const connectedCount = state.publishSettings.channels.filter((c) => c.connected).length;
  const totalTopics = state.folders.reduce((sum, f) => sum + f.items.length, 0);
  const ragMemory = getProjectMemorySources(state);

  const publishedQueueCount = state.queue.filter((q) => q.status === 'published').length;
  const pendingQueueCount = state.queue.filter(
    (q) => q.status === 'ready' || q.status === 'sending'
  ).length;
  const failedQueueCount = state.queue.filter((q) => q.status === 'failed').length;

  const pendingOrdersTotal = state.orders
    .filter((o) => o.status === 'pending')
    .reduce((sum, o) => sum + o.basePriceToman, 0);

  // Pick next priority topic from folders (needs-content first, then draft)
  const nextPriorityEntry = (() => {
    for (const folder of state.folders) {
      const target = folder.items.find((it) => it.status === 'needs-content');
      if (target) return { folder, item: target };
    }
    for (const folder of state.folders) {
      const target = folder.items.find((it) => it.status === 'draft');
      if (target) return { folder, item: target };
    }
    return null;
  })();

  const quotaPct = Math.min(
    100,
    Math.round((activeProject.quotaUsed / Math.max(activeProject.quotaTotal, 1)) * 100)
  );

  // Dynamic step states (all steps remain unlocked and clickable)
  const steps = [
    {
      num: '۱ و ۲',
      title: 'نوع سایت و کتابچه برند',
      desc: 'هویت، لحن و مخاطب برند تنظیم شده است.',
      href: '/setup',
      icon: SlidersHorizontal,
      status: 'done' as const,
    },
    {
      num: '۳',
      title: 'کلیدواژه و سرچ کنسول گوگل',
      desc: `${formatNumber(state.keywords.length)} کلیدواژه و ${formatNumber(state.gscOpportunities.length)} فرصت آماده.`,
      href: '/keywords',
      icon: SearchCheck,
      status: 'done' as const,
    },
    {
      num: '۴',
      title: 'درخت موضوعی و پوشه‌ها',
      desc: `${formatNumber(state.folders.length)} پوشه با ${formatNumber(totalTopics)} موضوع.`,
      href: '/clusters',
      icon: FolderTree,
      status: nextPriorityEntry ? ('current' as const) : ('done' as const),
    },
    {
      num: '۵',
      title: 'استودیوی تولید محتوا',
      desc: 'نگارش متن، پاسخ کوتاه هوش مصنوعی و پیش‌نمایش زنده.',
      href: '/studio',
      icon: FileEdit,
      status: 'next' as const,
    },
    {
      num: '۶',
      title: 'انتشار و کانال‌های ایرانی',
      desc: `${toPersianDigits(connectedCount)} کانال فعال و زمان‌بندی به وقت تهران.`,
      href: '/publishing',
      icon: Send,
      status: 'next' as const,
    },
  ];

  const completedStepsCount = steps.filter((s) => s.status === 'done').length;
  const overallProgress = Math.round(((completedStepsCount + 0.5) / steps.length) * 100);

  const handleContinueNextAction = () => {
    if (nextPriorityEntry) {
      loadTopicIntoStudio(
        nextPriorityEntry.item.title,
        `${nextPriorityEntry.folder.parentCategory} > ${nextPriorityEntry.folder.title}`
      );
    }
    router.push('/studio');
  };

  return (
    <AppShell
      title="داشبورد و خلاصه وضعیت"
      subtitle={`پروژه فعال: ${activeProject.name} · ${activeProject.domain}`}
    >
      {/* Clean Single-Elevation Next-Action Card */}
      <section className="rounded-2xl p-5 sm:p-6 bg-surface border border-border card-elevated flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-col gap-2 min-w-0 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[12px] font-bold text-geo-teal">
            <Compass className="w-4 h-4 shrink-0" />
            <span>اقدام بعدی پیشنهادی</span>
          </div>
          <h2 className="font-bold text-[18px] sm:text-[21px] leading-snug text-text-primary text-balance">
            {nextPriorityEntry
              ? `تکمیل محتوای گام ۴ — ${nextPriorityEntry.item.title}`
              : 'همه موضوعات اولویت‌دار تکمیل شده‌اند — صف انتشار را بررسی کنید'}
          </h2>
          <p className="text-[13px] text-text-secondary leading-relaxed">
            {nextPriorityEntry
              ? `این عنوان در پیلار «${nextPriorityEntry.folder.title}» قرار دارد و تکمیل آن پوشش موضوعی ${activeProject.name} را کامل‌تر می‌کند.`
              : `ظرفیت مصرف ماهانه شما ${toPersianDigits(quotaPct)}٪ است؛ می‌توانید کلیدواژه‌های تازه اضافه کنید.`}
          </p>

          <div className="flex items-center gap-3 pt-1 max-w-md">
            <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
              <div
                className="h-full rounded-full bg-geo-teal transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <span className="text-[12px] font-bold text-text-primary tabular-nums shrink-0">
              پیشرفت کل: {toPersianDigits(overallProgress)}٪
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleContinueNextAction}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>ادامه در استودیو</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Link
            href="/clusters"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-text-primary text-[13px] font-medium transition-colors whitespace-nowrap"
          >
            <span>بازبینی درخت موضوعی</span>
          </Link>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1.5">
          <span className="text-[12px] text-text-secondary">کلیدواژه‌های فعال</span>
          <span className="font-bold text-[26px] text-text-primary tabular-nums leading-tight">
            {formatNumber(state.keywords.length)}
          </span>
          <span className="text-[12px] text-on-geo-teal-soft font-medium">
            {formatNumber(state.gscOpportunities.length)} فرصت تازه سرچ کنسول گوگل
          </span>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1.5">
          <span className="text-[12px] text-text-secondary">پوشه‌ها و عناوین موضوعی</span>
          <span className="font-bold text-[26px] text-text-primary tabular-nums leading-tight">
            {formatNumber(totalTopics)}
          </span>
          <span className="text-[12px] text-text-muted">
            در {formatNumber(state.folders.length)} پوشه اصلی
          </span>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1.5">
          <span className="text-[12px] text-text-secondary">صف انتظار و کانال‌های متصل</span>
          <span className="font-bold text-[26px] text-primary tabular-nums leading-tight">
            {formatNumber(pendingQueueCount)}
          </span>
          <span className="text-[12px] text-text-muted">
            {toPersianDigits(connectedCount)} از{' '}
            {toPersianDigits(state.publishSettings.channels.length)} کانال فعال
          </span>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1.5">
          <span className="text-[12px] text-text-secondary">برآورد سفارش‌های در انتظار</span>
          <span className="font-bold text-[19px] leading-9 text-text-primary tabular-nums">
            {formatToman(pendingOrdersTotal)}
          </span>
          <span className="text-[12px] text-on-warning-soft font-medium">
            {formatNumber(state.orders.length)} سفارش ثبت‌شده
          </span>
        </div>
      </section>

      {/* Two Compact SVG Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[16px] text-text-primary flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>روند تولید محتوا در ۶ ماه اخیر</span>
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                تعداد مقالات و صفحات محصول بهینه‌سازی‌شده در هر ماه
              </p>
            </div>
            <span className="text-[12px] font-bold text-on-geo-teal-soft tabular-nums">
              +۴۸٪ رشد فصلی
            </span>
          </div>
          <ContentTrendChart />
        </div>

        <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[16px] text-text-primary">وضعیت صف انتشار</h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                تفکیک لحظه‌ای صف بر اساس وضعیت ارسال
              </p>
            </div>
            <Link href="/publishing" className="text-[12px] font-medium text-primary hover:underline">
              مدیریت صف
            </Link>
          </div>
          <QueueDonutChart
            published={publishedQueueCount}
            pending={pendingQueueCount}
            failed={failedQueueCount}
          />
        </div>
      </section>

      {/* Project Smart Memory (RAG) Transparency Section */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-[16.5px] text-text-primary">
                  حافظه هوشمند پروژه (RAG)
                </h2>
                <span className="px-2.5 py-0.5 rounded-md bg-primary-tint text-on-primary-soft text-[11px] font-bold tabular-nums">
                  آمادگی حافظه: {toPersianDigits(ragMemory.overallReadiness)}٪
                </span>
              </div>
              <p className="text-[12.5px] text-text-secondary mt-0.5">
                دستیار هوشمند و موتور تولید محتوا به‌صورت زنده از این ۵ منبع پروژه برای پاسخ‌گویی و
                رعایت لحن برند تغذیه می‌شوند.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                dispatchOpenAssistant({
                  tab: 'chat',
                  prompt: 'گزارش وضعیت پروژه و پیشنهاد قدم بعدی',
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>دریافت گزارش از دستیار هوشمند</span>
            </button>
            <button
              type="button"
              onClick={() => dispatchOpenAssistant({ tab: 'memory' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer"
            >
              <span>نمایش در پنجره چت‌بات</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ragMemory.sources.map((src) => (
            <Link
              key={src.id}
              href={src.href}
              className="rounded-xl bg-canvas border border-border hover:border-primary p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold text-[12.5px] text-text-primary leading-snug">
                  {src.title}
                </span>
                {src.status === 'complete' ? (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                ) : src.status === 'attention' ? (
                  <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-geo-teal shrink-0 mt-0.5" />
                )}
              </div>

              <p className="text-[11.5px] text-text-secondary leading-relaxed line-clamp-2">
                {src.summary}
              </p>

              <div className="flex flex-col gap-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-text-secondary">{src.metricLabel}</span>
                  <span className="font-bold text-primary">
                    {toPersianDigits(src.readinessPct)}٪
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(8, src.readinessPct)}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Unlocked 6-Step Progress Bar */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-[17px] text-text-primary">
              مسیر ۶ مرحله‌ای تولید و انتشار (آزاد و بدون قفل)
            </h2>
            <p className="text-[13px] text-text-secondary mt-0.5">
              سبز تیره: تکمیل‌شده · سبز زمردی: گام فعلی · خنثی: مراحل بعدی — در هر لحظه آزادانه جابه‌جا شوید.
            </p>
          </div>
          <Link
            href="/setup"
            className="text-[13px] font-medium text-primary hover:underline whitespace-nowrap"
          >
            ویرایش کتابچه برند
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {steps.map((step) => {
            const Icon = step.icon;
            const isDone = step.status === 'done';
            const isCurrent = step.status === 'current';
            return (
              <Link
                key={step.href}
                href={step.href}
                className={`group rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                  isDone
                    ? 'bg-geo-teal-soft/35 border-geo-teal/30 hover:border-geo-teal'
                    : isCurrent
                      ? 'bg-primary-soft/65 border-primary hover:border-primary-hover'
                      : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-geo-teal text-on-geo-teal'
                        : isCurrent
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      isDone
                        ? 'text-on-geo-teal-soft'
                        : isCurrent
                          ? 'text-primary'
                          : 'text-text-muted'
                    }`}
                  >
                    گام {step.num}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-[13.5px] text-text-primary leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-[12px] text-text-secondary mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <span
                  className={`text-[11px] font-bold inline-flex items-center gap-1 ${
                    isDone
                      ? 'text-on-geo-teal-soft'
                      : isCurrent
                        ? 'text-primary'
                        : 'text-text-secondary group-hover:text-primary'
                  }`}
                >
                  <span>
                    {isDone ? 'تکمیل‌شده · بازبینی' : isCurrent ? 'گام فعلی · ادامه' : 'ورود به بخش'}
                  </span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Queue Snapshot + Activity + Custom Services CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-[16px] text-text-primary">آخرین موارد صف انتشار</h2>
            <Link href="/services" className="inline-flex items-center gap-1 text-[12px] font-medium text-violet hover:underline">
              <Wrench className="w-3.5 h-3.5" />
              <span>سفارش خدمات اختصاصی</span>
            </Link>
          </div>
          <div className="flex flex-col gap-2.5">
            {state.queue.slice(0, 4).map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-xl bg-canvas border border-border flex flex-wrap items-center justify-between gap-2 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-text-primary truncate">{q.title}</p>
                  <p className="text-[12px] text-text-muted mt-0.5 tabular-nums">
                    {q.platform} · {formatJalaliDisplay(q.scheduledDateJalali)} · ساعت{' '}
                    {toPersianDigits(q.scheduledTime)}
                  </p>
                </div>
                <span
                  className={`text-[12px] font-bold shrink-0 ${
                    q.status === 'published'
                      ? 'text-on-geo-teal-soft'
                      : q.status === 'failed'
                        ? 'text-error'
                        : 'text-on-warning-soft'
                  }`}
                >
                  {q.status === 'published'
                    ? 'منتشرشده'
                    : q.status === 'failed'
                      ? 'نیاز به بررسی'
                      : q.status === 'sending'
                        ? 'در حال ارسال'
                        : 'آماده ارسال'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-[16px] text-text-primary">آخرین فعالیت‌ها</h2>
            <Link href="/admin" className="text-[12px] font-medium text-primary hover:underline">
              پنل مدیریت
            </Link>
          </div>
          <div className="flex flex-col gap-2.5">
            {state.activities.slice(0, 5).map((act) => (
              <div key={act.id} className="p-3 rounded-xl bg-canvas border border-border/70 flex flex-col gap-1 text-[12px]">
                <span className="text-text-primary leading-relaxed">{act.text}</span>
                <span className="text-text-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {act.timeAgo}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
