import type { BlogPost, BlogSection, BrandBook, StudioDocument } from '@/types';
import { countWords } from '@/utils/seoAudit';

export interface StoryboardScene {
  scene: number;
  timeRange: string;
  visualGuide: string;
  voiceover: string;
}

export interface SocialMediaPack {
  articleTitle: string;
  brandName: string;
  videoHook30s: string;
  coreMessage: string;
  visualStoryboard: StoryboardScene[];
  caption: string;
  hashtags: string[];
}

function extractHeadingsFromMarkdown(markdown: string): string[] {
  const lines = markdown.split('\n');
  const found: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ')) {
      found.push(trimmed.replace(/^##\s+/, '').trim());
    }
  }
  return found;
}

function sanitizeHashtag(raw: string): string {
  const cleaned = raw
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s_]/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned ? `#${cleaned}` : '';
}

export function buildSocialMediaPack(
  doc: StudioDocument,
  brandBook?: BrandBook,
  fallbackBrand = 'برند شما'
): SocialMediaPack {
  const brandName = brandBook?.siteName?.trim() || fallbackBrand;
  const title = doc.title?.trim() || 'راهنمای تخصصی';
  const directAnswer =
    doc.directAnswer?.trim() ||
    `در این راهنمای کوتاه از ${brandName} مهم‌ترین نکات عملی درباره «${title}» را بررسی می‌کنیم.`;
  const h2s = extractHeadingsFromMarkdown(doc.markdownBody || '');
  const firstPoint = h2s[0] || `نکته کلیدی درباره ${title}`;
  const secondPoint = h2s[1] || 'مقایسه گزینه‌های کاربردی بر اساس بودجه و نیاز';
  const thirdPoint = h2s[2] || 'جمع‌بندی و انتخاب هوشمندانه بدون خطا';

  const videoHook30s = `قبل از تصمیم‌گیری درباره «${title}»، این ۳ نکتهٔ طلایی را در ۳۰ ثانیه ببینید تا بهترین انتخاب را بدون هزینهٔ اضافه انجام دهید!`;

  const coreMessage = directAnswer;

  const visualStoryboard: StoryboardScene[] = [
    {
      scene: 1,
      timeRange: '۰ تا ۷ ثانیه',
      visualGuide: `نمای نزدیک و تمیز با تیتر بزرگ روی صفحه: «${title}» + نمایش تصویر شاخص مقاله`,
      voiceover: videoHook30s,
    },
    {
      scene: 2,
      timeRange: '۷ تا ۲۰ ثانیه',
      visualGuide: `نمایش اسلاید مقایسه‌ای دو بخشی با چک‌لیست سبز زمردی برای «${firstPoint}» و «${secondPoint}»`,
      voiceover: `مهم‌ترین معیار اول «${firstPoint}» است و در گام بعد باید «${secondPoint}» را دقیق بسنجید.`,
    },
    {
      scene: 3,
      timeRange: '۲۰ تا ۳۰ ثانیه',
      visualGuide: `کارت جمع‌بندی همراه با لوگوی ${brandName} و دعوت به مطالعه مقاله کامل در سایت`,
      voiceover: `در نهایت «${thirdPoint}». راهنمای کامل و جدول مقایسه را در وبلاگ ${brandName} بخوانید.`,
    },
  ];

  const caption = [
    `✨ ${title}`,
    '',
    directAnswer,
    '',
    `📌 در این مقاله می‌خوانید:`,
    `• ${firstPoint}`,
    `• ${secondPoint}`,
    `• ${thirdPoint}`,
    '',
    `برای مطالعه نسخهٔ کامل و جدول مقایسه، به وبلاگ «${brandName}» سر بزنید یا در کامنت بپرسید.`,
  ].join('\n');

  const rawTagSeeds = [
    ...(doc.keywords || []).slice(0, 3),
    brandName,
    'راهنمای_خرید',
    'سئو_و_محتوا',
  ];
  const hashtags = Array.from(
    new Set(rawTagSeeds.map(sanitizeHashtag).filter((t) => t.length > 2))
  ).slice(0, 6);

  return {
    articleTitle: title,
    brandName,
    videoHook30s,
    coreMessage,
    visualStoryboard,
    caption,
    hashtags,
  };
}

export function buildDemoBlogPostFromStudio(
  doc: StudioDocument,
  brandName: string,
  publishedJalali: string
): BlogPost {
  const safeSlugBase = (doc.slug || 'studio-demo-article')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = safeSlugBase || `studio-article-${Date.now().toString().slice(-4)}`;

  const rawLines = (doc.markdownBody || '').split('\n');
  const sections: BlogSection[] = [];
  let current: BlogSection | null = null;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('## ')) {
      if (current) sections.push(current);
      current = {
        id: `sec-${sections.length + 1}`,
        heading: line.replace(/^##\s+/, '').trim(),
        paragraphs: [],
        bullets: [],
      };
    } else if (line.startsWith('# ')) {
      continue;
    } else if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
      if (!current) {
        current = {
          id: `sec-${sections.length + 1}`,
          heading: 'نکات کلیدی این راهنما',
          paragraphs: [],
          bullets: [],
        };
      }
      current.bullets = [...(current.bullets || []), line.replace(/^[-*•]\s+/, '').trim()];
    } else {
      if (!current) {
        current = {
          id: `sec-${sections.length + 1}`,
          heading: 'مقدمه و نمای کلی',
          paragraphs: [],
          bullets: [],
        };
      }
      current.paragraphs.push(line.replace(/\*\*/g, ''));
    }
  }
  if (current) sections.push(current);

  if (sections.length === 0) {
    sections.push({
      id: 'sec-1',
      heading: doc.title || 'معرفی و راهنمای کامل',
      paragraphs: [
        doc.directAnswer ||
          'این مقاله به‌صورت آزمایشی از استودیوی تولید محتوای جئوسئوایکس منتشر شده است.',
      ],
    });
  }

  const words = countWords(doc.markdownBody || doc.directAnswer || '');
  const readTimeMinutes = Math.max(3, Math.round(words / 220));

  return {
    slug,
    title: doc.title || 'مقاله تولیدشده در استودیو',
    category: doc.pageGoal === 'service_sales' ? 'صفحات خدمات و فروش' : 'تولیدشده در استودیو',
    publishedJalali,
    readTimeMinutes,
    excerpt:
      doc.metaDescription ||
      doc.directAnswer ||
      `نسخهٔ پیش‌نمایش مقاله «${doc.title}» منتشرشده از استودیوی جئوسئوایکس.`,
    coverImage: doc.coverImage || '/images/blog-geo-guide.jpg',
    inlineImage: doc.inlineImages?.[0]?.imageUrl,
    inlineImageCaption: doc.inlineImages?.[0]?.sectionTitle,
    metaTitle: doc.metaTitle || doc.title,
    metaDescription: doc.metaDescription || doc.directAnswer,
    directAnswer:
      doc.directAnswer ||
      `خلاصهٔ کاربردی مقاله «${doc.title}» برای پاسخ‌دهی دقیق در موتورهای جست‌وجو و هوش مصنوعی.`,
    authorName: `تیم محتوای ${brandName}`,
    authorRole: 'تولیدشده با استودیوی جئوسئوایکس',
    status: 'published',
    sections,
  };
}
