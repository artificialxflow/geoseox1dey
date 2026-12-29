'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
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
import { CollapsibleAdvanced } from '@/components/shared/SimpleModeUI';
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

  const workflow = state.workflowProgress ?? {
    brandBookCompleted: false,
    keywordsCompleted: false,
    clustersCompleted: false,
  };

  // Dynamic Next-Action CTA starting cleanly at Brand Book (/setup)
  const nextAction = (() => {
    if (!workflow.brandBookCompleted) {
      return {
        stepNum: 1,
        heading: `معرفی کوتاه کسب‌وکار و کتابچه برند ${activeProject.name}`,
        whatHappensNext:
          'دو خط درباره کسب‌وکار خود می‌نویسید و جئوسئوایکس به‌صورت خودکار لحن برند، مخاطب و مزیت‌های رقابتی را می‌سازد.',
        primaryHref: '/setup',
        loadStudio: false,
      };
    }
    if (!workflow.keywordsCompleted) {
      return {
        stepNum: 2,
        heading: 'انتخاب خودکار کلیدواژه‌های پربازده گوگل',
        whatHappensNext:
          'موضوعات پرتقاضا در گوگل به‌صورت خودکار پیشنهاد می‌شوند و در صورت تمایل می‌توانید فایل سرچ کنسول را هم اضافه کنید.',
        primaryHref: '/keywords',
        loadStudio: false,
      };
    }
    if (!workflow.clustersCompleted) {
      return {
        stepNum: 3,
        heading: 'تأیید درخت موضوعی و ساخت برنامهٔ محتوا',
        whatHappensNext:
          'ساختار مقالات اصلی (پیلار) و فرعی (کلاستر) به‌صورت خودکار آماده و برای تأیید شما نمایش داده می‌شود.',
        primaryHref: '/clusters',
        loadStudio: false,
      };
    }
    if (nextPriorityEntry) {
      return {
        stepNum: 4,
        heading: `تولید خودکار محتوای «${nextPriorityEntry.item.title}»`,
        whatHappensNext:
          'با یک کلیک متن کامل، تصویر شاخص، تنظیمات سئو (بهینه‌سازی گوگل) و فایل راهنمای هوش مصنوعی ساخته می‌شود.',
        primaryHref: '/studio',
        loadStudio: true,
      };
    }
    return {
      stepNum: publishedQueueCount > 0 ? 6 : 5,
      heading: 'تأیید نهایی، اتصال کانال‌ها و انتشار زمان‌بندی‌شده',
      whatHappensNext: `ظرفیت ماهانه شما ${toPersianDigits(quotaPct)}٪ مصرف شده است؛ محتواهای آماده با یک دکمه منتشر و فایل راهنمای هوش مصنوعی (llms.txt) به‌روزرسانی می‌شود.`,
      primaryHref: publishedQueueCount > 0 ? '/publishing#schedule' : '/publishing#channels',
      loadStudio: false,
    };
  })();

  const handleContinueNextAction = () => {
    if (nextAction.loadStudio && nextPriorityEntry) {
      loadTopicIntoStudio(
        nextPriorityEntry.item.title,
        `${nextPriorityEntry.folder.parentCategory} > ${nextPriorityEntry.folder.title}`,
        nextPriorityEntry.item.promptPack,
        nextPriorityEntry.item.researchSource,
        {
          topicId: nextPriorityEntry.item.id,
          isPillar: nextPriorityEntry.item.type === 'pillar',
          isReadyOrApproved:
            nextPriorityEntry.item.status === 'published' ||
            Boolean(nextPriorityEntry.item.promptPack?.approved),
          pageGoal:
            nextPriorityEntry.item.pageGoal ?? nextPriorityEntry.folder.pageGoal ?? 'blog_guide',
        }
      );
    }
    router.push(nextAction.primaryHref);
  };

  return (
    <AppShell
      title="داشبورد و خلاصه وضعیت"
      mobileTitle="داشبورد"
      subtitle={`پروژه فعال: ${activeProject.name} · ${activeProject.domain}`}
    >
      {/* Single Calm "Recommended Next Step" Card with One Primary CTA */}
      <section className="rounded-2xl p-5 sm:p-7 bg-surface border border-border card-elevated flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col gap-2 min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[12px] font-bold text-primary">
              <Compass className="w-4 h-4 shrink-0" />
              <span>
                قدم بعدی پیشنهادی · گام {toPersianDigits(nextAction.stepNum)} از ۶
              </span>
            </div>
            <h2 className="font-bold text-[19px] sm:text-[22px] leading-snug text-text-primary text-balance">
              {nextAction.heading}
            </h2>
            <p className="text-[13.5px] text-text-secondary leading-relaxed">
              {nextAction.whatHappensNext}
            </p>
          </div>

          {/* Single Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleContinueNextAction}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14.5px] font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>ادامهٔ گام بعدی</span>
              <ArrowLeft className="w-4.5 h-4.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Quiet 1-Line Summary Strip */}
        <div className="pt-3.5 border-t border-border flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-text-secondary tabular-nums">
          <span>
            <strong className="text-text-primary">{formatNumber(state.keywords.length)}</strong>{' '}
            کلیدواژه
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-text-primary">{formatNumber(totalTopics)}</strong> موضوع
            در {formatNumber(state.folders.length)} پوشه
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-text-primary">{formatNumber(publishedQueueCount)}</strong>{' '}
            منتشرشده و{' '}
            <strong className="text-primary">{formatNumber(pendingQueueCount)}</strong> در صف
          </span>
          <span aria-hidden="true">·</span>
          <span>
            آمادگی حافظهٔ پروژه:{' '}
            <strong className="text-primary">
              {toPersianDigits(ragMemory.overallReadiness)}٪
            </strong>
          </span>
        </div>
      </section>

      {/* Collapsible Details, KPIs, Charts, Project Smart Memory & Activity */}
      <CollapsibleAdvanced
        title="جزئیات و آمار پروژه"
        subtitle="شاخص‌های کلیدی عملکرد، نمودار روند تولید محتوا، حافظهٔ هوشمند پروژه و وضعیت صف انتشار"
        badgeText="آمار و گزارش (اختیاری)"
      >
        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-1.5">
            <span className="text-[12px] text-text-secondary">کلیدواژه‌های فعال</span>
            <span className="font-bold text-[24px] text-text-primary tabular-nums leading-tight">
              {formatNumber(state.keywords.length)}
            </span>
            <span className="text-[11.5px] text-on-geo-teal-soft font-medium">
              {formatNumber(state.gscOpportunities.length)} فرصت تازه سرچ کنسول گوگل
            </span>
          </div>

          <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-1.5">
            <span className="text-[12px] text-text-secondary">پوشه‌ها و عناوین موضوعی</span>
            <span className="font-bold text-[24px] text-text-primary tabular-nums leading-tight">
              {formatNumber(totalTopics)}
            </span>
            <span className="text-[11.5px] text-text-muted">
              در {formatNumber(state.folders.length)} پوشه اصلی
            </span>
          </div>

          <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-1.5">
            <span className="text-[12px] text-text-secondary">صف انتظار و کانال‌های متصل</span>
            <span className="font-bold text-[24px] text-primary tabular-nums leading-tight">
              {formatNumber(pendingQueueCount)}
            </span>
            <span className="text-[11.5px] text-text-muted">
              {toPersianDigits(connectedCount)} از{' '}
              {toPersianDigits(state.publishSettings.channels.length)} کانال فعال
            </span>
          </div>

          <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-1.5">
            <span className="text-[12px] text-text-secondary">برآورد سفارش‌های در انتظار</span>
            <span className="font-bold text-[18px] leading-8 text-text-primary tabular-nums">
              {formatToman(pendingOrdersTotal)}
            </span>
            <span className="text-[11.5px] text-on-warning-soft font-medium">
              {formatNumber(state.orders.length)} سفارش ثبت‌شده
            </span>
          </div>
        </div>

        {/* Two Compact SVG Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span>روند تولید محتوا در ۶ ماه اخیر</span>
                </h3>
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

          <div className="lg:col-span-5 bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-[15px] text-text-primary">وضعیت صف انتشار</h3>
                <p className="text-[12px] text-text-secondary mt-0.5">
                  تفکیک لحظه‌ای صف بر اساس وضعیت ارسال
                </p>
              </div>
              <Link
                href="/publishing#schedule"
                className="text-[12px] font-medium text-primary hover:underline"
              >
                مدیریت صف
              </Link>
            </div>
            <QueueDonutChart
              published={publishedQueueCount}
              pending={pendingQueueCount}
              failed={failedQueueCount}
            />
          </div>
        </div>

        {/* Project Smart Memory Transparency Section */}
        <div className="bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <Database className="w-4.5 h-4.5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[15px] text-text-primary">
                    حافظهٔ هوشمند پروژه
                  </h3>
                  <span className="text-[12px] font-bold text-primary tabular-nums">
                    · آمادگی حافظه: {toPersianDigits(ragMemory.overallReadiness)}٪
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary mt-0.5">
                  دستیار هوشمند و موتور تولید محتوا به‌صورت زنده از این ۵ منبع برای رعایت لحن
                  برند و پیشنهادهای دقیق استفاده می‌کنند.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                dispatchOpenAssistant({
                  tab: 'chat',
                  prompt: 'وضعیت فعلی پروژه و قدم بعدی من چیست؟',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:border-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>پرسش از دستیار هوشمند</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {ragMemory.sources.map((src) => (
              <Link
                key={src.id}
                href={src.href}
                className="rounded-xl bg-surface border border-border hover:border-primary p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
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
        </div>

        {/* Queue Snapshot + Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-[15px] text-text-primary">آخرین موارد صف انتشار</h3>
              <Link
                href="/services"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>سفارش خدمات اختصاصی</span>
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              {state.queue.slice(0, 4).map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-surface border border-border flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-text-primary leading-snug">{q.title}</p>
                    <p className="text-[11.5px] text-text-muted mt-0.5 tabular-nums">
                      {q.platform} · {formatJalaliDisplay(q.scheduledDateJalali)} · ساعت{' '}
                      {toPersianDigits(q.scheduledTime)}
                    </p>
                  </div>
                  <span
                    className={`text-[11.5px] font-bold shrink-0 ${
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

          <div className="lg:col-span-5 bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-[15px] text-text-primary">آخرین فعالیت‌ها</h3>
              <Link href="/admin" className="text-[12px] font-medium text-primary hover:underline">
                پیگیری سفارش‌ها و مدیریت
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              {state.activities.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-surface border border-border/70 flex flex-col gap-1 text-[12px]"
                >
                  <span className="text-text-primary leading-relaxed">{act.text}</span>
                  <span className="text-text-muted inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {act.timeAgo}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CollapsibleAdvanced>
    </AppShell>
  );
}
