import type { AppState } from '@/types';
import { formatNumber, normalizePersianText, toPersianDigits } from '@/utils/format';
import { buildSiteLlmsTxt } from '@/utils/llmsTxt';
import { scanFoldersForDoorwayAlerts } from '@/utils/doorwayGuard';

export interface RagMemorySource {
  id: string;
  title: string;
  summary: string;
  metricLabel: string;
  readinessPct: number;
  href: string;
  status: 'complete' | 'partial' | 'attention';
}

export type AssistantActionKind =
  | 'navigate'
  | 'scenario_quick_win'
  | 'scenario_topic_authority'
  | 'scenario_multichannel';

export interface AssistantQuickAction {
  label: string;
  href: string;
  kind?: AssistantActionKind;
  customTopic?: string;
  accent?: 'primary' | 'secondary';
}

export interface RagAnswer {
  answer: string;
  sources: string[];
  quickActions?: AssistantQuickAction[];
}

export const ASSISTANT_OPEN_EVENT = 'geoseox:open-assistant';

export const QUICK_START_PROMPTS = [
  'وضعیت فعلی پروژه و قدم بعدی من چیست؟',
  'سرچ کنسول و آنالیتیکس ندارم؛ چطور بسازم و وصل کنم؟',
  'از روی داده‌های سرچ کنسول، چه محتواهایی بسازم یا اصلاح کنم؟',
  'بر اساس بازخوردهای جدید، سناریوی تولید محتوا پیشنهاد بده',
] as const;

export interface OpenAssistantDetail {
  tab?: 'chat' | 'memory';
  prompt?: string;
}

export function dispatchOpenAssistant(detail: OpenAssistantDetail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<OpenAssistantDetail>(ASSISTANT_OPEN_EVENT, { detail }));
}

