'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderPlus,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Loader2,
  LayoutGrid,
  Network,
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
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Modal } from '@/components/shared/Modal';
import { Drawer } from '@/components/shared/Drawer';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { ClusterTreeGraph } from '@/components/shared/ClusterTreeGraph';
import { WizardStepper, WizardBottomBar } from '@/components/shared/WizardNav';
import { useApp } from '@/context/AppContext';
import type {
  CoverageLevel,
  ResearchSource,
  TopicFolder,
  TopicItem,
  TopicItemStatus,
  TopicItemType,
  TopicPromptPack,
} from '@/types';
import { formatNumber } from '@/utils/format';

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
    metaDescription: `بررسی کامل «${title}» همراه با جدول مقایسه، نکات خرید و پاسخ کوتاه در ${brandName}.`,
    slug: cleanSlug,
    directAnswer: `برای تصمیم‌گیری دقیق در موضوع «${title}»، ابتدا نیاز و بودجه خود را مشخص کنید و سپس گزینه‌ها را بر اساس معیارهای جدول مقایسه در ${brandName} بسنجید.`,
    schemaEnabled: true,
    approved: false,
    updatedAtText: 'پیشنهاد اولیه آماده بررسی',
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
    setSelectedTopicIds,
    toggleTopicSelection,
    toggleFolderTopicsSelection,
    bulkUpdateTopicStatus,
    loadTopicIntoStudio,
    notify,
  } = useApp();

  const activeProject = state.projects[state.activeProjectId];
  const brandBook = state.brandBooks[state.activeProjectId];
  const defaultSource: ResearchSource =
    state.aiSettings.defaultSearchEngine === 'google_search' ? 'google' : 'perplexity';

  // Tab switch: Horizontal Matrix View vs HTML+SVG Tree Graph
  const [viewMode, setViewMode] = useState<'matrix' | 'graph'>('matrix');
  const [suggestingTree, setSuggestingTree] = useState(false);

  // Matrix search & status filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Slide-over Drawer state for editing/approving Cluster/Pillar prompt & SEO
  const [drawerTarget, setDrawerTarget] = useState<{ folderId: string; itemId: string } | null>(
    null
  );
  const [promptDraft, setPromptDraft] = useState<TopicPromptPack | null>(null);
  const [newInlinePrompt, setNewInlinePrompt] = useState('');

  // Folder (Pillar) Modal
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<TopicFolder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<TopicFolder | null>(null);
  const [folderForm, setFolderForm] = useState({
    title: '',
    parentCategory: 'لپ‌تاپ و تجهیزات دیجیتال',
    coverageLevel: 'medium' as CoverageLevel,
    summary: '',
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
    targetUrl: '',
  });

  const selectedSet = useMemo(() => new Set(state.selectedTopicIds), [state.selectedTopicIds]);

  const activeDrawerInfo = useMemo(() => {
    if (!drawerTarget) return null;
    const folder = state.folders.find((f) => f.id === drawerTarget.folderId);
    const item = folder?.items.find((i) => i.id === drawerTarget.itemId);
    if (!folder || !item) return null;
    return { folder, item };
  }, [drawerTarget, state.folders]);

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

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.folders
      .map((folder) => {
        const pillarItem =
          folder.items.find((i) => i.type === 'pillar') ?? folder.items[0] ?? null;
        const clusterItems = folder.items.filter((i) => i.id !== pillarItem?.id);

        const folderMatchesQuery =
          !q ||
          folder.title.toLowerCase().includes(q) ||
          (pillarItem?.title.toLowerCase().includes(q) ?? false);

        const matchingClusters = clusterItems.filter((cl) => {
          const matchesQ = !q || folderMatchesQuery || cl.title.toLowerCase().includes(q);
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
          allFolderItemsCount: folder.items.length,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [state.folders, searchQuery, statusFilter]);

  const visibleSelectableIds = useMemo(() => {
    const ids: string[] = [];
    filteredFolders.forEach(({ pillarItem, clusterItems }) => {
      if (pillarItem) ids.push(pillarItem.id);
      clusterItems.forEach((c) => ids.push(c.id));
    });
    return ids;
  }, [filteredFolders]);

  const selectedCount = state.selectedTopicIds.length;

  const openPromptDrawer = (folder: TopicFolder, item: TopicItem) => {
    setDrawerTarget({ folderId: folder.id, itemId: item.id });
    setPromptDraft(
      item.promptPack ??
        makeDefaultPromptPack(
          item.title,
          folder.title,
          brandBook.siteName || activeProject.name,
          item.researchSource ?? defaultSource
        )
    );
    setNewInlinePrompt('');
  };

  const handleSavePromptDrawer = (approve: boolean) => {
    if (!activeDrawerInfo || !promptDraft) return;
    const nextPack: TopicPromptPack = {
      ...promptDraft,
      approved: approve ? true : promptDraft.approved,
      updatedAtText: approve ? 'تأییدشده' : 'ذخیره‌شده',
    };
    updateTopicItem(activeDrawerInfo.folder.id, activeDrawerInfo.item.id, {
      promptPack: nextPack,
    });
    notify(
      approve
        ? `پرامپت و تنظیمات سئو «${activeDrawerInfo.item.title}» تأیید شد.`
        : 'تغییرات پرامپت ذخیره شد.',
      'success'
    );
    setDrawerTarget(null);
  };

  const handleSuggestTree = () => {
    setSuggestingTree(true);
    window.setTimeout(() => {
      const selectedKw = state.keywords.filter((k) => k.selected)[0]?.keyword || 'لپ‌تاپ مهندسی';
      const newFolder: TopicFolder = {
        id: `fld-ai-${Date.now().toString().slice(-4)}`,
        title: `راهنمای تخصصی ${selectedKw}`,
        parentCategory: activeProject.name,
        coverageLabel: 'پیشنهاد هوش مصنوعی',
        coverageLevel: 'medium',
        keywordsCount: 5,
        pagesCount: 3,
        summary: `ساختار پیشنهادی بر اساس تحقیق ${defaultSource === 'perplexity' ? 'Perplexity (از طریق GapGPT)' : 'گوگل'} برای پوشش کامل موضوع.`,
        researchSource: defaultSource,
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
      setSuggestingTree(false);
    }, 320);
  };

  const openAddFolder = () => {
    setEditingFolder(null);
    setFolderForm({
      title: '',
      parentCategory: activeProject.name,
      coverageLevel: 'medium',
      summary: '',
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
      });
    } else {
      addFolder({
        title: folderForm.title.trim(),
        parentCategory: folderForm.parentCategory.trim() || activeProject.name,
        coverageLevel: folderForm.coverageLevel,
        coverageLabel: 'پیلار جدید',
        keywordsCount: 4,
        pagesCount: 1,
        summary: folderForm.summary.trim() || 'پیلار موضوعی و کلاسترهای مرتبط',
        researchSource: defaultSource,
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
      targetUrl: '',
    });
    setItemModalOpen(true);
  };

  const openEditItem = (folderId: string, item: TopicItem) => {
    setTargetFolderId(folderId);
    setEditingItem({ folderId, item });
    setItemForm({
      title: item.title,
      type: item.type,
      status: item.status,
      targetUrl: item.targetUrl || '',
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.title.trim() || !targetFolderId) return;
    const payload = {
      title: itemForm.title.trim(),
      type: itemForm.type,
      status: itemForm.status,
      targetUrl: itemForm.targetUrl.trim() || undefined,
      researchSource: defaultSource,
    };
    if (editingItem) {
      updateTopicItem(editingItem.folderId, editingItem.item.id, payload);
    } else {
      addTopicItem(targetFolderId, payload);
    }
    setItemModalOpen(false);
  };

  const handleTransferToStudio = (idsToTransfer?: string[]) => {
    const targetIds = idsToTransfer && idsToTransfer.length > 0 ? idsToTransfer : state.selectedTopicIds;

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
        leadEntry.item.researchSource ?? defaultSource
      );
    }

    if (targetIds.length > 0) {
      setSelectedTopicIds(targetIds);
      notify(`${formatNumber(targetIds.length)} موضوع انتخاب‌شده به استودیو منتقل شد.`, 'success');
    }

    router.push('/studio');
  };

  return (
    <AppShell
      title="درخت موضوعی و پرامپت‌ها"
      stepText="گام ۴ از ۶"
      subtitle="پیلارها و کلاسترها را انتخاب و مدیریت کنید، پرامپت‌ها را تأیید کنید و نقشه لینک را ببینید"
    >
      <WizardStepper currentStep={3} />

      {/* Top View Switcher & Compact Actions */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-canvas border border-border self-start"
          role="tablist"
          aria-label="نمای درخت موضوعی"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'matrix'}
            onClick={() => setViewMode('matrix')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'matrix'
                ? 'bg-primary text-on-primary'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>نمای ماتریسی</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'graph'}
            onClick={() => setViewMode('graph')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'graph'
                ? 'bg-primary text-on-primary'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Network className="w-4 h-4 shrink-0" />
            <span>نمای گرافیکی درختی</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-text-secondary tabular-nums ml-1">
            {formatNumber(state.folders.length)} پیلار · {formatNumber(statusCounts.all)} عنوان ·{' '}
            <strong className="text-primary">
              {formatNumber(statusCounts.ready + statusCounts.approved)} آماده/تأییدشده
            </strong>
          </span>
          <button
            type="button"
            disabled={suggestingTree}
            onClick={handleSuggestTree}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/35 bg-primary-soft hover:bg-primary hover:text-on-primary text-on-primary-soft font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-text-primary font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5 text-primary" />
            <span>پیلار جدید</span>
          </button>
        </div>
      </section>

      {/* TAB 1: Enhanced Horizontal Matrix with Checkboxes, Search, Filter & Bulk Actions */}
      {viewMode === 'matrix' && (
        <section className="flex flex-col gap-4">
          {/* Search + Status Filter Toolbar */}
          <div className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 card-elevated flex flex-col gap-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-text-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جست‌وجو در نام پیلار یا کلاسترها..."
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

              {/* Status quick filter pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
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
                      className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer tabular-nums ${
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
            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    const allVisibleSelected =
                      visibleSelectableIds.length > 0 &&
                      visibleSelectableIds.every((id) => selectedSet.has(id));
                    if (allVisibleSelected) {
                      setSelectedTopicIds([]);
                    } else {
                      setSelectedTopicIds(visibleSelectableIds);
                    }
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
                  <span className="text-text-secondary">
                    برای تغییر وضعیت گروهی یا انتقال به استودیو، پیلار یا کلاسترها را تیک بزنید.
                  </span>
                )}
              </div>

              {selectedCount > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-xl bg-canvas border border-border p-1 text-[11.5px]">
                    <span className="px-2 text-text-secondary font-medium">تغییر وضعیت:</span>
                    <button
                      type="button"
                      onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'approved')}
                      className="px-2.5 py-1 rounded-lg bg-primary-soft text-primary hover:bg-primary hover:text-on-primary font-bold transition-colors cursor-pointer"
                    >
                      تأییدشده
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'ready')}
                      className="px-2.5 py-1 rounded-lg bg-primary-tint text-on-primary-soft hover:bg-primary hover:text-on-primary font-bold transition-colors cursor-pointer"
                    >
                      آماده
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateTopicStatus(state.selectedTopicIds, 'review')}
                      className="px-2.5 py-1 rounded-lg bg-warning-soft text-on-warning-soft hover:bg-warning hover:text-on-primary font-bold transition-colors cursor-pointer"
                    >
                      نیاز به بازبینی
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTransferToStudio(state.selectedTopicIds)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>انتقال به استودیو ({formatNumber(selectedCount)})</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Matrix Rows */}
          {filteredFolders.length === 0 ? (
            <div className="bg-surface border border-dashed border-border-strong rounded-2xl p-10 text-center text-[13px] text-text-secondary">
              {state.folders.length === 0
                ? 'هنوز پیلاری ایجاد نشده است. از دکمه «پیلار جدید» یا «پیشنهاد پیلار هوشمند» استفاده کنید.'
                : 'موردی با جست‌وجو یا فیلتر فعلی پیدا نشد. فیلترها را تغییر دهید.'}
            </div>
          ) : (
            filteredFolders.map(({ folder, pillarItem, clusterItems }) => {
              const folderItemIds = folder.items.map((it) => it.id);
              const selectedInFolder = folderItemIds.filter((id) => selectedSet.has(id)).length;
              const allFolderSelected =
                folderItemIds.length > 0 && selectedInFolder === folderItemIds.length;
              const someFolderSelected = selectedInFolder > 0 && !allFolderSelected;
              const pillarBadge = getStatusBadge(pillarItem);

              return (
                <div
                  key={folder.id}
                  className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
                >
                  {/* Right Column (RTL Start): Pillar Card */}
                  <div
                    className={`md:col-span-4 rounded-xl border p-4 flex flex-col justify-between gap-3 min-w-0 transition-colors ${
                      allFolderSelected || someFolderSelected
                        ? 'bg-primary-soft/80 border-primary'
                        : 'bg-primary-soft/45 border-primary/25'
                    }`}
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => toggleFolderTopicsSelection(folder.id)}
                          aria-label={`انتخاب پیلار ${folder.title} و تمام کلاسترهایش`}
                          className="inline-flex items-center gap-1.5 font-bold text-primary cursor-pointer"
                        >
                          {allFolderSelected ? (
                            <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                          ) : someFolderSelected ? (
                            <MinusSquare className="w-4 h-4 text-primary shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-primary/70 shrink-0" />
                          )}
                          <span>پیلار اصلی</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${pillarBadge.className}`}
                          >
                            {pillarBadge.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditFolder(folder)}
                            aria-label={`ویرایش پیلار ${folder.title}`}
                            className="p-1 rounded-lg text-text-secondary hover:text-primary hover:bg-surface cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingFolder(folder)}
                            aria-label={`حذف پیلار ${folder.title}`}
                            className="p-1 rounded-lg text-error hover:bg-error-soft cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h2 className="font-bold text-[15.5px] text-text-primary leading-snug break-words">
                        {folder.title}
                      </h2>

                      {pillarItem && (
                        <div className="flex items-start gap-2 rounded-lg bg-surface/85 border border-border px-2.5 py-2">
                          <input
                            type="checkbox"
                            checked={selectedSet.has(pillarItem.id)}
                            onChange={() => toggleTopicSelection(pillarItem.id)}
                            aria-label={`انتخاب صفحه پیلار ${pillarItem.title}`}
                            className="mt-0.5 w-4 h-4 accent-primary cursor-pointer shrink-0"
                          />
                          <p className="text-[12px] text-text-secondary leading-relaxed break-words">
                            صفحه مرجع:{' '}
                            <strong className="text-text-primary">{pillarItem.title}</strong>
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-primary/15">
                      <span className="text-[11.5px] text-text-secondary tabular-nums">
                        {formatNumber(clusterItems.length)} کلاستر
                        {selectedInFolder > 0 && (
                          <strong className="text-primary mr-1">
                            ({formatNumber(selectedInFolder)} انتخاب‌شده)
                          </strong>
                        )}
                      </span>
                      {pillarItem && (
                        <button
                          type="button"
                          onClick={() => openPromptDrawer(folder, pillarItem)}
                          className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>پرامپت و سئو پیلار</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Left Column (Directly Opposite): Cluster Cards Grid */}
                  <div className="md:col-span-8 flex flex-col justify-between gap-3 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-text-secondary">
                        کلاسترهای زیرمجموعه (تیک بزنید یا برای ویرایش پرامپت کلیک کنید)
                      </span>
                      <button
                        type="button"
                        onClick={() => openAddCluster(folder.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas hover:border-primary text-[11.5px] font-bold text-primary cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>افزودن کلاستر</span>
                      </button>
                    </div>

                    {clusterItems.length === 0 ? (
                      <div className="flex-1 rounded-xl border border-dashed border-border-strong bg-canvas p-5 flex items-center justify-center text-[12.5px] text-text-secondary">
                        {statusFilter === 'all' && !searchQuery
                          ? 'هنوز کلاستری مقابل این پیلار اضافه نشده است.'
                          : 'کلاستری با فیلتر فعلی در این پیلار وجود ندارد.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {clusterItems.map((cluster) => {
                          const isChecked = selectedSet.has(cluster.id);
                          const badge = getStatusBadge(cluster);
                          return (
                            <div
                              key={cluster.id}
                              onClick={() => openPromptDrawer(folder, cluster)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openPromptDrawer(folder, cluster);
                                }
                              }}
                              className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 cursor-pointer text-right ${
                                isChecked
                                  ? 'bg-primary-soft/50 border-primary shadow-xs'
                                  : 'bg-canvas/70 border-border hover:border-primary/60 hover:bg-surface'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <div
                                    className="pt-0.5 shrink-0"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => toggleTopicSelection(cluster.id)}
                                      aria-label={`انتخاب کلاستر ${cluster.title}`}
                                      className="w-4 h-4 accent-primary cursor-pointer"
                                    />
                                  </div>
                                  <h3 className="font-bold text-[13.5px] text-text-primary leading-snug break-words">
                                    {cluster.title}
                                  </h3>
                                </div>

                                <div
                                  className="flex items-center gap-0.5 shrink-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openEditItem(folder.id, cluster)}
                                    aria-label={`ویرایش عنوان ${cluster.title}`}
                                    className="p-1 rounded-md text-text-secondary hover:text-primary hover:bg-surface cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeletingItem({ folderId: folder.id, item: cluster })
                                    }
                                    aria-label={`حذف ${cluster.title}`}
                                    className="p-1 rounded-md text-error hover:bg-error-soft cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70 text-[11px]">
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

                                <span className="inline-flex items-center gap-1 text-geo-teal font-semibold">
                                  <Link2 className="w-3 h-3" />
                                  <span>لینک ← پیلار</span>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: Native HTML RTL Cards + Dynamic SVG Visual Tree Graph */}
      {viewMode === 'graph' && (
        <section>
          <ClusterTreeGraph
            projectName={activeProject.name}
            projectDomain={activeProject.domain}
            folders={state.folders}
            onSelectNode={openPromptDrawer}
            onNotify={notify}
          />
        </section>
      )}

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

      {/* Slide-Over Drawer: Edit & Approve Prompts + SEO */}
      <Drawer
        open={Boolean(activeDrawerInfo && promptDraft)}
        onClose={() => setDrawerTarget(null)}
        title={activeDrawerInfo?.item.title || 'تنظیمات پرامپت و سئو'}
        subtitle={
          activeDrawerInfo
            ? `${activeDrawerInfo.item.type === 'pillar' ? 'پیلار' : 'کلاستر'} · ${activeDrawerInfo.folder.title}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => handleSavePromptDrawer(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تأیید و ذخیره پرامپت</span>
            </button>
            <button
              type="button"
              onClick={() => handleSavePromptDrawer(false)}
              className="px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[12.5px] font-medium text-text-primary cursor-pointer"
            >
              ذخیره پیش‌نویس
            </button>
          </>
        }
      >
        {promptDraft && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-bold text-text-primary">پرامپت متن مقاله</span>
              <textarea
                rows={4}
                value={promptDraft.articlePrompt}
                onChange={(e) =>
                  setPromptDraft({ ...promptDraft, articlePrompt: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[12.5px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-bold text-text-primary">پرامپت تصویر شاخص</span>
              <textarea
                rows={2}
                value={promptDraft.featuredImagePrompt}
                onChange={(e) =>
                  setPromptDraft({ ...promptDraft, featuredImagePrompt: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[12.5px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            {/* Inline Image Prompts */}
            <div className="flex flex-col gap-2">
              <span className="text-[12.5px] font-bold text-text-primary">
                پرامپت تصاویر داخل متن ({formatNumber(promptDraft.inlineImagePrompts.length)})
              </span>
              {promptDraft.inlineImagePrompts.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={p}
                    onChange={(e) => {
                      const next = [...promptDraft.inlineImagePrompts];
                      next[idx] = e.target.value;
                      setPromptDraft({ ...promptDraft, inlineImagePrompts: next });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="حذف پرامپت تصویر داخلی"
                    onClick={() =>
                      setPromptDraft({
                        ...promptDraft,
                        inlineImagePrompts: promptDraft.inlineImagePrompts.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-2 rounded-lg border border-border text-error hover:bg-error-soft cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newInlinePrompt}
                  onChange={(e) => setNewInlinePrompt(e.target.value)}
                  placeholder="افزودن پرامپت تصویر داخلی جدید..."
                  className="flex-1 px-3 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newInlinePrompt.trim()) return;
                    setPromptDraft({
                      ...promptDraft,
                      inlineImagePrompts: [
                        ...promptDraft.inlineImagePrompts,
                        newInlinePrompt.trim(),
                      ],
                    });
                    setNewInlinePrompt('');
                  }}
                  className="px-3 py-2 rounded-xl bg-primary-soft text-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
                >
                  افزودن
                </button>
              </div>
            </div>

            {/* SEO & GEO Settings */}
            <div className="pt-3 border-t border-border flex flex-col gap-3">
              <h3 className="font-bold text-[13px] text-text-primary">تنظیمات سئو و GEO</h3>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-secondary">
                  عنوان سئو (Meta Title)
                </span>
                <input
                  type="text"
                  value={promptDraft.metaTitle}
                  onChange={(e) => setPromptDraft({ ...promptDraft, metaTitle: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-secondary">
                  توضیحات سئو (Meta Description)
                </span>
                <textarea
                  rows={2}
                  value={promptDraft.metaDescription}
                  onChange={(e) =>
                    setPromptDraft({ ...promptDraft, metaDescription: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-secondary">نشانی صفحه (Slug)</span>
                <input
                  type="text"
                  dir="ltr"
                  value={promptDraft.slug}
                  onChange={(e) => setPromptDraft({ ...promptDraft, slug: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 text-[12.5px] text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={promptDraft.schemaEnabled}
                  onChange={(e) =>
                    setPromptDraft({ ...promptDraft, schemaEnabled: e.target.checked })
                  }
                  className="accent-primary w-4 h-4"
                />
                <span>تولید خودکار داده ساختاریافته (Schema + FAQ)</span>
              </label>
            </div>
          </div>
        )}
      </Drawer>

      {/* Pillar Add/Edit Modal */}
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
              autoFocus
              value={folderForm.title}
              onChange={(e) => setFolderForm({ ...folderForm, title: e.target.value })}
              placeholder="مثلاً: راهنمای خرید لپ‌تاپ مهندسی"
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">دسته‌بندی والد</span>
            <input
              type="text"
              value={folderForm.parentCategory}
              onChange={(e) => setFolderForm({ ...folderForm, parentCategory: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">خلاصه هدف پیلار</span>
            <textarea
              rows={2}
              value={folderForm.summary}
              onChange={(e) => setFolderForm({ ...folderForm, summary: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setFolderModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره پیلار
            </button>
          </div>
        </form>
      </Modal>

      {/* Cluster Item Add/Edit Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'ویرایش عنوان خوشه' : 'افزودن کلاستر جدید'}
      >
        <form onSubmit={handleSaveItem} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عنوان مقاله / کلاستر</span>
            <input
              type="text"
              required
              autoFocus
              value={itemForm.title}
              onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">نشانی هدف (اختیاری)</span>
            <input
              type="text"
              dir="ltr"
              value={itemForm.targetUrl}
              onChange={(e) => setItemForm({ ...itemForm, targetUrl: e.target.value })}
              placeholder="/blog/my-cluster"
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره کلاستر
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deletingFolder)}
        onClose={() => setDeletingFolder(null)}
        onConfirm={() => deletingFolder && deleteFolder(deletingFolder.id)}
        title="تأیید حذف پیلار"
        itemLabel={deletingFolder?.title ?? ''}
      />

      <ConfirmDeleteModal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() =>
          deletingItem && deleteTopicItem(deletingItem.folderId, deletingItem.item.id)
        }
        title="تأیید حذف کلاستر"
        itemLabel={deletingItem?.item.title ?? ''}
      />
    </AppShell>
  );
}
