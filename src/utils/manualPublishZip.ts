import JSZip from 'jszip';
import type { AppState, TopicFolder, TopicItem } from '@/types';
import { buildTopicTreeExportSvg, renderSvgToPngBlob } from '@/utils/topicTreeSvg';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';
import { formatJalaliDisplay, formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import { buildSiteLlmsTxt } from '@/utils/llmsTxt';

function slugifyPathPart(input: string, fallback: string): string {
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

function decodeSvgDataUrl(dataUrl: string): string {
  const prefix = 'data:image/svg+xml;charset=utf-8,';
  if (dataUrl.startsWith(prefix)) {
    return decodeURIComponent(dataUrl.slice(prefix.length));
  }
  return dataUrl;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${safe}"`;
}

function buildArticleMarkdown(params: {
  folder: TopicFolder;
  item: TopicItem;
  pillarTitle: string;
  pillarSlug: string;
  clusterLinks: Array<{ title: string; slug: string }>;
  brandName: string;
  domain: string;
  studioBody?: string;
}): string {
  const { folder, item, pillarTitle, pillarSlug, clusterLinks, brandName, domain, studioBody } =
    params;
  const pack = item.promptPack;
  const slug = pack?.slug || slugifyPathPart(item.title, item.id);
  const metaTitle = pack?.metaTitle || `${item.title} | ${brandName}`;
  const metaDescription =
    pack?.metaDescription ||
    `راهنمای کامل و کاربردی درباره «${item.title}» همراه با جدول مقایسه، پاسخ کوتاه GEO و سؤالات متداول در ${brandName}.`;
  const directAnswer =
    pack?.directAnswer ||
    `برای تصمیم‌گیری سریع و مطمئن در موضوع «${item.title}»، ابتدا نیاز اصلی و بودجه خود را مشخص کنید و معیارهای کلیدی را بر اساس راهنمای ${brandName} مقایسه نمایید.`;

  const lines: string[] = [
    '---',
    `title: "${item.title.replace(/"/g, '\\"')}"`,
    `type: "${item.type === 'pillar' ? 'pillar' : 'cluster'}"`,
    `pillar: "${pillarTitle.replace(/"/g, '\\"')}"`,
    `slug: "${slug}"`,
    `meta_title: "${metaTitle.replace(/"/g, '\\"')}"`,
    `meta_description: "${metaDescription.replace(/"/g, '\\"')}"`,
    `schema_enabled: ${pack?.schemaEnabled ?? true}`,
    `cover_image: "./cover-image.svg"`,
    '---',
    '',
    `# ${item.title}`,
    '',
    `> **پاسخ مستقیم (بهینه برای هوش مصنوعی و GEO):** ${directAnswer}`,
    '',
  ];

  if (studioBody && studioBody.trim().length > 40) {
    lines.push(studioBody.trim());
    lines.push('');
  } else {
    lines.push('## معرفی و اهمیت موضوع');
    lines.push(
      `در این راهنما به بررسی دقیق «${item.title}» در زیرمجموعه «${folder.title}» می‌پردازیم. هدف این صفحه ارائه اطلاعات شفاف، مستند و قابل مقایسه برای کاربران ${brandName} است.`
    );
    lines.push('');
    lines.push('## معیارهای اصلی و نکات کلیدی');
    lines.push(`- شناخت دقیق نیاز و تناسب ویژگی‌ها در موضوع «${item.title}»`);
    lines.push('- بررسی مقایسه واقعی ارزش خرید، کیفیت ساخت و خدمات پس از فروش');
    lines.push('- توجه به جزئیات فنی و پرهیز از اشتباهات رایج پیش از تصمیم نهایی');
    lines.push('');

    if (item.subtopics && item.subtopics.length > 0) {
      lines.push('## زیرموضوعات تخصصی پوشش داده‌شده (سطح ۳)');
      item.subtopics.forEach((sub) => {
        lines.push(`### ${sub}`);
        lines.push(
          `توضیح کاربردی و چک‌لیست اجرایی درباره «${sub}» در ارتباط مستقیم با «${item.title}».`
        );
        lines.push('');
      });
    }

    lines.push('## سؤالات متداول (FAQ)');
    lines.push(`**۱. مهم‌ترین معیار در انتخاب «${item.title}» چیست؟**`);
    lines.push(
      'تطابق مشخصات فنی با نیاز روزمره، شفافیت قیمت و بررسی مقایسه مدل‌های هم‌رده پیش از اقدام.'
    );
    lines.push('');
    lines.push(`**۲. این مطلب به کدام صفحه مرجع سایت مرتبط است؟**`);
    lines.push(
      `این صفحه بخشی از خوشه تخصصی «${folder.title}» در وب‌سایت ${brandName} (https://${domain}) است.`
    );
    lines.push('');
  }

  lines.push('## لینک‌سازی داخلی پیشنهادی');
  if (item.type === 'pillar') {
    if (clusterLinks.length === 0) {
      lines.push('- هنوز کلاستر زیرمجموعه‌ای برای این پیلار ثبت نشده است.');
    } else {
      clusterLinks.forEach((cl) => {
        lines.push(`- [${cl.title}](./${cl.slug}.md) — نشانی پیشنهادی: \`/blog/${cl.slug}\``);
      });
    }
  } else {
    lines.push(
      `- **لینک اجباری بازگشت به پیلار اصلی:** [${pillarTitle}](./pillar.md) — نشانی پیشنهادی: \`/blog/${pillarSlug}\``
    );
    const siblings = clusterLinks.filter((c) => c.slug !== slug).slice(0, 3);
    siblings.forEach((sib) => {
      lines.push(`- مقاله مرتبط هم‌خوشه: [${sib.title}](./${sib.slug}.md)`);
    });
  }

  return lines.join('\n');
}

function buildReadmeFa(
  projectName: string,
  domain: string,
  exportedDateJalali: string,
  pillarsCount: number,
  articlesCount: number
): string {
  return `# راهنمای گام‌به‌گام انتشار دستی بسته محتوایی ${projectName}

این بسته به‌صورت کامل و خوشه‌بندی‌شده توسط پلتفرم **جئوسئوایکس (GeoSEOx)** در تاریخ **${exportedDateJalali}** برای دامنه \`${domain}\` تولید شده است.

- تعداد پیلارهای موضوعی: **${pillarsCount}**
- مجموع مقالات (پیلار و کلاستر): **${articlesCount}**

---

## ساختار پوشه‌های این بسته

\`\`\`text
.
├─ README.fa.md                     # همین راهنمای انتشار دستی
├─ 00-map/
│  ├─ topic-tree.svg                # نقشه برداری درخت موضوعی و لینک‌های داخلی
│  └─ topic-tree.png                # تصویر باکیفیت نقشه درخت موضوعی
├─ 00-seo/
│  ├─ llms.txt                      # فایل استاندارد راهنمای سایت برای موتورهای هوش مصنوعی
│  ├─ internal-links-map.json       # نقشه دقیق پیوندهای داخلی پیلار ↔ کلاستر
│  └─ seo-meta-summary.csv          # جدول کامل Meta Title، Meta Description و Slug (قابل باز کردن در Excel)
└─ clusters/
   └─ [pillar-slug]/
      ├─ pillar.md                  # متن کامل مقاله پیلار + پاسخ کوتاه GEO + متادیتای سئو
      ├─ cover-image.svg            # تصویر کاور اختصاصی پیلار
      ├─ images/                    # تصاویر درون‌متنی تولیدشده
      └─ [cluster-slug].md          # متن کامل هر مقاله کلاستر + لینک بازگشت به پیلار
\`\`\`

---

## مراحل پیشنهادی برای انتشار دستی در سایت

1. **بارگذاری فایل \`llms.txt\`:** فایل \`00-seo/llms.txt\` را در ریشه اصلی سایت (\`https://${domain}/llms.txt\`) قرار دهید تا موتورهای پاسخ‌دهی هوش مصنوعی ساختار سایت شما را دقیق بشناسند.
2. **انتشار مقالات پیلار (\`pillar.md\`):** ابتدا برای هر پوشه داخل \`clusters/\`، مقاله \`pillar.md\` را به همراه \`cover-image.svg\` و تصاویر پوشه \`images/\` در سایت منتشر کنید و نامک (Slug)، عنوان سئو و توضیحات متا را مطابق \`00-seo/seo-meta-summary.csv\` تنظیم نمایید.
3. **انتشار مقالات کلاستر (\`[cluster-slug].md\`):** سپس مقالات زیرمجموعه هر پوشه را منتشر کرده و لینک داخلی بازگشت به پیلار اصلی را مطابق بخش «لینک‌سازی داخلی پیشنهادی» در متن قرار دهید.
4. **به‌روزرسانی لینک‌های پیلار:** پس از انتشار کلاسترها، پیوند هر کلاستر را در صفحه پیلار اصلی فعال کنید و از \`00-map/topic-tree.png\` به‌عنوان نقشه مرجع تیم محتوا استفاده نمایید.
`;
}

export async function downloadManualPublishZip(
  state: AppState
): Promise<{ fileName: string; filesCount: number }> {
  const project = state.projects[state.activeProjectId];
  const brand = state.brandBooks[state.activeProjectId];
  const brandName = brand.siteName || project.name;
  const todayKey = formatJalaliKey(getTodayJalaliTehran());
  const todayDisplay = formatJalaliDisplay(todayKey);

  const zip = new JSZip();
  let filesCount = 0;

  // 1. 00-map/topic-tree.svg & 00-map/topic-tree.png
  const { svgText, width, height } = buildTopicTreeExportSvg(
    project.name,
    project.domain,
    state.folders
  );
  zip.file('00-map/topic-tree.svg', svgText);
  filesCount += 1;

  const pngBlob = await renderSvgToPngBlob(svgText, width, height, 2);
  if (pngBlob) {
    zip.file('00-map/topic-tree.png', pngBlob);
    filesCount += 1;
  }

  // 2. 00-seo/llms.txt (unified site-wide llms.txt engine)
  const llmsBundle = buildSiteLlmsTxt(state);
  zip.file('00-seo/llms.txt', llmsBundle.content);
  filesCount += 1;

  const internalLinksMap: Array<{
    pillarFolder: string;
    pillarSlug: string;
    pillarTitle: string;
    pillarUrl: string;
    clusters: Array<{
      title: string;
      slug: string;
      url: string;
      linksBackToPillar: string;
      subtopics: string[];
    }>;
  }> = [];

  const csvRows: string[] = [
    [
      'پیلار',
      'نوع',
      'عنوان',
      'نامک (Slug)',
      'عنوان سئو (Meta Title)',
      'توضیحات متا (Meta Description)',
      'پاسخ کوتاه GEO',
      'لینک‌های داخلی پیشنهادی',
    ]
      .map(escapeCsvCell)
      .join(','),
  ];

  let totalArticles = 0;
  const usedPillarSlugs = new Set<string>();

  // 3. clusters/[pillar-slug]/...
  state.folders.forEach((folder, fIdx) => {
    const pillarItem = folder.items.find((it) => it.type === 'pillar') ?? folder.items[0];
    const clusterItems = folder.items.filter((it) => it.id !== pillarItem?.id);

    const rawPillarSlug =
      pillarItem?.promptPack?.slug || slugifyPathPart(folder.title, `pillar-${fIdx + 1}`);
    let pillarSlug = rawPillarSlug;
    let suffix = 2;
    while (usedPillarSlugs.has(pillarSlug)) {
      pillarSlug = `${rawPillarSlug}-${suffix}`;
      suffix += 1;
    }
    usedPillarSlugs.add(pillarSlug);

    const pillarTitle = pillarItem?.title || folder.title;
    const pillarUrl = pillarItem?.targetUrl || `/blog/${pillarSlug}`;

    const usedClusterSlugs = new Set<string>();
    const normalizedClusters = clusterItems.map((cl, cIdx) => {
      const baseSlug =
        cl.promptPack?.slug || slugifyPathPart(cl.title, `cluster-${fIdx + 1}-${cIdx + 1}`);
      let cSlug = baseSlug;
      let cSuffix = 2;
      while (usedClusterSlugs.has(cSlug) || cSlug === 'pillar') {
        cSlug = `${baseSlug}-${cSuffix}`;
        cSuffix += 1;
      }
      usedClusterSlugs.add(cSlug);
      return { item: cl, slug: cSlug, url: cl.targetUrl || `/blog/${cSlug}` };
    });

    const clusterLinks = normalizedClusters.map((c) => ({
      title: c.item.title,
      slug: c.slug,
    }));

    // Pillar markdown
    const effectivePillarItem: TopicItem = pillarItem ?? {
      id: `auto-pillar-${folder.id}`,
      type: 'pillar',
      title: folder.title,
      status: 'needs-content',
    };
    const isStudioMatch =
      state.studioDoc.title.trim() === effectivePillarItem.title.trim();

    zip.file(
      `clusters/${pillarSlug}/pillar.md`,
      buildArticleMarkdown({
        folder,
        item: effectivePillarItem,
        pillarTitle,
        pillarSlug,
        clusterLinks,
        brandName,
        domain: project.domain,
        studioBody: isStudioMatch ? state.studioDoc.markdownBody : undefined,
      })
    );
    filesCount += 1;
    totalArticles += 1;

    // Pillar cover image
    const coverDataUrl = generateEditorialCoverDataUrl(
      effectivePillarItem.promptPack?.featuredImagePrompt || pillarTitle,
      project.name,
      fIdx
    );
    zip.file(`clusters/${pillarSlug}/cover-image.svg`, decodeSvgDataUrl(coverDataUrl));
    filesCount += 1;

    // Inline images folder
    const inlinePrompts =
      effectivePillarItem.promptPack?.inlineImagePrompts?.length
        ? effectivePillarItem.promptPack.inlineImagePrompts
        : [
            `اینفوگرافیک مقایسه معیارهای اصلی در ${folder.title}`,
            `چک‌لیست انتخاب نهایی برای ${folder.title}`,
          ];

    inlinePrompts.forEach((promptText, imgIdx) => {
      const inlineSvg = decodeSvgDataUrl(
        generateEditorialCoverDataUrl(promptText, `${project.name} · تصویر ${imgIdx + 1}`, fIdx + imgIdx + 1)
      );
      const num = String(imgIdx + 1).padStart(2, '0');
      zip.file(`clusters/${pillarSlug}/images/inline-${num}.svg`, inlineSvg);
      filesCount += 1;
    });

    // Add pillar row to SEO CSV
    csvRows.push(
      [
        folder.title,
        'پیلار',
        pillarTitle,
        pillarSlug,
        effectivePillarItem.promptPack?.metaTitle || `${pillarTitle} | ${brandName}`,
        effectivePillarItem.promptPack?.metaDescription ||
          `راهنمای جامع ${pillarTitle} در ${brandName}.`,
        effectivePillarItem.promptPack?.directAnswer || folder.summary,
        normalizedClusters.map((c) => c.url).join(' | '),
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    // Cluster markdown files
    normalizedClusters.forEach(({ item: cl, slug: cSlug, url: cUrl }) => {
      const clusterMatchesStudio = state.studioDoc.title.trim() === cl.title.trim();
      zip.file(
        `clusters/${pillarSlug}/${cSlug}.md`,
        buildArticleMarkdown({
          folder,
          item: cl,
          pillarTitle,
          pillarSlug,
          clusterLinks,
          brandName,
          domain: project.domain,
          studioBody: clusterMatchesStudio ? state.studioDoc.markdownBody : undefined,
        })
      );
      filesCount += 1;
      totalArticles += 1;

      csvRows.push(
        [
          folder.title,
          'کلاستر',
          cl.title,
          cSlug,
          cl.promptPack?.metaTitle || `${cl.title} | ${brandName}`,
          cl.promptPack?.metaDescription || `بررسی کامل ${cl.title} در ${brandName}.`,
          cl.promptPack?.directAnswer || `پاسخ کوتاه و نکات کلیدی درباره ${cl.title}.`,
          pillarUrl,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });

    internalLinksMap.push({
      pillarFolder: folder.title,
      pillarSlug,
      pillarTitle,
      pillarUrl,
      clusters: normalizedClusters.map((c) => ({
        title: c.item.title,
        slug: c.slug,
        url: c.url,
        linksBackToPillar: pillarUrl,
        subtopics: c.item.subtopics ?? [],
      })),
    });
  });

  // 4. 00-seo/internal-links-map.json & 00-seo/seo-meta-summary.csv
  zip.file(
    '00-seo/internal-links-map.json',
    JSON.stringify(
      {
        project: project.name,
        domain: project.domain,
        exportedAtJalali: todayKey,
        pillarsCount: state.folders.length,
        totalArticles,
        pillars: internalLinksMap,
      },
      null,
      2
    )
  );
  filesCount += 1;

  // UTF-8 BOM for clean Persian rendering in Microsoft Excel
  zip.file('00-seo/seo-meta-summary.csv', `\uFEFF${csvRows.join('\n')}`);
  filesCount += 1;

  // 5. README.fa.md
  zip.file(
    'README.fa.md',
    buildReadmeFa(project.name, project.domain, todayDisplay, state.folders.length, totalArticles)
  );
  filesCount += 1;

  const blob = await zip.generateAsync({ type: 'blob' });
  const fileName = `geoseox-manual-publish-${project.id}-${todayKey.replace(/\//g, '-')}.zip`;
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(downloadUrl);

  return { fileName, filesCount };
}