export function getProjectMemorySources(state: AppState): {
  overallReadiness: number;
  sources: RagMemorySource[];
  connectedStripItems: string[];
  incompleteTopics: Array<{ folderTitle: string; itemTitle: string }>;
  approvedTopicsCount: number;
  readyTopicsCount: number;
  totalTopicsCount: number;
  subtopicsCount: number;
  doorwayAlertsCount: number;
  llmsIncludedCount: number;
} {
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];
  const llmsBundle = buildSiteLlmsTxt(state);
  const doorwayAlerts = scanFoldersForDoorwayAlerts(state.folders);

  // 1. Brand Book completeness
  const brandFields = [
    brandBook.siteName,
    brandBook.siteDescription,
    brandBook.tone,
    brandBook.audience,
    brandBook.advantages,
  ];
  const filledBrand = brandFields.filter((f) => Boolean(f && f.trim().length > 2)).length;
  const brandPct = Math.round((filledBrand / brandFields.length) * 100);

  // 2. Keywords & GSC
  const selectedKw = state.keywords.filter((k) => k.selected).length;
  const gscCount = state.gscOpportunities.length;
  const gscFilesCount = state.gscUploadStatus?.uploadedFiles?.length ?? 0;
  const kwPct =
    state.keywords.length === 0
      ? 20
      : Math.min(
          100,
          Math.round(
            ((selectedKw + Math.min(gscCount, 3) + gscFilesCount) /
              Math.max(state.keywords.length, 4)) *
              100
          )
        );

  // 3. Pillars, Clusters & Level-3 Subtopics
  const incompleteTopics: Array<{ folderTitle: string; itemTitle: string }> = [];
  let totalTopicsCount = 0;
  let approvedTopicsCount = 0;
  let readyTopicsCount = 0;
  let subtopicsCount = 0;

  state.folders.forEach((folder) => {
    folder.items.forEach((item) => {
      totalTopicsCount += 1;
      subtopicsCount += item.subtopics?.length ?? 0;
      if (item.status === 'published') readyTopicsCount += 1;
      if (item.promptPack?.approved) approvedTopicsCount += 1;
      if (item.status !== 'published') {
        incompleteTopics.push({ folderTitle: folder.title, itemTitle: item.title });
      }
    });
  });

  const clusterPct =
    totalTopicsCount === 0
      ? 0
      : Math.min(
          100,
          Math.round(((readyTopicsCount + approvedTopicsCount * 0.6) / totalTopicsCount) * 100)
        );

  // 4. Optimization Log, Studio active doc & llms.txt index
  const doc = state.studioDoc;
  const optLogsCount = state.optimizationLogs?.length ?? 0;
  const studioChecks = [
    doc.title.trim().length > 5,
    doc.directAnswer.trim().length > 15,
    doc.markdownBody.trim().length > 40,
    Boolean(doc.coverImage),
    doc.hasSchema,
    doc.hasLlmsTxt,
  ];
  const studioPct = Math.round(
    (studioChecks.filter(Boolean).length / studioChecks.length) * 100
  );

  // 5. Publishing channels, queue & feedback
  const connectedChannels = state.publishSettings.channels.filter((c) => c.connected).length;
  const publishedQueue = state.queue.filter((q) => q.status === 'published').length;
  const failedQueue = state.queue.filter((q) => q.status === 'failed').length;
  const feedbackCount = state.queue.filter((q) => Boolean(q.feedbackNote?.trim())).length;
  const publishPct =
    state.queue.length === 0
      ? connectedChannels > 0
        ? 55
        : 20
      : Math.min(
          100,
          Math.round(((publishedQueue + connectedChannels) / (state.queue.length + 2)) * 100)
        );

  const sources: RagMemorySource[] = [
    {
      id: 'brand',
      title: 'کتابچه برند و هویت سایت',
      summary: `نوع سایت: ${activeProject.siteType} · لحن: ${brandBook.tone || 'تنظیم‌نشده'}`,
      metricLabel: `${toPersianDigits(filledBrand)} از ۵ بخش تکمیل`,
      readinessPct: brandPct,
      href: '/setup',
      status: brandPct >= 80 ? 'complete' : brandPct >= 50 ? 'partial' : 'attention',
    },
    {
      id: 'keywords',
      title: 'نقشه کلیدواژه‌ها و سرچ کنسول',
      summary:
        gscFilesCount > 0
          ? `${formatNumber(state.keywords.length)} کلیدواژه · فایل‌های آپلودشده: ${state.gscUploadStatus.uploadedFiles.join('، ')}`
          : `${formatNumber(state.keywords.length)} کلیدواژه · ${formatNumber(gscCount)} فرصت سرچ کنسول (بدون فایل CSV جدید)`,
      metricLabel: `${formatNumber(selectedKw)} کلیدواژه منتخب`,
      readinessPct: kwPct,
      href: '/keywords',
      status: state.keywords.length >= 4 ? 'complete' : 'partial',
    },
    {
      id: 'clusters',
      title: 'درخت ۳ سطحی پیلار و کلاسترها',
      summary: `${formatNumber(state.folders.length)} پیلار · ${formatNumber(totalTopicsCount)} عنوان · ${formatNumber(incompleteTopics.length)} نیازمند تولید${doorwayAlerts.length > 0 ? ` · ${formatNumber(doorwayAlerts.length)} هشدار تکراری` : ''}`,
      metricLabel: `${formatNumber(readyTopicsCount)} آماده از ${formatNumber(totalTopicsCount)}`,
      readinessPct: clusterPct,
      href: '/clusters',
      status:
        doorwayAlerts.length > 0
          ? 'attention'
          : incompleteTopics.length === 0 && totalTopicsCount > 0
            ? 'complete'
            : clusterPct >= 45
              ? 'partial'
              : 'attention',
    },
    {
      id: 'optimization',
      title: 'لاگ بهینه‌سازی و ایندکس llms.txt',
      summary: `${formatNumber(optLogsCount)} ثبت بهینه‌سازی · ${formatNumber(llmsBundle.includedCount)} صفحه در llms.txt (${state.publishSettings.llmsSyncStatus === 'synced' ? 'همگام' : 'آماده ارسال'})`,
      metricLabel: `آمادگی سند فعال: ${toPersianDigits(studioPct)}٪`,
      readinessPct: Math.min(100, Math.round((studioPct + (optLogsCount > 0 ? 100 : 50)) / 2)),
      href: '/studio',
      status: studioPct >= 80 && optLogsCount > 0 ? 'complete' : 'partial',
    },
    {
      id: 'publishing',
      title: 'صف انتشار، بازخوردها و کانال‌ها',
      summary: `${formatNumber(publishedQueue)} منتشرشده · ${formatNumber(feedbackCount)} بازخورد فعال${failedQueue > 0 ? ` · ${formatNumber(failedQueue)} خطای صف` : ''}`,
      metricLabel: `${toPersianDigits(connectedChannels)} کانال متصل`,
      readinessPct: publishPct,
      href: '/publishing',
      status: failedQueue > 0 ? 'attention' : publishPct >= 65 ? 'complete' : 'partial',
    },
  ];

  const overallReadiness = Math.round(
    sources.reduce((sum, s) => sum + s.readinessPct, 0) / sources.length
  );

  const connectedStripItems = [
    `کتابچه برند (${activeProject.siteType})`,
    `${formatNumber(state.keywords.length)} کلیدواژه`,
    `${formatNumber(state.folders.length)} پیلار`,
    `${formatNumber(optLogsCount)} لاگ بهینه‌سازی`,
    `${formatNumber(llmsBundle.includedCount)} صفحه llms.txt`,
  ];

  return {
    overallReadiness,
    sources,
    connectedStripItems,
    incompleteTopics,
    approvedTopicsCount,
    readyTopicsCount,
    totalTopicsCount,
    subtopicsCount,
    doorwayAlertsCount: doorwayAlerts.length,
    llmsIncludedCount: llmsBundle.includedCount,
  };
}

