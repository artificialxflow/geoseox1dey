'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderPlus,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Loader2,
  Maximize2,
  CheckCircle2,
  Clock3,
  SlidersHorizontal,
  Link2,
  Search,
  Send,
  CheckSquare,
  Square,
  MinusSquare,
  X,
  MoreVertical,
  ArrowUpRight,
  CornerDownLeft,
  Radio,
  Check,
  FolderTree,
  Globe2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ListChecks,
  ShieldAlert,
  GitMerge,
  Compass,
  BookOpen,
  ShoppingBag,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Modal } from '@/components/shared/Modal';
import { Drawer } from '@/components/shared/Drawer';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { ClusterTreeGraph } from '@/components/shared/ClusterTreeGraph';
import { WizardBottomBar } from '@/components/shared/WizardNav';
import { CollapsibleAdvanced, StepRoleBadge } from '@/components/shared/SimpleModeUI';
import { useApp } from '@/context/AppContext';
import type {
  CoverageLevel,
  PageGoal,
  ResearchSource,
  TopicFolder,
  TopicItem,
  TopicItemStatus,
  TopicItemType,
  TopicPromptPack,
  WebResearchInsights,
} from '@/types';
import { formatNumber, normalizePersianText, toPersianDigits } from '@/utils/format';
import { getCurrentTehranTimeText } from '@/utils/jalali';
import { buildGoalAwareArticlePrompt, getPageGoalMeta } from '@/utils/seoAudit';
import {
  checkTitleAgainstExisting,
  scanFoldersForDoorwayAlerts,
  suggestReangledTitle,
} from '@/utils/doorwayGuard';

type StatusFilter = 'all' | 'ready' | 'approved' | 'review';

function getItemStatusCategory(item?: TopicItem | null): Exclude<StatusFilter, 'all'> {
  if (!item) return 'review';
  if (item.status === 'published') return 'ready';
  if (item.promptPack?.approved) return 'approved';
  return 'review';
}

function getStatusBadge(item?: TopicItem | null): {
  label: string;
  className: string;
  category: Exclude<StatusFilter, 'all'>;
} {
  const category = getItemStatusCategory(item);
  if (category === 'ready') {
    return {
      category,
      label: 'آماده',
      className: 'bg-primary-tint text-on-primary-soft border-primary/30',
    };
  }
  if (category === 'approved') {
    return {
      category,
      label: 'تأییدشده',
      className: 'bg-primary-soft text-primary border-primary/30',
    };
  }
  return {
    category,
    label: 'نیاز به بازبینی',
    className: 'bg-warning-soft text-on-warning-soft border-warning/30',
  };
}

function makeDefaultPromptPack(
  title: string,
  folderTitle: string,
  brandName: string,
  source: ResearchSource
): TopicPromptPack {
  const sourceLabel = source === 'perplexity' ? 'Perplexity (از طریق GapGPT)' : 'جست‌وجوی گوگل';
  const cleanSlug =
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-') || `article-${Date.now().toString().slice(-4)}`;

  return {
    articlePrompt: `یک مقاله تخصصی و فارسی درباره «${title}» در پیلار «${folderTitle}» برای برند ${brandName} بنویس. بر اساس تحقیق ${sourceLabel}، با یک پاسخ کوتاه ۳ جمله‌ای شروع کن، تیترهای کاربردی، جدول مقایسه و سؤالات متداول واقعی کاربران را اضافه کن.`,
    featuredImagePrompt: `تصویر شاخص مدرن و تمیز برای مقاله «${title}» با رنگ‌بندی آرام برند ${brandName} و بدون متن شلوغ.`,
    inlineImagePrompts: [
      `اینفوگرافیک مقایسه معیارهای اصلی در موضوع «${title}»`,
      `چک‌لیست تصویری انتخاب نهایی درباره «${title}»`,
    ],
    metaTitle: `${title} | راهنمای تخصصی ${brandName}`,
    metaDescription: `بررسی کامل «${title}» همراه با جدول مقایسه، نکات کلیدی و پاسخ کوتاه در ${brandName}.`,
    slug: cleanSlug,
    directAnswer: `برای تصمیم‌گیری دقیق در موضوع «${title}»، ابتدا نیاز و بودجه خود را مشخص کنید و سپس گزینه‌ها را بر اساس معیارهای جدول مقایسه در ${brandName} بسنجید.`,
    schemaEnabled: true,
    approved: false,
    updatedAtText: 'آماده بازبینی',
  };
}

function generateSmartClusterSuggestions(folder: TopicFolder): string[] {
  const base = folder.title.replace(/^راهنمای\s+(جامع|تخصصی|کامل)\s+/u, '').trim() || folder.title;
  const existing = new Set(folder.items.map((it) => it.title.trim()));
  const candidates =
    folder.categoryTag === 'iot'
      ? [
          `معماری ارسال امن داده از پورت تجهیزات در ${base}`,
          `چک‌لیست تست و کالیبراسیون دوره‌ای در ${base}`,
          `مقایسه پروتکل‌های شبکه و API برای ${base}`,
          `خطاهای رایج اتصال سخت‌افزار و روش رفع سریع`,
        ]
      : [
          `مقایسه گزینه‌های پرفروش در ${base} بر اساس بودجه`,
          `اشتباهات رایج پیش از انتخاب در ${base}`,
          `چک‌لیست فنی و معیارهای کلیدی ${base}`,
          `پاسخ به پرتکرارترین سؤالات خریداران درباره ${base}`,
          `راهنمای نگهداری و افزایش طول عمر در ${base}`,
        ];
  return candidates.filter((c) => !existing.has(c)).slice(0, 4);
}

function generateStarterClustersForPromotion(clusterTitle: string): string[] {
  const clean = clusterTitle.trim();
  return [
    `راهنمای انتخاب و مقایسه گزینه‌های ${clean}`,
    `نکات کاربردی و اشتباهات رایج در ${clean}`,
    `سؤالات متداول کاربران درباره ${clean}`,
  ];
}

function buildWebResearchForFolder(
  folder: TopicFolder,
  source: ResearchSource,
  brandName: string
): WebResearchInsights {
  const cleanTitle = folder.title.trim();
  const isIot = folder.categoryTag === 'iot';
  return {
    source,
    analyzedAtText: getCurrentTehranTimeText(),
    competitorHeadings: isIot
      ? [
          `معماری استاندارد اتصال سخت‌افزار و پورت در ${cleanTitle}`,
          `مقایسه پروتکل‌های ارتباطی امن و خطایابی سریع`,
          `چک‌لیست راه‌اندازی، کالیبراسیون و گزارش‌گیری لحظه‌ای`,
        ]
      : [
          `معیارهای کلیدی انتخاب و مقایسه در ${cleanTitle} (بروزرسانی ۱۴۰۵)`,
          `جدول مقایسه مشخصات فنی، بودجه و ارزش خرید گزینه‌های پرفروش`,
          `اشتباهات رایج خریداران و راهنمای تصمیم‌گیری نهایی`,
        ],
    frequentQuestions: isIot
      ? [
          `آیا برای ${cleanTitle} نیاز به سخت‌افزار واسط یا مبدل شبکه است؟`,
          `در صورت قطع موقت اینترنت، داده‌های ثبت‌شده چگونه همگام می‌شوند؟`,
        ]
      : [
          `در موضوع «${cleanTitle}» بهترین تعادل میان قیمت و کیفیت کدام است؟`,
          `پیش از خرید از ${brandName} به چه نکات گارانتی و پشتیبانی باید توجه کرد؟`,
        ],
    keyTakeaways: [
      `شروع مقاله با پاسخ مستقیم ۳ جمله‌ای برای نقل‌قول در جست‌وجوهای هوش مصنوعی`,
      `درج جدول مقایسه شفاف همراه با اینفوگرافیک و چک‌لیست تصویری داخل متن`,
      `پوشش دقیق پرسش‌های پرتکرار کاربران در بخش FAQ با اسکیما استاندارد`,
    ],
  };
}

