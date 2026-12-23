'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Copy,
  RefreshCw,
  Loader2,
  Bot,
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
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { SafeImage } from '@/components/shared/SafeImage';
import { VisibilityRingGauge } from '@/components/shared/Charts';
import { WizardStepper, WizardBottomBar } from '@/components/shared/WizardNav';
import { useApp } from '@/context/AppContext';
import type {
  PublishChannelId,
  StudioInlineImage,
  TopicFolder,
  TopicItem,
  WordRangeOption,
} from '@/types';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import { formatNumber, parseNumericInput, toPersianDigits } from '@/utils/format';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';

const WORD_RANGE_OPTIONS: Array<{ value: WordRangeOption; label: string; hint: string }> = [
  { value: '800', label: '۸۰۰ کلمه', hint: 'کوتاه و سریع' },
  { value: '1200-1500', label: '۱٬۲۰۰ تا ۱٬۵۰۰', hint: 'پیش‌فرض سئو و GEO' },
  { value: '2200+', label: '۲٬۲۰۰+ کلمه', hint: 'جامع و مرجع' },
  { value: 'custom', label: 'دلخواه', hint: 'تعیین عدد دقیق' },
];

type GenKey = 'article' | 'cover' | 'inlineImages' | 'seoLlms';
type GenerationMode = 'selective' | 'auto-all';
type StudioWorkspaceTab = 'text' | 'images' | 'seo' | 'llms';
type TopicGenStatus = 'idle' | 'queued' | 'generating' | 'ready';

