import type { AppState, TopicItem } from '@/types';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';

export interface LlmsTxtEntry {
  id: string;
  title: string;
  url: string;
  oneLiner: string;
  folderTitle: string;
  isPillar: boolean;
}

export interface SiteLlmsTxtResult {
  content: string;
  includedCount: number;
  totalCount: number;
  entries: LlmsTxtEntry[];
}

function slugifyFallback(input: string, fallback: string): string {
  const ascii = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (ascii.length >= 3) return ascii.slice(0, 48);
  return fallback;
}

export function cleanOneLineText(text: string | undefined, fallback: string): string {
  const cleaned = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= 160) return cleaned;
  return `${cleaned.slice(0, 157).trim()}…`;
}

/**
 * Default inclusion rule:
 * - If explicitly toggled on the topic (`promptPack.includeInLlms`), respect it.
 * - Otherwise, pillars and approved/published articles are included by default.
 */
export function isTopicIncludedInLlms(item: TopicItem): boolean {
  if (item.promptPack && typeof item.promptPack.includeInLlms === 'boolean') {
    return item.promptPack.includeInLlms;
  }
  return item.type === 'pillar' || item.status === 'published' || Boolean(item.promptPack?.approved);
}

export function resolveTopicLlmsOneLiner(item: TopicItem, brandName: string): string {
  if (item.promptPack?.llmsOneLiner?.trim()) {
    return cleanOneLineText(item.promptPack.llmsOneLiner, item.title);
  }
  if (item.promptPack?.directAnswer?.trim()) {
    return cleanOneLineText(item.promptPack.directAnswer, item.title);
  }
  if (item.promptPack?.metaDescription?.trim()) {
    return cleanOneLineText(item.promptPack.metaDescription, item.title);
  }
  return `راهنمای تخصصی و ساختاریافته درباره «${item.title}» در ${brandName}.`;
}

export function buildSiteLlmsTxt(state: AppState): SiteLlmsTxtResult {
  const project = state.projects[state.activeProjectId];
  const brand = state.brandBooks[state.activeProjectId];
  const brandName = brand.siteName || project.name;
  const studio = state.studioDoc;

  const entries: LlmsTxtEntry[] = [];
  let totalCount = 0;
  let studioMatchedTopic = false;

  const sectionBlocks: string[] = [];

  state.folders.forEach((folder) => {
    const folderLines: string[] = [];

    folder.items.forEach((item) => {
      totalCount += 1;

      const isStudioMatch =
        (studio.linkedTopicId && studio.linkedTopicId === item.id) ||
        item.title.trim() === studio.title.trim() ||
        (Boolean(item.promptPack?.slug) && item.promptPack?.slug === studio.slug);

      if (isStudioMatch) {
        studioMatchedTopic = true;
      }

      const included = isStudioMatch ? studio.hasLlmsTxt : isTopicIncludedInLlms(item);
      if (!included) return;

      const slug =
        (isStudioMatch ? studio.slug : item.promptPack?.slug) ||
        slugifyFallback(item.title, item.id);
      const url = item.targetUrl
        ? item.targetUrl.startsWith('http')
          ? item.targetUrl
          : `https://${project.domain}${item.targetUrl.startsWith('/') ? item.targetUrl : `/${item.targetUrl}`}`
        : `https://${project.domain}/blog/${slug}`;

      const oneLiner = isStudioMatch
        ? cleanOneLineText(
            studio.llmsOneLiner || studio.directAnswer || studio.metaDescription,
            `راهنمای تخصصی درباره «${studio.title}» در ${brandName}.`
          )
        : resolveTopicLlmsOneLiner(item, brandName);

      const title = isStudioMatch ? studio.title : item.title;

      entries.push({
        id: item.id,
        title,
        url,
        oneLiner,
        folderTitle: folder.title,
        isPillar: item.type === 'pillar',
      });

      const levelTag = item.type === 'pillar' ? '[پیلار] ' : '';
      folderLines.push(`- [${levelTag}${title}](${url}): ${oneLiner}`);
    });

    if (folderLines.length > 0) {
      sectionBlocks.push(`## ${folder.title}`, ...folderLines, '');
    }
  });

  // If the currently edited studio article is standalone and checked for llms.txt, include it cleanly
  if (!studioMatchedTopic && studio.title.trim()) {
    totalCount += 1;
    if (studio.hasLlmsTxt) {
      const slug = studio.slug || slugifyFallback(studio.title, studio.id);
      const url = `https://${project.domain}/blog/${slug}`;
      const oneLiner = cleanOneLineText(
        studio.llmsOneLiner || studio.directAnswer || studio.metaDescription,
        `راهنمای تخصصی درباره «${studio.title}» در ${brandName}.`
      );
      entries.push({
        id: studio.id,
        title: studio.title,
        url,
        oneLiner,
        folderTitle: 'مقاله فعال استودیو',
        isPillar: false,
      });
      sectionBlocks.push('## مقاله فعال استودیو', `- [${studio.title}](${url}): ${oneLiner}`, '');
    }
  }

  const todayKey = formatJalaliKey(getTodayJalaliTehran());

  const headerLines: string[] = [
    `# ${brandName}`,
    '',
    `> ${(brand.siteDescription || project.name).trim()}`,
    '',
    `- دامنه رسمی: https://${project.domain}`,
    `- نوع سایت: ${project.siteType}`,
    `- لحن برند: ${brand.tone || 'تخصصی و شفاف'}`,
    `- مخاطب هدف: ${brand.audience || 'کاربران و خریداران آنلاین'}`,
    `- آخرین به‌روزرسانی: ${state.publishSettings.llmsLastUpdatedText || todayKey}`,
    '',
  ];

  if (sectionBlocks.length === 0) {
    headerLines.push(
      '## صفحات مرجع',
      '- هنوز صفحه‌ای برای درج در فایل llms.txt انتخاب نشده است. از تب «تنظیمات سئو» در استودیو، گزینه «درج در فایل llms.txt کل سایت» را فعال کنید.',
      ''
    );
  } else {
    headerLines.push(...sectionBlocks);
  }

  if (brand.advantages?.trim()) {
    headerLines.push('## مزیت‌های کلیدی برند', `- ${brand.advantages.trim()}`, '');
  }

  return {
    content: headerLines.join('\n').trim() + '\n',
    includedCount: entries.length,
    totalCount,
    entries,
  };
}

export function downloadLlmsTxtFile(content: string, domain: string): void {
  const safeDomain = domain.replace(/[^a-z0-9.-]/gi, '-');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `llms-${safeDomain || 'site'}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