export function answerRagQuery(rawQuery: string, state: AppState): RagAnswer {
  const q = normalizePersianText(rawQuery);
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];
  const memory = getProjectMemorySources(state);

  const publishedQueue = state.queue.filter((item) => item.status === 'published');
  const readyQueue = state.queue.filter((item) => item.status === 'ready');
  const failedQueue = state.queue.filter((item) => item.status === 'failed');
  const feedbackItems = state.queue.filter((item) => Boolean(item.feedbackNote?.trim()));
  const connectedChannels = state.publishSettings.channels.filter((c) => c.connected);

  // Sort GSC opportunities by highest impression / lowest CTR potential
  const rankedOpportunities = [...state.gscOpportunities].sort((a, b) => {
    const ctrA = a.clicks / Math.max(a.impressions, 1);
    const ctrB = b.clicks / Math.max(b.impressions, 1);
    return ctrA - ctrB || b.impressions - a.impressions;
  });
  const topRefreshOpp = rankedOpportunities[0];
  const contentGapKeywords = state.keywords.filter(
    (k) => k.status === 'نیاز به محتوا' || k.status === 'در انتظار تحلیل'
  );

  // 1. Step-by-step Setup Guide: GSC + GA4 + Regex Analysis
  if (
    q.includes('ندارم') ||
    q.includes('چطور بسازم') ||
    q.includes('آنالیتیکس') ||
    q.includes('ga4') ||
    q.includes('analytics') ||
    q.includes('ریجکس') ||
    q.includes('regex') ||
    q.includes('نصب سرچ کنسول') ||
    q.includes('راه اندازی')
  ) {
    const uploadNote = state.gscUploadStatus.hasUploadedFiles
      ? `فایل‌های ثبت‌شدهٔ فعلی شما: ${state.gscUploadStatus.uploadedFiles.join('، ')}`
      : 'هنوز فایل CSV سرچ کنسول برای این پروژه آپلود نشده است.';

    return {
      answer: [
        'راهنمای عملی و گام‌به‌گام راه‌اندازی Google Search Console و Google Analytics (GA4):',
        '',
        '۱) راه‌اندازی سرچ کنسول گوگل (Search Console):',
        '• وارد search.google.com/search-console شوید و دامنهٔ سایت را در بخش «URL Prefix» یا «Domain» ثبت کنید.',
        '• مالکیت سایت را با یکی از ۳ روش ساده تأیید کنید: آپلود فایل HTML در ریشهٔ هاست، قرار دادن متاتگ در <head> یا افزودن رکورد TXT در DNS.',
        '• در منوی «Sitemaps» آدرس sitemap.xml سایت را ثبت کنید و از بخش Performance ← Export فایل‌های Queries.csv و Pages.csv را دانلود نمایید.',
        '',
        '۲) راه‌اندازی و اتصال Google Analytics (GA4):',
        '• در analytics.google.com یک Property جدید بسازید و Web Data Stream سایت را ایجاد کنید تا شناسهٔ Measurement ID (با شروع G-XXXX) بگیرید.',
        '• در وردپرس از افزونهٔ Site Kit یا درج کد gtag.js در هدر قالب استفاده کنید (در سایت اختصاصی، کد را در layout اصلی قرار دهید).',
        '• ۴ شاخص کلیدی که باید هفتگی ببینید: کاربران ارگانیک (Organic Search)، نرخ تعامل (Engagement Rate)، صفحات فرود پربازدید (Landing Pages) و تبدیل‌ها (تماس/خرید).',
        '',
        '۳) شکار سؤالات پرامپت‌مانند با ریجکس و انتقال به جئوسئوایکس:',
        '• در فیلتر Query سرچ کنسول روی Custom (regex) بگذارید:',
        '  - عبارت‌های بلند فارسی (۵ کلمه به بالا): ^(\\S+\\s+){4,}\\S+$',
        '  - عبارت‌های بلند انگلیسی (۸ کلمه به بالا): ^(\\S+\\s+){7,}\\S+$',
        '• سپس خروجی CSV را در صفحهٔ کلیدواژه‌ها آپلود کنید تا به درخت موضوعی و استودیو تبدیل شود.',
        '',
        `وضعیت فعلی پروژه «${activeProject.name}»: ${uploadNote}`,
      ].join('\n'),
      sources: ['راهنمای راه‌اندازی سرچ کنسول و GA4', 'وضعیت فایل‌های پروژه'],
      quickActions: [
        {
          label: 'رفتن به آپلود سرچ کنسول و دانلود قالب نمونه',
          href: '/keywords',
          kind: 'navigate',
          accent: 'primary',
        },
      ],
    };
  }

  // 2. Direct GSC Data Analysis -> Refresh Existing Page vs Build New Content
  if (
    q.includes('چه محتواهایی بسازم') ||
    q.includes('اصلاح کنم') ||
    q.includes('داده های سرچ کنسول') ||
    q.includes('داده‌های سرچ کنسول') ||
    q.includes('فرصت') ||
    q.includes('نمایش بالا') ||
    q.includes('کلیک پایین') ||
    (q.includes('سرچ کنسول') && !q.includes('وردپرس'))
  ) {
    const refreshLines = rankedOpportunities.slice(0, 2).map((opp, idx) => {
      const ctr = ((opp.clicks / Math.max(opp.impressions, 1)) * 100).toFixed(1);
      return `${toPersianDigits(idx + 1)}. «${opp.query}» — نمایش ${formatNumber(opp.impressions)} · کلیک ${formatNumber(opp.clicks)} (نرخ کلیک ${toPersianDigits(ctr)}٪ · رتبه ${toPersianDigits(opp.avgPosition)})\n   ← اقدام: اصلاح عنوان سئو (Meta Title) و افزودن پاسخ کوتاه ۴۰ تا ۶۰ کلمه‌ای در بالای صفحه.`;
    });

    const gapLines =
      contentGapKeywords.length > 0
        ? contentGapKeywords
            .slice(0, 2)
            .map(
              (kw, idx) =>
                `${toPersianDigits(idx + 1)}. «${kw.keyword}» (جست‌وجو: ${formatNumber(kw.volume)} · نیت: ${kw.intent}) ← نیاز به پیلار/کلاستر جدید.`
            )
        : ['• تمام کلیدواژه‌های فعلی پوشش داده شده‌اند؛ پیشنهاد می‌شود فایل Pages.csv جدید وارد کنید.'];

    return {
      answer: [
        `تحلیل مستقیم داده‌های سرچ کنسول و کلیدواژه‌های «${activeProject.name}»:`,
        '',
        'الف) صفحات موجود نیازمند اصلاح فوری (نمایش بالا ولی کلیک پایین):',
        ...(refreshLines.length > 0
          ? refreshLines
          : ['• هنوز فرصتی ثبت نشده؛ ابتدا Queries.csv یا Pages.csv را آپلود کنید.']),
        '',
        'ب) شکاف‌های محتوایی برای تولید مقاله و پیلار جدید:',
        ...gapLines,
        '',
        state.gscUploadStatus.hasUploadedFiles
          ? `فایل‌های متصل‌شده: ${state.gscUploadStatus.uploadedFiles.join('، ')}`
          : 'نکته: با آپلود فایل‌های واقعی Queries.csv، Pages.csv و Chart.csv، دقت این تحلیل بر اساس آمار واقعی سایت شما به‌روز می‌شود.',
      ].join('\n'),
      sources: ['نقشه کلیدواژه‌ها و سرچ کنسول', 'درخت ۳ سطحی موضوعی'],
      quickActions: [
        {
          label: 'ارسال به بهینه‌سازی صفحهٔ موجود در استودیو',
          href: '/studio',
          kind: 'scenario_quick_win',
          customTopic: topRefreshOpp?.query,
          accent: 'primary',
        },
        {
          label: 'افزودن شکاف محتوایی به درخت موضوعی',
          href: '/clusters',
          kind: 'scenario_topic_authority',
          customTopic: contentGapKeywords[0]?.keyword || topRefreshOpp?.query,
          accent: 'secondary',
        },
        {
          label: 'رفتن به آپلود سرچ کنسول',
          href: '/keywords',
          kind: 'navigate',
          accent: 'secondary',
        },
      ],
    };
  }

  // 3. Feedback-Driven Content Scenarios (3 Executable Scenarios)
  if (
    q.includes('سناریو') ||
    q.includes('بازخورد') ||
    q.includes('برنامه تولید') ||
    q.includes('پیشنهاد محتوا')
  ) {
    const latestFeedback = feedbackItems[0];
    const topGap = contentGapKeywords[0]?.keyword || topRefreshOpp?.query || 'موضوع جدید کلیدی';
    const latestOpt = state.optimizationLogs[0];

    return {
      answer: [
        `پیشنهاد ۳ سناریوی عملی تولید و به‌روزرسانی محتوا برای «${activeProject.name}» بر اساس بازخوردها و آمار زنده:`,
        latestFeedback
          ? `• آخرین بازخورد ثبت‌شده: «${latestFeedback.feedbackNote}» روی «${latestFeedback.title}»`
          : '• بر اساس آخرین وضعیت صف انتشار، فرصت‌های سرچ کنسول و لاگ بهینه‌سازی:',
        latestOpt
          ? `• آخرین ثبت لاگ بهینه‌سازی: «${latestOpt.title}» (${toPersianDigits(latestOpt.scoreBefore)} ← ${toPersianDigits(latestOpt.scoreAfter)} · ${latestOpt.timestampText})`
          : '',
        '',
        `۱) سناریوی رشد سریع (اصلاح صفحات موجود): تمرکز روی عبارت «${topRefreshOpp?.query || state.studioDoc.title}» با اصلاح عنوان سئو، افزودن پاسخ کوتاه ۴۰ تا ۶۰ کلمه‌ای + FAQ و اجرای اصلاح خودکار تا امتیاز ۹۰+.`,
        `۲) سناریوی پوشش موضوعی (اقتدار ۳ سطحی): ساخت یک پیلار و ۲ کلاستر جدید برای «${topGap}» بر اساس سؤالات کاربران و پژوهش وب (Perplexity روی GapGPT).`,
        `۳) سناریوی انتشار چندکاناله و به‌روزرسانی: اعمال بازخورد اخیر روی صف انتشار، به‌روزرسانی خودکار فایل واحد llms.txt و زمان‌بندی ارسال در وردپرس/API و کانال‌های ایرانی.`,
        '',
        'با کلیک روی هر دکمه زیر، موارد سناریو به‌صورت خودکار به پروژه اضافه می‌شوند و مستقیم به مرحلهٔ اجرا می‌روید:',
      ]
        .filter((line) => line !== undefined)
        .join('\n'),
      sources: ['بازخوردهای صف انتشار', 'فرصت‌های سرچ کنسول', 'لاگ بهینه‌سازی پروژه'],
      quickActions: [
        {
          label: 'تایید سناریوی ۱: اصلاح سریع در استودیو',
          href: '/studio',
          kind: 'scenario_quick_win',
          customTopic: topRefreshOpp?.query,
          accent: 'primary',
        },
        {
          label: 'تایید سناریوی ۲: ساخت پیلار و کلاستر ۳ سطحی',
          href: '/clusters',
          kind: 'scenario_topic_authority',
          customTopic: topGap,
          accent: 'secondary',
        },
        {
          label: 'تایید سناریوی ۳: انتشار چندکاناله و llms.txt',
          href: '/publishing#schedule',
          kind: 'scenario_multichannel',
          accent: 'secondary',
        },
      ],
    };
  }

  // 4. WordPress / API connection guide
  if (q.includes('وردپرس') || q.includes('wordpress') || q.includes('ووکامرس') || q.includes('اتصال')) {
    const wpConnected = connectedChannels.some((c) => c.id === 'wordpress');
    return {
      answer: [
        'راهنمای اتصال سایت وردپرسی یا API اختصاصی به جئوسئوایکس:',
        '۱. وارد بخش «محل انتشار و کانال‌ها» شوید و وردپرس یا درگاه API اختصاصی را انتخاب کنید.',
        '۲. در وردپرس از مسیر «کاربران ← شناسنامه شما ← رمزهای کاربردی» یک رمز جدید بسازید و همراه نام کاربری و نشانی سایت وارد نمایید.',
        '۳. حالت ارسال را بین «ذخیره به‌عنوان پیش‌نویس (Draft)» یا «انتشار مستقیم (Publish)» انتخاب کنید.',
        `وضعیت فعلی پروژه «${activeProject.name}»: وردپرس ${wpConnected ? 'متصل است' : 'هنوز متصل نشده'} و ${toPersianDigits(connectedChannels.length)} کانال فعال دارید.`,
      ].join('\n'),
      sources: ['راهنمای اتصال کانال‌ها', 'تنظیمات انتشار پروژه'],
      quickActions: [
        { label: 'باز کردن تنظیمات انتشار و کانال‌ها', href: '/publishing', kind: 'navigate', accent: 'primary' },
      ],
    };
  }

  // 5. GapGPT / Perplexity unified AI key
  if (
    q.includes('gapgpt') ||
    q.includes('گپ') ||
    q.includes('کلید') ||
    q.includes('پرپلکسیتی') ||
    q.includes('perplexity')
  ) {
    const gap = state.aiSettings.providers.find((p) => p.id === 'gapgpt');
    const hasKey = Boolean(gap?.apiKey?.trim());
    return {
      answer: [
        'تمام قابلیت‌های هوش مصنوعی جئوسئوایکس تنها با یک کلید واحد GapGPT اجرا می‌شوند:',
        `• مدل متن و بهینه‌سازی: ${gap?.model || 'gpt-4o-mini'}`,
        `• مدل پژوهش وب و رقیب‌کاوی: ${state.aiSettings.perplexityModel || 'perplexity/sonar-pro'}`,
        '• نیازی به اشتراک ابزارهای خارجی مثل Semrush یا Ahrefs نیست؛ حسابرسی امتیاز ۱۰۰ و نگهبان صفحات تکراری کاملاً داخلی اجرا می‌شوند.',
        `وضعیت فعلی کلید GapGPT: ${hasKey ? 'ثبت شده و فعال' : 'حالت آزمایشی داخلی (کلید در پنل مدیریت قابل ثبت است)'}.`,
      ].join('\n'),
      sources: ['تنظیمات هوش مصنوعی یکپارچه'],
      quickActions: [{ label: 'تنظیمات هوش مصنوعی در پنل مدیریت', href: '/admin', kind: 'navigate', accent: 'primary' }],
    };
  }

  // 6. Status & Next Step (Default + First Quick Action)
  if (
    q.includes('وضعیت') ||
    q.includes('قدم بعدی') ||
    q.includes('پیشنهاد') ||
    q.includes('چکار کنم') ||
    q.includes('بعدی') ||
    q.includes('گزارش')
  ) {
    const nextSteps: string[] = [];
    const actions: AssistantQuickAction[] = [];

    if (!state.workflowProgress.brandBookCompleted) {
      nextSteps.push('۱. تکمیل و تأیید «کتابچه برند» (لحن، مزیت‌های رقابتی و خطوط قرمز) تا تمام خروجی‌ها با هویت برند شما هم‌راستا شوند.');
      actions.push({ label: 'تکمیل کتابچه برند', href: '/setup', kind: 'navigate', accent: 'primary' });
    }
    if (!state.gscUploadStatus.hasUploadedFiles) {
      nextSteps.push('۲. آپلود فایل‌های واقعی سرچ کنسول (Queries.csv / Pages.csv / Chart.csv) در صفحه کلیدواژه‌ها برای کشف دقیق صفحات کم‌کلیک.');
      actions.push({ label: 'آپلود فایل سرچ کنسول', href: '/keywords', kind: 'navigate', accent: actions.length === 0 ? 'primary' : 'secondary' });
    }
    if (memory.doorwayAlertsCount > 0) {
      nextSteps.push(`۳. بررسی ${formatNumber(memory.doorwayAlertsCount)} هشدار «صفحه تکراری / درگاهی» در درخت موضوعی برای جلوگیری از افت سئو.`);
      actions.push({ label: 'رفع هشدار در درخت موضوعی', href: '/clusters', kind: 'navigate', accent: 'secondary' });
    } else if (memory.incompleteTopics.length > 0) {
      const firstIncomplete = memory.incompleteTopics[0];
      nextSteps.push(`۳. تولید یا اصلاح موضوع «${firstIncomplete.itemTitle}» در استودیو و رساندن امتیاز داخلی آن به ۹۰+.`);
      actions.push({ label: 'ورود به استودیو و اصلاح خودکار', href: '/studio', kind: 'navigate', accent: actions.length === 0 ? 'primary' : 'secondary' });
    }
    if (failedQueue.length > 0) {
      nextSteps.push(`۴. بررسی ${formatNumber(failedQueue.length)} مورد ناموفق در صف انتشار و همگام‌سازی فایل llms.txt.`);
      actions.push({ label: 'مدیریت صف انتشار', href: '/publishing#schedule', kind: 'navigate', accent: 'secondary' });
    }

    if (actions.length === 0) {
      actions.push({ label: 'تولید و بهینه‌سازی در استودیو', href: '/studio', kind: 'navigate', accent: 'primary' });
    }

    return {
      answer: [
        `گزارش زندهٔ پروژه «${activeProject.name}» (${activeProject.siteType} · ${activeProject.domain}):`,
        `• آمادگی کلی حافظهٔ پروژه: ${toPersianDigits(memory.overallReadiness)}٪`,
        `• کتابچه برند: لحن «${brandBook.tone || 'تخصصی'}»`,
        `• کلیدواژه‌ها و سرچ کنسول: ${formatNumber(state.keywords.length)} کلیدواژه · ${formatNumber(state.gscOpportunities.length)} فرصت پرتکرار`,
        `• درخت موضوعی ۳ سطحی: ${formatNumber(state.folders.length)} پیلار · ${formatNumber(memory.totalTopicsCount)} عنوان (${formatNumber(memory.incompleteTopics.length)} ناتمام)`,
        `• حافظهٔ بهینه‌سازی و llms.txt: ${formatNumber(state.optimizationLogs.length)} رکورد در لاگ بهینه‌سازی · ${formatNumber(memory.llmsIncludedCount)} صفحه در llms.txt`,
        `• صف انتشار: ${formatNumber(publishedQueue.length)} منتشرشده · ${formatNumber(readyQueue.length)} آماده ارسال · ${formatNumber(failedQueue.length)} خطادار`,
        '',
        'قدم‌های بعدی پیشنهادی شما:',
        ...(nextSteps.length > 0
          ? nextSteps
          : ['• پروژه در وضعیت عالی است؛ پیشنهاد می‌کنم یک سناریوی جدید تولید محتوا اجرا کنید.']),
      ].join('\n'),
      sources: memory.sources.map((s) => s.title),
      quickActions: actions.slice(0, 3),
    };
  }

  // 7. Incomplete topics / Pillars / Doorway check
  if (q.includes('پیلار') || q.includes('کلاستر') || q.includes('درگاهی') || q.includes('تکراری') || q.includes('ناتمام')) {
    const sample = memory.incompleteTopics.slice(0, 4);
    const listText =
      sample.length > 0
        ? sample
            .map((t, i) => `${toPersianDigits(i + 1)}. «${t.itemTitle}» (پیلار: ${t.folderTitle})`)
            .join('\n')
        : 'همه پیلارها و کلاسترهای پروژه تکمیل شده‌اند.';

    return {
      answer: [
        `وضعیت ساختار ۳ سطحی درخت موضوعی «${activeProject.name}»:`,
        `• ${formatNumber(state.folders.length)} پیلار و ${formatNumber(memory.totalTopicsCount)} عنوان (${formatNumber(memory.readyTopicsCount)} آماده · ${formatNumber(memory.incompleteTopics.length)} ناتمام)`,
        `• وضعیت نگهبان صفحات تکراری و درگاهی: ${memory.doorwayAlertsCount > 0 ? `${formatNumber(memory.doorwayAlertsCount)} مورد مشکوک نیازمند ادغام یا تغییر زاویه` : 'بدون صفحهٔ تکراری یا درگاهی'}`,
        '',
        'عناوین اولویت‌دار برای تولید:',
        listText,
      ].join('\n'),
      sources: ['درخت ۳ سطحی موضوعی', 'نگهبان صفحات تکراری و درگاهی'],
      quickActions: [
        { label: 'مدیریت درخت موضوعی و هدف صفحه', href: '/clusters', kind: 'navigate', accent: 'primary' },
        { label: 'ورود به استودیو', href: '/studio', kind: 'navigate', accent: 'secondary' },
      ],
    };
  }

  // 8. Optimization log / Audit score
  if (q.includes('امتیاز') || q.includes('لاگ') || q.includes('حسابرسی') || q.includes('بهینه')) {
    const recentLogs = state.optimizationLogs.slice(0, 3);
    return {
      answer: [
        `گزارش لاگ بهینه‌سازی و حسابرسی داخلی سئو و GEO برای «${activeProject.name}»:`,
        recentLogs.length > 0
          ? recentLogs
              .map(
                (log, i) =>
                  `${toPersianDigits(i + 1)}. «${log.title}» — امتیاز ${toPersianDigits(log.scoreBefore)} ← ${toPersianDigits(log.scoreAfter)} (${log.timestampText})`
              )
              .join('\n')
          : 'هنوز اصلاح خودکاری ثبت نشده است. در استودیو می‌توانید با یک کلیک امتیاز مقاله را به ۹۰+ برسانید.',
      ].join('\n'),
      sources: ['لاگ بهینه‌سازی پروژه', 'حسابرسی داخلی سئو و GEO'],
      quickActions: [
        { label: 'باز کردن استودیو و اصلاح خودکار تا ۹۰+', href: '/studio', kind: 'navigate', accent: 'primary' },
      ],
    };
  }

  // Fallback smart response
  return {
    answer: [
      `پاسخ بر اساس حافظهٔ زندهٔ پروژه «${activeProject.name}» (${activeProject.domain}):`,
      `• آمادگی کلی حافظه: ${toPersianDigits(memory.overallReadiness)}٪ (${memory.connectedStripItems.join(' · ')})`,
      'می‌توانید از من بخواهید:',
      '۱. وضعیت پروژه و قدم بعدی دقیق را بگویم،',
      '۲. راه‌اندازی Google Search Console و GA4 را قدم‌به‌قدم آموزش دهم،',
      '۳. از روی سرچ کنسول بگویم کدام صفحه اصلاح شود و چه محتوای تازه‌ای بسازید،',
      '۴. بر اساس بازخوردهای جدید، سناریوی قابل اجرای تولید محتوا پیشنهاد دهم.',
    ].join('\n'),
    sources: ['حافظهٔ هوشمند پروژه'],
    quickActions: [
      { label: 'دریافت تحلیل سرچ کنسول', href: '/keywords', kind: 'navigate', accent: 'primary' },
      { label: 'اجرای اصلاح سریع در استودیو', href: '/studio', kind: 'scenario_quick_win', accent: 'secondary' },
    ],
  };
}