export default function ClustersPage() {
  const router = useRouter();
  const {
    state,
    addFolder,
    updateFolder,
    deleteFolder,
    addTopicItem,
    updateTopicItem,
    deleteTopicItem,
    addSuggestedFolders,
    promoteClusterToPillar,
    setSelectedTopicIds,
    toggleTopicSelection,
    toggleFolderTopicsSelection,
    bulkUpdateTopicStatus,
    applyWebResearchResults,
    mergeDoorwayTopics,
    reangleDoorwayTopic,
    loadTopicIntoStudio,
    notify,
  } = useApp();

  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];
  const defaultSource: ResearchSource =
    state.aiSettings.defaultSearchEngine === 'google_search' ? 'google' : 'perplexity';

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [iotFilterOnly, setIotFilterOnly] = useState(false);

  // Active selected Pillar (Column 1) & Active selected Item for Prompt Editor (Column 3 / Mobile Drawer)
  const [selectedFolderId, setSelectedFolderId] = useState<string>(state.folders[0]?.id ?? '');
  const [activeEditorTarget, setActiveEditorTarget] = useState<{
    folderId: string;
    itemId: string;
  } | null>(() => {
    const firstFolder = state.folders[0];
    const firstItem = firstFolder?.items[0];
    return firstFolder && firstItem ? { folderId: firstFolder.id, itemId: firstItem.id } : null;
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Prompt draft & quiet inline saved indicator
  const [promptDraft, setPromptDraft] = useState<TopicPromptPack | null>(null);
  const [newInlinePrompt, setNewInlinePrompt] = useState('');
  const [quietSavedText, setQuietSavedText] = useState<string>('');

  // Full-screen Map Overlay
  const [mapModalOpen, setMapModalOpen] = useState(false);

  // Web Research (Google / Perplexity) multi-stage processing & collapsible insight cards
  const [researchSourceChoice, setResearchSourceChoice] = useState<ResearchSource>(defaultSource);
  const [researchPhase, setResearchPhase] = useState<'idle' | 'searching' | 'prompting'>('idle');
  const [researchOpenMap, setResearchOpenMap] = useState<Record<string, boolean>>({});
  const researchTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      researchTimersRef.current.forEach((id) => window.clearTimeout(id));
      researchTimersRef.current = [];
    };
  }, []);

  // Smart Suggestions (per-pillar)
  const [suggestingTree, setSuggestingTree] = useState(false);
  const [clusterSuggestions, setClusterSuggestions] = useState<Record<string, string[]>>({});
  const [suggestingClustersFor, setSuggestingClustersFor] = useState<string | null>(null);

  // 3-dot Menu open cluster ID
  const [openMenuClusterId, setOpenMenuClusterId] = useState<string | null>(null);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);

  // Promote Cluster to Pillar Preview Modal
  const [promoteTarget, setPromoteTarget] = useState<{
    folderId: string;
    item: TopicItem;
  } | null>(null);
  const [promotePillarTitle, setPromotePillarTitle] = useState('');
  const [promoteStarters, setPromoteStarters] = useState<string[]>([]);
  const [newStarterDraft, setNewStarterDraft] = useState('');

  // Add Level-3 Subtopic Modal
  const [subtopicTarget, setSubtopicTarget] = useState<{
    folderId: string;
    item: TopicItem;
  } | null>(null);
  const [subtopicInput, setSubtopicInput] = useState('');

  // Folder (Pillar) Modal
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<TopicFolder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<TopicFolder | null>(null);
  const [folderForm, setFolderForm] = useState({
    title: '',
    parentCategory: 'لپ‌تاپ و تجهیزات دیجیتال',
    coverageLevel: 'medium' as CoverageLevel,
    summary: '',
    categoryTag: 'seo' as 'seo' | 'iot',
  });

  // Cluster Item Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [targetFolderId, setTargetFolderId] = useState('');
  const [editingItem, setEditingItem] = useState<{ folderId: string; item: TopicItem } | null>(
    null
  );
  const [deletingItem, setDeletingItem] = useState<{ folderId: string; item: TopicItem } | null>(
    null
  );
  const [itemForm, setItemForm] = useState({
    title: '',
    type: 'cluster' as TopicItemType,
    status: 'needs-content' as TopicItemStatus,
    pageGoal: 'blog_guide' as PageGoal,
    targetUrl: '',
  });

  const selectedSet = useMemo(() => new Set(state.selectedTopicIds), [state.selectedTopicIds]);

  // Doorway Guard: real-time duplicate & city/model doorway detection
  const doorwayAlerts = useMemo(
    () => scanFoldersForDoorwayAlerts(state.folders),
    [state.folders]
  );

  const doorwayByItemId = useMemo(() => {
    const map = new Map<string, (typeof doorwayAlerts)[number]>();
    doorwayAlerts.forEach((alert) => {
      if (!map.has(alert.sourceItemId)) {
        map.set(alert.sourceItemId, alert);
      }
    });
    return map;
  }, [doorwayAlerts]);

  const itemDoorwayWarning = useMemo(
    () =>
      itemModalOpen
        ? checkTitleAgainstExisting(itemForm.title, state.folders, editingItem?.item.id)
        : null,
    [itemModalOpen, itemForm.title, state.folders, editingItem?.item.id]
  );

  const folderDoorwayWarning = useMemo(
    () =>
      folderModalOpen && !editingFolder
        ? checkTitleAgainstExisting(folderForm.title, state.folders)
        : null,
    [folderModalOpen, editingFolder, folderForm.title, state.folders]
  );

  // Close 3-dot dropdown on click outside or Escape
  useEffect(() => {
    if (!openMenuClusterId) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(e.target as Node)) {
        setOpenMenuClusterId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuClusterId(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuClusterId]);

  // Close full-screen map modal on Escape
  useEffect(() => {
    if (!mapModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMapModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapModalOpen]);

  const allItemsFlat = useMemo(
    () =>
      state.folders.flatMap((folder) =>
        folder.items.map((item) => ({ folder, item, status: getItemStatusCategory(item) }))
      ),
    [state.folders]
  );

  const statusCounts = useMemo(() => {
    const counts = { all: allItemsFlat.length, ready: 0, approved: 0, review: 0 };
    allItemsFlat.forEach(({ status }) => {
      counts[status] += 1;
    });
    return counts;
  }, [allItemsFlat]);

  const hasIotFolders = useMemo(
    () => state.folders.some((f) => f.categoryTag === 'iot'),
    [state.folders]
  );

  const filteredFolders = useMemo(() => {
    const q = normalizePersianText(searchQuery);
    return state.folders
      .filter((f) => (!iotFilterOnly ? true : f.categoryTag === 'iot'))
      .map((folder) => {
        const pillarItem =
          folder.items.find((i) => i.type === 'pillar') ?? folder.items[0] ?? null;
        const clusterItems = folder.items.filter((i) => i.id !== pillarItem?.id);

        const folderMatchesQuery =
          !q ||
          normalizePersianText(folder.title).includes(q) ||
          (pillarItem ? normalizePersianText(pillarItem.title).includes(q) : false);

        const matchingClusters = clusterItems.filter((cl) => {
          const subMatch = (cl.subtopics ?? []).some((s) => normalizePersianText(s).includes(q));
          const matchesQ =
            !q || folderMatchesQuery || normalizePersianText(cl.title).includes(q) || subMatch;
          const matchesS = statusFilter === 'all' || getItemStatusCategory(cl) === statusFilter;
          return matchesQ && matchesS;
        });

        const pillarMatchesStatus =
          statusFilter === 'all' ||
          (pillarItem ? getItemStatusCategory(pillarItem) === statusFilter : false);

        const keepFolder =
          (folderMatchesQuery && pillarMatchesStatus) || matchingClusters.length > 0;

        if (!keepFolder) return null;

        return {
          folder,
          pillarItem,
          clusterItems: matchingClusters,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [state.folders, searchQuery, statusFilter, iotFilterOnly]);

  // Keep selectedFolderId valid
  const activeFolderEntry = useMemo(() => {
    if (filteredFolders.length === 0) return null;
    return (
      filteredFolders.find((e) => e.folder.id === selectedFolderId) ?? filteredFolders[0]
    );
  }, [filteredFolders, selectedFolderId]);

  const activeEditorInfo = useMemo(() => {
    if (!activeEditorTarget) return null;
    const folder = state.folders.find((f) => f.id === activeEditorTarget.folderId);
    const item = folder?.items.find((i) => i.id === activeEditorTarget.itemId);
    if (!folder || !item) return null;
    return { folder, item };
  }, [activeEditorTarget, state.folders]);

  // Keep promptDraft synced when activeEditorInfo changes
  useEffect(() => {
    if (!activeEditorInfo) {
      setPromptDraft(null);
      return;
    }
    setPromptDraft(
      activeEditorInfo.item.promptPack ??
        makeDefaultPromptPack(
          activeEditorInfo.item.title,
          activeEditorInfo.folder.title,
          brandBook.siteName || activeProject.name,
          activeEditorInfo.item.researchSource ?? defaultSource
        )
    );
    setNewInlinePrompt('');
    setQuietSavedText('');
  }, [
    activeEditorInfo?.folder.id,
    activeEditorInfo?.item.id,
    activeEditorInfo?.item.promptPack?.updatedAtText,
    brandBook.siteName,
    activeProject.name,
    defaultSource,
  ]);

  const visibleSelectableIds = useMemo(() => {
    const ids: string[] = [];
    filteredFolders.forEach(({ pillarItem, clusterItems }) => {
      if (pillarItem) ids.push(pillarItem.id);
      clusterItems.forEach((c) => ids.push(c.id));
    });
    return ids;
  }, [filteredFolders]);

  const selectedCount = state.selectedTopicIds.length;

  const selectItemForEditor = (
    folder: TopicFolder,
    item: TopicItem,
    openMobileDrawer = false
  ) => {
    setSelectedFolderId(folder.id);
    setActiveEditorTarget({ folderId: folder.id, itemId: item.id });
    if (openMobileDrawer) {
      setMobileDrawerOpen(true);
    }
  };

  const handleSavePrompt = (approve: boolean) => {
    if (!activeEditorInfo || !promptDraft) return;
    const nextPack: TopicPromptPack = {
      ...promptDraft,
      approved: approve ? true : promptDraft.approved,
      updatedAtText: approve ? 'تأییدشده' : 'ذخیره شد',
    };
    // Silent save to avoid notification noise; quiet inline status confirms save
    updateTopicItem(
      activeEditorInfo.folder.id,
      activeEditorInfo.item.id,
      { promptPack: nextPack },
      true
    );
    setPromptDraft(nextPack);
    setQuietSavedText(approve ? 'تأیید و ذخیره شد' : 'ذخیره شد');
    if (approve) {
      notify(`پرامپت و تنظیمات سئو «${activeEditorInfo.item.title}» تأیید شد.`, 'success');
    }
  };

  const handleSuggestTree = () => {
    setSuggestingTree(true);
    window.setTimeout(() => {
      const selectedKw = state.keywords.filter((k) => k.selected)[0]?.keyword || 'لپ‌تاپ مهندسی';
      const newId = `fld-ai-${Date.now().toString().slice(-4)}`;
      const newFolder: TopicFolder = {
        id: newId,
        title: `راهنمای تخصصی ${selectedKw}`,
        parentCategory: activeProject.name,
        coverageLabel: 'پیشنهاد هوش مصنوعی',
        coverageLevel: 'medium',
        keywordsCount: 5,
        pagesCount: 3,
        summary: `ساختار پیشنهادی بر اساس تحقیق ${defaultSource === 'perplexity' ? 'Perplexity (از طریق GapGPT)' : 'گوگل'} برای پوشش کامل موضوع.`,
        researchSource: defaultSource,
        categoryTag: 'seo',
        items: [
          {
            id: `top-p-${Date.now()}`,
            type: 'pillar',
            title: `راهنمای جامع ${selectedKw} در سال ۱۴۰۵`,
            status: 'needs-content',
            researchSource: defaultSource,
            promptPack: makeDefaultPromptPack(
              `راهنمای جامع ${selectedKw} در سال ۱۴۰۵`,
              `راهنمای تخصصی ${selectedKw}`,
              brandBook.siteName || activeProject.name,
              defaultSource
            ),
          },
          {
            id: `top-c1-${Date.now()}`,
            type: 'cluster',
            title: `مقایسه بهترین مدل‌های ${selectedKw} بر اساس بودجه`,
            status: 'needs-content',
            researchSource: defaultSource,
          },
          {
            id: `top-c2-${Date.now()}`,
            type: 'cluster',
            title: `سؤالات متداول پیش از خرید ${selectedKw}`,
            status: 'draft',
            researchSource: defaultSource,
          },
        ],
      };
      addSuggestedFolders([newFolder]);
      setSelectedFolderId(newId);
      setActiveEditorTarget({ folderId: newId, itemId: newFolder.items[0].id });
      setSuggestingTree(false);
    }, 280);
  };

  // Optional 3-topic IoT hardware template (zero brand names, zero customer SMS)
  const handleAddIotTemplatePillar = () => {
    const newId = `fld-iot-${Date.now().toString().slice(-4)}`;
    const pillarTitle = 'اتصال تجهیزات و اینترنت اشیا (IoT) به نرم‌افزار';
    const iotFolder: TopicFolder = {
      id: newId,
      title: pillarTitle,
      parentCategory: 'سخت‌افزار و اینترنت اشیا (IoT)',
      coverageLabel: 'قالب آماده IoT',
      coverageLevel: 'medium',
      keywordsCount: 4,
      pagesCount: 4,
      summary:
        'قالب آماده ۳ موضوعی برای تولید محتوای تخصصی در حوزه اتصال تجهیزات فروشگاهی و صنعتی به نرم‌افزار، حسابداری و وب.',
      researchSource: defaultSource,
      categoryTag: 'iot',
      items: [
        {
          id: `iot-p-${Date.now()}`,
          type: 'pillar',
          title: 'راهنمای جامع اتصال تجهیزات و اینترنت اشیا (IoT) به نرم‌افزار',
          status: 'needs-content',
          researchSource: defaultSource,
          promptPack: makeDefaultPromptPack(
            'راهنمای جامع اتصال تجهیزات و اینترنت اشیا (IoT) به نرم‌افزار',
            pillarTitle,
            brandBook.siteName || activeProject.name,
            defaultSource
          ),
        },
        {
          id: `iot-c1-${Date.now()}`,
          type: 'cluster',
          title: 'راهنمای راه‌اندازی اتصال پورت ترازو و باسکول به نرم‌افزار حسابداری',
          status: 'needs-content',
          researchSource: defaultSource,
          subtopics: ['تنظیم پورت سریال و نرخ انتقال داده', 'تست ارسال مستقیم وزن به سیستم'],
        },
        {
          id: `iot-c2-${Date.now()}`,
          type: 'cluster',
          title: 'یکپارچه‌سازی داده‌های سخت‌افزار با وب‌سایت، اپلیکیشن و ERP',
          status: 'needs-content',
          researchSource: defaultSource,
          subtopics: ['ثبت خودکار تراکنش و موجودی در وب', 'اتصال از طریق API و پروتکل MQTT'],
        },
        {
          id: `iot-c3-${Date.now()}`,
          type: 'cluster',
          title: 'عیب‌یابی اتصال تجهیزات، مانیتورینگ دستگاه‌ها و گزارش‌گیری لحظه‌ای',
          status: 'draft',
          researchSource: defaultSource,
          subtopics: ['رفع قطعی ارتباط شبکه و پورت', 'پایش لحظه‌ای وضعیت دستگاه‌ها'],
        },
      ],
    };
    addSuggestedFolders([iotFolder]);
    setSelectedFolderId(newId);
    setActiveEditorTarget({ folderId: newId, itemId: iotFolder.items[0].id });
  };

  const handleSuggestClustersForPillar = (folder: TopicFolder) => {
    setSuggestingClustersFor(folder.id);
    window.setTimeout(() => {
      const suggestions = generateSmartClusterSuggestions(folder);
      setClusterSuggestions((prev) => ({ ...prev, [folder.id]: suggestions }));
      setSuggestingClustersFor(null);
      if (suggestions.length === 0) {
        notify('تمام پیشنهادهای هوشمند این پیلار پیش‌تر اضافه شده‌اند.', 'info');
      }
    }, 240);
  };

  const handleAcceptClusterSuggestion = (folderId: string, title: string) => {
    addTopicItem(folderId, {
      title,
      type: 'cluster',
      status: 'needs-content',
      researchSource: defaultSource,
    });
    setClusterSuggestions((prev) => ({
      ...prev,
      [folderId]: (prev[folderId] ?? []).filter((s) => s !== title),
    }));
  };

  const handleDismissClusterSuggestion = (folderId: string, title: string) => {
    setClusterSuggestions((prev) => ({
      ...prev,
      [folderId]: (prev[folderId] ?? []).filter((s) => s !== title),
    }));
  };

  // Promote Cluster to Pillar (with 2-3 editable suggested starter clusters)
  const openPromoteModal = (folderId: string, item: TopicItem) => {
    setOpenMenuClusterId(null);
    setPromoteTarget({ folderId, item });
    setPromotePillarTitle(item.title);
    setPromoteStarters(generateStarterClustersForPromotion(item.title));
    setNewStarterDraft('');
  };

  const handleConfirmPromote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteTarget || !promotePillarTitle.trim()) return;
    const cleanedStarters = promoteStarters.map((s) => s.trim()).filter(Boolean);
    const newFolderId = promoteClusterToPillar(
      promoteTarget.folderId,
      promoteTarget.item.id,
      promotePillarTitle.trim(),
      cleanedStarters
    );
    if (newFolderId) {
      setSelectedFolderId(newFolderId);
    }
    setPromoteTarget(null);
  };

  // Level-3 Subtopic (strictly max depth = 3: Pillar -> Cluster -> Subtopic)
  const openSubtopicModal = (folderId: string, item: TopicItem) => {
    setOpenMenuClusterId(null);
    setSubtopicTarget({ folderId, item });
    setSubtopicInput('');
  };

  const handleAddSubtopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtopicTarget || !subtopicInput.trim()) return;
    const existing = subtopicTarget.item.subtopics ?? [];
    updateTopicItem(
      subtopicTarget.folderId,
      subtopicTarget.item.id,
      { subtopics: [...existing, subtopicInput.trim()] },
      true
    );
    notify('زیرموضوع (سطح ۳) اضافه شد.', 'success');
    setSubtopicTarget(null);
    setSubtopicInput('');
  };

  const handleRemoveSubtopic = (folderId: string, item: TopicItem, idx: number) => {
    const next = (item.subtopics ?? []).filter((_, i) => i !== idx);
    updateTopicItem(folderId, item.id, { subtopics: next }, true);
  };

  const openAddFolder = () => {
    setEditingFolder(null);
    setFolderForm({
      title: '',
      parentCategory: activeProject.name,
      coverageLevel: 'medium',
      summary: '',
      categoryTag: 'seo',
    });
    setFolderModalOpen(true);
  };

  const openEditFolder = (f: TopicFolder) => {
    setEditingFolder(f);
    setFolderForm({
      title: f.title,
      parentCategory: f.parentCategory,
      coverageLevel: f.coverageLevel,
      summary: f.summary,
      categoryTag: f.categoryTag ?? 'seo',
    });
    setFolderModalOpen(true);
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderForm.title.trim()) return;
    if (editingFolder) {
      updateFolder(editingFolder.id, {
        title: folderForm.title.trim(),
        parentCategory: folderForm.parentCategory.trim() || activeProject.name,
        coverageLevel: folderForm.coverageLevel,
        summary: folderForm.summary.trim(),
        categoryTag: folderForm.categoryTag,
      });
    } else {
      addFolder({
        title: folderForm.title.trim(),
        parentCategory: folderForm.parentCategory.trim() || activeProject.name,
        coverageLevel: folderForm.coverageLevel,
        coverageLabel: folderForm.categoryTag === 'iot' ? 'موضوع IoT' : 'پیلار جدید',
        keywordsCount: 4,
        pagesCount: 1,
        summary: folderForm.summary.trim() || 'پیلار موضوعی و کلاسترهای مرتبط',
        researchSource: defaultSource,
        categoryTag: folderForm.categoryTag,
      });
    }
    setFolderModalOpen(false);
  };

  const openAddCluster = (folderId: string) => {
    setTargetFolderId(folderId);
    setEditingItem(null);
    setItemForm({
      title: '',
      type: 'cluster',
      status: 'needs-content',
      pageGoal: 'blog_guide',
      targetUrl: '',
    });
    setItemModalOpen(true);
  };

  const openEditItem = (folderId: string, item: TopicItem) => {
    setOpenMenuClusterId(null);
    setTargetFolderId(folderId);
    setEditingItem({ folderId, item });
    setItemForm({
      title: item.title,
      type: item.type,
      status: item.status,
      pageGoal: item.pageGoal ?? 'blog_guide',
      targetUrl: item.targetUrl || '',
    });
    setItemModalOpen(true);
  };

  const handleMergeCandidateIntoExisting = (
    candidateTitle: string,
    matchedFolderId: string,
    matchedItemId: string,
    closeModal?: () => void
  ) => {
    const matchedFolder = state.folders.find((f) => f.id === matchedFolderId);
    const matchedItem = matchedFolder?.items.find((i) => i.id === matchedItemId);
    if (!matchedItem) return;
    const nextSubs = Array.from(new Set([...(matchedItem.subtopics ?? []), candidateTitle.trim()]));
    updateTopicItem(matchedFolderId, matchedItemId, { subtopics: nextSubs }, true);
    notify(
      `موضوع «${candidateTitle.trim()}» به‌عنوان زیرموضوع در صفحهٔ موجود «${matchedItem.title}» ادغام شد.`,
      'success'
    );
    if (closeModal) closeModal();
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.title.trim() || !targetFolderId) return;
    const targetFolder = state.folders.find((f) => f.id === targetFolderId);
    const generatedArticlePrompt = buildGoalAwareArticlePrompt({
      title: itemForm.title.trim(),
      pageGoal: itemForm.pageGoal,
      brandBook,
      folderTitle: targetFolder?.title,
    });
    const basePack = editingItem?.item.promptPack
      ? { ...editingItem.item.promptPack, articlePrompt: generatedArticlePrompt }
      : {
          ...makeDefaultPromptPack(
            itemForm.title.trim(),
            targetFolder?.title || activeProject.name,
            brandBook.siteName || activeProject.name,
            defaultSource
          ),
          articlePrompt: generatedArticlePrompt,
        };
    const payload = {
      title: itemForm.title.trim(),
      type: itemForm.type,
      status: itemForm.status,
      pageGoal: itemForm.pageGoal,
      targetUrl: itemForm.targetUrl.trim() || undefined,
      researchSource: defaultSource,
      promptPack: basePack,
    };
    if (editingItem) {
      updateTopicItem(editingItem.folderId, editingItem.item.id, payload);
    } else {
      addTopicItem(targetFolderId, payload);
    }
    setItemModalOpen(false);
  };

  const handleTransferToStudio = (idsToTransfer?: string[]) => {
    const targetIds =
      idsToTransfer && idsToTransfer.length > 0 ? idsToTransfer : state.selectedTopicIds;

    let leadEntry = allItemsFlat.find((entry) => targetIds.includes(entry.item.id));
    if (!leadEntry) {
      leadEntry =
        allItemsFlat.find((entry) => entry.item.promptPack?.approved) ?? allItemsFlat[0];
    }

    if (leadEntry) {
      loadTopicIntoStudio(
        leadEntry.item.title,
        `${leadEntry.folder.parentCategory} > ${leadEntry.folder.title}`,
        leadEntry.item.promptPack ??
          makeDefaultPromptPack(
            leadEntry.item.title,
            leadEntry.folder.title,
            brandBook.siteName || activeProject.name,
            leadEntry.item.researchSource ?? defaultSource
          ),
        leadEntry.item.researchSource ?? defaultSource,
        {
          topicId: leadEntry.item.id,
          isPillar: leadEntry.item.type === 'pillar',
          isReadyOrApproved:
            leadEntry.item.status === 'published' || Boolean(leadEntry.item.promptPack?.approved),
          pageGoal: leadEntry.item.pageGoal ?? 'blog_guide',
        }
      );
    }

    if (targetIds.length > 0) {
      setSelectedTopicIds(targetIds);
      notify(`${formatNumber(targetIds.length)} موضوع انتخاب‌شده به استودیو منتقل شد.`, 'success');
    }

    router.push('/studio');
  };

  const renderPromptEditorBody = () => {
    if (!activeEditorInfo || !promptDraft) {
      return (
        <div className="p-6 text-center text-[12.5px] text-text-secondary">
          یک پیلار یا کلاستر را از ستون میانی انتخاب کنید تا پرامپت متن، تصویر و سئو آن نمایش داده
          شود.
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-geo-teal">
              {activeEditorInfo.item.type === 'pillar' ? 'سطح ۱: پیلار' : 'سطح ۲: کلاستر'} ·{' '}
              {activeEditorInfo.folder.title}
            </span>
            <h3 className="font-bold text-[14px] text-text-primary leading-snug break-words mt-0.5">
              {activeEditorInfo.item.title}
            </h3>
          </div>
          {quietSavedText && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[11px] font-bold shrink-0">
              <Check className="w-3 h-3" />
              {quietSavedText}
            </span>
          )}
        </div>

        {/* Page Goal Switcher: Blog Guide vs Service / Sales */}
        <div className="rounded-xl bg-canvas border border-border p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-bold text-text-primary">هدف صفحه</span>
            <span className="text-[10.5px] text-text-secondary">
              تغییر خودکار ساختار و پرامپت
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="هدف صفحه">
            {(
              [
                { id: 'blog_guide', label: 'مقاله وبلاگی / راهنمای خرید', icon: BookOpen },
                { id: 'service_sales', label: 'صفحه خدمات / فروش', icon: ShoppingBag },
              ] as const
            ).map((opt) => {
              const currentGoal: PageGoal = activeEditorInfo.item.pageGoal ?? 'blog_guide';
              const active = currentGoal === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    const nextArticlePrompt = buildGoalAwareArticlePrompt({
                      title: activeEditorInfo.item.title,
                      pageGoal: opt.id,
                      brandBook,
                      folderTitle: activeEditorInfo.folder.title,
                      takeaways: activeEditorInfo.folder.webResearch?.keyTakeaways,
                    });
                    const nextPack: TopicPromptPack = {
                      ...promptDraft,
                      articlePrompt: nextArticlePrompt,
                      updatedAtText: `هدف: ${getPageGoalMeta(opt.id).shortLabel}`,
                    };
                    setPromptDraft(nextPack);
                    updateTopicItem(
                      activeEditorInfo.folder.id,
                      activeEditorInfo.item.id,
                      { pageGoal: opt.id, promptPack: nextPack },
                      true
                    );
                    setQuietSavedText(`هدف: ${getPageGoalMeta(opt.id).shortLabel}`);
                  }}
                  className={`px-2.5 py-2 rounded-lg border text-right flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-soft border-primary text-primary'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[10.5px] text-text-secondary leading-relaxed">
            {getPageGoalMeta(activeEditorInfo.item.pageGoal ?? 'blog_guide').description}
          </p>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-text-primary">پرامپت متن مقاله</span>
          <textarea
            rows={4}
            value={promptDraft.articlePrompt}
            onChange={(e) => {
              setPromptDraft({ ...promptDraft, articlePrompt: e.target.value });
              setQuietSavedText('');
            }}
            className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-text-primary">پرامپت تصویر شاخص</span>
          <textarea
            rows={2}
            value={promptDraft.featuredImagePrompt}
            onChange={(e) => {
              setPromptDraft({ ...promptDraft, featuredImagePrompt: e.target.value });
              setQuietSavedText('');
            }}
            className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-bold text-text-primary">
            پرامپت تصاویر داخل متن ({formatNumber(promptDraft.inlineImagePrompts.length)})
          </span>
          {promptDraft.inlineImagePrompts.map((p, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="text"
                value={p}
                onChange={(e) => {
                  const next = [...promptDraft.inlineImagePrompts];
                  next[idx] = e.target.value;
                  setPromptDraft({ ...promptDraft, inlineImagePrompts: next });
                  setQuietSavedText('');
                }}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[11.5px] text-text-primary focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                aria-label="حذف پرامپت تصویر داخلی"
                onClick={() =>
                  setPromptDraft({
                    ...promptDraft,
                    inlineImagePrompts: promptDraft.inlineImagePrompts.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 rounded-lg border border-border text-error hover:bg-error-soft cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newInlinePrompt}
              onChange={(e) => setNewInlinePrompt(e.target.value)}
              placeholder="افزودن پرامپت تصویر داخلی..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[11.5px] text-text-primary focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!newInlinePrompt.trim()) return;
                setPromptDraft({
                  ...promptDraft,
                  inlineImagePrompts: [...promptDraft.inlineImagePrompts, newInlinePrompt.trim()],
                });
                setNewInlinePrompt('');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-primary-soft text-primary text-[11.5px] font-bold cursor-pointer shrink-0"
            >
              افزودن
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-border">
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] font-bold text-text-primary">عنوان سئو (Meta Title)</span>
            <input
              type="text"
              value={promptDraft.metaTitle}
              onChange={(e) => setPromptDraft({ ...promptDraft, metaTitle: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] font-bold text-text-primary">
              توضیحات متا (Meta Description)
            </span>
            <textarea
              rows={2}
              value={promptDraft.metaDescription}
              onChange={(e) => setPromptDraft({ ...promptDraft, metaDescription: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-border bg-canvas text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] font-bold text-text-primary">نامک (Slug)</span>
              <input
                type="text"
                dir="ltr"
                value={promptDraft.slug}
                onChange={(e) => setPromptDraft({ ...promptDraft, slug: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[11.5px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2 self-end pb-1.5 text-[11.5px] font-bold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={promptDraft.schemaEnabled}
                onChange={(e) =>
                  setPromptDraft({ ...promptDraft, schemaEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-primary"
              />
              <span>اسکیما FAQ/Article</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => handleSavePrompt(true)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>تأیید پرامپت</span>
          </button>
          <button
            type="button"
            onClick={() => handleSavePrompt(false)}
            className="px-3 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[12px] font-medium text-text-primary cursor-pointer whitespace-nowrap"
          >
            ذخیره
          </button>
          <button
            type="button"
            onClick={() => handleTransferToStudio([activeEditorInfo.item.id])}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[12px] font-bold cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>ارسال این موضوع به استودیو</span>
          </button>
        </div>
      </div>
    );
  };

  const handleRunWebResearch = (autoApproveAll = false) => {
    if (researchPhase !== 'idle' || state.folders.length === 0) return;

    researchTimersRef.current.forEach((id) => window.clearTimeout(id));
    researchTimersRef.current = [];

    const sourceUsed = researchSourceChoice;
    const sourceLabel = sourceUsed === 'perplexity' ? 'Perplexity' : 'گوگل';
    const brandName = brandBook.siteName || activeProject.name;
    const activeSelection = new Set(state.selectedTopicIds);
    const hasSpecificSelection = activeSelection.size > 0;

    setResearchPhase('searching');

    const t1 = window.setTimeout(() => {
      setResearchPhase('prompting');
    }, 850);
    researchTimersRef.current.push(t1);

    const t2 = window.setTimeout(() => {
      let processedTopicsCount = 0;
      const updatedFolders: TopicFolder[] = state.folders.map((folder) => {
        const folderHasTarget =
          !hasSpecificSelection || folder.items.some((it) => activeSelection.has(it.id));
        if (!folderHasTarget && autoApproveAll) {
          return folder;
        }
        const insights = buildWebResearchForFolder(folder, sourceUsed, brandName);
        const headingSample = insights.competitorHeadings.join('، ');
        const questionSample = insights.frequentQuestions.join(' | ');

        const updatedItems: TopicItem[] = folder.items.map((item) => {
          const shouldUpdate = !hasSpecificSelection || activeSelection.has(item.id) || !autoApproveAll;
          if (!shouldUpdate) return item;
          processedTopicsCount += 1;
          const basePack =
            item.promptPack ??
            makeDefaultPromptPack(item.title, folder.title, brandName, sourceUsed);

          return {
            ...item,
            researchSource: sourceUsed,
            promptPack: {
              ...basePack,
              approved: autoApproveAll ? true : basePack.approved,
              articlePrompt: `مقاله تخصصی و فارسی درباره «${item.title}» در پیلار «${folder.title}» برای ${brandName} بنویس. بر اساس تحلیل وب (${sourceLabel})، سرفصل‌های رقبا شامل (${headingSample}) را پوشش بده و به پرسش‌های پرتکرار کاربران (${questionSample}) پاسخ شفاف بده. با یک پاسخ مستقیم ۳ جمله‌ای شروع کن و جدول مقایسه کاربردی اضافه کن.`,
              featuredImagePrompt: `تصویر شاخص روشن، مدرن و حرفه‌ای برای «${item.title}» با الهام از ساختار رقبا در حوزه «${folder.title}» و هویت بصری ${brandName} (بدون متن شلوغ).`,
              inlineImagePrompts: [
                `اینفوگرافیک مقایسه معیارهای اصلی در «${item.title}» بر پایه تیتر «${insights.competitorHeadings[0]}»`,
                `کارت تصویری پاسخ سریع به پرسش: «${insights.frequentQuestions[0]}»`,
              ],
              updatedAtText: autoApproveAll
                ? `تأیید خودکار از ${sourceLabel} (${insights.analyzedAtText})`
                : `بروزشده از ${sourceLabel} (${insights.analyzedAtText})`,
            },
          };
        });

        return {
          ...folder,
          researchSource: sourceUsed,
          webResearch: insights,
          items: updatedItems,
        };
      });

      applyWebResearchResults(
        updatedFolders,
        `تحلیل خودکار نتایج وب با ${sourceLabel} برای ${formatNumber(processedTopicsCount)} موضوع و آماده‌سازی پرامپت‌ها.`
      );

      if (activeFolderEntry?.folder.id) {
        setResearchOpenMap((prev) => ({
          ...prev,
          [activeFolderEntry.folder.id]: true,
        }));
      }

      setResearchPhase('idle');
      notify(
        autoApproveAll
          ? `تحلیل وب (${sourceLabel}) برای ${formatNumber(processedTopicsCount)} موضوع انجام و پرامپت‌ها به‌صورت خودکار تأیید شدند.`
          : `پژوهش وب (${sourceLabel}) تکمیل شد و پرامپت‌های مقاله، کاور و تصاویر میانی به‌روزرسانی شدند.`,
        'success'
      );
    }, 1850);
    researchTimersRef.current.push(t2);
  };

  const researchButtonText =
    researchPhase === 'searching'
      ? 'در حال جست‌وجو در وب و تحلیل رقبا...'
      : researchPhase === 'prompting'
        ? 'در حال ساخت و تأیید خودکار پرامپت‌ها...'
        : 'جست‌وجو و تحلیل نتایج وب (Perplexity / گوگل)';

  const batchTargetCount = selectedCount > 0 ? selectedCount : allItemsFlat.length;

  return (
    <AppShell
      title="درخت موضوعی و پرامپت‌ها"
      mobileTitle="درخت موضوعی"
      stepText="گام ۳ از ۶"
      subtitle="پژوهش وب و ساخت پرامپت برای کل فهرست به‌صورت خودکار انجام می‌شود؛ نمای حرفه‌ای همیشه در دسترس است."
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StepRoleBadge
          role="auto"
          extraText="گام ۳ از ۶ · تحقیق وب و پرامپت‌سازی خودکار کل فهرست"
        />
      </div>

      {/* SIMPLE MODE (Auto-Pilot Default): One-Click Batch Web Research & Prompt Builder */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1">
            <h2 className="font-bold text-[16px] sm:text-[17px] text-text-primary">
              آماده‌سازی خودکار موضوعات برای تولید محتوا
            </h2>
            <p className="text-[13px] text-text-secondary leading-relaxed">
              نیازی نیست روی هر پیلار و کلاستر جداگانه کلیک کنید. با یک کلیک، سیستم نتایج وب را برای{' '}
              <strong className="text-text-primary tabular-nums">
                {selectedCount > 0
                  ? `${formatNumber(selectedCount)} موضوع انتخاب‌شده`
                  : `همهٔ ${formatNumber(allItemsFlat.length)} موضوع پروژه`}
              </strong>{' '}
              تحلیل و پرامپت متن، تصویر و سئو را خودکار آماده و تأیید می‌کند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={researchPhase !== 'idle' || state.folders.length === 0}
              onClick={() => handleRunWebResearch(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-wait"
            >
              {researchPhase !== 'idle' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <span>
                {researchPhase === 'searching'
                  ? 'مرحله ۱ از ۲: تحلیل وب و رقبا...'
                  : researchPhase === 'prompting'
                    ? 'مرحله ۲ از ۲: ساخت خودکار پرامپت‌ها...'
                    : `تحلیل وب و ساخت خودکار پرامپت (${formatNumber(batchTargetCount)} موضوع)`}
              </span>
            </button>

            <button
              type="button"
              disabled={suggestingTree}
              onClick={handleSuggestTree}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12.5px] font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {suggestingTree ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderPlus className="w-3.5 h-3.5 text-primary" />
              )}
              <span>پیشنهاد پیلار جدید</span>
            </button>
          </div>
        </div>

        {/* Live Background Progress Bar */}
        {researchPhase !== 'idle' && (
          <div className="rounded-xl bg-primary-soft/55 border border-primary/25 p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[12px] font-bold text-primary">
              <span>
                {researchPhase === 'searching'
                  ? 'در حال بررسی نتایج برتر وب و سؤالات واقعی کاربران...'
                  : 'در حال ساخت و تأیید خودکار پرامپت متن، تصویر شاخص و سئو...'}
              </span>
              <span className="tabular-nums">{researchPhase === 'searching' ? '۴۵٪' : '۸۸٪'}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: researchPhase === 'searching' ? '45%' : '88%' }}
              />
            </div>
          </div>
        )}

        {/* Calm 3-Metric Status Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
          <div className="rounded-xl bg-canvas border border-border p-3">
            <span className="text-[11px] text-text-secondary">پیلارهای اصلی</span>
            <p className="font-bold text-[17px] text-text-primary tabular-nums mt-0.5">
              {formatNumber(state.folders.length)}
            </p>
          </div>
          <div className="rounded-xl bg-canvas border border-border p-3">
            <span className="text-[11px] text-text-secondary">آماده و تأییدشده</span>
            <p className="font-bold text-[17px] text-primary tabular-nums mt-0.5">
              {formatNumber(statusCounts.approved + statusCounts.ready)} از{' '}
              {formatNumber(statusCounts.all)}
            </p>
          </div>
          <div className="rounded-xl bg-canvas border border-border p-3">
            <span className="text-[11px] text-text-secondary">انتخاب‌شده برای استودیو</span>
            <p className="font-bold text-[17px] text-geo-teal tabular-nums mt-0.5">
              {formatNumber(selectedCount)}
            </p>
          </div>
        </div>

        {/* Simple Beginner Topic Checklist (Pick Topics Without Touching Matrix) */}
        {allItemsFlat.length > 0 && (
          <div className="pt-2 border-t border-border flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="font-bold text-text-primary">
                فهرست ساده موضوعات (تیک بزنید تا به استودیو ارسال شوند)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const allIds = allItemsFlat.map((x) => x.item.id);
                    const allSelected =
                      allIds.length > 0 && allIds.every((id) => selectedSet.has(id));
                    setSelectedTopicIds(allSelected ? [] : allIds);
                  }}
                  className="text-[11.5px] font-bold text-primary hover:underline cursor-pointer"
                >
                  {allItemsFlat.every((x) => selectedSet.has(x.item.id))
                    ? 'لغو انتخاب همه'
                    : 'انتخاب همه موضوعات'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pl-1">
              {allItemsFlat.map(({ folder, item }) => {
                const checked = selectedSet.has(item.id);
                const badge = getStatusBadge(item);
                return (
                  <label
                    key={item.id}
                    className={`rounded-xl border px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-primary-soft/40 border-primary/50'
                        : 'bg-canvas border-border hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTopicSelection(item.id)}
                        className="mt-1 w-4 h-4 accent-primary shrink-0 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-text-primary leading-snug break-words">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-text-secondary truncate mt-0.5">
                          {folder.title} · {getPageGoalMeta(item.pageGoal ?? 'blog_guide').shortLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Inline Doorway Guard Summary Banner (Always Visible When Suspicious Duplicates Exist) */}
      {doorwayAlerts.length > 0 && (
        <section className="rounded-2xl border border-warning/40 bg-warning-soft/55 p-4 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-[13px] text-on-warning-soft">
              <ShieldAlert className="w-4 h-4 text-warning shrink-0" />
              <span>
                نگهبان جلوگیری از صفحات تکراری: {formatNumber(doorwayAlerts.length)} مورد مشکوک
                شناسایی شد
              </span>
            </span>
            <span className="text-[11.5px] text-text-secondary">
              برای جلوگیری از افت رتبه در گوگل، ادغام کنید یا زاویهٔ موضوع را متمایز نمایید
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {doorwayAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="rounded-xl bg-surface border border-warning/30 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-text-primary break-words">
                    احتمال صفحهٔ تکراری / درگاهی: «{alert.sourceTitle}» ≈ «{alert.matchedTitle}»
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5 tabular-nums">
                    شباهت {toPersianDigits(alert.similarityPct)}٪
                    {alert.detectedPattern ? ` · ${alert.detectedPattern}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      mergeDoorwayTopics(
                        alert.sourceFolderId,
                        alert.sourceItemId,
                        alert.matchedFolderId,
                        alert.matchedItemId
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    <span>ادغام با صفحهٔ موجود</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reangleDoorwayTopic(
                        alert.sourceFolderId,
                        alert.sourceItemId,
                        suggestReangledTitle(alert.sourceTitle)
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-text-primary text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-primary" />
                    <span>نگه‌داشتن با تغییر زاویهٔ موضوع</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COLLAPSIBLE PROFESSIONAL VIEW: Graph Map, 3-Column Matrix, Manual Prompt & SEO Editor */}
      <CollapsibleAdvanced
        title="نمای حرفه‌ای (ماتریس ۳ ستونه، گراف درختی و ویرایش جزئی پرامپت‌ها)"
        subtitle="مشاهدهٔ نقشه گرافیکی درخت با دانلود تصویر (SVG/PNG)، مدیریت پیلار/کلاستر/زیرموضوع، هدف صفحه و ویرایش دستی پرامپت‌ها"
        badgeText="تنظیم دستی (اختیاری)"
      >
        {/* Top Action & Filter Toolbar */}
        <section className="bg-canvas border border-border rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Primary visual action: Web Research + Full-Screen Map Overlay + Pillar Tools */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-geo-teal/35 bg-geo-teal-soft/45 p-0.5">
                <button
                  type="button"
                  disabled={researchPhase !== 'idle' || state.folders.length === 0}
                  onClick={() => handleRunWebResearch(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12px] font-bold shadow-xs transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-75 disabled:cursor-wait"
                >
                  {researchPhase !== 'idle' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Globe2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{researchButtonText}</span>
                </button>
                <select
                  value={researchSourceChoice}
                  disabled={researchPhase !== 'idle'}
                  onChange={(e) => setResearchSourceChoice(e.target.value as ResearchSource)}
                  aria-label="منبع پژوهش وب"
                  className="bg-transparent px-2 py-1.5 text-[11.5px] font-bold text-on-geo-teal-soft focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  <option value="perplexity">Perplexity</option>
                  <option value="google">گوگل</option>
                </select>
              </div>

            <button
              type="button"
              onClick={() => setMapModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-4 h-4 shrink-0" />
              <span>نمایش نقشه بزرگ</span>
            </button>

            <button
              type="button"
              disabled={suggestingTree}
              onClick={handleSuggestTree}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/35 bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {suggestingTree ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>پیشنهاد پیلار هوشمند</span>
            </button>

            <button
              type="button"
              onClick={openAddFolder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5 text-primary" />
              <span>پیلار جدید</span>
            </button>
          </div>

          {/* Subtle Optional IoT Category Filter / 3-Topic Template */}
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <button
              type="button"
              onClick={() => {
                if (!hasIotFolders) {
                  handleAddIotTemplatePillar();
                } else {
                  setIotFilterOnly((v) => !v);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                iotFilterOnly
                  ? 'bg-geo-teal text-on-geo-teal border-geo-teal font-bold'
                  : 'bg-canvas border-border text-text-secondary hover:text-geo-teal hover:border-geo-teal/40'
              }`}
              title="قالب آماده ۳ موضوعی سخت‌افزار و اینترنت اشیا"
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hasIotFolders
                  ? iotFilterOnly
                    ? 'نمایش همه موضوعات'
                    : 'موضوعات سخت‌افزاری و IoT'
                  : 'موضوعات سخت‌افزاری و IoT (افزودن قالب ۳ موضوعی)'}
              </span>
            </button>
            {hasIotFolders && (
              <button
                type="button"
                onClick={handleAddIotTemplatePillar}
                className="px-2.5 py-1.5 rounded-xl bg-canvas border border-border text-text-secondary hover:text-primary cursor-pointer whitespace-nowrap"
              >
                + قالب ۳ موضوعی IoT
              </button>
            )}
          </div>
        </div>

        {/* Search + Status Quick Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2.5 border-t border-border">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جست‌وجو در نام پیلار، کلاستر یا زیرموضوع..."
              className="w-full pr-9 pl-8 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="پاک کردن جست‌وجو"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            {(
              [
                { id: 'all', label: 'همه', count: statusCounts.all },
                { id: 'ready', label: 'آماده', count: statusCounts.ready },
                { id: 'approved', label: 'تأییدشده', count: statusCounts.approved },
                { id: 'review', label: 'نیاز به بازبینی', count: statusCounts.review },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-canvas border border-border text-text-secondary hover:text-text-primary hover:border-primary/40'
                  }`}
                >
                  {tab.label} ({formatNumber(tab.count)})
                </button>
              );
            })}
          </div>
        </div>

        {/* Selection & Bulk Actions Bar */}
        <div className="pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <button
              type="button"
              onClick={() => {
                const allVisibleSelected =
                  visibleSelectableIds.length > 0 &&
                  visibleSelectableIds.every((id) => selectedSet.has(id));
                setSelectedTopicIds(allVisibleSelected ? [] : visibleSelectableIds);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-text-primary font-bold cursor-pointer"
            >
              {visibleSelectableIds.length > 0 &&
              visibleSelectableIds.every((id) => selectedSet.has(id)) ? (
                <CheckSquare className="w-4 h-4 text-primary" />
              ) : (
                <Square className="w-4 h-4 text-text-secondary" />
              )}
              <span>انتخاب همه</span>
            </button>

            {selectedCount > 0 ? (
              <>
                <span className="px-2.5 py-1 rounded-lg bg-primary-soft text-on-primary-soft font-bold tabular-nums">
                  {formatNumber(selectedCount)} مورد انتخاب شده
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds([])}
                  className="text-text-secondary hover:text-error font-medium cursor-pointer"
                >
                  لغو انتخاب
                </button>
              </>
            ) : (
              <span className="text-text-secondary text-[12px]">
                موضوعات دلخواه را تیک بزنید تا به‌صورت خودکار برای تولید دسته‌ای به استودیو منتقل شوند.
              </span>
            )}
          </div>

          {selectedCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl bg-canvas border border-border p-1 text-[11px]">
                <span className="px-1.5 text-text-secondary font-medium">وضعیت:</span>
                <button
                  type="button"
                  onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'approved')}
                  className="px-2 py-1 rounded-lg bg-primary-soft text-primary hover:bg-primary hover:text-on-primary font-bold cursor-pointer"
                >
                  تأییدشده
                </button>
                <button
                  type="button"
                  onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'ready')}
                  className="px-2 py-1 rounded-lg bg-primary-tint text-on-primary-soft hover:bg-primary hover:text-on-primary font-bold cursor-pointer"
                >
                  آماده
                </button>
                <button
                  type="button"
                  onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'review')}
                  className="px-2 py-1 rounded-lg bg-warning-soft text-on-warning-soft hover:bg-warning hover:text-on-primary font-bold cursor-pointer"
                >
                  نیاز به بازبینی
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleTransferToStudio(state.selectedTopicIds)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>انتقال به استودیو ({formatNumber(selectedCount)})</span>
              </button>
            </div>
          )}
        </div>

        </section>

        {/* 3-Column Hierarchical Workspace (Desktop lg+: Right Pillars | Middle Indented Clusters | Left Prompt Panel) */}
        {filteredFolders.length === 0 ? (
          <section className="bg-canvas border border-dashed border-border-strong rounded-2xl p-8 text-center flex flex-col items-center gap-3 text-[13px] text-text-secondary">
            <span>
              {state.folders.length === 0
                ? 'هنوز پیلاری ایجاد نشده است. از دکمه «پیلار جدید» یا «پیشنهاد پیلار هوشمند» استفاده کنید.'
                : 'موردی با جست‌وجو یا فیلتر فعلی پیدا نشد.'}
            </span>
            {state.folders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setIotFilterOnly(false);
                }}
                className="px-3.5 py-1.5 rounded-xl border border-border bg-surface text-[12px] font-bold text-primary hover:border-primary cursor-pointer"
              >
                پاک‌سازی جست‌وجو و فیلترها
              </button>
            )}
          </section>
        ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* COLUMN 1 (Right in RTL): Pillars List */}
          <aside className="lg:col-span-3 bg-surface border border-border rounded-2xl p-3.5 card-elevated flex flex-col gap-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
              <span className="text-[12.5px] font-bold text-text-primary inline-flex items-center gap-1.5">
                <FolderTree className="w-4 h-4 text-primary" />
                پیلارها ({formatNumber(filteredFolders.length)})
              </span>
              <button
                type="button"
                onClick={openAddFolder}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                + جدید
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {filteredFolders.map(({ folder, clusterItems }) => {
                const isSelectedFolder = activeFolderEntry?.folder.id === folder.id;
                const folderItemIds = folder.items.map((it) => it.id);
                const selectedInFolder = folderItemIds.filter((id) => selectedSet.has(id)).length;
                const allFolderSelected =
                  folderItemIds.length > 0 && selectedInFolder === folderItemIds.length;
                const someFolderSelected = selectedInFolder > 0 && !allFolderSelected;

                return (
                  <div
                    key={folder.id}
                    onClick={() => {
                      setSelectedFolderId(folder.id);
                      const firstItem = folder.items[0];
                      if (firstItem) {
                        setActiveEditorTarget({ folderId: folder.id, itemId: firstItem.id });
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedFolderId(folder.id);
                      }
                    }}
                    className={`rounded-xl p-3 border transition-all cursor-pointer text-right ${
                      isSelectedFolder
                        ? 'bg-primary-soft/80 border-primary shadow-xs'
                        : 'bg-canvas/70 border-border hover:border-primary/45 hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFolderTopicsSelection(folder.id);
                          }}
                          aria-label={`انتخاب کل پیلار ${folder.title}`}
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {allFolderSelected ? (
                            <CheckSquare className="w-4 h-4 text-primary" />
                          ) : someFolderSelected ? (
                            <MinusSquare className="w-4 h-4 text-primary" />
                          ) : (
                            <Square className="w-4 h-4 text-text-secondary" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <span className="inline-block text-[10px] font-bold text-primary mb-0.5">
                            سطح ۱: پیلار
                          </span>
                          <p className="font-bold text-[13px] text-text-primary leading-snug break-words">
                            {folder.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-text-secondary tabular-nums">
                            <span>{formatNumber(clusterItems.length)} کلاستر</span>
                            {folder.categoryTag === 'iot' && (
                              <span className="px-1.5 py-0.5 rounded bg-geo-teal-soft text-on-geo-teal-soft text-[10px] font-bold">
                                IoT
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditFolder(folder)}
                          aria-label={`ویرایش پیلار ${folder.title}`}
                          className="p-1 rounded-md text-text-secondary hover:text-primary hover:bg-surface cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingFolder(folder)}
                          aria-label={`حذف پیلار ${folder.title}`}
                          className="p-1 rounded-md text-error hover:bg-error-soft cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* COLUMN 2 (Middle in RTL): Indented Clusters & Level-3 Subtopics of Selected Pillar */}
          {activeFolderEntry && (
            <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-3.5 min-w-0">
              {/* Active Pillar Header + Smart Cluster Suggestions Trigger */}
              <div className="flex flex-wrap items-start justify-between gap-2.5 pb-3 border-b border-border">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-primary">پیلار انتخاب‌شده</span>
                  <h2 className="font-bold text-[15.5px] text-text-primary leading-snug break-words mt-0.5">
                    {activeFolderEntry.folder.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={suggestingClustersFor === activeFolderEntry.folder.id}
                    onClick={() => handleSuggestClustersForPillar(activeFolderEntry.folder)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[11.5px] font-bold cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {suggestingClustersFor === activeFolderEntry.folder.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>پیشنهاد کلاسترهای هوشمند</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddCluster(activeFolderEntry.folder.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-[11.5px] font-bold text-primary cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>کلاستر جدید</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Web Research Insights Card (Competitor Headings, Questions & Takeaways) */}
              {(() => {
                const wr = activeFolderEntry.folder.webResearch;
                const isOpen = Boolean(researchOpenMap[activeFolderEntry.folder.id]);
                if (!wr) {
                  return (
                    <div className="rounded-xl border border-dashed border-geo-teal/40 bg-geo-teal-soft/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                      <span className="text-text-secondary inline-flex items-center gap-1.5">
                        <Globe2 className="w-3.5 h-3.5 text-geo-teal shrink-0" />
                        <span>
                          هنوز نتایج وب برای این پیلار تحلیل نشده است؛ با جست‌وجوی وب پرامپت‌ها بر
                          اساس رقبا و پرسش‌های واقعی ساخته می‌شوند.
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={researchPhase !== 'idle'}
                        onClick={() => handleRunWebResearch(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-geo-teal text-on-geo-teal font-bold text-[11px] cursor-pointer whitespace-nowrap disabled:opacity-60"
                      >
                        {researchPhase !== 'idle' && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>اجرای تحلیل وب</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="rounded-xl border border-geo-teal/35 bg-geo-teal-soft/30 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setResearchOpenMap((prev) => ({
                          ...prev,
                          [activeFolderEntry.folder.id]: !prev[activeFolderEntry.folder.id],
                        }))
                      }
                      aria-expanded={isOpen}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-geo-teal-soft/45 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Globe2 className="w-4 h-4 text-geo-teal shrink-0" />
                        <span className="font-bold text-[12px] text-text-primary">
                          یافته‌های پژوهش وب ({wr.source === 'perplexity' ? 'Perplexity' : 'گوگل'})
                        </span>
                        <span className="text-[10.5px] text-on-geo-teal-soft font-semibold">
                          مبنای پرامپت مقاله، کاور و تصاویر میانی · {wr.analyzedAtText}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-geo-teal shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-geo-teal shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-geo-teal/20 bg-surface/85 flex flex-col gap-3 text-[11.5px]">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold text-text-primary inline-flex items-center gap-1.5">
                            <ListChecks className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>تیترهای کلیدی رقبا در نتایج برتر</span>
                          </span>
                          <ul className="list-disc pr-5 space-y-0.5 text-text-secondary leading-relaxed">
                            {wr.competitorHeadings.map((h) => (
                              <li key={h}>{h}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex flex-col gap-1">
                          <span className="font-bold text-text-primary inline-flex items-center gap-1.5">
                            <HelpCircle className="w-3.5 h-3.5 text-geo-teal shrink-0" />
                            <span>پرسش‌های پرتکرار کاربران</span>
                          </span>
                          <ul className="list-disc pr-5 space-y-0.5 text-text-secondary leading-relaxed">
                            {wr.frequentQuestions.map((q) => (
                              <li key={q}>{q}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-lg bg-canvas border border-border px-3 py-2 flex flex-col gap-1">
                          <span className="font-bold text-primary text-[11px]">
                            نکات تزریق‌شده به پرامپت مقاله، تصویر شاخص و تصاویر میانی:
                          </span>
                          {wr.keyTakeaways.map((pt) => (
                            <span key={pt} className="text-text-secondary leading-relaxed">
                              • {pt}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Inline Smart Cluster Suggestions Tray (Add or Dismiss individually) */}
              {(clusterSuggestions[activeFolderEntry.folder.id] ?? []).length > 0 && (
                <div className="rounded-xl bg-primary-soft/55 border border-primary/25 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-bold text-on-primary-soft inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      پیشنهادهای هوشمند برای این پیلار
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setClusterSuggestions((prev) => ({
                          ...prev,
                          [activeFolderEntry.folder.id]: [],
                        }))
                      }
                      className="text-text-secondary hover:text-text-primary text-[11px] cursor-pointer"
                    >
                      بستن
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {(clusterSuggestions[activeFolderEntry.folder.id] ?? []).map((title) => {
                      const sugWarn = checkTitleAgainstExisting(title, state.folders);
                      return (
                        <div
                          key={title}
                          className={`rounded-lg bg-surface border px-2.5 py-2 flex flex-col gap-2 text-[12px] ${
                            sugWarn ? 'border-warning/50' : 'border-border'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-text-primary font-medium leading-snug break-words">
                              {title}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  handleAcceptClusterSuggestion(activeFolderEntry.folder.id, title)
                                }
                                className="px-2 py-1 rounded-md bg-primary text-on-primary text-[11px] font-bold cursor-pointer"
                              >
                                افزودن
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDismissClusterSuggestion(activeFolderEntry.folder.id, title)
                                }
                                aria-label="رد پیشنهاد"
                                className="p-1 rounded-md text-text-secondary hover:text-error cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {sugWarn && (
                            <div className="rounded-lg bg-warning-soft/55 border border-warning/35 px-2.5 py-2 flex flex-col gap-1.5 text-[11px]">
                              <span className="font-bold text-on-warning-soft inline-flex items-center gap-1">
                                <ShieldAlert className="w-3.5 h-3.5 text-warning shrink-0" />
                                احتمال صفحهٔ تکراری / درگاهی با «{sugWarn.matchedTitle}» (
                                {toPersianDigits(sugWarn.similarityPct)}٪)
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleMergeCandidateIntoExisting(
                                      title,
                                      sugWarn.matchedFolderId,
                                      sugWarn.matchedItemId
                                    );
                                    handleDismissClusterSuggestion(activeFolderEntry.folder.id, title);
                                  }}
                                  className="px-2 py-1 rounded-md bg-primary text-on-primary font-bold cursor-pointer"
                                >
                                  ادغام با صفحهٔ موجود
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const reangled = suggestReangledTitle(title);
                                    handleAcceptClusterSuggestion(
                                      activeFolderEntry.folder.id,
                                      reangled
                                    );
                                    handleDismissClusterSuggestion(activeFolderEntry.folder.id, title);
                                  }}
                                  className="px-2 py-1 rounded-md border border-border bg-surface text-text-primary font-bold cursor-pointer"
                                >
                                  نگه‌داشتن با تغییر زاویهٔ موضوع
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Level 1: Pillar Reference Page Row */}
              {activeFolderEntry.pillarItem && (() => {
                const pItem = activeFolderEntry.pillarItem;
                const pBadge = getStatusBadge(pItem);
                const isEditing = activeEditorTarget?.itemId === pItem.id;
                return (
                  <div
                    onClick={() =>
                      selectItemForEditor(activeFolderEntry.folder, pItem, true)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectItemForEditor(activeFolderEntry.folder, pItem, true);
                      }
                    }}
                    className={`rounded-xl p-3 border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isEditing
                        ? 'bg-primary-soft/80 border-primary'
                        : 'bg-primary-soft/35 border-primary/25 hover:border-primary/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div onClick={(e) => e.stopPropagation()} className="pt-0.5 shrink-0">
                        <input
                          type="checkbox"
                          checked={selectedSet.has(pItem.id)}
                          onChange={() => toggleTopicSelection(pItem.id)}
                          aria-label={`انتخاب صفحه پیلار ${pItem.title}`}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[10px] font-bold mb-1">
                          سطح ۱: پیلار
                        </span>
                        <p className="font-bold text-[13px] text-text-primary leading-snug break-words">
                          {pItem.title}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${pBadge.className}`}
                    >
                      {pBadge.label}
                    </span>
                  </div>
                );
              })()}

              {/* Level 2 (Indented Clusters) + Level 3 (Subtopics) */}
              {activeFolderEntry.clusterItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-6 text-center text-[12.5px] text-text-secondary">
                  هنوز کلاستری زیر این پیلار ثبت نشده است. از «پیشنهاد کلاسترهای هوشمند» یا «کلاستر جدید» استفاده کنید.
                </div>
              ) : (
                <div className="relative pr-4 border-r-2 border-primary/30 flex flex-col gap-2.5">
                  {activeFolderEntry.clusterItems.map((cluster) => {
                    const isChecked = selectedSet.has(cluster.id);
                    const isEditing = activeEditorTarget?.itemId === cluster.id;
                    const badge = getStatusBadge(cluster);
                    const menuOpen = openMenuClusterId === cluster.id;

                    return (
                      <div key={cluster.id} className="relative">
                        {/* RTL Tree Horizontal Connector Tick */}
                        <span
                          aria-hidden="true"
                          className="absolute -right-4 top-5 w-4 h-0.5 bg-primary/30"
                        />

                        <div
                          onClick={() =>
                            selectItemForEditor(activeFolderEntry.folder, cluster, true)
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              selectItemForEditor(activeFolderEntry.folder, cluster, true);
                            }
                          }}
                          className={`rounded-xl p-3 border transition-all cursor-pointer ${
                            isEditing
                              ? 'bg-primary-soft/65 border-primary shadow-xs'
                              : isChecked
                                ? 'bg-primary-soft/30 border-primary/60'
                                : 'bg-canvas/75 border-border hover:border-primary/50 hover:bg-surface'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div onClick={(e) => e.stopPropagation()} className="pt-0.5 shrink-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleTopicSelection(cluster.id)}
                                  aria-label={`انتخاب کلاستر ${cluster.title}`}
                                  className="w-4 h-4 accent-primary cursor-pointer"
                                />
                              </div>
                              <div className="min-w-0">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-geo-teal-soft text-on-geo-teal-soft text-[10px] font-bold mb-1">
                                  سطح ۲: کلاستر
                                </span>
                                <p className="font-bold text-[13px] text-text-primary leading-snug break-words">
                                  {cluster.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10.5px]">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${badge.className}`}
                                  >
                                    {badge.category === 'ready' ? (
                                      <CheckCircle2 className="w-3 h-3" />
                                    ) : badge.category === 'approved' ? (
                                      <Sparkles className="w-3 h-3" />
                                    ) : (
                                      <Clock3 className="w-3 h-3" />
                                    )}
                                    {badge.label}
                                  </span>
                                  <span className="text-text-secondary font-medium">
                                    · هدف: {getPageGoalMeta(cluster.pageGoal ?? 'blog_guide').shortLabel}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-geo-teal font-semibold">
                                    <Link2 className="w-3 h-3" />
                                    لینک ← پیلار
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Three-Dot Context Menu (Promote to Pillar, Add Level-3 Subtopic, Edit, Delete) */}
                            <div
                              className="relative shrink-0"
                              ref={menuOpen ? menuWrapperRef : undefined}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={`منوی عملیات ${cluster.title}`}
                                aria-expanded={menuOpen}
                                onClick={() =>
                                  setOpenMenuClusterId((prev) =>
                                    prev === cluster.id ? null : cluster.id
                                  )
                                }
                                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {menuOpen && (
                                <div
                                  role="menu"
                                  className="absolute left-0 top-9 z-30 w-52 rounded-xl bg-surface border border-border card-elevated-lg p-1.5 flex flex-col gap-0.5 text-[12px]"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuClusterId(null);
                                      selectItemForEditor(
                                        activeFolderEntry.folder,
                                        cluster,
                                        true
                                      );
                                    }}
                                    className="w-full text-right px-2.5 py-2 rounded-lg hover:bg-surface-subtle text-text-primary flex items-center gap-2 cursor-pointer"
                                  >
                                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                                    <span>ویرایش پرامپت و سئو</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() =>
                                      openPromoteModal(activeFolderEntry.folder.id, cluster)
                                    }
                                    className="w-full text-right px-2.5 py-2 rounded-lg hover:bg-primary-soft text-primary font-bold flex items-center gap-2 cursor-pointer"
                                  >
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                    <span>ارتقا به پیلار جدید</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() =>
                                      openSubtopicModal(activeFolderEntry.folder.id, cluster)
                                    }
                                    className="w-full text-right px-2.5 py-2 rounded-lg hover:bg-surface-subtle text-text-primary flex items-center gap-2 cursor-pointer"
                                  >
                                    <CornerDownLeft className="w-3.5 h-3.5 text-geo-teal" />
                                    <span>افزودن زیرموضوع (سطح ۳)</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() =>
                                      openEditItem(activeFolderEntry.folder.id, cluster)
                                    }
                                    className="w-full text-right px-2.5 py-2 rounded-lg hover:bg-surface-subtle text-text-primary flex items-center gap-2 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-text-secondary" />
                                    <span>ویرایش عنوان</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuClusterId(null);
                                      setDeletingItem({
                                        folderId: activeFolderEntry.folder.id,
                                        item: cluster,
                                      });
                                    }}
                                    className="w-full text-right px-2.5 py-2 rounded-lg hover:bg-error-soft text-error flex items-center gap-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>حذف کلاستر</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Level 3: Indented Subtopics (Strictly Max Depth = 3) */}
                          {cluster.subtopics && cluster.subtopics.length > 0 && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2.5 mr-6 pr-3 border-r border-border-strong flex flex-col gap-1.5"
                            >
                              {cluster.subtopics.map((sub, sIdx) => (
                                <div
                                  key={`${cluster.id}-sub-${sIdx}`}
                                  className="flex items-center justify-between gap-2 text-[11.5px] text-text-secondary bg-surface/85 border border-border/80 rounded-lg px-2.5 py-1.5"
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <CornerDownLeft className="w-3 h-3 text-geo-teal shrink-0" />
                                    <span className="px-1.5 py-0.5 rounded bg-surface-subtle text-text-secondary text-[9.5px] font-bold shrink-0">
                                      سطح ۳: زیرموضوع
                                    </span>
                                    <span className="truncate text-text-primary font-medium">{sub}</span>
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`حذف زیرموضوع ${sub}`}
                                    onClick={() =>
                                      handleRemoveSubtopic(
                                        activeFolderEntry.folder.id,
                                        cluster,
                                        sIdx
                                      )
                                    }
                                    className="text-text-muted hover:text-error cursor-pointer shrink-0"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Inline Doorway Guard Warning on Suspicious Card */}
                          {(() => {
                            const cardAlert = doorwayByItemId.get(cluster.id);
                            if (!cardAlert) return null;
                            return (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2.5 rounded-lg border border-warning/40 bg-warning-soft/55 p-2.5 flex flex-col gap-2 text-[11px]"
                              >
                                <div className="flex items-start gap-1.5 text-on-warning-soft font-bold">
                                  <ShieldAlert className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
                                  <span className="leading-relaxed">
                                    احتمال صفحهٔ تکراری / درگاهی با «{cardAlert.matchedTitle}» (شباهت{' '}
                                    {toPersianDigits(cardAlert.similarityPct)}٪
                                    {cardAlert.detectedPattern ? ` · ${cardAlert.detectedPattern}` : ''})
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      mergeDoorwayTopics(
                                        cardAlert.sourceFolderId,
                                        cardAlert.sourceItemId,
                                        cardAlert.matchedFolderId,
                                        cardAlert.matchedItemId
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary text-on-primary font-bold cursor-pointer"
                                  >
                                    <GitMerge className="w-3 h-3" />
                                    <span>ادغام با صفحهٔ موجود</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reangleDoorwayTopic(
                                        cardAlert.sourceFolderId,
                                        cardAlert.sourceItemId,
                                        suggestReangledTitle(cardAlert.sourceTitle)
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-surface hover:border-primary text-text-primary font-bold cursor-pointer"
                                  >
                                    <Compass className="w-3 h-3 text-primary" />
                                    <span>نگه‌داشتن با تغییر زاویهٔ موضوع</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* COLUMN 3 (Left in RTL — Desktop Only): Inline Prompt & SEO Panel */}
          <aside className="hidden lg:flex lg:col-span-4 bg-surface border border-border rounded-2xl p-4 card-elevated flex-col min-w-0 sticky top-20 max-h-[calc(100dvh-6.5rem)] overflow-y-auto">
            {renderPromptEditorBody()}
          </aside>
        </section>
      )}
      </CollapsibleAdvanced>

      {/* Single Unified Bottom CTA */}
      <WizardBottomBar
        prevHref="/keywords"
        prevLabel="گام قبلی (کلیدواژه)"
        onNext={() => handleTransferToStudio()}
        nextLabel={
          selectedCount > 0
            ? `انتقال ${formatNumber(selectedCount)} موضوع به استودیو`
            : 'تأیید و رفتن به تولید محتوا'
        }
        helperText={
          selectedCount > 0
            ? `${formatNumber(selectedCount)} موضوع انتخاب‌شده به‌صورت خودکار در استودیو تیک می‌خورند.`
            : `${formatNumber(statusCounts.approved + statusCounts.ready)} از ${formatNumber(statusCounts.all)} عنوان آماده تولید در استودیو هستند.`
        }
      />

      {/* Mobile Drawer for Prompt & SEO Panel (< lg) */}
      <div className="lg:hidden">
        <Drawer
          open={mobileDrawerOpen && Boolean(activeEditorInfo && promptDraft)}
          onClose={() => setMobileDrawerOpen(false)}
          title="ویرایش پرامپت و تنظیمات سئو"
          subtitle={activeEditorInfo?.folder.title}
        >
          {renderPromptEditorBody()}
        </Drawer>
      </div>

      {/* Full-Screen Zoomable Map Overlay Modal */}
      {mapModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نقشه بزرگ درخت موضوعی"
          onClick={() => setMapModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs p-2 sm:p-5 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1400px] max-h-[92dvh] bg-surface border border-border rounded-2xl card-elevated-lg flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-border bg-surface">
              <div>
                <h2 className="font-bold text-[15.5px] text-text-primary">
                  نقشه بزرگ درخت موضوعی و لینک‌سازی داخلی
                </h2>
                <p className="text-[11.5px] text-text-secondary">
                  از دکمه‌های بزرگ‌نمایی (+ / -) یا دانلود PNG/SVG استفاده کنید. کلیک روی هر کارت،
                  پرامپت آن را باز می‌کند.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                aria-label="بستن نقشه بزرگ"
                className="p-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-text-primary cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-3 sm:p-4 bg-canvas">
              <ClusterTreeGraph
                projectName={activeProject.name}
                projectDomain={activeProject.domain}
                folders={state.folders}
                onSelectNode={(folder, item) => {
                  setMapModalOpen(false);
                  selectItemForEditor(folder, item, true);
                }}
                onNotify={notify}
              />
            </div>
          </div>
        </div>
      )}

      {/* Promote Cluster to New Pillar Preview Modal (with 2-3 Editable Starter Clusters) */}
      <Modal
        open={Boolean(promoteTarget)}
        onClose={() => setPromoteTarget(null)}
        title="ارتقا کلاستر به پیلار جدید"
      >
        {promoteTarget && (
          <form onSubmit={handleConfirmPromote} className="flex flex-col gap-3.5">
            <p className="text-[12.5px] text-text-secondary leading-relaxed">
              کلاستر «<strong className="text-text-primary">{promoteTarget.item.title}</strong>» به
              یک پیلار مستقل تبدیل می‌شود و کلاسترهای پیشنهادی زیر (قابل ویرایش) زیر آن ساخته
              می‌شوند:
            </p>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">عنوان پیلار جدید</span>
              <input
                type="text"
                required
                value={promotePillarTitle}
                onChange={(e) => setPromotePillarTitle(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] font-bold text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-bold text-text-primary">
                پیش‌نمایش کلاسترهای اولیه پیشنهادی ({formatNumber(promoteStarters.length)})
              </span>
              {promoteStarters.map((st, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={st}
                    onChange={(e) => {
                      const next = [...promoteStarters];
                      next[idx] = e.target.value;
                      setPromoteStarters(next);
                    }}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="حذف کلاستر پیشنهادی"
                    onClick={() =>
                      setPromoteStarters((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 rounded-lg border border-border text-error hover:bg-error-soft cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newStarterDraft}
                  onChange={(e) => setNewStarterDraft(e.target.value)}
                  placeholder="افزودن کلاستر اولیه دیگر (اختیاری)..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newStarterDraft.trim()) return;
                    setPromoteStarters((prev) => [...prev, newStarterDraft.trim()]);
                    setNewStarterDraft('');
                  }}
                  className="px-3 py-2 rounded-xl bg-primary-soft text-primary text-[12px] font-bold cursor-pointer shrink-0"
                >
                  افزودن
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setPromoteTarget(null)}
                className="px-4 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-secondary cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>تأیید و ارتقا به پیلار جدید</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Level-3 Subtopic Modal */}
      <Modal
        open={Boolean(subtopicTarget)}
        onClose={() => setSubtopicTarget(null)}
        title="افزودن زیرموضوع (سطح ۳)"
      >
        {subtopicTarget && (
          <form onSubmit={handleAddSubtopic} className="flex flex-col gap-3.5">
            <p className="text-[12px] text-text-secondary">
              زیر کلاستر «<strong className="text-text-primary">{subtopicTarget.item.title}</strong>
              » (حداکثر عمق درخت ۳ سطح است: پیلار ← کلاستر ← زیرموضوع).
            </p>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">عنوان زیرموضوع</span>
              <input
                type="text"
                required
                autoFocus
                value={subtopicInput}
                onChange={(e) => setSubtopicInput(e.target.value)}
                placeholder="مثلاً: مقایسه سرعت شارژ و ظرفیت باتری"
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setSubtopicTarget(null)}
                className="px-4 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-secondary cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
              >
                افزودن زیرموضوع
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Folder (Pillar) Create/Edit Modal */}
      <Modal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        title={editingFolder ? 'ویرایش پیلار' : 'افزودن پیلار جدید'}
      >
        <form onSubmit={handleSaveFolder} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عنوان پیلار</span>
            <input
              type="text"
              required
              value={folderForm.title}
              onChange={(e) => setFolderForm({ ...folderForm, title: e.target.value })}
              placeholder="مثلاً: راهنمای خرید لپ‌تاپ مهندسی"
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          {folderDoorwayWarning && (
            <div className="rounded-xl border border-warning/45 bg-warning-soft/60 p-3 flex flex-col gap-2 text-[11.5px]">
              <div className="flex items-start gap-1.5 font-bold text-on-warning-soft">
                <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                <span>
                  احتمال صفحهٔ تکراری / درگاهی: شباهت {toPersianDigits(folderDoorwayWarning.similarityPct)}٪
                  با «{folderDoorwayWarning.matchedTitle}»
                  {folderDoorwayWarning.detectedPattern
                    ? ` (${folderDoorwayWarning.detectedPattern})`
                    : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleMergeCandidateIntoExisting(
                      folderForm.title,
                      folderDoorwayWarning.matchedFolderId,
                      folderDoorwayWarning.matchedItemId,
                      () => setFolderModalOpen(false)
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-bold cursor-pointer"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>ادغام با صفحهٔ موجود</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFolderForm((prev) => ({
                      ...prev,
                      title: suggestReangledTitle(prev.title),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-text-primary font-bold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-primary" />
                  <span>نگه‌داشتن با تغییر زاویهٔ موضوع</span>
                </button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">دسته والد</span>
              <input
                type="text"
                value={folderForm.parentCategory}
                onChange={(e) => setFolderForm({ ...folderForm, parentCategory: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">حوزه موضوعی</span>
              <select
                value={folderForm.categoryTag}
                onChange={(e) =>
                  setFolderForm({
                    ...folderForm,
                    categoryTag: e.target.value as 'seo' | 'iot',
                  })
                }
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="seo">سئو و محتوای تخصصی (اصلی)</option>
                <option value="iot">سخت‌افزار و اینترنت اشیا (IoT)</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">توضیح کوتاه</span>
            <textarea
              rows={2}
              value={folderForm.summary}
              onChange={(e) => setFolderForm({ ...folderForm, summary: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setFolderModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
            >
              ذخیره پیلار
            </button>
          </div>
        </form>
      </Modal>

      {/* Cluster Item Create/Edit Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'ویرایش کلاستر' : 'افزودن کلاستر جدید'}
      >
        <form onSubmit={handleSaveItem} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عنوان کلاستر یا مقاله</span>
            <input
              type="text"
              required
              value={itemForm.title}
              onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
              placeholder="مثلاً: مقایسه لپ‌تاپ ایسوس و لنوو برای برنامه‌نویسی"
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          {/* Inline Doorway Guard Warning in Add/Edit Cluster Modal */}
          {itemDoorwayWarning && (
            <div className="rounded-xl border border-warning/45 bg-warning-soft/60 p-3 flex flex-col gap-2 text-[11.5px]">
              <div className="flex items-start gap-1.5 font-bold text-on-warning-soft">
                <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                <span>
                  احتمال صفحهٔ تکراری / درگاهی: شباهت {toPersianDigits(itemDoorwayWarning.similarityPct)}٪
                  با «{itemDoorwayWarning.matchedTitle}»
                  {itemDoorwayWarning.detectedPattern
                    ? ` (${itemDoorwayWarning.detectedPattern})`
                    : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleMergeCandidateIntoExisting(
                      itemForm.title,
                      itemDoorwayWarning.matchedFolderId,
                      itemDoorwayWarning.matchedItemId,
                      () => setItemModalOpen(false)
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-bold cursor-pointer"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>ادغام با صفحهٔ موجود</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setItemForm((prev) => ({
                      ...prev,
                      title: suggestReangledTitle(prev.title),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-text-primary font-bold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-primary" />
                  <span>نگه‌داشتن با تغییر زاویهٔ موضوع</span>
                </button>
              </div>
            </div>
          )}

          {/* Page Goal Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-bold text-text-primary">هدف صفحه</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup">
              {(
                [
                  { id: 'blog_guide', label: 'مقاله وبلاگی / راهنمای خرید', icon: BookOpen },
                  { id: 'service_sales', label: 'صفحه خدمات / فروش (تبدیل‌محور)', icon: ShoppingBag },
                ] as const
              ).map((opt) => {
                const active = itemForm.pageGoal === opt.id;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setItemForm({ ...itemForm, pageGoal: opt.id })}
                    className={`p-2.5 rounded-xl border text-right flex items-center gap-2 text-[11.5px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary-soft border-primary text-primary'
                        : 'bg-canvas border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">نوع صفحه</span>
              <select
                value={itemForm.type}
                onChange={(e) =>
                  setItemForm({ ...itemForm, type: e.target.value as TopicItemType })
                }
                className="px-3 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="cluster">کلاستر</option>
                <option value="pillar">صفحه پیلار</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">وضعیت</span>
              <select
                value={itemForm.status}
                onChange={(e) =>
                  setItemForm({ ...itemForm, status: e.target.value as TopicItemStatus })
                }
                className="px-3 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="needs-content">نیاز به بازبینی</option>
                <option value="draft">پیش‌نویس</option>
                <option value="published">آماده</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
            >
              ذخیره
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modals */}
      <ConfirmDeleteModal
        open={Boolean(deletingFolder)}
        onClose={() => setDeletingFolder(null)}
        onConfirm={() => {
          if (deletingFolder) {
            deleteFolder(deletingFolder.id);
            setDeletingFolder(null);
          }
        }}
        title="حذف پیلار و تمام کلاسترهای آن"
        itemLabel={deletingFolder?.title || ''}
      />

      <ConfirmDeleteModal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) {
            deleteTopicItem(deletingItem.folderId, deletingItem.item.id);
            setDeletingItem(null);
          }
        }}
        title="حذف کلاستر"
        itemLabel={deletingItem?.item.title || ''}
      />
    </AppShell>
  );
}
