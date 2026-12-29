import type { BrandBook, PageGoal, StudioDocument, TopicFolder } from '@/types';
import { normalizePersianText, toPersianDigits } from '@/utils/format';

export interface SeoAuditCheck {
  id:
    | 'direct-answer'
    | 'meta-title'
    | 'meta-description'
    | 'internal-links'
    | 'keyword-balance'
    | 'image-alt'
    | 'heading-structure';
  label: string;
  passed: boolean;
  score: number;
  maxScore: number;
  detail: string;
  fixHint?: string;
}

export interface SeoAuditReport {
  totalScore: number;
  gradeLabel: 'عالی (آماده انتشار)' | 'خوب (نیازمند اصلاح جزئی)' | 'نیازمند بهینه‌سازی';
  directAnswerWords: number;
  metaTitleLength: number;
  metaDescriptionLength: number;
  keywordDensityPct: number;
  checks: SeoAuditCheck[];
  failingChecks: SeoAuditCheck[];
}

export interface AutoFixResult {
  updatedDoc: StudioDocument;
  scoreBefore: number;
  scoreAfter: number;
  fixedIssues: string[];
}

export function getPageGoalMeta(goal: PageGoal = 'blog_guide'): {
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
} {
  if (goal === 'service_sales') {
    return {
      label: 'صفحه خدمات / فروش (تبدیل‌محور)',
      shortLabel: 'خدمات / فروش',
      description:
        'حذف حاشیه‌ها و قصه‌گویی؛ تمرکز مستقیم بر نیاز مشتری، مزیت‌های رقابتی برند، رفع تردید (FAQ) و دعوت به اقدام.',
      badgeClass: 'bg-geo-teal-soft text-on-geo-teal-soft border-geo-teal/30',
    };
  }
  return {
    label: 'مقاله وبلاگی / راهنمای خرید',
    shortLabel: 'مقاله وبلاگی',
    description:
      'لحن تحقیقاتی و بی‌طرف، ساختار پیلار-کلاستر، جدول مقایسه و استناد به یافته‌های پژوهش وب.',
    badgeClass: 'bg-primary-soft text-primary border-primary/30',
  };
}

export function buildGoalAwareArticlePrompt(params: {
  title: string;
  pageGoal: PageGoal;
  brandBook: BrandBook;
  folderTitle?: string;
  takeaways?: string[];
}): string {
  const { title, pageGoal, brandBook, folderTitle, takeaways = [] } = params;
  const brandSummary = brandBook.advantages
    ? `مزیت‌های رقابتی برند: «${brandBook.advantages}».`
    : '';
  const redLines = brandBook.redLines ? `خطوط قرمز: «${brandBook.redLines}».` : '';
  const webPart =
    takeaways.length > 0
      ? `استناد به یافته‌های پژوهش وب (Perplexity روی GapGPT): ${takeaways.slice(0, 2).join(' | ')}.`
      : 'استناد به یافته‌های به‌روز پژوهش وب (Perplexity روی GapGPT).';

  if (pageGoal === 'service_sales') {
    return [
      `یک صفحهٔ خدمات/فروش تبدیل‌محور برای «${title}» بنویس.`,
      'بدون مقدمهٔ طولانی و قصه‌گویی مستقیم سراغ دغدغه و نیاز اصلی مشتری برو.',
      `مخاطب هدف: ${brandBook.audience || 'مشتریان آمادهٔ تصمیم‌گیری'}. لحن: ${brandBook.tone || 'شفاف، قاطع و اعتمادساز'}.`,
      brandSummary,
      'ساختار اجباری: پاسخ کوتاه ۴۵ تا ۵۵ کلمه‌ای برای هوش مصنوعی، شرح دقیق راه‌حل و مزیت‌های رقابتی، بخش رفع تردید و سؤالات متداول (FAQ) و دعوت مستقیم به اقدام (تماس، دریافت مظنه یا خرید).',
      redLines,
    ]
      .filter(Boolean)
      .join(' ');
  }

  return [
    `یک مقالهٔ وبلاگی و راهنمای خرید تحقیقاتی و بی‌طرف برای «${title}»${folderTitle ? ` در خوشهٔ «${folderTitle}»` : ''} بنویس.`,
    `مخاطب هدف: ${brandBook.audience || 'کاربران در حال تحقیق پیش از خرید'}. لحن: ${brandBook.tone || 'تخصصی، روشن و بی‌طرف'}.`,
    'ساختار اجباری: پاسخ کوتاه ۴۵ تا ۵۵ کلمه‌ای برای هوش مصنوعی، زیرتیترهای منظم H2 و H3، جدول مقایسهٔ گزینه‌ها، لینک داخلی طبیعی به صفحهٔ پیلار و بخش سؤالات متداول.',
    webPart,
    redLines,
  ]
    .filter(Boolean)
    .join(' ');
}