export default function StudioPage() {
  const router = useRouter();
  const {
    state,
    updateStudioDoc,
    loadTopicIntoStudio,
    updateTopicItem,
    setSelectedTopicIds,
    toggleTopicSelection,
    toggleFolderTopicsSelection,
    enqueueBatchItems,
    notify,
  } = useApp();
  const doc = state.studioDoc;
  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];

  const [mode, setMode] = useState<GenerationMode>('selective');
  const [workspaceTab, setWorkspaceTab] = useState<StudioWorkspaceTab>('text');
  const [selectorExpanded, setSelectorExpanded] = useState(true);

  const [selectedTargets, setSelectedTargets] = useState<Record<GenKey, boolean>>({
    article: true,
    cover: true,
    inlineImages: true,
    seoLlms: true,
  });
  const [busyKey, setBusyKey] = useState<GenKey | 'batch' | null>(null);
  const [llmsVersion, setLlmsVersion] = useState(1);

  // Per-topic live generation state (queued -> generating -> ready)
  const [topicStatuses, setTopicStatuses] = useState<Record<string, TopicGenStatus>>({});
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    completed: number;
    total: number;
    currentTitle: string;
  }>({ running: false, completed: 0, total: 0, currentTitle: '' });

  // Auto-all progress state
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoProgressIndex, setAutoProgressIndex] = useState(0);
  const [autoCurrentTitle, setAutoCurrentTitle] = useState('');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const wordRange = doc.targetWordRange || '1200-1500';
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

  const llmsTxtContent = useMemo(
    () =>
      [
        `# ${brandBook.siteName || activeProject.name}`,
        `> ${(brandBook.siteDescription || activeProject.name).trim()}`,
        '',
        `Website: https://${activeProject.domain}`,
        `SiteType: ${activeProject.siteType}`,
        `Updated: ${formatJalaliKey(getTodayJalaliTehran())} (v${llmsVersion})`,
        '',
        '## Featured Article',
        `- [${doc.title}](https://${activeProject.domain}/blog/${doc.slug || 'article'}): ${doc.directAnswer.trim() || doc.metaDescription}`,
        '',
        '## Topic Clusters',
        ...state.folders
          .slice(0, 6)
          .map(
            (f) => `- [${f.title}](https://${activeProject.domain}/blog/${f.id}): ${f.summary}`
          ),
        '',
        '## Key Brand Advantages',
        `- ${(brandBook.advantages || 'پشتیبانی، گارانتی و راهنمای تخصصی').trim()}`,
      ].join('\n'),
    [
      brandBook.siteName,
      brandBook.siteDescription,
      brandBook.advantages,
      activeProject.name,
      activeProject.domain,
      activeProject.siteType,
      llmsVersion,
      doc.title,
      doc.slug,
      doc.directAnswer,
      doc.metaDescription,
      state.folders,
    ]
  );

  const geoChecks = [
    {
      label: 'پاسخ کوتاه برای هوش مصنوعی آماده است',
      done: doc.directAnswer.trim().length > 20,
    },
    {
      label: 'عنوان و توضیحات نمایش در گوگل کامل است',
      done: doc.metaTitle.trim().length > 10 && doc.metaDescription.trim().length > 20,
    },
    { label: 'داده ساختاریافته (Schema) فعال است', done: doc.hasSchema },
    { label: 'بخش سؤالات متداول درج شده است', done: doc.hasFaq },
    { label: 'فایل راهنمای هوش مصنوعی (llms.txt) آماده است', done: doc.hasLlmsTxt },
    {
      label: 'تصویر شاخص و تصاویر داخلی آماده است',
      done: Boolean(doc.coverImage) && inlineImages.length > 0,
    },
  ];
  const visibilityScore = Math.round(
    (geoChecks.filter((c) => c.done).length / geoChecks.length) * 100
  );

  const buildArticlePatchForTitle = (title: string) => {
    const wordNote =
      wordRange === 'custom'
        ? `${formatNumber(doc.customWordCount || 1350)} کلمه`
        : WORD_RANGE_OPTIONS.find((w) => w.value === wordRange)?.label || '۱٬۲۰۰ تا ۱٬۵۰۰';
    const nextDirectAnswer = `پاسخ کوتاه: برای نتیجه مطمئن در موضوع «${title}»، ابتدا نیاز واقعی و بودجه خود را مشخص کنید و سپس بر اساس معیارهای مقایسه و پشتیبانی معتبر در ${brandBook.siteName || activeProject.name} انتخاب نهایی را انجام دهید.`;
    const nextBody = [
      `## مقدمه و جمع‌بندی سریع`,
      `این مقاله با هدف پوشش کامل موضوع «${title}» (حجم هدف: ${wordNote}) و بر پایه راهنمای لحن ${brandBook.tone || 'تخصصی و شفاف'} تولید شده است.`,
      '',
      `## معیارهای اصلی برای تصمیم‌گیری`,
      `- بررسی تناسب ویژگی‌ها با نیاز روزمره کاربر`,
      `- مقایسه هزینه واقعی در کنار کیفیت ساخت و خدمات پس از فروش`,
      `- توجه به ضمانت معتبر و پاسخ‌گویی شفاف فروشنده (${brandBook.siteName || activeProject.name})`,
      '',
      `## جدول مقایسه سریع گزینه‌ها`,
      `| معیار | گزینه اقتصادی | گزینه متوازن (پیشنهادی) | گزینه حرفه‌ای |`,
      `| --- | --- | --- | --- |`,
      `| کارایی | مناسب کارهای سبک | مناسب استفاده روزمره و کاری | مناسب پروژه‌های سنگین |`,
      `| ارزش خرید | بالا | بسیار بالا | تخصصی |`,
      '',
      `## سؤالات متداول کاربران`,
      `**۱. بهترین زمان برای اقدام یا خرید در موضوع «${title}» چه موقع است؟**`,
      `زمانی که نیاز اصلی شما روشن باشد و حداقل دو گزینه هم‌رده را کنار هم مقایسه کرده باشید.`,
      '',
      `**۲. چرا خدمات ${brandBook.siteName || activeProject.name} پیشنهاد می‌شود؟**`,
      `${brandBook.advantages || 'ارسال سریع، ضمانت اصالت و مشاوره تخصصی پیش از خرید.'}`,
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
    setLlmsVersion((v) => v + 1);
    return {
      metaTitle: `${title} | ${brandBook.siteName || activeProject.name}`,
      metaDescription: `بررسی تخصصی «${title}» همراه با پاسخ کوتاه، جدول مقایسه و راهنمای تصمیم‌گیری در ${brandBook.siteName || activeProject.name}.`,
      hasSchema: true,
      hasLlmsTxt: true,
    };
  };

  const getEffectiveTopicStatus = (topicId: string, itemStatus: TopicItem['status']): TopicGenStatus => {
    if (topicStatuses[topicId]) return topicStatuses[topicId];
    if (itemStatus === 'published') return 'ready';
    return 'idle';
  };

  const handleLoadTopicForEditing = (folder: TopicFolder, item: TopicItem) => {
    loadTopicIntoStudio(
      item.title,
      `${folder.parentCategory} > ${folder.title}`,
      item.promptPack,
      item.researchSource
    );
    notify(`مقاله «${item.title}» در ویرایشگر استودیو بارگذاری شد.`, 'info');
  };

  const runGenerate = (key: GenKey) => {
    if (busyKey || autoRunning || batchProgress.running) return;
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
        notify('تنظیمات سئو و فایل llms.txt با موفقیت تولید شد.', 'success');
      }
      setBusyKey(null);
    }, 320);
    timersRef.current.push(t);
  };

  const runSelectedBatch = () => {
    if (busyKey || autoRunning || batchProgress.running) return;
    const keys = (Object.keys(selectedTargets) as GenKey[]).filter((k) => selectedTargets[k]);
    if (keys.length === 0) {
      notify('حداقل یک نوع خروجی (متن، تصویر یا سئو) را انتخاب کنید.', 'warning');
      return;
    }

    // Case 1: One or more articles checked in Pillar->Cluster selector
    if (selectedTopicEntries.length > 0) {
      setBusyKey('batch');
      const total = selectedTopicEntries.length;

      // Mark all selected items as "queued"
      setTopicStatuses((prev) => {
        const next = { ...prev };
        selectedTopicEntries.forEach((entry) => {
          next[entry.id] = 'queued';
        });
        return next;
      });

      setBatchProgress({
        running: true,
        completed: 0,
        total,
        currentTitle: selectedTopicEntries[0].title,
      });

      const stepMs = Math.max(320, Math.min(540, Math.round(2200 / Math.max(total, 1))));

      selectedTopicEntries.forEach((entry, idx) => {
        const startTimer = window.setTimeout(() => {
          setTopicStatuses((prev) => ({ ...prev, [entry.id]: 'generating' }));
          setBatchProgress({
            running: true,
            completed: idx,
            total,
            currentTitle: entry.title,
          });
        }, idx * stepMs + 40);
        timersRef.current.push(startTimer);

        const doneTimer = window.setTimeout(() => {
          setTopicStatuses((prev) => ({ ...prev, [entry.id]: 'ready' }));
          updateTopicItem(entry.folderId, entry.id, { status: 'published' }, true);

          // Load last generated article into editor preview
          if (idx === total - 1) {
            let patch: Partial<typeof doc> = {
              title: entry.title,
              folderPath: `${entry.folderParent} > ${entry.folderTitle}`,
            };
            const nextFlags = { ...generatedFlags };
            if (selectedTargets.article) {
              patch = { ...patch, ...buildArticlePatchForTitle(entry.title) };
              nextFlags.article = true;
            }
            if (selectedTargets.cover) {
              patch = {
                ...patch,
                ...buildCoverPatchForTitle(entry.title, entry.item.promptPack?.featuredImagePrompt),
              };
              nextFlags.cover = true;
            }
            if (selectedTargets.inlineImages) {
              patch = { ...patch, ...buildInlineImagesPatchForTitle(entry.title) };
              nextFlags.inlineImages = true;
            }
            if (selectedTargets.seoLlms) {
              patch = { ...patch, ...buildSeoLlmsPatchForTitle(entry.title) };
              nextFlags.seoLlms = true;
            }
            updateStudioDoc({ ...patch, generatedFlags: nextFlags });
            setBatchProgress({
              running: false,
              completed: total,
              total,
              currentTitle: entry.title,
            });
            setBusyKey(null);
            notify(
              `${formatNumber(total)} مقاله انتخاب‌شده با موفقیت تولید شد و آماده ارسال به صف انتشار است.`,
              'success'
            );
          } else {
            setBatchProgress({
              running: true,
              completed: idx + 1,
              total,
              currentTitle: entry.title,
            });
          }
        }, (idx + 1) * stepMs);
        timersRef.current.push(doneTimer);
      });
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
        : effectiveAutoTopics.filter((t) => topicStatuses[t.id] === 'ready');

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
    if (autoRunning || busyKey || batchProgress.running) return;
    setAutoRunning(true);
    setAutoProgressIndex(0);
    const total = effectiveAutoTopics.length;
    const stepMs = Math.max(240, Math.min(480, Math.round(2400 / Math.max(total, 1))));

    setTopicStatuses((prev) => {
      const next = { ...prev };
      effectiveAutoTopics.forEach((t) => {
        next[t.id] = 'queued';
      });
      return next;
    });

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

    effectiveAutoTopics.forEach((topic, idx) => {
      const t = window.setTimeout(() => {
        setAutoProgressIndex(idx + 1);
        setAutoCurrentTitle(topic.title);
        setTopicStatuses((prev) => ({ ...prev, [topic.id]: 'ready' }));
        if (topic.folderId) {
          updateTopicItem(topic.folderId, topic.id, { status: 'published' }, true);
        }
      }, (idx + 1) * stepMs);
      timersRef.current.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      const today = formatJalaliKey(getTodayJalaliTehran());
      const slots = state.publishSettings.scheduleSlots;
      const defaultChannelId: PublishChannelId =
        state.publishSettings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress';
      const defaultPlatform =
        defaultChannelId === 'custom-api' ? 'سایت اختصاصی (API)' : 'وردپرس و ووکامرس';

      const existingTitles = new Set(state.queue.map((q) => q.title));
      const newItems = effectiveAutoTopics
        .filter((topic) => !existingTitles.has(topic.title))
        .map((topic, idx) => ({
          title: topic.title,
          channelId: defaultChannelId,
          platform: defaultPlatform,
          scheduledDateJalali: today,
          scheduledTime: slots[idx % Math.max(slots.length, 1)] || '14:00',
          status: 'ready' as const,
          attempts: 0,
          maxAttempts: 3,
          note: `تولید خودکار از پوشه «${topic.folderTitle}»`,
        }));

      if (newItems.length > 0) {
        enqueueBatchItems(newItems);
      } else {
        notify('همه مطالب در صف انتشار آماده هستند؛ انتقال به تنظیم انتشار...', 'success');
      }

      setAutoRunning(false);
      router.push('/publishing');
    }, (total + 1) * stepMs + 250);
    timersRef.current.push(finishTimer);
  };

  const handleCopyLlms = async () => {
    try {
      await navigator.clipboard.writeText(llmsTxtContent);
      notify('متن فایل llms.txt در حافظه کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار در مرورگر فراهم نشد.', 'info');
    }
  };

  const autoPercent =
    effectiveAutoTopics.length > 0
      ? Math.min(100, Math.round((autoProgressIndex / effectiveAutoTopics.length) * 100))
      : 0;

  const batchPercent =
    batchProgress.total > 0
      ? Math.min(100, Math.round((batchProgress.completed / batchProgress.total) * 100))
      : 0;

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
      title: 'سئو و llms.txt',
      btnLabel: 'تولید سئو',
      done: generatedFlags.seoLlms,
      icon: Settings2,
    },
  ];

  const allSelectedInTree =
    allTopicIds.length > 0 && allTopicIds.every((id) => selectedTopicSet.has(id));

  return (
    <AppShell
      title="تولید محتوا، تصاویر و llms.txt"
      stepText="گام ۵ از ۶"
      subtitle="مقاله‌های دلخواه را از درخت پیلار و کلاستر انتخاب کنید، تولید گروهی یا خودکار را اجرا کنید و خروجی را ویرایش کنید"
    >
      <WizardStepper currentStep={4} />

      {/* Top Bar: Active Topic + Word Count Range */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-geo-teal">
                {doc.promptsApproved ? 'پرامپت تأییدشده از گام درخت موضوعی' : 'موضوع فعال در ویرایشگر'}
              </span>
              {doc.lastSavedText && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[10.5px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{doc.lastSavedText}</span>
                </span>
              )}
            </div>
            <h2 className="font-bold text-[16px] text-text-primary mt-0.5 truncate">{doc.title}</h2>
          </div>
          <Link
            href="/clusters"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-[12px] font-bold text-text-primary whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به درخت موضوعی</span>
          </Link>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-bold text-text-primary">حجم هدف مقاله</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {WORD_RANGE_OPTIONS.map((opt) => {
              const active = wordRange === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateStudioDoc({ targetWordRange: opt.value })}
                  className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-soft border-primary text-primary'
                      : 'bg-canvas border-border text-text-primary hover:border-border-strong'
                  }`}
                >
                  <p className="text-[13px] font-bold tabular-nums">{opt.label}</p>
                  <p className="text-[11px] text-text-secondary mt-0.5">{opt.hint}</p>
                </button>
              );
            })}
          </div>
          {wordRange === 'custom' && (
            <label className="flex items-center gap-2 text-[12px] text-text-secondary pt-1">
              <span>تعداد کلمه دلخواه:</span>
              <input
                type="number"
                min={300}
                max={6000}
                step={100}
                value={doc.customWordCount || 1350}
                onChange={(e) =>
                  updateStudioDoc({
                    customWordCount: Math.max(
                      300,
                      Math.round(parseNumericInput(e.target.value))
                    ),
                  })
                }
                className="w-28 px-3 py-1.5 rounded-lg border border-border bg-canvas text-[13px] font-bold tabular-nums text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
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
            {state.folders.length === 0 ? (
              <div className="lg:col-span-2 rounded-xl border border-dashed border-border-strong bg-canvas p-5 text-center text-[12.5px] text-text-secondary">
                هنوز پیلاری در گام ۴ ثبت نشده است.
              </div>
            ) : (
              state.folders.map((folder) => {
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
            disabled={autoRunning || batchProgress.running}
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
            disabled={autoRunning || batchProgress.running}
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

            {batchProgress.running && (
              <div className="rounded-xl bg-primary-soft/50 border border-primary/35 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[12px] font-bold">
                  <span className="text-text-primary truncate">
                    در حال تولید: {batchProgress.currentTitle}
                  </span>
                  <span className="text-primary tabular-nums shrink-0 mr-2">
                    {formatNumber(batchProgress.completed)} از {formatNumber(batchProgress.total)} (
                    {toPersianDigits(batchPercent)}٪)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.max(10, batchPercent)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[12px] text-text-secondary">
                موتور فعال متن: <strong className="text-text-primary">{activeTextProvider}</strong> ·
                تصویر: <strong className="text-text-primary">{activeImageProvider}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {selectedTopicEntries.length > 0 && !batchProgress.running && (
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
                  disabled={Boolean(busyKey)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary text-[13px] font-bold cursor-pointer whitespace-nowrap"
                >
                  {busyKey === 'batch' ? (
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

        {/* Mode B: Auto-All Batch Generation with Live Progress & Auto Redirect */}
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
                  برای تمام موضوعات درخت موضوعی، متن کامل، تصویر شاخص و تنظیمات سئو تولید شده و پس
                  از افزودن خودکار به صف، مستقیم وارد گام تنظیم انتشار می‌شوید.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAutoAll}
                disabled={autoRunning}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-geo-teal hover:opacity-95 disabled:opacity-70 text-on-geo-teal text-[13px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                {autoRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Rocket className="w-4 h-4" />
                )}
                <span>
                  {autoRunning ? 'در حال تولید و ارسال به صف...' : 'شروع تولید خودکار همه'}
                </span>
              </button>
            </div>

            {autoRunning && (
              <div className="rounded-xl bg-surface border border-geo-teal/35 p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-[12px] font-bold">
                  <span className="text-text-primary truncate">
                    در حال تولید: {autoCurrentTitle || effectiveAutoTopics[0]?.title}
                  </span>
                  <span className="text-geo-teal tabular-nums shrink-0 mr-2">
                    {formatNumber(autoProgressIndex)} از {formatNumber(effectiveAutoTopics.length)}{' '}
                    ({toPersianDigits(autoPercent)}٪)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-geo-teal transition-all duration-300"
                    style={{ width: `${Math.max(8, autoPercent)}%` }}
                  />
                </div>
                <p className="text-[11px] text-text-secondary">
                  پس از تکمیل آخرین مقاله، همه موارد به صف انتشار افزوده شده و به گام ۶ منتقل
                  می‌شوید.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Focused 4-Tab Content Workspace */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-xl bg-canvas border border-border"
          role="tablist"
          aria-label="بخش‌های خروجی مقاله"
        >
          {(
            [
              { id: 'text', label: 'متن مقاله', icon: FileText },
              { id: 'images', label: 'تصاویر', icon: Images },
              { id: 'seo', label: 'تنظیمات سئو', icon: Settings2 },
              { id: 'llms', label: 'فایل llms.txt', icon: Bot },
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
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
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
              <span className="text-[12px] font-bold text-on-geo-teal-soft">
                پاسخ کوتاه برای هوش مصنوعی (GEO)
              </span>
              <textarea
                rows={3}
                value={doc.directAnswer}
                onChange={(e) => updateStudioDoc({ directAnswer: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-geo-teal/35 bg-geo-teal-soft/25 text-[13px] leading-relaxed text-text-primary focus:border-geo-teal focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-bold text-text-primary">متن اصلی مقاله</span>
              <textarea
                rows={12}
                value={doc.markdownBody}
                onChange={(e) => updateStudioDoc({ markdownBody: e.target.value })}
                className="px-3.5 py-3 rounded-xl border border-border bg-canvas text-[13px] leading-7 text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Tab 2: Cover & Inline Images */}
        {workspaceTab === 'images' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4">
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
                  className="w-full h-52 object-cover"
                />
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-text-secondary">
                  پرامپت تصویر شاخص
                </span>
                <input
                  type="text"
                  value={doc.imagePrompt}
                  onChange={(e) => updateStudioDoc({ imagePrompt: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4">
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

        {/* Tab 3: SEO & Visibility Checks */}
        {workspaceTab === 'seo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  عنوان نمایش در گوگل (Meta Title)
                </span>
                <input
                  type="text"
                  value={doc.metaTitle}
                  onChange={(e) => updateStudioDoc({ metaTitle: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  توضیحات متا (Meta Description)
                </span>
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
                  <span>داده ساختاریافته (Schema)</span>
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
                <label className="inline-flex items-center gap-2 cursor-pointer text-text-primary">
                  <input
                    type="checkbox"
                    checked={doc.hasLlmsTxt}
                    onChange={(e) => updateStudioDoc({ hasLlmsTxt: e.target.checked })}
                    className="accent-primary w-4 h-4"
                  />
                  <span>درج در llms.txt</span>
                </label>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="rounded-xl border border-border bg-canvas p-4 flex flex-col gap-3">
                <VisibilityRingGauge score={visibilityScore} />
                <div className="flex flex-col gap-2 pt-3 border-t border-border text-[12px]">
                  {geoChecks.map((check) => (
                    <div key={check.label} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          check.done ? 'text-primary' : 'text-border-strong'
                        }`}
                      />
                      <span
                        className={
                          check.done ? 'text-text-primary font-medium' : 'text-text-muted'
                        }
                      >
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4 flex flex-col gap-1">
                <span className="text-[11px] font-bold text-text-secondary">
                  پیش‌نمایش نتیجه گوگل
                </span>
                <span className="text-[11px] text-text-muted truncate" dir="ltr">
                  https://{activeProject.domain}/blog/{doc.slug || 'article'}
                </span>
                <span className="text-[14px] font-bold text-primary line-clamp-1">
                  {doc.metaTitle || doc.title}
                </span>
                <p className="text-[12px] text-text-secondary line-clamp-2 leading-relaxed">
                  {doc.metaDescription}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: llms.txt */}
        {workspaceTab === 'llms' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] text-text-secondary">
                این فایل به موتورهای هوش مصنوعی کمک می‌کند برند، خوشه‌های محتوایی و مقالات مرجع شما
                را دقیق‌تر بشناسند.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLlmsVersion((v) => v + 1);
                    notify('نسخه جدید فایل llms.txt ساخته شد.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] font-bold text-text-primary hover:border-primary cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>به‌روزرسانی</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLlms}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی llms.txt</span>
                </button>
              </div>
            </div>
            <pre
              dir="ltr"
              className="text-left text-[12px] leading-relaxed p-4 rounded-xl bg-canvas border border-border overflow-x-auto text-text-primary font-mono"
            >
              {llmsTxtContent}
            </pre>
          </div>
        )}
      </section>

      <WizardBottomBar
        prevHref="/clusters"
        prevLabel="گام قبلی (درخت موضوعی)"
        nextHref="/publishing"
        nextLabel="ادامه به تنظیم انتشار"
      />
    </AppShell>
  );
}
