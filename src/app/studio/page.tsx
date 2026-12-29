'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Loader2,
  Wand2,
  ArrowRight,
  Images,
  Settings2,
  Layers,
  Clock,
  Rocket,
  FolderTree,
  CheckSquare,
  Square,
  MinusSquare,
  ChevronDown,
  ChevronUp,
  Send,
  FolderDown,
  ArrowLeft,
  AlertCircle,
  BookOpen,
  Briefcase,
  History,
  Search,
  ShieldCheck,
  Wrench,
  Share2,
  Copy,
  Code2,
  LayoutGrid,
  ExternalLink,
  BookOpenText,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { SafeImage } from '@/components/shared/SafeImage';
import { VisibilityRingGauge } from '@/components/shared/Charts';
import { CollapsibleAdvanced, StepRoleBadge } from '@/components/shared/SimpleModeUI';
import { useApp } from '@/context/AppContext';
import type {
  ContentPageType,
  PageGoal,
  PublishChannelId,
  StudioInlineImage,
  TopicFolder,
  TopicItem,
  WordCountMode,
  WordRangeOption,
} from '@/types';
import { formatJalaliDisplay, formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import {
  formatNumber,
  normalizePersianText,
  parseNumericInput,
  toPersianDigits,
} from '@/utils/format';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';
import { downloadManualPublishZip } from '@/utils/manualPublishZip';
import { auditStudioDocument, countWords, getPageGoalMeta } from '@/utils/seoAudit';
import { buildDemoBlogPostFromStudio, buildSocialMediaPack } from '@/utils/socialPack';

const PAGE_TYPE_WORD_RECOMMENDATIONS: Array<{
  type: ContentPageType;
  label: string;
  rangeLabel: string;
  rangeValue: WordRangeOption;
  defaultCustom: number;
}> = [
  {
    type: 'product',
    label: 'صفحه محصول فروشگاهی',
    rangeLabel: '۴۵۰ تا ۸۰۰ کلمه',
    rangeValue: '450-800',
    defaultCustom: 650,
  },
  {
    type: 'blog',
    label: 'مقاله وبلاگی / راهنمای خرید',
    rangeLabel: '۱٬۲۰۰ تا ۱٬۸۰۰ کلمه',
    rangeValue: '1200-1800',
    defaultCustom: 1500,
  },
  {
    type: 'pillar',
    label: 'پیلار جامع / مقاله مرجع',
    rangeLabel: '۲٬۲۰۰+ کلمه',
    rangeValue: '2200+',
    defaultCustom: 2400,
  },
];

const WORD_RANGE_OPTIONS: Array<{ value: WordRangeOption; label: string; hint: string }> = [
  { value: '450-800', label: '۴۵۰ تا ۸۰۰ کلمه', hint: 'صفحه محصول فروشگاهی' },
  { value: '1200-1800', label: '۱٬۲۰۰ تا ۱٬۸۰۰ کلمه', hint: 'مقاله وبلاگی / راهنمای خرید' },
  { value: '2200+', label: '۲٬۲۰۰+ کلمه', hint: 'پیلار جامع / مقاله مرجع' },
  { value: 'custom', label: 'دلخواه', hint: 'تعیین عدد دقیق' },
];

type GenKey = 'article' | 'cover' | 'inlineImages' | 'seoLlms';
type GenerationMode = 'selective' | 'auto-all';
type StudioWorkspaceTab = 'text' | 'social' | 'images' | 'seo';
type TopicGenStatus = 'idle' | 'queued' | 'generating' | 'ready';

export default function StudioPage() {
  const router = useRouter();
  const {
    state,
    backgroundGenJob,
    startBackgroundGeneration,
    updateStudioDoc,
    setStudioPageGoal,
    runStudioAutoFix,
    loadTopicIntoStudio,
    setSelectedTopicIds,
    toggleTopicSelection,
    toggleFolderTopicsSelection,
    enqueueBatchItems,
    addBlogPost,
    updateBlogPost,
    notify,
  } = useApp();
  const doc = state.studioDoc;
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];

  const [mode, setMode] = useState<GenerationMode>('selective');
  const [workspaceTab, setWorkspaceTab] = useState<StudioWorkspaceTab>('text');
  const [socialView, setSocialView] = useState<'cards' | 'json'>('cards');
  const [demoPublishedSlug, setDemoPublishedSlug] = useState<string | null>(null);
  const [selectorExpanded, setSelectorExpanded] = useState(true);
  const [topicSearch, setTopicSearch] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [autoFixing, setAutoFixing] = useState(false);
  const [lastAutoFixNote, setLastAutoFixNote] = useState<string | null>(null);
  const [showAllLogs, setShowAllLogs] = useState(false);

  const [selectedTargets, setSelectedTargets] = useState<Record<GenKey, boolean>>({
    article: true,
    cover: true,
    inlineImages: true,
    seoLlms: true,
  });
  const [busyKey, setBusyKey] = useState<GenKey | 'batch' | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const wordCountMode: WordCountMode = doc.wordCountMode ?? 'auto';
  const contentPageType: ContentPageType = doc.contentPageType ?? 'blog';
  const wordRange: WordRangeOption =
    doc.targetWordRange === '800'
      ? '450-800'
      : doc.targetWordRange === '1200-1500'
        ? '1200-1800'
        : doc.targetWordRange || '1200-1800';
  const generatedFlags = doc.generatedFlags ?? {
    article: false,
    cover: false,
    inlineImages: false,
    seoLlms: false,
  };
  const inlinePrompts = doc.inlineImagePrompts ?? [];
  const inlineImages = doc.inlineImages ?? [];

  const selectedTopicSet = useMemo(
    () => new Set(state.selectedTopicIds),
    [state.selectedTopicIds]
  );

  const allClusterTopics = useMemo(() => {
    const items = state.folders.flatMap((folder) =>
      folder.items.map((item) => ({
        id: item.id,
        folderId: folder.id,
        title: item.title,
        folderTitle: folder.title,
        folderParent: folder.parentCategory,
        status: item.status,
        item,
        folder,
      }))
    );
    return items;
  }, [state.folders]);

  const selectedTopicEntries = useMemo(
    () => allClusterTopics.filter((t) => selectedTopicSet.has(t.id)),
    [allClusterTopics, selectedTopicSet]
  );

  const allTopicIds = useMemo(() => allClusterTopics.map((t) => t.id), [allClusterTopics]);

  const effectiveAutoTopics = useMemo(() => {
    if (allClusterTopics.length > 0) return allClusterTopics;
    return [
      {
        id: doc.id,
        folderId: '',
        title: doc.title,
        folderTitle: doc.folderPath || 'مقاله اصلی',
        folderParent: activeProject.name,
        status: 'draft' as const,
        item: null as TopicItem | null,
        folder: null as TopicFolder | null,
      },
    ];
  }, [allClusterTopics, doc.id, doc.title, doc.folderPath, activeProject.name]);

  const estimatedMinutes = Math.max(1, Math.ceil(effectiveAutoTopics.length * 0.35));

  const activeTextProvider =
    state.aiSettings.providers.find((p) => p.id === state.aiSettings.defaultTextProviderId)?.label ||
    'GapGPT';
  const activeImageProvider =
    state.aiSettings.providers.find((p) => p.id === state.aiSettings.defaultImageProviderId)?.label ||
    'GapGPT';

  const pageGoal: PageGoal = doc.pageGoal ?? 'blog_guide';
  const pageGoalMeta = getPageGoalMeta(pageGoal);

  const auditReport = useMemo(
    () => auditStudioDocument(doc, state.folders),
    [doc, state.folders]
  );

  const directAnswerWordCount = useMemo(() => countWords(doc.directAnswer), [doc.directAnswer]);

  const filteredFolders = useMemo(() => {
    const q = normalizePersianText(topicSearch);
    if (!q) return state.folders;
    return state.folders
      .map((folder) => {
        const folderMatch =
          normalizePersianText(folder.title).includes(q) ||
          normalizePersianText(folder.parentCategory).includes(q);
        const matchedItems = folderMatch
          ? folder.items
          : folder.items.filter((it) => normalizePersianText(it.title).includes(q));
        return { ...folder, items: matchedItems };
      })
      .filter((folder) => folder.items.length > 0);
  }, [state.folders, topicSearch]);

  const handleRunAutoFix = () => {
    if (autoFixing) return;
    setAutoFixing(true);
    const t = window.setTimeout(() => {
      const res = runStudioAutoFix();
      setLastAutoFixNote(
        `امتیاز سئو و GEO از ${toPersianDigits(res.scoreBefore)} به ${toPersianDigits(res.scoreAfter)} ارتقا یافت (${toPersianDigits(res.fixedIssues.length)} اصلاح انجام شد).`
      );
      setAutoFixing(false);
    }, 360);
    timersRef.current.push(t);
  };

  const buildArticlePatchForTitle = (title: string) => {
    const wordNote =
      wordRange === 'custom'
        ? `${formatNumber(doc.customWordCount || 1350)} کلمه`
        : WORD_RANGE_OPTIONS.find((w) => w.value === wordRange)?.label || '۱٬۲۰۰ تا ۱٬۸۰۰ کلمه';
    const brandName = brandBook.siteName || activeProject.name;
    const pillarItem = state.folders.flatMap((f) => f.items).find((it) => it.type === 'pillar');
    const pillarLinkLine = pillarItem
      ? `[${pillarItem.title}](${pillarItem.targetUrl || '/blog/student-laptop-guide-1405'})`
      : '[راهنمای جامع پیلار اصلی](/blog/student-laptop-guide-1405)';

    if (pageGoal === 'service_sales') {
      const nextDirectAnswer = `اگر به دنبال ${title} با نتیجهٔ مطمئن و بدون اتلاف زمان هستید، ${brandName} با تکیه بر ${brandBook.advantages || 'پشتیبانی تخصصی و شفافیت کامل قیمت‌ها'}، دقیق‌ترین راهکار متناسب با نیاز واقعی شما را ارائه می‌دهد. پیش از تصمیم‌گیری می‌توانید نیاز دقیق خود را با مشاوران ما بررسی کرده و بهترین پیشنهاد را دریافت کنید.`;
      const nextBody = [
        `## راه‌حل مستقیم برای نیاز شما در «${title}»`,
        `این صفحهٔ خدمات/فروش تبدیل‌محور (حجم هدف: ${wordNote}) بدون حاشیه و قصه‌گویی و با لحن ${brandBook.tone || 'شفاف، قاطع و اعتمادساز'} برای مخاطب هدف (${brandBook.audience || 'مشتریان آمادهٔ تصمیم‌گیری'}) تدوین شده است.`,
        '',
        `## مزیت‌های رقابتی ${brandName}`,
        `- ${brandBook.advantages || 'گارانتی معتبر، تحویل سریع و مشاوره تخصصی پیش از خرید'}`,
        `- شفافیت کامل در هزینه، زمان‌بندی و پشتیبانی پس از ارائه خدمت`,
        `- دسترسی مستقیم به جزئیات مرجع در ${pillarLinkLine}`,
        '',
        `### رفع تردیدها و سؤالات متداول (FAQ)`,
        `**۱. چطور مطمئن شوم «${title}» دقیقاً متناسب با نیاز من است؟**`,
        `پیش از ثبت نهایی، نیازسنجی دقیق بر اساس بودجه و هدف شما انجام می‌شود تا هیچ هزینهٔ اضافه‌ای پرداخت نکنید.`,
        '',
        `**۲. شرایط پشتیبانی و پیگیری پس از سفارش چگونه است؟**`,
        `${brandBook.advantages || 'تمامی خدمات و سفارش‌ها با پشتیبانی مستقیم و ضمانت شفاف ارائه می‌شوند.'}`,
        '',
        `## دعوت به اقدام مستقیم`,
        `برای دریافت مشاوره تخصصی، استعلام قیمت یا ثبت سفارش در موضوع «${title}»، همین حالا با تیم ${brandName} تماس بگیرید یا درخواست خود را ثبت کنید.`,
      ].join('\n');
      return {
        title,
        directAnswer: nextDirectAnswer,
        markdownBody: nextBody,
        hasFaq: true,
        hasComparisonTable: false,
      };
    }

    const nextDirectAnswer = `در انتخاب و بررسی تخصصی «${title}»، توجه هم‌زمان به کیفیت فنی، طول عمر واقعی، خدمات پس از فروش و تناسب با بودجه اهمیت کلیدی دارد. بر اساس پژوهش وب و بررسی‌های بی‌طرفانهٔ ${brandName}، مقایسهٔ دقیق مشخصات کلیدی و پرهیز از انتخاب‌های هیجانی باعث می‌شود بهترین گزینه را با بیشترین ارزش خرید انتخاب کنید.`;
    const nextBody = [
      `## مقدمه و جمع‌بندی تحقیقاتی`,
      `این مقالهٔ وبلاگی و راهنمای خرید با هدف پوشش کامل موضوع «${title}» (حجم هدف: ${wordNote})، با لحن بی‌طرفانه و ${brandBook.tone || 'تخصصی و شفاف'} تولید شده است.`,
      '',
      `## معیارهای اصلی برای تصمیم‌گیری`,
      `- بررسی تناسب ویژگی‌ها با نیاز روزمره کاربر و مقایسهٔ فنی مدل‌ها`,
      `- سنجش هزینهٔ واقعی در کنار کیفیت ساخت و خدمات پس از فروش`,
      `- مطالعهٔ راهنمای مرجع در ${pillarLinkLine} برای دید جامع‌تر`,
      '',
      `### جدول مقایسه سریع گزینه‌ها`,
      `| معیار | گزینه اقتصادی | گزینه متوازن (پیشنهادی) | گزینه حرفه‌ای |`,
      `| --- | --- | --- | --- |`,
      `| کارایی | مناسب کارهای سبک | مناسب استفاده روزمره و کاری | مناسب پروژه‌های سنگین |`,
      `| ارزش خرید | بالا | بسیار بالا | تخصصی |`,
      '',
      `## سؤالات متداول کاربران`,
      `**۱. بهترین زمان برای اقدام یا خرید در موضوع «${title}» چه موقع است؟**`,
      `زمانی که نیاز اصلی شما روشن باشد و حداقل دو گزینه هم‌رده را بر اساس معیارهای واقعی کنار هم مقایسه کرده باشید.`,
      '',
      `**۲. چرا بررسی‌های ${brandName} قابل اتکا است؟**`,
      `${brandBook.advantages || 'تحلیل بی‌طرفانه، استناد به داده‌های به‌روز و مشاوره تخصصی پیش از خرید.'}`,
    ].join('\n');
    return {
      title,
      directAnswer: nextDirectAnswer,
      markdownBody: nextBody,
      hasFaq: true,
      hasComparisonTable: true,
    };
  };

  const buildCoverPatchForTitle = (title: string, promptOverride?: string) => {
    const prompt = promptOverride?.trim() || doc.imagePrompt?.trim() || title;
    return {
      coverImage: generateEditorialCoverDataUrl(prompt, activeProject.name, 0),
      coverFilename: `cover-${doc.slug || Date.now()}.svg`,
    };
  };

  const buildInlineImagesPatchForTitle = (title: string): { inlineImages: StudioInlineImage[] } => {
    const prompts =
      inlinePrompts.length > 0
        ? inlinePrompts
        : [
            `اینفوگرافیک مقایسه معیارهای کلیدی برای ${title}`,
            `چک‌لیست انتخاب نهایی در ${brandBook.siteName || activeProject.name}`,
          ];
    return {
      inlineImages: prompts.map((p, idx) => ({
        id: `inl-${Date.now()}-${idx}`,
        sectionTitle: `تصویر بخش ${formatNumber(idx + 1)}`,
        prompt: p,
        imageUrl: generateEditorialCoverDataUrl(p, activeProject.name, idx + 1),
      })),
    };
  };

  const buildSeoLlmsPatchForTitle = (title: string) => {
    return {
      metaTitle: `${title} | ${brandBook.siteName || activeProject.name}`,
      metaDescription: `بررسی تخصصی «${title}» همراه با پاسخ کوتاه، جدول مقایسه و راهنمای تصمیم‌گیری در ${brandBook.siteName || activeProject.name}.`,
      hasSchema: true,
      hasLlmsTxt: true,
      llmsOneLiner: `راهنمای تخصصی و مقایسه معیارهای کلیدی «${title}» در ${brandBook.siteName || activeProject.name}.`,
    };
  };

  const getEffectiveTopicStatus = (topicId: string, itemStatus: TopicItem['status']): TopicGenStatus => {
    if (backgroundGenJob.topicStatuses[topicId]) return backgroundGenJob.topicStatuses[topicId];
    if (itemStatus === 'published') return 'ready';
    return 'idle';
  };

  const handleLoadTopicForEditing = (folder: TopicFolder, item: TopicItem) => {
    const inferredType: ContentPageType = item.type === 'pillar' ? 'pillar' : 'blog';
    const rec = PAGE_TYPE_WORD_RECOMMENDATIONS.find((r) => r.type === inferredType);
    loadTopicIntoStudio(
      item.title,
      `${folder.parentCategory} > ${folder.title}`,
      item.promptPack,
      item.researchSource,
      {
        topicId: item.id,
        isPillar: item.type === 'pillar',
        isReadyOrApproved: item.status === 'published' || Boolean(item.promptPack?.approved),
        pageGoal: item.pageGoal ?? folder.pageGoal ?? 'blog_guide',
      }
    );
    if (wordCountMode === 'auto' && rec) {
      updateStudioDoc({
        contentPageType: inferredType,
        targetWordRange: rec.rangeValue,
        customWordCount: rec.defaultCustom,
      });
    }
    notify(`مقاله «${item.title}» در ویرایشگر استودیو بارگذاری شد.`, 'info');
  };

  const handleSelectPageType = (pageType: ContentPageType) => {
    const rec = PAGE_TYPE_WORD_RECOMMENDATIONS.find((r) => r.type === pageType);
    if (!rec) return;
    updateStudioDoc({
      contentPageType: pageType,
      wordCountMode: 'auto',
      targetWordRange: rec.rangeValue,
      customWordCount: rec.defaultCustom,
    });
  };

  const handleDownloadManualZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    try {
      const { filesCount } = await downloadManualPublishZip(state);
      notify(
        `بسته کامل انتشار دستی (ZIP) شامل ${formatNumber(filesCount)} فایل دانلود شد.`,
        'success'
      );
    } catch {
      notify('خطا در تولید فایل ZIP بسته انتشار دستی رخ داد.', 'error');
    } finally {
      setDownloadingZip(false);
    }
  };

  const runGenerate = (key: GenKey) => {
    if (busyKey || backgroundGenJob.running) return;
    setBusyKey(key);
    const t = window.setTimeout(() => {
      if (key === 'article') {
        updateStudioDoc({
          ...buildArticlePatchForTitle(doc.title),
          generatedFlags: { ...generatedFlags, article: true },
        });
        setWorkspaceTab('text');
        notify(`متن مقاله با ${activeTextProvider} تولید شد.`, 'success');
      } else if (key === 'cover') {
        updateStudioDoc({
          ...buildCoverPatchForTitle(doc.title),
          generatedFlags: { ...generatedFlags, cover: true },
        });
        setWorkspaceTab('images');
        notify(`تصویر شاخص با ${activeImageProvider} ساخته شد.`, 'success');
      } else if (key === 'inlineImages') {
        updateStudioDoc({
          ...buildInlineImagesPatchForTitle(doc.title),
          generatedFlags: { ...generatedFlags, inlineImages: true },
        });
        setWorkspaceTab('images');
        notify(`تصاویر داخل صفحه با ${activeImageProvider} ساخته شدند.`, 'success');
      } else {
        updateStudioDoc({
          ...buildSeoLlmsPatchForTitle(doc.title),
          generatedFlags: { ...generatedFlags, seoLlms: true },
        });
        setWorkspaceTab('seo');
        notify('تنظیمات سئو و توضیح کوتاه llms.txt به‌روزرسانی شد.', 'success');
      }
      setBusyKey(null);
    }, 320);
    timersRef.current.push(t);
  };

  const runSelectedBatch = () => {
    if (busyKey || backgroundGenJob.running) return;
    const keys = (Object.keys(selectedTargets) as GenKey[]).filter((k) => selectedTargets[k]);
    if (keys.length === 0) {
      notify('حداقل یک نوع خروجی (متن، تصویر یا سئو) را انتخاب کنید.', 'warning');
      return;
    }

    // Case 1: One or more articles checked in Pillar->Cluster selector -> persistent background queue
    if (selectedTopicEntries.length > 0) {
      startBackgroundGeneration({
        mode: 'selective',
        topics: selectedTopicEntries.map((entry) => ({
          id: entry.id,
          folderId: entry.folderId,
          title: entry.title,
          folderTitle: entry.folderTitle,
          folderParent: entry.folderParent,
          featuredImagePrompt: entry.item.promptPack?.featuredImagePrompt,
        })),
        targets: selectedTargets,
        autoEnqueueOnFinish: false,
      });
      notify(
        `تولید ${formatNumber(selectedTopicEntries.length)} مقاله در پس‌زمینه شروع شد؛ می‌توانید بدون انتظار به زمان‌بندی و انتشار بروید.`,
        'info'
      );
      return;
    }

    // Case 2: No tree items checked -> run selected outputs on the currently loaded article
    setBusyKey('batch');
    const t = window.setTimeout(() => {
      let patch: Partial<typeof doc> = {};
      const nextFlags = { ...generatedFlags };
      if (selectedTargets.article) {
        patch = { ...patch, ...buildArticlePatchForTitle(doc.title) };
        nextFlags.article = true;
      }
      if (selectedTargets.cover) {
        patch = { ...patch, ...buildCoverPatchForTitle(doc.title) };
        nextFlags.cover = true;
      }
      if (selectedTargets.inlineImages) {
        patch = { ...patch, ...buildInlineImagesPatchForTitle(doc.title) };
        nextFlags.inlineImages = true;
      }
      if (selectedTargets.seoLlms) {
        patch = { ...patch, ...buildSeoLlmsPatchForTitle(doc.title) };
        nextFlags.seoLlms = true;
      }
      updateStudioDoc({ ...patch, generatedFlags: nextFlags });
      setBusyKey(null);
      notify(`${formatNumber(keys.length)} خروجی برای مقاله فعال با موفقیت تولید شد.`, 'success');
    }, 420);
    timersRef.current.push(t);
  };

  const handleEnqueueSelectedReady = () => {
    const targetList =
      selectedTopicEntries.length > 0
        ? selectedTopicEntries
        : effectiveAutoTopics.filter(
            (t) => backgroundGenJob.topicStatuses[t.id] === 'ready' || t.status === 'published'
          );

    if (targetList.length === 0) {
      notify('ابتدا حداقل یک مقاله را انتخاب یا تولید کنید.', 'warning');
      return;
    }

    const today = formatJalaliKey(getTodayJalaliTehran());
    const slots = state.publishSettings.scheduleSlots;
    const defaultChannelId: PublishChannelId =
      state.publishSettings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress';
    const defaultPlatform =
      defaultChannelId === 'custom-api' ? 'سایت اختصاصی (API)' : 'وردپرس و ووکامرس';

    const existingTitles = new Set(state.queue.map((q) => q.title));
    const newItems = targetList
      .filter((topic) => !existingTitles.has(topic.title))
      .map((topic, idx) => ({
        title: topic.title,
        channelId: defaultChannelId,
        platform: defaultPlatform,
        scheduledDateJalali: today,
        scheduledTime: slots[idx % Math.max(slots.length, 1)] || '14:00',
        status: 'ready' as const,
        siteStatus: (state.publishSettings.publishMode === 'draft' ? 'draft' : 'published') as
          | 'draft'
          | 'published',
        attempts: 0,
        maxAttempts: 3,
        note: `تولیدشده از پوشه «${topic.folderTitle}»`,
      }));

    if (newItems.length > 0) {
      enqueueBatchItems(newItems);
    } else {
      notify('همه مقاله‌های انتخاب‌شده از قبل در صف انتشار وجود دارند.', 'info');
    }
    router.push('/publishing');
  };

  const handleRunAutoAll = () => {
    if (backgroundGenJob.running || busyKey) return;
    startBackgroundGeneration({
      mode: 'auto-all',
      topics: effectiveAutoTopics.map((topic) => ({
        id: topic.id,
        folderId: topic.folderId,
        title: topic.title,
        folderTitle: topic.folderTitle,
        folderParent: topic.folderParent,
        featuredImagePrompt: topic.item?.promptPack?.featuredImagePrompt,
      })),
      targets: {
        article: true,
        cover: true,
        inlineImages: true,
        seoLlms: true,
      },
      autoEnqueueOnFinish: true,
    });
    notify(
      `تولید خودکار ${formatNumber(effectiveAutoTopics.length)} مطلب در پس‌زمینه شروع شد؛ می‌توانید هم‌اکنون به صفحه انتشار بروید.`,
      'info'
    );
  };

  const bgPercent =
    backgroundGenJob.total > 0
      ? Math.min(100, Math.round((backgroundGenJob.completed / backgroundGenJob.total) * 100))
      : 0;

  const hasReadyContent =
    generatedFlags.article ||
    generatedFlags.cover ||
    (backgroundGenJob.completed > 0 && !backgroundGenJob.running) ||
    allClusterTopics.some((t) => t.status === 'published');

  const generatorCards: Array<{
    key: GenKey;
    title: string;
    btnLabel: string;
    done: boolean;
    icon: typeof FileText;
  }> = [
    {
      key: 'article',
      title: 'متن مقاله',
      btnLabel: 'تولید متن',
      done: generatedFlags.article,
      icon: FileText,
    },
    {
      key: 'cover',
      title: 'تصویر شاخص',
      btnLabel: 'ساخت کاور',
      done: generatedFlags.cover,
      icon: ImageIcon,
    },
    {
      key: 'inlineImages',
      title: 'تصاویر داخل متن',
      btnLabel: 'ساخت تصاویر',
      done: generatedFlags.inlineImages,
      icon: Images,
    },
    {
      key: 'seoLlms',
      title: 'تنظیمات سئو',
      btnLabel: 'تولید سئو',
      done: generatedFlags.seoLlms,
      icon: Settings2,
    },
  ];

  const allSelectedInTree =
    allTopicIds.length > 0 && allTopicIds.every((id) => selectedTopicSet.has(id));

  const handleRunSimpleAutoFull = () => {
    if (busyKey || backgroundGenJob.running) return;
    if (selectedTopicEntries.length > 0) {
      startBackgroundGeneration({
        mode: 'selective',
        topics: selectedTopicEntries.map((entry) => ({
          id: entry.id,
          folderId: entry.folderId,
          title: entry.title,
          folderTitle: entry.folderTitle,
          folderParent: entry.folderParent,
          featuredImagePrompt: entry.item.promptPack?.featuredImagePrompt,
        })),
        targets: {
          article: true,
          cover: true,
          inlineImages: true,
          seoLlms: true,
        },
        autoEnqueueOnFinish: false,
      });
      notify(
        `ساخت کامل خودکار برای ${formatNumber(selectedTopicEntries.length)} موضوع در پس‌زمینه شروع شد.`,
        'info'
      );
      return;
    }

    setBusyKey('batch');
    const t = window.setTimeout(() => {
      updateStudioDoc({
        ...buildArticlePatchForTitle(doc.title),
        ...buildCoverPatchForTitle(doc.title),
        ...buildInlineImagesPatchForTitle(doc.title),
        ...buildSeoLlmsPatchForTitle(doc.title),
        generatedFlags: {
          article: true,
          cover: true,
          inlineImages: true,
          seoLlms: true,
        },
      });
      setBusyKey(null);
      notify('متن مقاله، تصویر شاخص، تصاویر میانی، سئو و توضیح llms.txt کامل ساخته شدند.', 'success');
    }, 420);
    timersRef.current.push(t);
  };

  const socialPack = useMemo(
    () => buildSocialMediaPack(doc, brandBook, activeProject.name),
    [doc, brandBook, activeProject.name]
  );

  const socialPackJson = useMemo(
    () => JSON.stringify(socialPack, null, 2),
    [socialPack]
  );

  const handleCopyText = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    notify(`${label} در کلیپ‌بورد کپی شد.`, 'success');
  };

  const handleDemoPublishToBlog = () => {
    const todayDisplay = formatJalaliDisplay(formatJalaliKey(getTodayJalaliTehran()));
    const blogPost = buildDemoBlogPostFromStudio(
      doc,
      brandBook?.siteName || activeProject.name,
      todayDisplay
    );
    const exists = state.blogPosts.some((p) => p.slug === blogPost.slug);
    if (exists) {
      updateBlogPost(blogPost.slug, blogPost);
    } else {
      addBlogPost(blogPost);
    }
    setDemoPublishedSlug(blogPost.slug);
    notify(
      `مقاله «${blogPost.title}» به‌صورت آزمایشی در وبلاگ محلی سایت منتشر شد.`,
      'success'
    );
  };

  return (
    <AppShell
      title="استودیوی تولید محتوا، تصاویر و سئو"
      mobileTitle="استودیو"
      stepText="گام ۴ از ۶"
      subtitle="با یک کلیک متن، تصاویر، سئو و پک شبکه‌های اجتماعی را بسازید و پیش‌نمایش مقاله را ببینید."
    >
      {/* SIMPLE MODE (Auto-Pilot Default): Active Topic + One Primary CTA ("ساخت کامل خودکار") */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StepRoleBadge role="auto" extraText="گام ۴ از ۶ · ساخت خودکار" />
              {doc.lastSavedText && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[10.5px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{doc.lastSavedText}</span>
                </span>
              )}
            </div>
            <h2 className="font-bold text-[16px] sm:text-[18px] text-text-primary mt-1.5 leading-snug break-words">
              {doc.title}
            </h2>
          </div>
          <Link
            href="/clusters"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-[12px] font-bold text-text-primary whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>تغییر موضوع</span>
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <p className="text-[13px] text-text-secondary leading-relaxed max-w-2xl">
            با یک کلیک <strong className="text-text-primary">متن کامل، تصویر شاخص، سئو (بهینه‌سازی گوگل)، فایل راهنمای هوش مصنوعی (llms.txt) و پک شبکه‌های اجتماعی</strong>
            {selectedTopicEntries.length > 0
              ? ` برای ${formatNumber(selectedTopicEntries.length)} موضوع انتخاب‌شده ساخته می‌شود.`
              : ' برای موضوع فعال ساخته می‌شود.'}
          </p>

          <button
            type="button"
            onClick={handleRunSimpleAutoFull}
            disabled={Boolean(busyKey) || backgroundGenJob.running}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-65 text-on-primary text-[13.5px] font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {busyKey === 'batch' || backgroundGenJob.running ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0" />
            )}
            <span>
              {backgroundGenJob.running
                ? 'در حال ساخت خودکار در پس‌زمینه...'
                : selectedTopicEntries.length > 0
                  ? `ساخت کامل خودکار (${formatNumber(selectedTopicEntries.length)} موضوع)`
                  : 'ساخت کامل خودکار'}
            </span>
          </button>
        </div>

        {/* Live Background Progress inside Simple Card */}
        {backgroundGenJob.running && (
          <div className="rounded-xl bg-primary-soft/55 border border-primary/35 p-4 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
              <span className="text-text-primary inline-flex items-center gap-1.5 min-w-0">
                <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                <span className="leading-snug">
                  در حال تولید در پس‌زمینه: {backgroundGenJob.currentTitle}
                </span>
              </span>
              <span className="text-primary tabular-nums shrink-0">
                {formatNumber(backgroundGenJob.completed)} از {formatNumber(backgroundGenJob.total)} (
                {toPersianDigits(bgPercent)}٪)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${Math.max(8, bgPercent)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11.5px] text-text-secondary">
                پیشرفت تولید در نوار بالا و سایدبار دیده می‌شود؛ نیازی به ماندن در این صفحه نیست.
              </span>
              <Link
                href="/publishing#schedule"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12px] font-bold whitespace-nowrap"
              >
                <span>رفتن به صفحه انتشار</span>
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>
          </div>
        )}

        {/* Ready Actions Bar: Enqueue + Demo Publish to Blog + Download ZIP */}
        {hasReadyContent && !backgroundGenJob.running && (
          <div className="pt-3 border-t border-border flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[12px] font-bold text-primary inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>محتوا آماده است — ارسال به صف انتشار، انتشار آزمایشی یا دانلود بسته</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleEnqueueSelectedReady}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12px] font-bold transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال به صف انتشار</span>
                </button>
                <button
                  type="button"
                  onClick={handleDemoPublishToBlog}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/35 bg-primary-soft/65 hover:bg-primary-soft text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpenText className="w-3.5 h-3.5 shrink-0" />
                  <span>انتشار آزمایشی در وبلاگ سایت</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingZip}
                  onClick={() => void handleDownloadManualZip()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {downloadingZip ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                  ) : (
                    <FolderDown className="w-3.5 h-3.5 text-primary shrink-0" />
                  )}
                  <span>دانلود بسته فشرده (ZIP)</span>
                </button>
              </div>
            </div>

            {demoPublishedSlug && (
              <div className="rounded-xl bg-geo-teal-soft/45 border border-geo-teal/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="font-bold text-on-geo-teal-soft">
                  مقاله فوراً در وبلاگ محلی سایت منتشر شد و قابل مشاهده است:
                </span>
                <Link
                  href={`/blog/${demoPublishedSlug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-geo-teal/40 text-geo-teal font-bold hover:bg-geo-teal hover:text-on-geo-teal transition-colors whitespace-nowrap"
                >
                  <span>مشاهده مقاله در وبلاگ</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Output Preview Workspace: Article Preview + Structured Social Media Pack (+ JSON) + Images + SEO */}
      <section className="min-w-0 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-xl bg-canvas border border-border"
          role="tablist"
          aria-label="بخش‌های خروجی مقاله"
        >
          {(
            [
              { id: 'text', label: 'پیش‌نمایش مقاله', icon: FileText },
              { id: 'social', label: 'پک شبکه‌های اجتماعی', icon: Share2 },
              { id: 'images', label: 'تصاویر مقاله', icon: Images },
              { id: 'seo', label: 'تنظیمات سئو', icon: Settings2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = workspaceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setWorkspaceTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[12px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-snug">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Focused Article Text Editor */}
        {workspaceTab === 'text' && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-bold text-text-primary">عنوان مقاله</span>
              <input
                type="text"
                value={doc.title}
                onChange={(e) => updateStudioDoc({ title: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas font-bold text-[15px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-on-geo-teal-soft">
                  پاسخ کوتاه برای هوش مصنوعی (GEO — بهینه‌سازی پاسخ‌های هوشمند)
                </span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md ${
                    directAnswerWordCount >= 40 && directAnswerWordCount <= 60
                      ? 'bg-primary-soft text-primary'
                      : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {toPersianDigits(directAnswerWordCount)} کلمه (استاندارد ۴۰ تا ۶۰)
                </span>
              </div>
              <textarea
                rows={3}
                value={doc.directAnswer}
                onChange={(e) => updateStudioDoc({ directAnswer: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-geo-teal/35 bg-geo-teal-soft/25 text-[13px] leading-relaxed text-text-primary focus:border-geo-teal focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-text-primary">متن اصلی مقاله</span>
                <span className="text-[11px] text-text-secondary tabular-nums">
                  {formatNumber(countWords(doc.markdownBody))} کلمه
                </span>
              </div>
              <textarea
                rows={13}
                value={doc.markdownBody}
                onChange={(e) => updateStudioDoc({ markdownBody: e.target.value })}
                className="px-3.5 py-3 rounded-xl border border-border bg-canvas text-[13px] leading-7 text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Tab 2: NEW Structured Social Media Pack (Cards View & Copyable JSON View) */}
        {workspaceTab === 'social' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-border">
              <div>
                <h3 className="font-bold text-[15px] text-text-primary">
                  پک آمادهٔ شبکه‌های اجتماعی از همین مقاله
                </h3>
                <p className="text-[12px] text-text-secondary mt-0.5">
                  قلاب ویدیویی ۳۰ ثانیه‌ای، پیام اصلی، استوری‌بورد ۳ صحنه‌ای و کپشن با هشتگ در دو
                  نمای کارتی و قالب ساختاریافتهٔ JSON.
                </p>
              </div>
              <div
                className="inline-flex items-center rounded-xl border border-border bg-canvas p-1 text-[12px]"
                role="group"
                aria-label="حالت نمایش پک شبکه‌های اجتماعی"
              >
                <button
                  type="button"
                  onClick={() => setSocialView('cards')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    socialView === 'cards'
                      ? 'bg-primary text-on-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>نمای کارتی</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSocialView('json')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    socialView === 'json'
                      ? 'bg-primary text-on-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>نمای JSON قابل کپی</span>
                </button>
              </div>
            </div>

            {socialView === 'cards' ? (
              <div className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Video Hook 30s */}
                  <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col justify-between gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-primary">
                        قلاب ویدیویی (۳۰ ثانیه — ریلز / شورتس)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(socialPack.videoHook30s, 'قلاب ویدیویی')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-primary text-[11px] font-bold text-text-primary cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                        <span>کپی</span>
                      </button>
                    </div>
                    <p className="text-[13px] leading-relaxed text-text-primary">
                      {socialPack.videoHook30s}
                    </p>
                  </div>

                  {/* Core Message */}
                  <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col justify-between gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-geo-teal">پیام اصلی مقاله</span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(socialPack.coreMessage, 'پیام اصلی مقاله')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-primary text-[11px] font-bold text-text-primary cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                        <span>کپی</span>
                      </button>
                    </div>
                    <p className="text-[13px] leading-relaxed text-text-primary">
                      {socialPack.coreMessage}
                    </p>
                  </div>
                </div>

                {/* 3-Scene Visual Storyboard */}
                <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-text-primary">
                      راهنمای بصری و استوری‌بورد کوتاه (۳ صحنه)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          socialPack.visualStoryboard
                            .map(
                              (s) =>
                                `صحنه ${toPersianDigits(s.scene)} (${s.timeRange}): تصویر: ${s.visualGuide} | گفتار: ${s.voiceover}`
                            )
                            .join('\n'),
                          'استوری‌بورد ۳ صحنه‌ای'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-primary text-[11px] font-bold text-text-primary cursor-pointer shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                      <span>کپی استوری‌بورد</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {socialPack.visualStoryboard.map((sc) => (
                      <div
                        key={sc.scene}
                        className="rounded-xl bg-surface border border-border p-3.5 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-bold text-primary tabular-nums">
                            صحنه {toPersianDigits(sc.scene)}
                          </span>
                          <span className="text-text-muted tabular-nums">{sc.timeRange}</span>
                        </div>
                        <p className="text-[12px] text-text-secondary leading-relaxed">
                          <strong className="text-text-primary">تصویر: </strong>
                          {sc.visualGuide}
                        </p>
                        <p className="text-[12px] text-text-primary leading-relaxed pt-1 border-t border-border/70">
                          <strong className="text-geo-teal">گفتار: </strong>
                          {sc.voiceover}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Caption & Hashtags */}
                <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-text-primary">
                      کپشن و هشتگ‌های پیشنهادی
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `${socialPack.caption}\n\n${socialPack.hashtags.join(' ')}`,
                          'کپشن و هشتگ‌ها'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-primary text-[11px] font-bold text-text-primary cursor-pointer shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                      <span>کپی کپشن و هشتگ</span>
                    </button>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-text-primary whitespace-pre-line">
                    {socialPack.caption}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/70">
                    {socialPack.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-lg bg-primary-soft text-primary text-[11.5px] font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-text-secondary">
                    خروجی ساختاریافتهٔ <strong className="text-text-primary">JSON</strong> (فرمت
                    استاندارد برای اتصال به ابزارهای زمان‌بندی و اتوماسیون محتوا)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(socialPackJson, 'کد JSON پک شبکه‌های اجتماعی')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی کامل JSON</span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="p-4 rounded-xl bg-[#0F172A] text-emerald-100 text-[12px] leading-6 overflow-x-auto font-mono"
                >
                  {socialPackJson}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Cover & Inline Images */}
        {workspaceTab === 'images' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-[14px] text-text-primary">تصویر شاخص مقاله</h3>
                <button
                  type="button"
                  onClick={() => runGenerate('cover')}
                  disabled={Boolean(busyKey)}
                  className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{generatedFlags.cover ? 'تولید مجدد کاور' : 'ساخت کاور'}</span>
                </button>
              </div>
              <div className="rounded-xl overflow-hidden border border-border bg-surface">
                <SafeImage
                  src={doc.coverImage}
                  alt={doc.title}
                  width={640}
                  height={360}
                  className="w-full h-48 object-cover"
                />
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-text-secondary">
                  پرامپت و متن جایگزین (alt) تصویر شاخص
                </span>
                <input
                  type="text"
                  value={doc.imagePrompt}
                  onChange={(e) => updateStudioDoc({ imagePrompt: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-[14px] text-text-primary">
                  تصاویر داخل صفحه ({formatNumber(inlineImages.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => runGenerate('inlineImages')}
                  disabled={Boolean(busyKey)}
                  className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {inlineImages.length > 0 ? 'تولید مجدد تصاویر' : 'ساخت تصاویر داخلی'}
                  </span>
                </button>
              </div>
              {inlineImages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-surface p-8 text-center text-[12px] text-text-secondary">
                  هنوز تصویری برای بخش‌های داخلی مقاله ساخته نشده است.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {inlineImages.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-xl overflow-hidden border border-border bg-surface flex flex-col"
                    >
                      <SafeImage
                        src={img.imageUrl}
                        alt={img.sectionTitle}
                        width={320}
                        height={180}
                        className="w-full h-32 object-cover"
                      />
                      <div className="p-2.5 text-[11px]">
                        <p className="font-bold text-text-primary">{img.sectionTitle}</p>
                        <p className="text-text-muted line-clamp-2 mt-0.5">{img.prompt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: SEO Settings & Google Preview */}
        {workspaceTab === 'seo' && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-text-primary">
                  عنوان نمایش در گوگل (Meta Title)
                </span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md ${
                    auditReport.metaTitleLength >= 35 && auditReport.metaTitleLength <= 65
                      ? 'bg-primary-soft text-primary'
                      : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {toPersianDigits(auditReport.metaTitleLength)} کاراکتر (استاندارد ۳۵ تا ۶۵)
                </span>
              </div>
              <input
                type="text"
                value={doc.metaTitle}
                onChange={(e) => updateStudioDoc({ metaTitle: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-text-primary">
                  توضیحات متا (Meta Description)
                </span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md ${
                    auditReport.metaDescriptionLength >= 110 &&
                    auditReport.metaDescriptionLength <= 165
                      ? 'bg-primary-soft text-primary'
                      : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {toPersianDigits(auditReport.metaDescriptionLength)} کاراکتر (استاندارد ۱۱۰ تا
                  ۱۶۵)
                </span>
              </div>
              <textarea
                rows={3}
                value={doc.metaDescription}
                onChange={(e) => updateStudioDoc({ metaDescription: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">نشانی صفحه (Slug)</span>
              <input
                type="text"
                dir="ltr"
                value={doc.slug}
                onChange={(e) => updateStudioDoc({ slug: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap gap-4 pt-1 text-[12px]">
              <label className="inline-flex items-center gap-2 cursor-pointer text-text-primary">
                <input
                  type="checkbox"
                  checked={doc.hasSchema}
                  onChange={(e) => updateStudioDoc({ hasSchema: e.target.checked })}
                  className="accent-primary w-4 h-4"
                />
                <span>داده ساختاریافته گوگل (Schema — برچسب‌گذاری استاندارد صفحه)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-text-primary">
                <input
                  type="checkbox"
                  checked={doc.hasFaq}
                  onChange={(e) => updateStudioDoc({ hasFaq: e.target.checked })}
                  className="accent-primary w-4 h-4"
                />
                <span>سؤالات متداول (FAQ)</span>
              </label>
            </div>

            {/* Simple 2-Control Site-Wide llms.txt Participation */}
            <div className="rounded-xl border border-border bg-canvas/85 p-3.5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2.5 cursor-pointer text-[12.5px] font-bold text-text-primary">
                  <input
                    type="checkbox"
                    checked={doc.hasLlmsTxt}
                    onChange={(e) => updateStudioDoc({ hasLlmsTxt: e.target.checked })}
                    className="accent-primary w-4 h-4 shrink-0"
                  />
                  <span>درج در فایل راهنمای هوش مصنوعی (llms.txt) کل سایت</span>
                </label>
                <Link
                  href="/publishing#llms-manager"
                  className="text-[11px] font-bold text-primary hover:underline whitespace-nowrap"
                >
                  مدیریت فایل واحد در انتشار ←
                </Link>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-bold text-text-secondary">
                  توضیح کوتاه برای هوش مصنوعی (۱ خط)
                </span>
                <input
                  type="text"
                  value={doc.llmsOneLiner ?? ''}
                  onChange={(e) => updateStudioDoc({ llmsOneLiner: e.target.value })}
                  placeholder="یک جمله خلاصه و دقیق درباره این صفحه برای درج در فایل llms.txt سایت..."
                  className="px-3 py-2 rounded-xl border border-border bg-surface text-[12.5px] text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            <div className="rounded-xl border border-border bg-canvas p-4 flex flex-col gap-1">
              <span className="text-[11px] font-bold text-text-secondary">
                پیش‌نمایش نتیجه گوگل
              </span>
              <span className="text-[11px] text-text-muted break-all" dir="ltr">
                https://{activeProject.domain}/blog/{doc.slug || 'article'}
              </span>
              <span className="text-[14px] font-bold text-primary leading-snug">
                {doc.metaTitle || doc.title}
              </span>
              <p className="text-[12px] text-text-secondary line-clamp-2 leading-relaxed">
                {doc.metaDescription}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* COLLAPSIBLE ADVANCED & QUALITY: Audit 0-100 + Optimization Log + Word Count + Page Goal + Provider + Selective Generator */}
      <CollapsibleAdvanced
        title="تنظیمات پیشرفته و کیفیت"
        subtitle="ممیزی ۰ تا ۱۰۰ سئو و GEO، اصلاح خودکار، لاگ بهینه‌سازی، هدف صفحه، تعداد کلمات، موتور هوش مصنوعی و تولید انتخابی"
        badgeText={`امتیاز کیفیت: ${toPersianDigits(auditReport.totalScore)} از ۱۰۰`}
      >
        {/* Detailed 0-100 Audit & Optimization Log Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Card 1: Internal SEO & GEO Score + Auto-Fix Loop */}
          <div className="lg:col-span-7 bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-[13.5px] text-text-primary leading-snug">
                    ممیزی داخلی سئو (بهینه‌سازی گوگل) و GEO (بهینه‌سازی پاسخ هوش مصنوعی)
                  </h3>
                  <p className="text-[11px] text-text-secondary">{auditReport.gradeLabel}</p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold shrink-0 ${pageGoalMeta.badgeClass}`}
              >
                {pageGoalMeta.shortLabel}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="shrink-0">
                <VisibilityRingGauge score={auditReport.totalScore} />
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[11.5px] text-text-secondary">امتیاز فعلی</span>
                  <span className="font-bold text-[16px] text-text-primary tabular-nums">
                    {toPersianDigits(auditReport.totalScore)} از ۱۰۰
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-border/70">
                  <div
                    className={`h-full transition-all duration-300 ${
                      auditReport.totalScore >= 90
                        ? 'bg-primary'
                        : auditReport.totalScore >= 75
                          ? 'bg-geo-teal'
                          : 'bg-warning'
                    }`}
                    style={{ width: `${Math.max(6, auditReport.totalScore)}%` }}
                  />
                </div>
                <p className="text-[11px] text-text-secondary tabular-nums">
                  {auditReport.failingChecks.length === 0
                    ? 'همهٔ ۷ شاخص استاندارد پاس شده است.'
                    : `${toPersianDigits(auditReport.failingChecks.length)} مورد نیازمند اصلاح تا سقف ۹۰+`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunAutoFix}
              disabled={autoFixing}
              className="w-full py-2.5 px-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-65 text-on-primary text-[12.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {autoFixing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Wrench className="w-4 h-4 shrink-0" />
              )}
              <span>
                {autoFixing
                  ? 'در حال اصلاح خودکار ایرادها...'
                  : 'اصلاح خودکار ایرادها (تا امتیاز ۹۰+)'}
              </span>
            </button>

            {lastAutoFixNote && (
              <div className="rounded-xl bg-primary-soft/65 border border-primary/30 px-3 py-2 text-[11.5px] font-medium text-on-primary-soft leading-relaxed">
                {lastAutoFixNote}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border">
              {auditReport.checks.map((check) => (
                <div
                  key={check.id}
                  className={`rounded-xl border px-2.5 py-2 flex items-start gap-2 text-[11.5px] ${
                    check.passed
                      ? 'bg-surface border-border/80'
                      : 'bg-warning-soft/35 border-warning/35'
                  }`}
                >
                  {check.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-on-warning-soft shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-bold leading-snug ${
                          check.passed ? 'text-text-primary' : 'text-on-warning-soft'
                        }`}
                      >
                        {check.label}
                      </span>
                      <span className="text-[10.5px] font-bold text-text-secondary tabular-nums shrink-0">
                        {toPersianDigits(check.score)}/{toPersianDigits(check.maxScore)}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-text-secondary mt-0.5 leading-relaxed">
                      {check.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Optimization Log + Active AI Provider Info */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-1.5 text-[12px]">
              <span className="font-bold text-text-primary">موتورهای هوش مصنوعی فعال</span>
              <p className="text-text-secondary">
                متن: <strong className="text-text-primary">{activeTextProvider}</strong> · تصویر:{' '}
                <strong className="text-text-primary">{activeImageProvider}</strong>
              </p>
            </div>

            <div className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-geo-teal-soft text-geo-teal flex items-center justify-center shrink-0">
                    <History className="w-3.5 h-3.5" />
                  </span>
                  <h3 className="font-bold text-[13px] text-text-primary">لاگ بهینه‌سازی</h3>
                </div>
                <span className="text-[11px] font-bold text-text-secondary tabular-nums">
                  {toPersianDigits(state.optimizationLogs.length)} ثبت
                </span>
              </div>

              {state.optimizationLogs.length === 0 ? (
                <p className="text-[11.5px] text-text-secondary leading-relaxed">
                  هنوز اصلاح خودکاری ثبت نشده است. با اجرای دکمهٔ «اصلاح خودکار ایرادها»، تاریخچهٔ
                  ارتقای امتیاز اینجا ثبت می‌شود.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {(showAllLogs
                    ? state.optimizationLogs
                    : state.optimizationLogs.slice(0, 4)
                  ).map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border bg-surface p-2.5 flex flex-col gap-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11.5px] font-bold text-text-primary leading-snug">
                          {entry.title}
                        </p>
                        <span className="px-1.5 py-0.5 rounded-md bg-primary-soft text-primary text-[10.5px] font-bold tabular-nums shrink-0">
                          {toPersianDigits(entry.scoreBefore)} ←{' '}
                          {toPersianDigits(entry.scoreAfter)}
                        </span>
                      </div>
                      <ul className="text-[10.5px] text-text-secondary space-y-0.5 pr-3 list-disc">
                        {entry.fixedIssues.slice(0, 2).map((fix, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {fix}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] text-text-muted tabular-nums">
                        {entry.timestampText}
                      </p>
                    </div>
                  ))}

                  {state.optimizationLogs.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllLogs((prev) => !prev)}
                      className="text-[11px] font-bold text-primary hover:underline text-center pt-1 cursor-pointer"
                    >
                      {showAllLogs
                        ? 'نمایش کمتر'
                        : `مشاهدهٔ همهٔ ${toPersianDigits(state.optimizationLogs.length)} رکورد لاگ`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <section className="bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-4">

        {/* Page Goal Selector: Blog / Guide vs Service / Sales */}
        <div className="flex flex-col gap-2.5 pb-3.5 border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[12.5px] font-bold text-text-primary">
                هدف صفحه (تفکیک لحن و ساختار تولید محتوا)
              </span>
              <p className="text-[11.5px] text-text-secondary mt-0.5">
                انتخاب هدف صفحه، ساختار تیترها، پرامپت تولید و معیار ممیزی داخلی را به‌طور هوشمند
                متناسب با نوع صفحه تنظیم می‌کند.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${pageGoalMeta.badgeClass}`}
            >
              حالت فعال: {pageGoalMeta.shortLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="هدف صفحه">
            {(
              [
                {
                  id: 'blog_guide' as PageGoal,
                  title: 'مقاله وبلاگی / راهنمای خرید',
                  desc: 'لحن تحقیقاتی و بی‌طرف، ساختار پیلار-کلاستر، جدول مقایسه و استناد به یافته‌های پژوهش وب.',
                  icon: BookOpen,
                },
                {
                  id: 'service_sales' as PageGoal,
                  title: 'صفحه خدمات / فروش (تبدیل‌محور)',
                  desc: 'حذف حاشیه‌ها و قصه‌گویی؛ تمرکز مستقیم بر نیاز مشتری، مزیت‌های رقابتی برند، رفع تردید (FAQ) و دعوت به اقدام.',
                  icon: Briefcase,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = pageGoal === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStudioPageGoal(opt.id)}
                  className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer flex items-start gap-3 ${
                    active
                      ? opt.id === 'service_sales'
                        ? 'bg-geo-teal-soft/55 border-geo-teal'
                        : 'bg-primary-soft/75 border-primary'
                      : 'bg-canvas border-border hover:border-primary/45'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? opt.id === 'service_sales'
                          ? 'bg-geo-teal text-on-geo-teal'
                          : 'bg-primary text-on-primary'
                        : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-bold text-text-primary">{opt.title}</p>
                      {active && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            opt.id === 'service_sales' ? 'text-geo-teal' : 'text-primary'
                          }`}
                        />
                      )}
                    </div>
                    <p className="text-[11.5px] text-text-secondary leading-relaxed mt-1">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Smart Word Count Recommendations (Auto vs Manual) */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[12.5px] font-bold text-text-primary">
                پیشنهاد هوشمند تعداد کلمات بر اساس نوع صفحه
              </span>
              <p className="text-[11.5px] text-text-secondary mt-0.5">
                بر اساس نوع صفحه، بازه استاندارد سئو و GEO به‌صورت خودکار انتخاب می‌شود یا می‌توانید
                تعداد کلمات را دستی تعیین کنید.
              </p>
            </div>

            <div
              className="inline-flex items-center rounded-xl border border-border bg-canvas p-1 text-[11.5px]"
              role="group"
              aria-label="حالت تعیین تعداد کلمات"
            >
              <button
                type="button"
                onClick={() => {
                  const rec =
                    PAGE_TYPE_WORD_RECOMMENDATIONS.find((r) => r.type === contentPageType) ??
                    PAGE_TYPE_WORD_RECOMMENDATIONS[1];
                  updateStudioDoc({
                    wordCountMode: 'auto',
                    targetWordRange: rec.rangeValue,
                    customWordCount: rec.defaultCustom,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  wordCountMode === 'auto'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                پیشنهاد خودکار
              </button>
              <button
                type="button"
                onClick={() => updateStudioDoc({ wordCountMode: 'manual' })}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  wordCountMode === 'manual'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                تعیین دستی
              </button>
            </div>
          </div>

          {/* 3 Page-Type Recommendation Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PAGE_TYPE_WORD_RECOMMENDATIONS.map((item) => {
              const active = wordCountMode === 'auto' && contentPageType === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handleSelectPageType(item.type)}
                  className={`p-3 rounded-xl border text-right transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-primary-soft border-primary'
                      : 'bg-canvas border-border hover:border-primary/45'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-[12.5px] font-bold ${
                        active ? 'text-primary' : 'text-text-primary'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-[11.5px] text-text-secondary mt-0.5 tabular-nums">
                      پیشنهاد استاندارد: <strong className="text-text-primary">{item.rangeLabel}</strong>
                    </p>
                  </div>
                  {active && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Manual Word Count Controls (shown when Manual mode is selected) */}
          {wordCountMode === 'manual' && (
            <div className="rounded-xl bg-canvas border border-border p-3 flex flex-col gap-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {WORD_RANGE_OPTIONS.map((opt) => {
                  const active = wordRange === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        updateStudioDoc({ wordCountMode: 'manual', targetWordRange: opt.value })
                      }
                      className={`p-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary-soft border-primary text-primary'
                          : 'bg-surface border-border text-text-primary hover:border-border-strong'
                      }`}
                    >
                      <p className="text-[12.5px] font-bold tabular-nums">{opt.label}</p>
                      <p className="text-[10.5px] text-text-secondary mt-0.5">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>

              {wordRange === 'custom' && (
                <label className="flex items-center gap-2 text-[12px] text-text-secondary pt-0.5">
                  <span>تعداد کلمه دلخواه:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(doc.customWordCount || 1500)}
                    onChange={(e) =>
                      updateStudioDoc({
                        customWordCount: Math.max(
                          300,
                          Math.min(6000, Math.round(parseNumericInput(e.target.value)))
                        ),
                      })
                    }
                    className="w-28 px-3 py-1.5 rounded-lg border border-border bg-surface text-[13px] font-bold tabular-nums text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      </section>

      {/* NEW: Multi-Topic Pillar -> Cluster Selection Panel */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <FolderTree className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-[14.5px] text-text-primary">
                  انتخاب مقاله‌ها برای تولید (پیلار ← کلاستر)
                </h3>
                <span className="px-2.5 py-0.5 rounded-md bg-primary-soft text-on-primary-soft text-[11px] font-bold tabular-nums">
                  {formatNumber(selectedTopicEntries.length)} از {formatNumber(allClusterTopics.length)}{' '}
                  انتخاب‌شده
                </span>
              </div>
              <p className="text-[12px] text-text-secondary mt-0.5">
                یک مقاله، چند کلاستر یا تمام زیرمجموعه‌های یک پیلار را تیک بزنید؛ موارد انتخابی گام ۴
                به‌صورت خودکار اینجا تیک خورده‌اند.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-text-secondary absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="جست‌وجو در مقاله‌ها..."
                className="w-40 sm:w-48 pr-8 pl-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setSelectedTopicIds(allSelectedInTree ? [] : allTopicIds)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-text-primary font-bold cursor-pointer"
            >
              {allSelectedInTree ? (
                <CheckSquare className="w-3.5 h-3.5 text-primary" />
              ) : (
                <Square className="w-3.5 h-3.5 text-text-secondary" />
              )}
              <span>{allSelectedInTree ? 'لغو انتخاب همه' : 'انتخاب همه'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectorExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-text-secondary hover:text-text-primary font-medium cursor-pointer"
            >
              <span>{selectorExpanded ? 'جمع‌کردن فهرست' : 'نمایش فهرست'}</span>
              {selectorExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {selectorExpanded && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            {filteredFolders.length === 0 ? (
              <div className="lg:col-span-2 rounded-xl border border-dashed border-border-strong bg-canvas p-5 text-center text-[12.5px] text-text-secondary">
                {topicSearch.trim()
                  ? 'مقاله‌ای با این جست‌وجو یافت نشد.'
                  : 'هنوز پیلاری در گام ۴ ثبت نشده است.'}
              </div>
            ) : (
              filteredFolders.map((folder) => {
                const itemIds = folder.items.map((it) => it.id);
                const selectedInFolder = itemIds.filter((id) => selectedTopicSet.has(id)).length;
                const allFolderSelected =
                  itemIds.length > 0 && selectedInFolder === itemIds.length;
                const someFolderSelected = selectedInFolder > 0 && !allFolderSelected;

                return (
                  <div
                    key={folder.id}
                    className={`rounded-xl border p-3.5 flex flex-col gap-2.5 transition-colors ${
                      allFolderSelected || someFolderSelected
                        ? 'bg-primary-soft/35 border-primary/45'
                        : 'bg-canvas/75 border-border'
                    }`}
                  >
                    {/* Pillar header with master checkbox */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/80">
                      <button
                        type="button"
                        onClick={() => toggleFolderTopicsSelection(folder.id)}
                        className="inline-flex items-center gap-2 text-right font-bold text-[13px] text-text-primary hover:text-primary cursor-pointer min-w-0"
                      >
                        {allFolderSelected ? (
                          <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                        ) : someFolderSelected ? (
                          <MinusSquare className="w-4 h-4 text-primary shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-text-secondary shrink-0" />
                        )}
                        <span className="truncate">{folder.title}</span>
                      </button>
                      <span className="text-[11px] font-semibold text-text-secondary tabular-nums shrink-0">
                        {formatNumber(selectedInFolder)}/{formatNumber(folder.items.length)}
                      </span>
                    </div>

                    {/* Pillar & Cluster items */}
                    <div className="flex flex-col gap-1.5">
                      {folder.items.map((item) => {
                        const checked = selectedTopicSet.has(item.id);
                        const isActiveInEditor = doc.title === item.title;
                        const status = getEffectiveTopicStatus(item.id, item.status);

                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-[12px] transition-colors ${
                              isActiveInEditor
                                ? 'bg-surface border-primary shadow-xs'
                                : checked
                                  ? 'bg-surface/90 border-primary/30'
                                  : 'bg-surface/60 border-border/70 hover:bg-surface'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTopicSelection(item.id)}
                                aria-label={`انتخاب ${item.title}`}
                                className="w-4 h-4 accent-primary cursor-pointer shrink-0"
                              />
                              <button
                                type="button"
                                onClick={() => handleLoadTopicForEditing(folder, item)}
                                className="text-right truncate font-medium text-text-primary hover:text-primary cursor-pointer"
                                title="کلیک برای مشاهده و ویرایش در استودیو"
                              >
                                <span className="text-[10.5px] font-bold text-geo-teal ml-1">
                                  {item.type === 'pillar' ? '[پیلار]' : '[کلاستر]'}
                                </span>
                                {item.title}
                              </button>
                            </div>

                            {/* Live per-article status */}
                            <div className="shrink-0">
                              {status === 'generating' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[10.5px] font-bold">
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  در حال تولید
                                </span>
                              ) : status === 'queued' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-soft text-on-warning-soft text-[10.5px] font-bold">
                                  <Clock className="w-3 h-3" />
                                  در صف
                                </span>
                              ) : status === 'ready' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-tint text-on-primary-soft text-[10.5px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  آماده
                                </span>
                              ) : (
                                <span className="text-[10.5px] text-text-secondary px-1.5">
                                  آماده انتخاب
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* Generation Mode Switcher: Selective vs Auto-All */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated flex flex-col gap-4">
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          role="tablist"
          aria-label="روش تولید محتوا"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'selective'}
            onClick={() => setMode('selective')}
            disabled={backgroundGenJob.running}
            className={`p-4 rounded-xl border text-right flex items-start gap-3 transition-colors cursor-pointer ${
              mode === 'selective'
                ? 'bg-primary-soft border-primary'
                : 'bg-canvas border-border hover:border-border-strong'
            }`}
          >
            <span className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
              <Wand2 className="w-4 h-4 text-primary" />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-[14px] text-text-primary">تولید انتخابی</p>
              <p className="text-[12px] text-text-secondary mt-0.5">
                {selectedTopicEntries.length > 0
                  ? `اجرای تولید متن، تصویر و سئو روی ${formatNumber(selectedTopicEntries.length)} مقاله انتخاب‌شده.`
                  : 'متن، کاور، تصاویر داخلی یا سئو مقاله فعال را جداگانه بسازید و ویرایش کنید.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'auto-all'}
            onClick={() => setMode('auto-all')}
            disabled={backgroundGenJob.running}
            className={`p-4 rounded-xl border text-right flex items-start gap-3 transition-colors cursor-pointer ${
              mode === 'auto-all'
                ? 'bg-geo-teal-soft border-geo-teal'
                : 'bg-canvas border-border hover:border-border-strong'
            }`}
          >
            <span className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
              <Rocket className="w-4 h-4 text-geo-teal" />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-[14px] text-text-primary">
                تولید خودکار همه و ارسال به صف
              </p>
              <p className="text-[12px] text-text-secondary mt-0.5 tabular-nums">
                تولید یک‌جای {formatNumber(effectiveAutoTopics.length)} مطلب درخت موضوعی و انتقال
                خودکار به تنظیم انتشار
              </p>
            </div>
          </button>
        </div>

        {/* Mode A: Selective Controls */}
        {mode === 'selective' && (
          <div className="flex flex-col gap-3 pt-1">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {generatorCards.map((card) => {
                const Icon = card.icon;
                const checked = selectedTargets[card.key];
                const isBusy = busyKey === card.key || (busyKey === 'batch' && checked);
                return (
                  <div
                    key={card.key}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      card.done
                        ? 'bg-geo-teal-soft/35 border-geo-teal/35'
                        : checked
                          ? 'bg-primary-soft/35 border-primary/40'
                          : 'bg-canvas border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedTargets((prev) => ({
                              ...prev,
                              [card.key]: e.target.checked,
                            }))
                          }
                          className="accent-primary w-4 h-4 shrink-0"
                        />
                        <Icon className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-bold text-[13px] text-text-primary truncate">
                          {card.title}
                        </span>
                      </label>
                      {card.done && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                    </div>
                    <button
                      type="button"
                      onClick={() => runGenerate(card.key)}
                      disabled={Boolean(busyKey)}
                      className="w-full py-2 px-3 rounded-lg border border-border bg-surface hover:border-primary text-[12px] font-bold text-primary inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{card.done ? 'تولید مجدد' : card.btnLabel}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Background Generation Live Progress Card + Navigate Away CTA */}
            {backgroundGenJob.running && (
              <div className="rounded-xl bg-primary-soft/55 border border-primary/35 p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
                  <span className="text-text-primary truncate inline-flex items-center gap-1.5">
                    <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                    <span>در حال تولید در پس‌زمینه: {backgroundGenJob.currentTitle}</span>
                  </span>
                  <span className="text-primary tabular-nums shrink-0">
                    در حال تولید: {formatNumber(backgroundGenJob.completed)} از{' '}
                    {formatNumber(backgroundGenJob.total)} ({toPersianDigits(bgPercent)}٪)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.max(8, bgPercent)}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11.5px] text-text-secondary">
                    نیازی به ماندن در این صفحه نیست؛ پیشرفت تولید در نوار بالا و سایدبار نمایش داده
                    می‌شود.
                  </span>
                  <Link
                    href="/publishing"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12px] font-bold transition-opacity whitespace-nowrap"
                  >
                    <span>رفتن به زمان‌بندی و انتشار (تولید در پس‌زمینه ادامه دارد)</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[12px] text-text-secondary">
                موتور فعال متن: <strong className="text-text-primary">{activeTextProvider}</strong> ·
                تصویر: <strong className="text-text-primary">{activeImageProvider}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {hasReadyContent && !backgroundGenJob.running && (
                  <button
                    type="button"
                    disabled={downloadingZip}
                    onClick={() => void handleDownloadManualZip()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {downloadingZip ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                    ) : (
                      <FolderDown className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                    <span>دانلود کامل بسته انتشار دستی (ZIP)</span>
                  </button>
                )}

                {selectedTopicEntries.length > 0 && !backgroundGenJob.running && (
                  <button
                    type="button"
                    onClick={handleEnqueueSelectedReady}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-geo-teal/40 bg-geo-teal-soft/50 hover:bg-geo-teal hover:text-on-geo-teal text-on-geo-teal-soft text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال انتخاب‌شده‌ها به صف انتشار</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={runSelectedBatch}
                  disabled={Boolean(busyKey) || backgroundGenJob.running}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary text-[13px] font-bold cursor-pointer whitespace-nowrap"
                >
                  {busyKey === 'batch' || backgroundGenJob.running ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {selectedTopicEntries.length > 0
                      ? `تولید موارد انتخاب‌شده (${formatNumber(selectedTopicEntries.length)} مقاله)`
                      : 'تولید موارد انتخاب‌شده'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mode B: Auto-All Background Queue Generation */}
        {mode === 'auto-all' && (
          <div className="rounded-xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-4 text-[13px] font-bold text-text-primary tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-primary" />
                    تعداد کل مطالب: {formatNumber(effectiveAutoTopics.length)} مقاله
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                    <Clock className="w-4 h-4 text-geo-teal" />
                    زمان تخمینی: حدود {formatNumber(estimatedMinutes)} دقیقه
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  تمام مطالب در صف پس‌زمینه تولید می‌شوند و بدون نیاز به انتظار در استودیو می‌توانید
                  تنظیمات انتشار و زمان‌بندی را انجام دهید.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAutoAll}
                disabled={backgroundGenJob.running || Boolean(busyKey)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-geo-teal hover:opacity-95 disabled:opacity-70 text-on-geo-teal text-[13px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                {backgroundGenJob.running ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Rocket className="w-4 h-4" />
                )}
                <span>
                  {backgroundGenJob.running
                    ? 'در حال تولید در پس‌زمینه...'
                    : 'شروع تولید خودکار همه (در پس‌زمینه)'}
                </span>
              </button>
            </div>

            {backgroundGenJob.running && (
              <div className="rounded-xl bg-surface border border-geo-teal/35 p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
                  <span className="text-text-primary truncate">
                    در حال تولید: {backgroundGenJob.currentTitle || effectiveAutoTopics[0]?.title}
                  </span>
                  <span className="text-geo-teal tabular-nums shrink-0">
                    {formatNumber(backgroundGenJob.completed)} از{' '}
                    {formatNumber(backgroundGenJob.total)} ({toPersianDigits(bgPercent)}٪)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full bg-geo-teal transition-all duration-300"
                    style={{ width: `${Math.max(8, bgPercent)}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11.5px] text-text-secondary">
                    می‌توانید همین حالا به صفحه زمان‌بندی و انتشار بروید؛ تولید در پس‌زمینه متوقف
                    نمی‌شود.
                  </p>
                  <Link
                    href="/publishing"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold whitespace-nowrap"
                  >
                    <span>رفتن به زمان‌بندی و انتشار (تولید در پس‌زمینه ادامه دارد)</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
      </CollapsibleAdvanced>
    </AppShell>
  );
}