export function countWords(text: string): number {
  const cleaned = text
    .replace(/[#>*_`[\]()|—–\-.,،؛:!?؟«»"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(' ').filter(Boolean).length;
}

export function auditStudioDocument(
  doc: StudioDocument,
  folders: TopicFolder[] = []
): SeoAuditReport {
  const pageGoal: PageGoal = doc.pageGoal || 'blog_guide';
  const directAnswerWords = countWords(doc.directAnswer || '');
  const metaTitleLength = (doc.metaTitle || '').trim().length;
  const metaDescriptionLength = (doc.metaDescription || '').trim().length;
  const markdown = doc.markdownBody || '';

  // 1. Direct answer 40–60 words (20 pts)
  const directAnswerOk = directAnswerWords >= 40 && directAnswerWords <= 60;
  const directAnswerScore = directAnswerOk
    ? 20
    : directAnswerWords >= 28 && directAnswerWords <= 75
      ? 12
      : directAnswerWords > 0
        ? 5
        : 0;

  // 2. Meta Title 35–65 chars (15 pts)
  const metaTitleOk = metaTitleLength >= 35 && metaTitleLength <= 65;
  const metaTitleScore = metaTitleOk
    ? 15
    : metaTitleLength >= 20 && metaTitleLength <= 78
      ? 8
      : 0;

  // 3. Meta Description 110–165 chars (15 pts)
  const metaDescOk = metaDescriptionLength >= 110 && metaDescriptionLength <= 165;
  const metaDescScore = metaDescOk
    ? 15
    : metaDescriptionLength >= 75 && metaDescriptionLength <= 190
      ? 8
      : 0;

  // 4. Internal links to pillar / related pages (15 pts)
  const checkedLinks = doc.links.filter((l) => l.checked);
  const hasMarkdownInternalLink = /\[[^\]]+\]\(\/[^)\s]+\)/.test(markdown);
  const pillarUrls = folders
    .flatMap((f) => f.items)
    .filter((i) => i.type === 'pillar' && i.targetUrl)
    .map((i) => i.targetUrl as string);
  const hasPillarLink =
    checkedLinks.some((l) => pillarUrls.includes(l.path) || l.path.includes('/blog/')) ||
    hasMarkdownInternalLink;
  const internalLinkOk = checkedLinks.length >= 1 && hasMarkdownInternalLink && hasPillarLink;
  const internalLinkScore = internalLinkOk
    ? 15
    : checkedLinks.length >= 1 || hasMarkdownInternalLink
      ? 9
      : 0;

  // 5. Keyword balance & no stuffing (10 pts)
  const mainKeyword = (doc.keywords[0] || doc.title.split(' ').slice(0, 3).join(' ')).trim();
  const normalizedBody = normalizePersianText(markdown);
  const normalizedKw = normalizePersianText(mainKeyword);
  const bodyWords = Math.max(1, countWords(markdown));
  let kwOccurrences = 0;
  if (normalizedKw.length >= 3) {
    const parts = normalizedBody.split(normalizedKw);
    kwOccurrences = Math.max(0, parts.length - 1);
  }
  const kwWords = Math.max(1, countWords(normalizedKw));
  const keywordDensityPct = Number(((kwOccurrences * kwWords * 100) / bodyWords).toFixed(1));
  const keywordBalanceOk = kwOccurrences >= 1 && keywordDensityPct <= 4.2;
  const keywordBalanceScore = keywordBalanceOk ? 10 : kwOccurrences === 0 ? 4 : 3;

  // 6. Image alt text & cover prompt (10 pts)
  const hasCoverAlt = Boolean(doc.coverImage && (doc.imagePrompt || '').trim().length >= 12);
  const markdownImages = [...markdown.matchAll(/!\[([^\]]*)\]\([^)]+\)/g)];
  const hasEmptyMarkdownAlt = markdownImages.some((m) => m[1].trim().length < 5);
  const inlineImagesHaveAlt = (doc.inlineImages || []).every(
    (img) => (img.sectionTitle || img.prompt || '').trim().length >= 5
  );
  const imageAltOk = hasCoverAlt && !hasEmptyMarkdownAlt && inlineImagesHaveAlt;
  const imageAltScore = imageAltOk ? 10 : hasCoverAlt ? 6 : 0;

  // 7. Heading structure (H2 & H3) + Page Goal alignment (15 pts)
  const h2Count = (markdown.match(/^##\s+/gm) || []).length;
  const h3Count = (markdown.match(/^###\s+/gm) || []).length;
  const hasCtaCue =
    /تماس|مشاوره|مظنه|خرید|ثبت سفارش|درخواست/.test(markdown) ||
    /تماس|مشاوره|خرید/.test(doc.bodyParagraph || '');
  const hasBlogCue =
    doc.hasComparisonTable ||
    /مقایسه|جدول|معیار|راهنما/.test(markdown);
  const goalCueOk = pageGoal === 'service_sales' ? hasCtaCue && doc.hasFaq : hasBlogCue;
  const headingStructureOk = h2Count >= 2 && h3Count >= 1 && goalCueOk;
  const headingStructureScore = headingStructureOk
    ? 15
    : h2Count >= 2
      ? 9
      : h2Count >= 1
        ? 5
        : 0;

  const checks: SeoAuditCheck[] = [
    {
      id: 'direct-answer',
      label: 'پاسخ کوتاه ۴۰ تا ۶۰ کلمه‌ای برای هوش مصنوعی',
      passed: directAnswerOk,
      score: directAnswerScore,
      maxScore: 20,
      detail: `طول فعلی: ${toPersianDigits(directAnswerWords)} کلمه (استاندارد: ۴۰ تا ۶۰ کلمه)`,
      fixHint: 'تنظیم پاسخ مستقیم دقیقاً در بازه ۴۰ تا ۶۰ کلمه با جمع‌بندی شفاف.',
    },
    {
      id: 'meta-title',
      label: 'طول مناسب عنوان سئو (Meta Title)',
      passed: metaTitleOk,
      score: metaTitleScore,
      maxScore: 15,
      detail: `طول فعلی: ${toPersianDigits(metaTitleLength)} کاراکتر (استاندارد: ۳۵ تا ۶۵)`,
      fixHint: 'تنظیم عنوان سئو بین ۳۵ تا ۶۵ کاراکتر همراه با نام برند.',
    },
    {
      id: 'meta-description',
      label: 'طول مناسب متادیسکریپشن',
      passed: metaDescOk,
      score: metaDescScore,
      maxScore: 15,
      detail: `طول فعلی: ${toPersianDigits(metaDescriptionLength)} کاراکتر (استاندارد: ۱۱۰ تا ۱۶۵)`,
      fixHint: 'بازنویسی توضیحات متا در بازه ۱۱۰ تا ۱۶۵ کاراکتر با ترغیب به کلیک.',
    },
    {
      id: 'internal-links',
      label: 'لینک داخلی به پیلار و صفحات مرتبط',
      passed: internalLinkOk,
      score: internalLinkScore,
      maxScore: 15,
      detail: hasMarkdownInternalLink
        ? `${toPersianDigits(checkedLinks.length)} لینک داخلی انتخاب و در متن درج شده است`
        : 'لینک داخلی در متن Markdown درج نشده است',
      fixHint: 'درج طبیعی لینک داخلی صفحهٔ پیلار داخل متن Markdown.',
    },
    {
      id: 'keyword-balance',
      label: 'تعادل تکرار کلمه کلیدی (نبود تکرار آزاردهنده)',
      passed: keywordBalanceOk,
      score: keywordBalanceScore,
      maxScore: 10,
      detail:
        kwOccurrences === 0
          ? `عبارت «${mainKeyword}» هنوز در متن تکرار نشده است`
          : `چگالی فعلی: ${toPersianDigits(keywordDensityPct)}٪ (${toPersianDigits(kwOccurrences)} بار)`,
      fixHint: 'تنظیم حضور طبیعی کلمه کلیدی اصلی بدون تکرار افراطی.',
    },
    {
      id: 'image-alt',
      label: 'متن جایگزین (alt) استاندارد برای تصاویر',
      passed: imageAltOk,
      score: imageAltScore,
      maxScore: 10,
      detail: imageAltOk
        ? 'متن جایگزین کاور و تصاویر داخل متن کامل است'
        : 'متن جایگزین تصویر شاخص یا تصاویر داخلی ناقص است',
      fixHint: 'تکمیل متن جایگزین (alt) توصیفی و فارسی برای تصویر شاخص و تصاویر متن.',
    },
    {
      id: 'heading-structure',
      label:
        pageGoal === 'service_sales'
          ? 'ساختار تیترهای H2/H3 + دعوت به اقدام و رفع تردید'
          : 'ساختار تیترهای H2/H3 و بخش مقایسهٔ تخصصی',
      passed: headingStructureOk,
      score: headingStructureScore,
      maxScore: 15,
      detail: `${toPersianDigits(h2Count)} تیتر H2 · ${toPersianDigits(h3Count)} تیتر H3`,
      fixHint:
        pageGoal === 'service_sales'
          ? 'افزودن زیرتیترهای H2/H3، بخش رفع تردید (FAQ) و دعوت مستقیم به اقدام.'
          : 'تکمیل ساختار سلسله‌مراتبی H2 و H3 و بخش جدول مقایسه.',
    },
  ];

  const totalScore = Math.min(
    100,
    checks.reduce((sum, item) => sum + item.score, 0)
  );
  const failingChecks = checks.filter((c) => !c.passed);

  const gradeLabel: SeoAuditReport['gradeLabel'] =
    totalScore >= 90
      ? 'عالی (آماده انتشار)'
      : totalScore >= 75
        ? 'خوب (نیازمند اصلاح جزئی)'
        : 'نیازمند بهینه‌سازی';

  return {
    totalScore,
    gradeLabel,
    directAnswerWords,
    metaTitleLength,
    metaDescriptionLength,
    keywordDensityPct,
    checks,
    failingChecks,
  };
}

function buildTargetDirectAnswer(
  doc: StudioDocument,
  brandBook: BrandBook,
  pageGoal: PageGoal
): string {
  const brand = brandBook.siteName.split('(')[0].trim() || 'مجموعه ما';
  const mainKw = doc.keywords[0] || doc.title;
  const advantage = brandBook.advantages
    ? brandBook.advantages.split('،')[0].trim()
    : 'کیفیت تضمینی و مشاوره تخصصی';

  if (pageGoal === 'service_sales') {
    return `اگر به دنبال ${mainKw} با نتیجهٔ مطمئن و بدون اتلاف زمان هستید، ${brand} با تکیه بر ${advantage}، شفافیت کامل در هزینه‌ها و پشتیبانی مستقیم، دقیق‌ترین مسیر را در اختیار شما قرار می‌دهد. پیش از تصمیم‌گیری می‌توانید نیاز دقیق خود را با کارشناسان ما بررسی کنید و بهترین پیشنهاد متناسب با بودجه و زمان‌بندی خود را دریافت نمایید.`;
  }

  return `در انتخاب و بررسی ${mainKw}، توجه هم‌زمان به کیفیت فنی، طول عمر واقعی، خدمات پس از فروش و تناسب با بودجه اهمیت کلیدی دارد. بر اساس بررسی‌های تخصصی ${brand} و تحلیل نیاز کاربران در سال ۱۴۰۵، مقایسهٔ دقیق مشخصات کلیدی و پرهیز از انتخاب‌های هیجانی باعث می‌شود بهترین گزینه را با بیشترین ارزش خرید و کمترین ریسک انتخاب کنید.`;
}

function clampTextLength(text: string, minLen: number, maxLen: number, padText: string): string {
  let out = text.trim();
  if (out.length < minLen) {
    out = `${out} ${padText}`.trim();
  }
  if (out.length > maxLen) {
    out = out.slice(0, maxLen - 1).trim();
    const lastSpace = out.lastIndexOf(' ');
    if (lastSpace > minLen) {
      out = out.slice(0, lastSpace).trim();
    }
  }
  return out;
}

export function autoFixStudioDocument(
  doc: StudioDocument,
  brandBook: BrandBook,
  folders: TopicFolder[]
): AutoFixResult {
  const beforeReport = auditStudioDocument(doc, folders);
  const pageGoal: PageGoal = doc.pageGoal || 'blog_guide';
  const brandShort = brandBook.siteName.split('(')[0].trim() || 'جئوسئوایکس';
  const mainKw = (doc.keywords[0] || doc.title.split(' ').slice(0, 3).join(' ')).trim();
  const fixedIssues: string[] = [];

  let directAnswer = doc.directAnswer;
  let metaTitle = doc.metaTitle;
  let metaDescription = doc.metaDescription;
  let markdownBody = doc.markdownBody;
  let imagePrompt = doc.imagePrompt;
  let links = [...doc.links];
  let hasFaq = doc.hasFaq;
  let hasComparisonTable = doc.hasComparisonTable;

  // Fix 1: Direct answer strictly inside 40–60 words
  if (beforeReport.directAnswerWords < 40 || beforeReport.directAnswerWords > 60) {
    directAnswer = buildTargetDirectAnswer(doc, brandBook, pageGoal);
    // Ensure word count sits comfortably inside 42..58
    const words = directAnswer.split(/\s+/).filter(Boolean);
    if (words.length > 58) {
      directAnswer = `${words.slice(0, 54).join(' ')}.`;
    }
    fixedIssues.push('تنظیم پاسخ کوتاه هوش مصنوعی در بازهٔ استاندارد ۴۰ تا ۶۰ کلمه');
  }

  // Fix 2: Meta Title 35–65 chars
  if (beforeReport.metaTitleLength < 35 || beforeReport.metaTitleLength > 65) {
    const baseTitle = doc.title.trim();
    const candidate = `${baseTitle} | ${brandShort}`;
    metaTitle = clampTextLength(candidate, 38, 62, 'راهنمای کامل و تخصصی');
    fixedIssues.push('بهینه‌سازی طول عنوان سئو (Meta Title) بین ۳۵ تا ۶۵ کاراکتر');
  }

  // Fix 3: Meta Description 110–165 chars
  if (beforeReport.metaDescriptionLength < 110 || beforeReport.metaDescriptionLength > 165) {
    const rawDesc =
      pageGoal === 'service_sales'
        ? `دریافت مشاوره تخصصی و انتخاب مطمئن برای «${doc.title}» در ${brandShort}؛ همراه با ${brandBook.advantages || 'پشتیبانی واقعی و قیمت شفاف'}. همین حالا شرایط و جزئیات را بررسی کنید.`
        : `راهنمای جامع و بی‌طرف «${doc.title}» همراه با مقایسهٔ معیارهای کلیدی، جدول بررسی گزینه‌ها و پاسخ کوتاه به سؤالات پرتکرار کاربران در ${brandShort}.`;
    metaDescription = clampTextLength(
      rawDesc,
      118,
      158,
      'برای انتخاب هوشمندانه و بررسی جزئیات کامل وارد صفحه شوید.'
    );
    fixedIssues.push('بازنویسی متادیسکریپشن در بازهٔ استاندارد ۱۱۰ تا ۱۶۵ کاراکتر');
  }

  // Fix 4: Internal link to pillar
  const pillarItem = folders.flatMap((f) => f.items).find((i) => i.type === 'pillar');
  const pillarPath = pillarItem?.targetUrl || '/blog/student-laptop-guide-1405';
  const pillarTitle = pillarItem?.title || 'راهنمای جامع پیلار اصلی';
  if (!links.some((l) => l.checked)) {
    if (links.length > 0) {
      links = links.map((l, idx) => (idx === 0 ? { ...l, checked: true } : l));
    } else {
      links = [
        {
          id: `l-pillar-${Date.now()}`,
          title: pillarTitle,
          path: pillarPath,
          relevanceScore: 95,
          checked: true,
        },
      ];
    }
  }
  if (!/\[[^\]]+\]\(\/[^)\s]+\)/.test(markdownBody)) {
    const anchorLink = links.find((l) => l.checked) || { title: pillarTitle, path: pillarPath };
    markdownBody = `${markdownBody.trim()}\n\n### پیوند به راهنمای مرجع (پیلار)\nبرای تکمیل بررسی خود، مطالعهٔ [${anchorLink.title}](${anchorLink.path}) را پیشنهاد می‌کنیم.`;
    fixedIssues.push('درج لینک داخلی مستقیم به صفحهٔ پیلار در متن مقاله');
  }

  // Fix 5: Image Alt text
  if (!imagePrompt || imagePrompt.trim().length < 12) {
    imagePrompt = `تصویر شاخص اختصاصی برای ${doc.title} با نورپردازی روشن و سبک مینیمال ${brandShort}`;
    fixedIssues.push('تکمیل متن جایگزین (alt) استاندارد برای تصویر شاخص');
  }
  if (/!\[\s*\]\(/.test(markdownBody)) {
    markdownBody = markdownBody.replace(/!\[\s*\]\(/g, `![تصویر راهنمای ${doc.title}](`);
    fixedIssues.push('تکمیل تگ alt خالی تصاویر داخل متن Markdown');
  }

  // Fix 6: Heading structure (H2 & H3) + Keyword presence + Goal sections
  const hasH2 = (markdownBody.match(/^##\s+/gm) || []).length >= 2;
  const hasH3 = (markdownBody.match(/^###\s+/gm) || []).length >= 1;
  const hasCtaCue = /تماس|مشاوره|مظنه|خرید|ثبت سفارش|درخواست/.test(markdownBody);
  const hasBlogCue = /مقایسه|جدول|معیار|راهنما/.test(markdownBody);

  if (!hasH2 || !hasH3 || (pageGoal === 'service_sales' && !hasCtaCue) || (pageGoal === 'blog_guide' && !hasBlogCue)) {
    if (pageGoal === 'service_sales') {
      hasFaq = true;
      markdownBody = `${markdownBody.trim()}\n\n## چرا ${mainKw} در ${brandShort} انتخاب مطمئن‌تری است؟\n${brandBook.advantages || 'پشتیبانی تخصصی، شفافیت قیمت و تحویل به‌موقع از مزیت‌های کلیدی ماست.'}\n\n### رفع تردیدها و سؤالات متداول پیش از سفارش\n- **مدت زمان تحویل و پشتیبانی چقدر است؟** تمام جزئیات پیش از شروع به‌صورت شفاف اعلام و تضمین می‌شود.\n- **چطور مشاوره یا برآورد دقیق بگیرم؟** کافی است از بخش تماس یا ثبت درخواست، نیاز خود را ارسال کنید تا کارشناسان با شما تماس بگیرند.\n\n## دعوت به اقدام مستقیم\nبرای دریافت مشاوره تخصصی، استعلام قیمت یا ثبت سفارش «${mainKw}»، همین حالا درخواست خود را ثبت کنید.`;
      fixedIssues.push('تکمیل ساختار تیترهای H2/H3، بخش رفع تردید (FAQ) و دعوت به اقدام تبدیل‌محور');
    } else {
      hasComparisonTable = true;
      hasFaq = true;
      markdownBody = `${markdownBody.trim()}\n\n## جدول مقایسه و معیارهای انتخاب «${mainKw}»\n| معیار بررسی | گزینهٔ اقتصادی | گزینهٔ حرفه‌ای |\n| --- | --- | --- |\n| تناسب کاربردی | مناسب استفاده روزمره | مناسب کارهای تخصصی و سنگین |\n| ارزش خرید | بهینه برای بودجه محدود | بالاترین دوام و امکانات |\n\n### نکات کلیدی پیش از تصمیم نهایی\nپیش از انتخاب نهایی برای «${mainKw}»، نیاز واقعی، گارانتی معتبر و هزینه‌های نگهداری بلندمدت را هم‌زمان بسنجید.`;
      fixedIssues.push('تکمیل ساختار تیترهای H2/H3 و افزودن جدول مقایسهٔ تخصصی');
    }
  }

  // Ensure main keyword appears naturally in body at least once
  if (!normalizePersianText(markdownBody).includes(normalizePersianText(mainKw))) {
    markdownBody = `${markdownBody.trim()}\n\n### جمع‌بندی کوتاه درباره ${mainKw}\nرعایت معیارهای بالا باعث می‌شود انتخاب شما در موضوع «${mainKw}» کاملاً هوشمندانه و قابل اتکا باشد.`;
    fixedIssues.push('افزودن حضور طبیعی کلمه کلیدی اصلی در متن');
  }

  // Update direct answer quote inside markdownBody if present
  if (/^>\s*\*\*پاسخ کوتاه.*$/m.test(markdownBody)) {
    markdownBody = markdownBody.replace(
      /^>\s*\*\*پاسخ کوتاه.*$/m,
      `> **پاسخ کوتاه برای هوش مصنوعی:** ${directAnswer}`
    );
  }

  const updatedDoc: StudioDocument = {
    ...doc,
    directAnswer,
    metaTitle,
    metaDescription,
    markdownBody,
    imagePrompt,
    links,
    hasFaq,
    hasComparisonTable,
    hasSchema: true,
    articlePrompt: buildGoalAwareArticlePrompt({
      title: doc.title,
      pageGoal,
      brandBook,
    }),
  };

  const afterReport = auditStudioDocument(updatedDoc, folders);
  return {
    updatedDoc,
    scoreBefore: beforeReport.totalScore,
    scoreAfter: afterReport.totalScore,
    fixedIssues:
      fixedIssues.length > 0
        ? fixedIssues
        : ['بازبینی و تثبیت ساختار سئو و GEO در سطح ممتاز'],
  };
}
