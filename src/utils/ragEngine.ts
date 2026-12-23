import type { AppState } from '@/types';
import { formatNumber, toPersianDigits } from '@/utils/format';

export interface RagMemorySource {
  id: string;
  title: string;
  summary: string;
  metricLabel: string;
  readinessPct: number;
  href: string;
  status: 'complete' | 'partial' | 'attention';
}

export interface RagAnswer {
  answer: string;
  sources: string[];
  quickActions?: Array<{ label: string; href: string }>;
}

export const ASSISTANT_OPEN_EVENT = 'geoseox:open-assistant';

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
  incompleteTopics: Array<{ folderTitle: string; itemTitle: string }>;
  approvedTopicsCount: number;
  readyTopicsCount: number;
  totalTopicsCount: number;
} {
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];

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
  const kwPct =
    state.keywords.length === 0
      ? 20
      : Math.min(100, Math.round(((selectedKw + Math.min(gscCount, 3)) / Math.max(state.keywords.length, 4)) * 100));

  // 3. Pillars & Clusters
  const incompleteTopics: Array<{ folderTitle: string; itemTitle: string }> = [];
  let totalTopicsCount = 0;
  let approvedTopicsCount = 0;
  let readyTopicsCount = 0;

  state.folders.forEach((folder) => {
    folder.items.forEach((item) => {
      totalTopicsCount += 1;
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

  // 4. Studio active doc & llms.txt
  const doc = state.studioDoc;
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

  // 5. Publishing channels & queue
  const connectedChannels = state.publishSettings.channels.filter((c) => c.connected).length;
  const publishedQueue = state.queue.filter((q) => q.status === 'published').length;
  const failedQueue = state.queue.filter((q) => q.status === 'failed').length;
  const publishPct =
    state.queue.length === 0
      ? connectedChannels > 0
        ? 55
        : 20
      : Math.min(
          100,
          Math.round(
            ((publishedQueue + connectedChannels) / (state.queue.length + 2)) * 100
          )
        );

  const sources: RagMemorySource[] = [
    {
      id: 'brand',
      title: 'کتابچه برند و هویت سایت',
      summary: `${brandBook.siteName || activeProject.name} · لحن: ${brandBook.tone || 'تنظیم‌نشده'}`,
      metricLabel: `${toPersianDigits(filledBrand)} از ۵ بخش تکمیل`,
      readinessPct: brandPct,
      href: '/setup',
      status: brandPct >= 80 ? 'complete' : brandPct >= 50 ? 'partial' : 'attention',
    },
    {
      id: 'keywords',
      title: 'کلیدواژه‌ها و سرچ کنسول گوگل',
      summary: `${formatNumber(selectedKw)} کلیدواژه منتخب و ${formatNumber(gscCount)} فرصت سرچ کنسول`,
      metricLabel: `${formatNumber(state.keywords.length)} کلیدواژه ثبت‌شده`,
      readinessPct: kwPct,
      href: '/keywords',
      status: state.keywords.length >= 4 ? 'complete' : 'partial',
    },
    {
      id: 'clusters',
      title: 'درخت پیلار و کلاسترها',
      summary: `${formatNumber(readyTopicsCount)} آماده · ${formatNumber(approvedTopicsCount)} پرامپت تأییدشده · ${formatNumber(incompleteTopics.length)} ناتمام`,
      metricLabel: `${formatNumber(state.folders.length)} پیلار · ${formatNumber(totalTopicsCount)} موضوع`,
      readinessPct: clusterPct,
      href: '/clusters',
      status:
        incompleteTopics.length === 0 && totalTopicsCount > 0
          ? 'complete'
          : clusterPct >= 45
            ? 'partial'
            : 'attention',
    },
    {
      id: 'studio',
      title: 'محتوای فعال استودیو و llms.txt',
      summary: `مقاله فعال: ${doc.title}`,
      metricLabel: `آمادگی GEO: ${toPersianDigits(studioPct)}٪`,
      readinessPct: studioPct,
      href: '/studio',
      status: studioPct >= 80 ? 'complete' : 'partial',
    },
    {
      id: 'publishing',
      title: 'صف انتشار و کانال‌های متصل',
      summary: `${toPersianDigits(connectedChannels)} کانال متصل · ${formatNumber(publishedQueue)} منتشرشده${failedQueue > 0 ? ` · ${formatNumber(failedQueue)} نیازمند بررسی` : ''}`,
      metricLabel: `${formatNumber(state.queue.length)} مورد در صف`,
      readinessPct: publishPct,
      href: '/publishing',
      status: failedQueue > 0 ? 'attention' : publishPct >= 65 ? 'complete' : 'partial',
    },
  ];

  const overallReadiness = Math.round(
    sources.reduce((sum, s) => sum + s.readinessPct, 0) / sources.length
  );

  return {
    overallReadiness,
    sources,
    incompleteTopics,
    approvedTopicsCount,
    readyTopicsCount,
    totalTopicsCount,
  };
}

export function answerRagQuery(rawQuery: string, state: AppState): RagAnswer {
  const q = rawQuery.trim().toLowerCase();
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];
  const memory = getProjectMemorySources(state);

  const publishedQueue = state.queue.filter((item) => item.status === 'published').length;
  const readyQueue = state.queue.filter((item) => item.status === 'ready').length;
  const failedQueue = state.queue.filter((item) => item.status === 'failed').length;
  const connectedChannels = state.publishSettings.channels.filter((c) => c.connected);

  // 1. Guide: Search Console CSV upload
  if (
    q.includes('سرچ کنسول') ||
    q.includes('csv') ||
    q.includes('آپلود') ||
    q.includes('بارگذاری') ||
    q.includes('gsc')
  ) {
    return {
      answer: [
        'برای بارگذاری فایل CSV سرچ کنسول گوگل در جئوسئوایکس، مراحل زیر را انجام دهید:',
        '۱. وارد گام ۳ («تحقیق کلیدواژه») شوید.',
        '۲. در بخش «ورود داده از سرچ کنسول گوگل»، فایل خروجی CSV (ستون‌های Query، Clicks، Impressions) را انتخاب یا آپلود کنید.',
        '۳. سیستم به‌طور خودکار کلیدواژه‌های پرتکرار و فرصت‌های رتبه دوم گوگل را استخراج می‌کند و می‌توانید با یک کلیک آن‌ها را به فهرست کلیدواژه‌های منتخب اضافه کنید.',
        `در پروژه فعلی (${activeProject.name}) هم‌اکنون ${formatNumber(state.keywords.length)} کلیدواژه و ${formatNumber(state.gscOpportunities.length)} فرصت سرچ کنسول در حافظه پروژه ثبت شده است.`,
      ].join('\n'),
      sources: ['راهنمای سیستم (گام ۳)', 'حافظه کلیدواژه‌ها و سرچ کنسول'],
      quickActions: [{ label: 'ورود به گام کلیدواژه و سرچ کنسول', href: '/keywords' }],
    };
  }

  // 2. Guide: WordPress connection
  if (q.includes('وردپرس') || q.includes('wordpress') || q.includes('ووکامرس') || q.includes('اتصال')) {
    const wpConnected = connectedChannels.some((c) => c.id === 'wordpress');
    return {
      answer: [
        'برای اتصال سایت وردپرسی به جئوسئوایکس جهت انتشار خودکار:',
        '۱. وارد گام ۶ («انتشار و کانال‌ها») شوید و روش اتصال را روی «وردپرس و ووکامرس» بگذارید.',
        '۲. در پیشخوان وردپرس خود به مسیر «کاربران ← شناسنامه شما ← رمزهای کاربردی (Application Passwords)» بروید و یک رمز جدید برای GeoSEOx بسازید.',
        '۳. آدرس دامنه، نام کاربری مدیر و رمز کاربردی را در تنظیمات اتصال وارد و ذخیره کنید.',
        `وضعیت فعلی پروژه «${activeProject.name}»: وردپرس ${wpConnected ? 'متصل است' : 'هنوز متصل نشده'} و مجموعاً ${toPersianDigits(connectedChannels.length)} کانال فعال دارید.`,
      ].join('\n'),
      sources: ['راهنمای سیستم (گام ۶)', 'وضعیت کانال‌های انتشار پروژه'],
      quickActions: [{ label: 'تنظیم اتصال وردپرس و صف انتشار', href: '/publishing' }],
    };
  }

  // 3. Guide: Pillar vs Cluster concept
  if (q.includes('پیلار') && (q.includes('چیست') || q.includes('فرق') || q.includes('تفاوت') || q.includes('کلاستر چیست'))) {
    return {
      answer: [
        'تفاوت پیلار (Pillar) و کلاستر (Cluster) در معماری سئو و GEO:',
        '• پیلار (صفحه ستون): یک راهنمای جامع و مرجع درباره یک موضوع اصلی است که تمام ابعاد موضوع را پوشش می‌دهد.',
        '• کلاستر (مقاله خوشه‌ای): مقاله‌های تخصصی و متمرکز روی سؤالات جزئی‌تر کاربران هستند که هرکدام با لینک داخلی مستقیم به صفحه پیلار متصل می‌شوند.',
        `در پروژه «${activeProject.name}»، شما ${formatNumber(state.folders.length)} پیلار و ${formatNumber(memory.totalTopicsCount)} موضوع ثبت‌شده دارید. می‌توانید در گام ۴ هم نمای ماتریسی و هم نقشه گرافیکی درختی را ببینید و خروجی PNG/SVG بگیرید.`,
      ].join('\n'),
      sources: ['راهنمای معماری محتوا', 'درخت موضوعی پروژه'],
      quickActions: [{ label: 'مشاهده درخت موضوعی و نقشه گرافیکی', href: '/clusters' }],
    };
  }

  // 4. Guide: GapGPT / API / Perplexity settings
  if (q.includes('gapgpt') || q.includes('گپ') || q.includes('کلید') || q.includes('api') || q.includes('پرپلکسیتی') || q.includes('perplexity')) {
    const gap = state.aiSettings.providers.find((p) => p.id === 'gapgpt');
    const hasKey = Boolean(gap?.apiKey?.trim());
    return {
      answer: [
        'پیکربندی هوش مصنوعی در جئوسئوایکس بر پایه یک کلید واحد GapGPT ساده‌سازی شده است:',
        '• نیازی به تهیه یا وارد کردن کلید جداگانه برای Perplexity ندارید.',
        `• تنها با وارد کردن کلید API گپ‌جی‌پی‌تی در پنل مدیریت، مدل متن/تصویر (${gap?.model || 'gpt-4o-mini'}) و مدل تحقیق وب (${state.aiSettings.perplexityModel || 'perplexity/sonar-pro'}) هر دو فعال می‌شوند.`,
        `وضعیت فعلی کلید GapGPT: ${hasKey ? 'ثبت شده و آماده استفاده' : 'هنوز کلیدی ثبت نشده (در حالت دمو محلی کار می‌کند)'}.`,
      ].join('\n'),
      sources: ['راهنمای تنظیمات هوش مصنوعی', 'تنظیمات GapGPT پروژه'],
      quickActions: [{ label: 'باز کردن تنظیمات هوش مصنوعی در پنل مدیریت', href: '/admin' }],
    };
  }

  // 5. Live Project RAG: Incomplete Pillars & Clusters
  if (q.includes('ناتمام') || q.includes('باقی') || q.includes('ناقص') || q.includes('کلاستر') || q.includes('موضوع')) {
    const sample = memory.incompleteTopics.slice(0, 5);
    const listText =
      sample.length > 0
        ? sample
            .map((t, i) => `${toPersianDigits(i + 1)}. «${t.itemTitle}» (پیلار: ${t.folderTitle})`)
            .join('\n')
        : 'همه پیلارها و کلاسترهای این پروژه آماده و تکمیل شده‌اند!';
    return {
      answer: [
        `وضعیت پیلارها و کلاسترهای پروژه «${activeProject.name}»:`,
        `• مجموع عناوین: ${formatNumber(memory.totalTopicsCount)} مورد در ${formatNumber(state.folders.length)} پیلار`,
        `• آماده/تولیدشده: ${formatNumber(memory.readyTopicsCount)} مورد | پرامپت تأییدشده: ${formatNumber(memory.approvedTopicsCount)} مورد`,
        `• عناوین نیازمند تولید (${formatNumber(memory.incompleteTopics.length)} مورد):`,
        listText,
        'پیشنهاد: این موارد را در گام ۴ تیک بزنید و با یک کلیک برای تولید گروهی به استودیو منتقل کنید.',
      ].join('\n'),
      sources: ['درخت پیلار و کلاسترها', 'وضعیت پرامپت‌ها'],
      quickActions: [
        { label: 'انتخاب و انتقال در درخت موضوعی', href: '/clusters' },
        { label: 'ورود به استودیو تولید محتوا', href: '/studio' },
      ],
    };
  }

  // 6. Live Project RAG: Queue & Publishing status
  if (q.includes('صف') || q.includes('انتشار') || q.includes('زمان‌بندی') || q.includes('کانال')) {
    return {
      answer: [
        `گزارش زنده صف انتشار پروژه «${activeProject.name}»:`,
        `• منتشرشده: ${formatNumber(publishedQueue)} مقاله`,
        `• آماده ارسال در صف: ${formatNumber(readyQueue)} مقاله`,
        `• نیازمند بررسی/تلاش مجدد: ${formatNumber(failedQueue)} مورد`,
        `• کانال‌های متصل (${toPersianDigits(connectedChannels.length)}): ${connectedChannels.map((c) => c.name).join('، ') || 'هنوز کانالی متصل نشده'}`,
        failedQueue > 0
          ? 'توصیه فوری: ابتدا موارد خطادار صف انتشار را بررسی و مجدد اجرا کنید.'
          : 'صف انتشار در وضعیت پایدار است و می‌توانید مقاله‌های آماده را با زمان‌بندی تهران ارسال کنید.',
      ].join('\n'),
      sources: ['صف انتشار پروژه', 'کانال‌های متصل'],
      quickActions: [{ label: 'مدیریت صف انتشار', href: '/publishing' }],
    };
  }

  // 7. Live Project RAG: Next recommended step
  if (q.includes('قدم بعدی') || q.includes('پیشنهاد') || q.includes('چکار کنم') || q.includes('بعدی')) {
    let recommendation = '';
    let action = { label: 'ورود به استودیو تولید محتوا', href: '/studio' };

    if (memory.incompleteTopics.length > 0) {
      const next = memory.incompleteTopics[0];
      recommendation = `مهم‌ترین قدم بعدی برای «${activeProject.name}»، تکمیل موضوع «${next.itemTitle}» از پیلار «${next.folderTitle}» است. از گام ۴ می‌توانید این مورد و کلاسترهای مرتبطش را تیک بزنید و مستقیم در استودیو تولید گروهی انجام دهید.`;
      action = { label: 'انتخاب موضوعات در گام ۴', href: '/clusters' };
    } else if (failedQueue > 0 || readyQueue > 0) {
      recommendation = `محتوای شما آماده است؛ الان ${formatNumber(readyQueue)} مقاله در صف انتشار و ${formatNumber(failedQueue)} مورد نیازمند بررسی دارید. وارد گام ۶ شوید و ارسال را اجرا کنید.`;
      action = { label: 'مدیریت و اجرای صف انتشار', href: '/publishing' };
    } else {
      recommendation = `پروژه «${activeProject.name}» با آمادگی ${toPersianDigits(memory.overallReadiness)}٪ در وضعیت عالی قرار دارد. پیشنهاد می‌کنم کلیدواژه‌های جدیدی از سرچ کنسول اضافه کنید تا پیلار بعدی را بسازید.`;
      action = { label: 'کشف کلیدواژه جدید در گام ۳', href: '/keywords' };
    }

    return {
      answer: recommendation,
      sources: ['تحلیل لحظه‌ای حافظه پروژه (RAG)', 'درخت موضوعی و صف انتشار'],
      quickActions: [action],
    };
  }

  // 8. Default / Comprehensive Live Project Report
  return {
    answer: [
      `گزارش جامع و زنده پروژه «${activeProject.name}» (${activeProject.domain}):`,
      `• آمادگی کلی حافظه پروژه (RAG): ${toPersianDigits(memory.overallReadiness)}٪`,
      `• کتابچه برند: ${brandBook.siteName || activeProject.name} — لحن «${brandBook.tone || 'تخصصی'}»`,
      `• کلیدواژه‌ها: ${formatNumber(state.keywords.length)} کلیدواژه ثبت‌شده و ${formatNumber(state.gscOpportunities.length)} فرصت سرچ کنسول`,
      `• درخت موضوعی: ${formatNumber(state.folders.length)} پیلار و ${formatNumber(memory.totalTopicsCount)} عنوان (${formatNumber(memory.incompleteTopics.length)} مورد باقی‌مانده برای تولید)`,
      `• صف انتشار: ${formatNumber(publishedQueue)} منتشرشده، ${formatNumber(readyQueue)} آماده ارسال در ${toPersianDigits(connectedChannels.length)} کانال فعال.`,
      'اگر سؤال خاصی درباره «آپلود CSV سرچ کنسول»، «اتصال وردپرس»، «پیلارهای ناتمام» یا «قدم بعدی» دارید، بپرسید تا دقیق راهنمایی کنم.',
    ].join('\n'),
    sources: memory.sources.map((s) => s.title),
    quickActions: [
      { label: 'ادامه در استودیو', href: '/studio' },
      { label: 'درخت موضوعی', href: '/clusters' },
    ],
  };
}
