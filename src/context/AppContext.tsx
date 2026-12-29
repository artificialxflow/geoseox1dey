'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEMO_ADMIN_USER, INITIAL_SEED_STATE } from '@/data/seed';
import type {
  AccountingInvoice,
  AdminCustomer,
  AiSearchSettings,
  AppState,
  AuthUser,
  BackgroundGenJob,
  BlogPost,
  BrandBook,
  CartPlanItem,
  CartServiceItem,
  ChannelDeliveryMode,
  ChannelStatus,
  CrmInteraction,
  KeywordItem,
  OptimizationLogEntry,
  PageGoal,
  ProjectId,
  PublishChannelId,
  PublishSettings,
  QueueItem,
  ResearchSource,
  ServiceOrder,
  SiteType,
  StudioDocument,
  StudioInlineImage,
  TeamMember,
  ToastMessage,
  TopicFolder,
  TopicItem,
  TopicPromptPack,
} from '@/types';
import { formatJalaliKey, getCurrentTehranTimeText, getTodayJalaliTehran } from '@/utils/jalali';
import { normalizeChannelConnection, resolveChannelStatus } from '@/utils/channelConfig';
import { cleanOneLineText } from '@/utils/llmsTxt';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';
import {
  autoFixStudioDocument,
  buildGoalAwareArticlePrompt,
  getPageGoalMeta,
} from '@/utils/seoAudit';
import { toPersianDigits } from '@/utils/format';

const STORAGE_KEY = 'geoseox_nextjs_proto_v2';

function hasDirectSiteConnection(settings: PublishSettings): boolean {
  return settings.channels.some(
    (ch) => (ch.id === 'wordpress' || ch.id === 'custom-api') && resolveChannelStatus(ch) === 'connected'
  );
}

function buildUpdatedLlmsPublishSettings(prevSettings: PublishSettings): PublishSettings {
  const nowText = getCurrentTehranTimeText();
  const autoPushReady = prevSettings.llmsAutoPush && hasDirectSiteConnection(prevSettings);
  return {
    ...prevSettings,
    llmsLastUpdatedText: nowText,
    llmsSyncStatus: autoPushReady ? 'synced' : 'pending',
    llmsLastPushedText: autoPushReady ? nowText : prevSettings.llmsLastPushedText,
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ک';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}‌${parts[1][0]}`;
}

export interface BackgroundGenTopicInput {
  id: string;
  folderId: string;
  title: string;
  folderTitle: string;
  folderParent: string;
  featuredImagePrompt?: string;
}

export interface BackgroundGenOptions {
  mode: 'selective' | 'auto-all';
  topics: BackgroundGenTopicInput[];
  targets: {
    article: boolean;
    cover: boolean;
    inlineImages: boolean;
    seoLlms: boolean;
  };
  autoEnqueueOnFinish: boolean;
}

export interface AppContextValue {
  state: AppState;
  hydrated: boolean;
  toasts: ToastMessage[];
  backgroundGenJob: BackgroundGenJob;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Auth simulation
  login: (email: string, fullName?: string) => void;
  register: (fullName: string, email: string) => void;
  loginDemo: () => void;
  logout: () => void;

  // Project & Setup (Steps 1 & 2)
  switchProject: (projectId: ProjectId) => void;
  updateSiteType: (siteType: SiteType) => void;
  updateBrandBook: (brandBook: BrandBook) => void;

  // Keywords & GSC (Step 3)
  addKeyword: (item: Omit<KeywordItem, 'id'>) => void;
  addKeywordsBulk: (items: Array<Omit<KeywordItem, 'id'>>) => void;
  updateKeyword: (id: string, patch: Partial<Omit<KeywordItem, 'id'>>) => void;
  deleteKeyword: (id: string) => void;
  toggleKeywordSelect: (id: string) => void;
  syncSearchConsole: () => void;
  recordGscUpload: (
    files: Array<'Queries.csv' | 'Pages.csv' | 'Chart.csv'>,
    stats?: { totalClicks?: number; totalImpressions?: number }
  ) => void;

  // Folders & Clusters (Step 4)
  addFolder: (folder: Omit<TopicFolder, 'id' | 'items'>) => void;
  updateFolder: (id: string, patch: Partial<Omit<TopicFolder, 'id' | 'items'>>) => void;
  deleteFolder: (id: string) => void;
  addTopicItem: (folderId: string, item: Omit<TopicItem, 'id'>) => void;
  updateTopicItem: (
    folderId: string,
    itemId: string,
    patch: Partial<Omit<TopicItem, 'id'>>,
    silent?: boolean
  ) => void;
  deleteTopicItem: (folderId: string, itemId: string) => void;
  promoteClusterToPillar: (
    sourceFolderId: string,
    itemId: string,
    newPillarTitle: string,
    starterClusterTitles: string[]
  ) => string | null;
  addSuggestedFolders: (folders: TopicFolder[]) => void;
  setSelectedTopicIds: (ids: string[]) => void;
  toggleTopicSelection: (topicId: string) => void;
  toggleFolderTopicsSelection: (folderId: string) => void;
  bulkUpdateTopicStatus: (topicIds: string[], target: 'approved' | 'ready' | 'review') => void;
  applyWebResearchResults: (updatedFolders: TopicFolder[], activityText: string) => void;
  mergeDoorwayTopics: (
    sourceFolderId: string,
    sourceItemId: string,
    targetFolderId: string,
    targetItemId: string
  ) => void;
  reangleDoorwayTopic: (folderId: string, itemId: string, newTitle: string) => void;

  // Studio (Step 4)
  updateStudioDoc: (patch: Partial<StudioDocument>) => void;
  setStudioPageGoal: (pageGoal: PageGoal) => void;
  runStudioAutoFix: () => { scoreBefore: number; scoreAfter: number; fixedIssues: string[] };
  startBackgroundGeneration: (options: BackgroundGenOptions) => void;
  loadTopicIntoStudio: (
    title: string,
    folderPath?: string,
    promptPack?: TopicPromptPack,
    researchSource?: ResearchSource,
    meta?: {
      topicId?: string;
      isPillar?: boolean;
      isReadyOrApproved?: boolean;
      pageGoal?: PageGoal;
    }
  ) => void;
  saveStudioToQueue: (scheduledDateJalali?: string, scheduledTime?: string) => void;
  publishStudioNow: () => void;

  // Assistant proactive scenario execution
  executeAssistantScenario: (
    scenario: 'quick_win_refresh' | 'topic_authority_3level' | 'multichannel_feedback_publish',
    customTopic?: string
  ) => { href: string; summary: string };

  // Publishing (Step 5 & 6)
  updatePublishSettings: (patch: Partial<PublishSettings>) => void;
  toggleLlmsAutoPush: (enabled: boolean) => void;
  pushLlmsTxtNow: () => { ok: boolean; reason?: 'no-connection' };
  toggleChannelConnection: (channelId: PublishChannelId) => void;
  updateChannelConfig: (
    channelId: PublishChannelId,
    payload: {
      mode: ChannelDeliveryMode;
      status: ChannelStatus;
      config: Record<string, string>;
      handle?: string;
    }
  ) => void;
  addQueueItem: (item: Omit<QueueItem, 'id'>) => void;
  enqueueBatchItems: (items: Array<Omit<QueueItem, 'id'>>) => void;
  updateQueueItem: (id: string, patch: Partial<Omit<QueueItem, 'id'>>) => void;
  updatePublishedSiteItem: (
    id: string,
    patch: { title: string; siteStatus: 'draft' | 'published'; targetUrl?: string; note?: string }
  ) => void;
  deleteQueueItem: (id: string) => void;
  runQueueNow: () => void;
  retryQueueItem: (id: string) => void;
  saveQueueFeedback: (id: string, feedbackNote: string) => void;

  // Cart & Checkout (subscription plans only)
  setCartPlan: (plan: CartPlanItem | null) => void;
  addCartService: (service: CartServiceItem) => void;
  removeCartService: (serviceId: string) => void;
  clearCart: () => void;
  checkoutCart: (contact: {
    brandName: string;
    siteUrl: string;
    phone: string;
    email: string;
    notes: string;
    dueDateJalali: string;
  }) => ServiceOrder | null;

  // Services & Orders
  addOrder: (
    order: Omit<ServiceOrder, 'id' | 'code' | 'status' | 'deliveryLabel' | 'createdAtJalali'>
  ) => ServiceOrder;
  updateOrder: (id: string, patch: Partial<Omit<ServiceOrder, 'id'>>) => void;
  deleteOrder: (id: string) => void;
  approveOrder: (id: string) => void;

  // Admin Customers
  addCustomer: (customer: Omit<AdminCustomer, 'id'>) => void;
  updateCustomer: (id: string, patch: Partial<Omit<AdminCustomer, 'id'>>) => void;
  deleteCustomer: (id: string) => void;

  // Admin Team
  addTeamMember: (member: Omit<TeamMember, 'id' | 'initials'>) => void;
  updateTeamMember: (
    id: string,
    patch: Partial<Omit<TeamMember, 'id'>>
  ) => { ok: boolean; error?: string };
  deleteTeamMember: (id: string) => { ok: boolean; error?: string };

  // CRM Interactions & Accounting Invoices
  addCrmInteraction: (item: Omit<CrmInteraction, 'id'>) => void;
  deleteCrmInteraction: (id: string) => void;
  addInvoice: (item: Omit<AccountingInvoice, 'id'>) => void;
  updateInvoice: (id: string, patch: Partial<Omit<AccountingInvoice, 'id'>>) => void;
  deleteInvoice: (id: string) => void;

  // Dynamic Blog CRUD
  addBlogPost: (post: BlogPost) => void;
  updateBlogPost: (slug: string, patch: Partial<BlogPost>) => void;
  deleteBlogPost: (slug: string) => void;

  // AI & Search Settings
  updateAiSettings: (patch: Partial<AiSearchSettings>) => void;
}

export const LAST_ADMIN_ERROR = 'حداقل یک مدیر کل فعال باید در سیستم باقی بماند.';

const AppContext = createContext<AppContextValue | null>(null);

const INITIAL_BG_JOB: BackgroundGenJob = {
  running: false,
  mode: 'selective',
  completed: 0,
  total: 0,
  currentTitle: '',
  topicIds: [],
  topicStatuses: {},
  autoEnqueueOnFinish: false,
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_SEED_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backgroundGenJob, setBackgroundGenJob] = useState<BackgroundGenJob>(INITIAL_BG_JOB);
  const bgTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      bgTimersRef.current.forEach((id) => window.clearTimeout(id));
      bgTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          workflowProgress: {
            ...prev.workflowProgress,
            ...(parsed.workflowProgress ?? {}),
          },
          projects: {
            laptopmarket: {
              ...prev.projects.laptopmarket,
              ...(parsed.projects?.laptopmarket ?? {}),
            },
            techguide: {
              ...prev.projects.techguide,
              ...(parsed.projects?.techguide ?? {}),
            },
          },
          brandBooks: { ...prev.brandBooks, ...(parsed.brandBooks ?? {}) },
          gscUploadStatus: {
            ...prev.gscUploadStatus,
            ...(parsed.gscUploadStatus ?? {}),
            uploadedFiles: Array.isArray(parsed.gscUploadStatus?.uploadedFiles)
              ? parsed.gscUploadStatus.uploadedFiles
              : prev.gscUploadStatus.uploadedFiles,
          },
          optimizationLogs: Array.isArray(parsed.optimizationLogs)
            ? parsed.optimizationLogs
            : prev.optimizationLogs,
          studioDoc: {
            ...prev.studioDoc,
            ...(parsed.studioDoc ?? {}),
            pageGoal: parsed.studioDoc?.pageGoal ?? prev.studioDoc.pageGoal ?? 'blog_guide',
          },
          publishSettings: {
            ...prev.publishSettings,
            ...(parsed.publishSettings ?? {}),
            publishMode: parsed.publishSettings?.publishMode ?? prev.publishSettings.publishMode,
            llmsAutoPush: parsed.publishSettings?.llmsAutoPush ?? prev.publishSettings.llmsAutoPush,
            llmsSyncStatus:
              parsed.publishSettings?.llmsSyncStatus ?? prev.publishSettings.llmsSyncStatus,
            llmsLastUpdatedText:
              parsed.publishSettings?.llmsLastUpdatedText ??
              prev.publishSettings.llmsLastUpdatedText,
            llmsLastPushedText:
              parsed.publishSettings?.llmsLastPushedText ?? prev.publishSettings.llmsLastPushedText,
            channels: (parsed.publishSettings?.channels ?? prev.publishSettings.channels).map(
              normalizeChannelConnection
            ),
          },
          cart: {
            plan: parsed.cart?.plan ?? prev.cart.plan,
            // Shopping cart is strictly reserved for subscription plans
            services: [],
          },
          crmInteractions: parsed.crmInteractions ?? prev.crmInteractions,
          invoices: parsed.invoices ?? prev.invoices,
          blogPosts:
            parsed.blogPosts && parsed.blogPosts.length > 0
              ? parsed.blogPosts
              : prev.blogPosts,
          selectedTopicIds: Array.isArray(parsed.selectedTopicIds)
            ? parsed.selectedTopicIds
            : [],
          aiSettings: {
            ...prev.aiSettings,
            ...(parsed.aiSettings ?? {}),
            providers: parsed.aiSettings?.providers?.length
              ? parsed.aiSettings.providers
              : prev.aiSettings.providers,
          },
        }));
      }
    } catch {
      // Ignore corrupt storage entries and fall back to seed
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = makeId('toast');
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    // Single-slot calm Toast policy: replace previous toast instead of stacking
    setToasts([{ id, text, tone }]);
    const durationMs = tone === 'error' || tone === 'warning' ? 7000 : 3500;
    toastTimerRef.current = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const pushActivity = useCallback((prev: AppState, text: string) => {
    const todayKey = formatJalaliKey(getTodayJalaliTehran());
    return [
      {
        id: makeId('act'),
        text,
        timeAgo: 'همین لحظه',
        createdAtJalali: todayKey,
      },
      ...prev.activities.slice(0, 11),
    ];
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_SEED_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify('داده‌های نمونه با موفقیت بازنشانی شدند.', 'info');
  }, [notify]);

  // Auth
  const login = useCallback(
    (email: string, fullName?: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const matchedAdmin = state.team.find(
        (tm) =>
          tm.email.trim().toLowerCase() === normalizedEmail &&
          tm.accessLevel === 'مدیر کل' &&
          tm.isActive
      );
      const user: AuthUser = {
        id: makeId('usr'),
        fullName:
          fullName?.trim() ||
          matchedAdmin?.name ||
          email.split('@')[0] ||
          'کاربر جئوسئوایکس',
        email: email.trim(),
        role: matchedAdmin ? 'ADMIN' : 'USER',
      };
      setState((prev) => ({
        ...prev,
        authUser: user,
        activities: pushActivity(prev, `ورود کاربر «${user.fullName}» به فضای کاری.`),
      }));
      notify(`خوش آمدید، ${user.fullName}.`);
    },
    [notify, pushActivity, state.team]
  );

  const register = useCallback(
    (fullName: string, email: string) => {
      const user: AuthUser = {
        id: makeId('usr'),
        fullName: fullName.trim(),
        email: email.trim(),
        role: 'USER',
      };
      setState((prev) => ({
        ...prev,
        authUser: user,
        activities: pushActivity(prev, `ثبت‌نام حساب جدید برای «${user.fullName}».`),
      }));
      notify('حساب کاربری شما با موفقیت ساخته شد.');
    },
    [notify, pushActivity]
  );

  const loginDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      authUser: DEMO_ADMIN_USER,
    }));
    notify('ورود با حساب دمو مدیر کل (علی محمدی) انجام شد.');
  }, [notify]);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, authUser: null }));
    notify('از حساب کاربری خارج شدید.', 'info');
  }, [notify]);

  // Project & Setup
  const switchProject = useCallback(
    (projectId: ProjectId) => {
      setState((prev) => ({ ...prev, activeProjectId: projectId }));
      const targetName =
        projectId === 'laptopmarket' ? 'لپ‌تاپ‌مارکت' : 'مجله راهنمای خرید فناوری';
      notify(`پروژه فعال به «${targetName}» تغییر یافت.`, 'info');
    },
    [notify]
  );

  const updateSiteType = useCallback(
    (siteType: SiteType) => {
      setState((prev) => {
        const pid = prev.activeProjectId;
        return {
          ...prev,
          projects: {
            ...prev.projects,
            [pid]: { ...prev.projects[pid], siteType },
          },
          activities: pushActivity(prev, `تغییر نوع سایت پروژه به «${siteType}».`),
        };
      });
      notify(`نوع سایت به «${siteType}» به‌روزرسانی شد.`);
    },
    [notify, pushActivity]
  );

  const updateBrandBook = useCallback(
    (brandBook: BrandBook) => {
      setState((prev) => {
        const pid = prev.activeProjectId;
        return {
          ...prev,
          workflowProgress: {
            ...prev.workflowProgress,
            brandBookCompleted: true,
          },
          brandBooks: {
            ...prev.brandBooks,
            [pid]: brandBook,
          },
          activities: pushActivity(prev, `ذخیره تغییرات کتابچه برند «${prev.projects[pid].name}».`),
        };
      });
      notify('کتابچه برند با موفقیت ذخیره شد.');
    },
    [notify, pushActivity]
  );

  // Keywords CRUD
  const addKeyword = useCallback(
    (item: Omit<KeywordItem, 'id'>) => {
      const next: KeywordItem = { ...item, id: makeId('kw') };
      setState((prev) => ({
        ...prev,
        workflowProgress: {
          ...prev.workflowProgress,
          keywordsCompleted: true,
        },
        keywords: [next, ...prev.keywords],
        activities: pushActivity(prev, `افزودن کلیدواژه جدید «${item.keyword}».`),
      }));
      notify('کلیدواژه جدید با موفقیت افزوده شد.');
    },
    [notify, pushActivity]
  );

  const updateKeyword = useCallback(
    (id: string, patch: Partial<Omit<KeywordItem, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        keywords: prev.keywords.map((kw) => (kw.id === id ? { ...kw, ...patch } : kw)),
      }));
      notify('اطلاعات کلیدواژه ویرایش شد.');
    },
    [notify]
  );

  const deleteKeyword = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.keywords.find((kw) => kw.id === id);
        return {
          ...prev,
          keywords: prev.keywords.filter((kw) => kw.id !== id),
          activities: target
            ? pushActivity(prev, `حذف کلیدواژه «${target.keyword}».`)
            : prev.activities,
        };
      });
      notify('کلیدواژه با موفقیت حذف شد.', 'info');
    },
    [notify, pushActivity]
  );

  const toggleKeywordSelect = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      keywords: prev.keywords.map((kw) =>
        kw.id === id ? { ...kw, selected: !kw.selected } : kw
      ),
    }));
  }, []);

  const syncSearchConsole = useCallback(() => {
    const syncText = getCurrentTehranTimeText();
    setState((prev) => ({
      ...prev,
      workflowProgress: {
        ...prev.workflowProgress,
        keywordsCompleted: true,
      },
      lastSyncTime: syncText,
      activities: pushActivity(
        prev,
        `همگام‌سازی سرچ کنسول گوگل برای «${prev.projects[prev.activeProjectId].name}».`
      ),
    }));
    notify('داده‌های سرچ کنسول گوگل با موفقیت همگام‌سازی شد.');
  }, [notify, pushActivity]);

  // Folders & Topic Clusters CRUD
  const addFolder = useCallback(
    (folder: Omit<TopicFolder, 'id' | 'items'>) => {
      const next: TopicFolder = { ...folder, id: makeId('fld'), items: [] };
      setState((prev) => ({
        ...prev,
        folders: [next, ...prev.folders],
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(prev, `ایجاد پوشه موضوعی جدید «${folder.title}».`),
      }));
      notify('پوشه موضوعی جدید ایجاد شد.');
    },
    [notify, pushActivity]
  );

  const updateFolder = useCallback(
    (id: string, patch: Partial<Omit<TopicFolder, 'id' | 'items'>>) => {
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
      }));
      notify('پوشه موضوعی با موفقیت ویرایش شد.');
    },
    [notify]
  );

  const deleteFolder = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.folders.find((f) => f.id === id);
        const removedIds = new Set(target?.items.map((it) => it.id) ?? []);
        return {
          ...prev,
          folders: prev.folders.filter((f) => f.id !== id),
          selectedTopicIds: prev.selectedTopicIds.filter((tid) => !removedIds.has(tid)),
          publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
          activities: target
            ? pushActivity(prev, `حذف پوشه موضوعی «${target.title}».`)
            : prev.activities,
        };
      });
      notify('پوشه موضوعی حذف شد.', 'info');
    },
    [notify, pushActivity]
  );

  const addTopicItem = useCallback(
    (folderId: string, item: Omit<TopicItem, 'id'>) => {
      const next: TopicItem = { ...item, id: makeId('top') };
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === folderId
            ? {
                ...f,
                pagesCount: f.pagesCount + 1,
                items: [next, ...f.items],
              }
            : f
        ),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(prev, `افزودن عنوان «${item.title}» به درخت موضوعی.`),
      }));
      notify('عنوان جدید به پوشه افزوده شد.');
    },
    [notify, pushActivity]
  );

  const updateTopicItem = useCallback(
    (
      folderId: string,
      itemId: string,
      patch: Partial<Omit<TopicItem, 'id'>>,
      silent = false
    ) => {
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === folderId
            ? {
                ...f,
                items: f.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
              }
            : f
        ),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
      }));
      if (!silent) {
        notify('عنوان خوشه به‌روزرسانی شد.');
      }
    },
    [notify]
  );

  const promoteClusterToPillar = useCallback(
    (
      sourceFolderId: string,
      itemId: string,
      newPillarTitle: string,
      starterClusterTitles: string[]
    ): string | null => {
      const trimmedTitle = newPillarTitle.trim();
      if (!trimmedTitle) return null;
      const newFolderId = makeId('fld-prom');
      const cleanedStarters = starterClusterTitles.map((t) => t.trim()).filter(Boolean);

      setState((prev) => {
        const sourceFolder = prev.folders.find((f) => f.id === sourceFolderId);
        const targetItem = sourceFolder?.items.find((it) => it.id === itemId);
        if (!sourceFolder || !targetItem) return prev;

        const promotedPillarItem: TopicItem = {
          ...targetItem,
          type: 'pillar',
          title: trimmedTitle,
        };

        const starterItems: TopicItem[] = cleanedStarters.map((title) => ({
          id: makeId('top'),
          type: 'cluster',
          title,
          status: 'needs-content',
          researchSource: targetItem.researchSource ?? sourceFolder.researchSource ?? 'perplexity',
        }));

        const newFolder: TopicFolder = {
          id: newFolderId,
          title: trimmedTitle,
          parentCategory: sourceFolder.parentCategory,
          coverageLabel: 'ارتقایافته از کلاستر',
          coverageLevel: 'medium',
          keywordsCount: Math.max(3, starterItems.length + 2),
          pagesCount: 1 + starterItems.length,
          summary: `پیلار مستقل ارتقایافته از کلاستر «${targetItem.title}» با زیرمجموعه‌های تخصصی.`,
          researchSource: targetItem.researchSource ?? sourceFolder.researchSource ?? 'perplexity',
          categoryTag: sourceFolder.categoryTag,
          items: [promotedPillarItem, ...starterItems],
        };

        const updatedFolders = prev.folders.map((f) =>
          f.id === sourceFolderId
            ? {
                ...f,
                pagesCount: Math.max(0, f.pagesCount - 1),
                items: f.items.filter((it) => it.id !== itemId),
              }
            : f
        );

        return {
          ...prev,
          folders: [newFolder, ...updatedFolders],
          publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
          activities: pushActivity(
            prev,
            `ارتقای کلاستر «${targetItem.title}» به پیلار مستقل «${trimmedTitle}».`
          ),
        };
      });

      notify(`«${trimmedTitle}» با موفقیت به پیلار مستقل ارتقا یافت.`);
      return newFolderId;
    },
    [notify, pushActivity]
  );

  const deleteTopicItem = useCallback(
    (folderId: string, itemId: string) => {
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === folderId
            ? {
                ...f,
                pagesCount: Math.max(0, f.pagesCount - 1),
                items: f.items.filter((it) => it.id !== itemId),
              }
            : f
        ),
        selectedTopicIds: prev.selectedTopicIds.filter((tid) => tid !== itemId),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
      }));
      notify('عنوان از پوشه حذف شد.', 'info');
    },
    [notify]
  );

  const setSelectedTopicIds = useCallback((ids: string[]) => {
    setState((prev) => ({
      ...prev,
      selectedTopicIds: Array.from(new Set(ids)),
    }));
  }, []);

  const toggleTopicSelection = useCallback((topicId: string) => {
    setState((prev) => {
      const exists = prev.selectedTopicIds.includes(topicId);
      return {
        ...prev,
        selectedTopicIds: exists
          ? prev.selectedTopicIds.filter((id) => id !== topicId)
          : [...prev.selectedTopicIds, topicId],
      };
    });
  }, []);

  const toggleFolderTopicsSelection = useCallback((folderId: string) => {
    setState((prev) => {
      const folder = prev.folders.find((f) => f.id === folderId);
      if (!folder || folder.items.length === 0) return prev;
      const folderItemIds = folder.items.map((it) => it.id);
      const allSelected = folderItemIds.every((id) => prev.selectedTopicIds.includes(id));
      if (allSelected) {
        const removeSet = new Set(folderItemIds);
        return {
          ...prev,
          selectedTopicIds: prev.selectedTopicIds.filter((id) => !removeSet.has(id)),
        };
      }
      return {
        ...prev,
        selectedTopicIds: Array.from(new Set([...prev.selectedTopicIds, ...folderItemIds])),
      };
    });
  }, []);

  const bulkUpdateTopicStatus = useCallback(
    (topicIds: string[], target: 'approved' | 'ready' | 'review') => {
      if (topicIds.length === 0) return;
      const targetSet = new Set(topicIds);
      const labels: Record<'approved' | 'ready' | 'review', string> = {
        approved: 'تأییدشده',
        ready: 'آماده',
        review: 'نیاز به بازبینی',
      };
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((folder) => ({
          ...folder,
          items: folder.items.map((item) => {
            if (!targetSet.has(item.id)) return item;
            if (target === 'approved') {
              return {
                ...item,
                promptPack: {
                  articlePrompt:
                    item.promptPack?.articlePrompt ??
                    `یک مقاله تخصصی و فارسی با موضوع «${item.title}» همراه با پاسخ کوتاه مستقیم و جدول مقایسه بنویس.`,
                  featuredImagePrompt:
                    item.promptPack?.featuredImagePrompt ??
                    `تصویر کاور مدرن، روشن و حرفه‌ای برای مقاله «${item.title}» بدون متن اضافه.`,
                  inlineImagePrompts:
                    item.promptPack?.inlineImagePrompts ?? [
                      `اینفوگرافیک مقایسه معیارهای اصلی درباره «${item.title}»`,
                    ],
                  metaTitle: item.promptPack?.metaTitle ?? `${item.title} | راهنمای تخصصی`,
                  metaDescription:
                    item.promptPack?.metaDescription ??
                    `بررسی کامل «${item.title}» همراه با جدول مقایسه، نکات کاربردی و سؤالات متداول.`,
                  slug:
                    item.promptPack?.slug ??
                    `article-${item.id.replace(/[^a-z0-9-]/gi, '').toLowerCase()}`,
                  directAnswer:
                    item.promptPack?.directAnswer ??
                    `برای انتخاب بهتر در موضوع «${item.title}»، ابتدا نیاز و بودجه خود را مشخص کنید و معیارهای کلیدی را مقایسه نمایید.`,
                  schemaEnabled: item.promptPack?.schemaEnabled ?? true,
                  approved: true,
                  updatedAtText: 'تأیید گروهی',
                },
              };
            }
            if (target === 'ready') {
              return {
                ...item,
                status: 'published',
              };
            }
            return {
              ...item,
              status: 'needs-content',
              promptPack: item.promptPack
                ? { ...item.promptPack, approved: false, updatedAtText: 'نیاز به بازبینی' }
                : undefined,
            };
          }),
        })),
        workflowProgress: {
          ...prev.workflowProgress,
          clustersCompleted: true,
        },
        activities: pushActivity(
          prev,
          `تغییر وضعیت گروهی ${topicIds.length} موضوع به «${labels[target]}».`
        ),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
      }));
      notify(`وضعیت ${topicIds.length} مورد به «${labels[target]}» تغییر یافت.`);
    },
    [notify, pushActivity]
  );

  const applyWebResearchResults = useCallback(
    (updatedFolders: TopicFolder[], activityText: string) => {
      setState((prev) => ({
        ...prev,
        folders: updatedFolders,
        workflowProgress: {
          ...prev.workflowProgress,
          clustersCompleted: true,
        },
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(prev, activityText),
      }));
    },
    [pushActivity]
  );

  // Studio
  const updateStudioDoc = useCallback((patch: Partial<StudioDocument>) => {
    setState((prev) => {
      const nextDoc: StudioDocument = {
        ...prev.studioDoc,
        ...patch,
        lastSavedText: 'همین لحظه ذخیره شد',
      };

      const affectsLlms =
        patch.hasLlmsTxt !== undefined ||
        patch.llmsOneLiner !== undefined ||
        patch.title !== undefined ||
        patch.slug !== undefined ||
        patch.directAnswer !== undefined ||
        patch.metaDescription !== undefined ||
        patch.markdownBody !== undefined;

      // Keep matched TopicItem in folders synchronized with Studio llms.txt & SEO edits
      const nextFolders = affectsLlms
        ? prev.folders.map((folder) => ({
            ...folder,
            items: folder.items.map((item) => {
              const matched =
                (nextDoc.linkedTopicId && item.id === nextDoc.linkedTopicId) ||
                item.title.trim() === prev.studioDoc.title.trim();
              if (!matched) return item;

              const existingPack: TopicPromptPack = item.promptPack ?? {
                articlePrompt: nextDoc.articlePrompt || `مقاله تخصصی درباره «${nextDoc.title}»`,
                featuredImagePrompt: nextDoc.imagePrompt || nextDoc.title,
                inlineImagePrompts: nextDoc.inlineImagePrompts ?? [],
                metaTitle: nextDoc.metaTitle || nextDoc.title,
                metaDescription: nextDoc.metaDescription || '',
                slug: nextDoc.slug || item.id,
                directAnswer: nextDoc.directAnswer || '',
                schemaEnabled: nextDoc.hasSchema,
                approved: Boolean(nextDoc.promptsApproved),
              };

              return {
                ...item,
                promptPack: {
                  ...existingPack,
                  metaTitle: nextDoc.metaTitle || existingPack.metaTitle,
                  metaDescription: nextDoc.metaDescription || existingPack.metaDescription,
                  slug: nextDoc.slug || existingPack.slug,
                  directAnswer: nextDoc.directAnswer || existingPack.directAnswer,
                  schemaEnabled: nextDoc.hasSchema,
                  includeInLlms: nextDoc.hasLlmsTxt,
                  llmsOneLiner: nextDoc.llmsOneLiner ?? existingPack.llmsOneLiner,
                },
              };
            }),
          }))
        : prev.folders;

      return {
        ...prev,
        studioDoc: nextDoc,
        folders: nextFolders,
        publishSettings: affectsLlms
          ? buildUpdatedLlmsPublishSettings(prev.publishSettings)
          : prev.publishSettings,
      };
    });
  }, []);

  const loadTopicIntoStudio = useCallback(
    (
      title: string,
      folderPath?: string,
      promptPack?: TopicPromptPack,
      researchSource?: ResearchSource,
      meta?: {
        topicId?: string;
        isPillar?: boolean;
        isReadyOrApproved?: boolean;
        pageGoal?: PageGoal;
      }
    ) => {
      setState((prev) => {
        const defaultIncluded =
          promptPack && typeof promptPack.includeInLlms === 'boolean'
            ? promptPack.includeInLlms
            : Boolean(meta?.isPillar || meta?.isReadyOrApproved || promptPack?.approved);

        const defaultOneLiner =
          promptPack?.llmsOneLiner?.trim() ||
          cleanOneLineText(
            promptPack?.directAnswer || promptPack?.metaDescription,
            `راهنمای تخصصی درباره «${title}» در ${prev.projects[prev.activeProjectId].name}.`
          );

        const resolvedGoal: PageGoal = meta?.pageGoal || prev.studioDoc.pageGoal || 'blog_guide';
        const brandBook = prev.brandBooks[prev.activeProjectId];

        return {
          ...prev,
          studioDoc: {
            ...prev.studioDoc,
            id: makeId('doc'),
            linkedTopicId: meta?.topicId,
            title,
            pageGoal: resolvedGoal,
            folderPath: folderPath || prev.studioDoc.folderPath,
            researchSource: researchSource ?? prev.studioDoc.researchSource ?? 'perplexity',
            articlePrompt:
              promptPack?.articlePrompt ??
              buildGoalAwareArticlePrompt({
                title,
                pageGoal: resolvedGoal,
                brandBook,
              }),
            imagePrompt: promptPack?.featuredImagePrompt ?? prev.studioDoc.imagePrompt,
            inlineImagePrompts:
              promptPack?.inlineImagePrompts ?? prev.studioDoc.inlineImagePrompts ?? [],
            metaTitle: promptPack?.metaTitle || title,
            metaDescription: promptPack?.metaDescription || prev.studioDoc.metaDescription,
            slug: promptPack?.slug || prev.studioDoc.slug,
            directAnswer: promptPack?.directAnswer || prev.studioDoc.directAnswer,
            hasSchema: promptPack?.schemaEnabled ?? prev.studioDoc.hasSchema,
            hasLlmsTxt: defaultIncluded,
            llmsOneLiner: defaultOneLiner,
            promptsApproved: promptPack?.approved ?? false,
            generatedFlags: {
              article: false,
              cover: false,
              inlineImages: false,
              seoLlms: false,
            },
            inlineImages: [],
            lastSavedText: promptPack?.approved
              ? 'پرامپت‌های تأییدشده بارگذاری شد'
              : 'بارگذاری‌شده از درخت موضوعی',
          },
        };
      });
      notify(`موضوع و پرامپت‌های «${title}» در استودیو بارگذاری شد.`, 'info');
    },
    [notify]
  );

  const recordGscUpload = useCallback(
    (
      files: Array<'Queries.csv' | 'Pages.csv' | 'Chart.csv'>,
      stats?: { totalClicks?: number; totalImpressions?: number }
    ) => {
      const nowText = getCurrentTehranTimeText();
      setState((prev) => {
        const merged = Array.from(new Set([...prev.gscUploadStatus.uploadedFiles, ...files]));
        return {
          ...prev,
          lastSyncTime: nowText,
          workflowProgress: { ...prev.workflowProgress, keywordsCompleted: true },
          gscUploadStatus: {
            hasUploadedFiles: merged.length > 0,
            uploadedFiles: merged,
            lastUploadedText: nowText,
            totalClicks: stats?.totalClicks ?? prev.gscUploadStatus.totalClicks,
            totalImpressions: stats?.totalImpressions ?? prev.gscUploadStatus.totalImpressions,
          },
        };
      });
    },
    []
  );

  const setStudioPageGoal = useCallback(
    (pageGoal: PageGoal) => {
      const goalMeta = getPageGoalMeta(pageGoal);
      setState((prev) => {
        const brandBook = prev.brandBooks[prev.activeProjectId];
        const nextPrompt = buildGoalAwareArticlePrompt({
          title: prev.studioDoc.title,
          pageGoal,
          brandBook,
        });
        const nextHeadings =
          pageGoal === 'service_sales'
            ? [
                { id: 'h-s1', text: 'چالش اصلی مشتری و راه‌حل مستقیم ما', checked: true },
                { id: 'h-s2', text: 'مزیت‌های رقابتی و گارانتی خدمات', checked: true },
                { id: 'h-s3', text: 'رفع تردیدها و سؤالات متداول (FAQ)', checked: true },
                { id: 'h-s4', text: 'درخواست مشاوره، استعلام قیمت یا خرید فوری', checked: true },
              ]
            : [
                { id: 'h-b1', text: 'پاسخ کوتاه و جمع‌بندی بی‌طرفانه', checked: true },
                { id: 'h-b2', text: 'معیارهای کلیدی انتخاب بر اساس پژوهش وب', checked: true },
                { id: 'h-b3', text: 'جدول مقایسه گزینه‌ها و ارزش خرید', checked: true },
                { id: 'h-b4', text: 'سؤالات متداول و جمع‌بندی نهایی', checked: true },
              ];
        return {
          ...prev,
          studioDoc: {
            ...prev.studioDoc,
            pageGoal,
            intent: pageGoal === 'service_sales' ? 'تراکنشی' : 'اطلاعاتی',
            articlePrompt: nextPrompt,
            headings: nextHeadings,
            hasFaq: true,
            hasComparisonTable: pageGoal === 'blog_guide',
            lastSavedText: `هدف صفحه به «${goalMeta.shortLabel}» تغییر یافت`,
          },
        };
      });
      notify(`هدف صفحه به «${goalMeta.label}» تغییر کرد و پرامپت به‌روزرسانی شد.`, 'info');
    },
    [notify]
  );

  const runStudioAutoFix = useCallback(() => {
    const brandBook = state.brandBooks[state.activeProjectId];
    const result = autoFixStudioDocument(state.studioDoc, brandBook, state.folders);
    const nowText = getCurrentTehranTimeText();
    const todayKey = formatJalaliKey(getTodayJalaliTehran());

    const logEntry: OptimizationLogEntry = {
      id: makeId('opt'),
      documentId: state.studioDoc.id,
      title: state.studioDoc.title,
      pageGoal: state.studioDoc.pageGoal || 'blog_guide',
      scoreBefore: result.scoreBefore,
      scoreAfter: result.scoreAfter,
      fixedIssues: result.fixedIssues,
      timestampText: nowText,
      createdAtJalali: todayKey,
    };

    setState((prev) => ({
      ...prev,
      studioDoc: {
        ...result.updatedDoc,
        lastSavedText: `اصلاح خودکار تا امتیاز ${toPersianDigits(result.scoreAfter)} در ${nowText}`,
      },
      optimizationLogs: [logEntry, ...prev.optimizationLogs].slice(0, 30),
      publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
      activities: pushActivity(
        prev,
        `اصلاح خودکار سئو و GEO برای «${logEntry.title}» (امتیاز ${toPersianDigits(result.scoreBefore)} ← ${toPersianDigits(result.scoreAfter)}).`
      ),
    }));

    notify(
      `اصلاح خودکار انجام شد: امتیاز صفحه از ${toPersianDigits(result.scoreBefore)} به ${toPersianDigits(result.scoreAfter)} ارتقا یافت و در لاگ بهینه‌سازی ثبت شد.`,
      'success'
    );

    return {
      scoreBefore: result.scoreBefore,
      scoreAfter: result.scoreAfter,
      fixedIssues: result.fixedIssues,
    };
  }, [notify, pushActivity, state.activeProjectId, state.brandBooks, state.folders, state.studioDoc]);

  const mergeDoorwayTopics = useCallback(
    (
      sourceFolderId: string,
      sourceItemId: string,
      targetFolderId: string,
      targetItemId: string
    ) => {
      let mergedTitle = '';
      let targetTitle = '';
      setState((prev) => {
        const sourceFolder = prev.folders.find((f) => f.id === sourceFolderId);
        const sourceItem = sourceFolder?.items.find((i) => i.id === sourceItemId);
        if (!sourceItem) return prev;
        mergedTitle = sourceItem.title;

        const nextFolders = prev.folders.map((folder) => {
          let items = folder.items;
          if (folder.id === sourceFolderId) {
            items = items.filter((i) => i.id !== sourceItemId);
          }
          if (folder.id === targetFolderId) {
            items = items.map((item) => {
              if (item.id !== targetItemId) return item;
              targetTitle = item.title;
              const mergedSubs = Array.from(
                new Set([
                  ...(item.subtopics || []),
                  sourceItem.title,
                  ...(sourceItem.subtopics || []),
                ])
              ).slice(0, 8);
              return { ...item, subtopics: mergedSubs };
            });
          }
          return { ...folder, items };
        });

        return {
          ...prev,
          folders: nextFolders,
          selectedTopicIds: prev.selectedTopicIds.filter((id) => id !== sourceItemId),
          activities: pushActivity(
            prev,
            `ادغام صفحه تکراری «${mergedTitle}» در صفحه مرجع «${targetTitle || 'موجود'}» (نگهبان درگاهی).`
          ),
        };
      });
      notify('عنوان تکراری با موفقیت در صفحهٔ موجود ادغام شد و از ساخت صفحهٔ درگاهی جلوگیری گردید.', 'success');
    },
    [notify, pushActivity]
  );

  const reangleDoorwayTopic = useCallback(
    (folderId: string, itemId: string, newTitle: string) => {
      const cleanTitle = newTitle.trim();
      if (!cleanTitle) return;
      setState((prev) => {
        const brandBook = prev.brandBooks[prev.activeProjectId];
        return {
          ...prev,
          folders: prev.folders.map((folder) => {
            if (folder.id !== folderId) return folder;
            return {
              ...folder,
              items: folder.items.map((item) => {
                if (item.id !== itemId) return item;
                const goal: PageGoal = item.pageGoal || 'blog_guide';
                return {
                  ...item,
                  title: cleanTitle,
                  doorwayResolvedAngle: cleanTitle,
                  promptPack: item.promptPack
                    ? {
                        ...item.promptPack,
                        articlePrompt: buildGoalAwareArticlePrompt({
                          title: cleanTitle,
                          pageGoal: goal,
                          brandBook,
                          folderTitle: folder.title,
                        }),
                        metaTitle: `${cleanTitle} | ${prev.projects[prev.activeProjectId].name}`,
                      }
                    : item.promptPack,
                };
              }),
            };
          }),
          activities: pushActivity(
            prev,
            `تغییر زاویهٔ موضوعی برای جلوگیری از تکراری شدن: «${cleanTitle}».`
          ),
        };
      });
      notify('زاویهٔ موضوعی جدید اعمال شد و هشدار صفحهٔ تکراری برطرف گردید.', 'success');
    },
    [notify, pushActivity]
  );

  const executeAssistantScenario = useCallback(
    (
      scenario: 'quick_win_refresh' | 'topic_authority_3level' | 'multichannel_feedback_publish',
      customTopic?: string
    ): { href: string; summary: string } => {
      const proj = state.projects[state.activeProjectId];
      const brandBook = state.brandBooks[state.activeProjectId];
      const todayKey = formatJalaliKey(getTodayJalaliTehran());
      const nowText = getCurrentTehranTimeText();

      if (scenario === 'quick_win_refresh') {
        const topOpp = [...state.gscOpportunities].sort(
          (a, b) =>
            b.impressions / Math.max(b.clicks, 1) - a.impressions / Math.max(a.clicks, 1)
        )[0];
        const targetTitle = customTopic || topOpp?.query || state.studioDoc.title;
        setState((prev) => ({
          ...prev,
          studioDoc: {
            ...prev.studioDoc,
            id: makeId('doc'),
            title: targetTitle,
            pageGoal: 'blog_guide',
            metaTitle: `${targetTitle} | راهنمای کامل ${proj.name}`,
            directAnswer:
              'این بخش آمادهٔ بهینه‌سازی پاسخ کوتاه ۴۰ تا ۶۰ کلمه‌ای برای جذب کلیک بیشتر و استناد هوش مصنوعی است.',
            articlePrompt: buildGoalAwareArticlePrompt({
              title: targetTitle,
              pageGoal: 'blog_guide',
              brandBook,
            }),
            lastSavedText: `بارگذاری از سناریوی رشد سریع دستیار (${nowText})`,
          },
          activities: pushActivity(
            prev,
            `اجرای سناریوی رشد سریع دستیار برای اصلاح صفحه «${targetTitle}».`
          ),
        }));
        notify(`صفحه «${targetTitle}» برای اصلاح عنوان سئو و پاسخ کوتاه در استودیو آماده شد.`, 'success');
        return { href: '/studio', summary: `صفحه «${targetTitle}» در استودیو باز شد.` };
      }

      if (scenario === 'topic_authority_3level') {
        const gapKw =
          customTopic ||
          state.keywords.find((k) => k.status === 'نیاز به محتوا' || k.status === 'در انتظار تحلیل')
            ?.keyword ||
          state.gscOpportunities[0]?.query ||
          `راهنمای تخصصی ${proj.name}`;

        const newFolderId = makeId('f-scen');
        const pillarTitle = `راهنمای جامع ${gapKw} (نسخه تخصصی)`;
        const newFolder: TopicFolder = {
          id: newFolderId,
          title: gapKw,
          parentCategory: `سناریوی پوشش موضوعی ${proj.name}`,
          coverageLabel: 'پیشنهاد دستیار هوشمند',
          coverageLevel: 'medium',
          keywordsCount: 4,
          pagesCount: 3,
          summary: `ساخته‌شده از روی شکاف محتوایی و سؤالات واقعی کاربران برای «${gapKw}» با ساختار ۳ سطحی.`,
          researchSource: 'perplexity',
          pageGoal: 'blog_guide',
          items: [
            {
              id: makeId('it'),
              type: 'pillar',
              title: pillarTitle,
              status: 'needs-content',
              pageGoal: 'blog_guide',
              researchSource: 'perplexity',
              subtopics: ['معیارهای انتخاب هوشمندانه', 'مقایسه گزینه‌های بازار', 'سؤالات متداول کاربران'],
            },
            {
              id: makeId('it'),
              type: 'cluster',
              title: `مقایسه معیارهای کلیدی و خطاهای رایج در ${gapKw}`,
              status: 'needs-content',
              pageGoal: 'blog_guide',
              researchSource: 'perplexity',
              subtopics: ['بررسی اشتباهات خریداران', 'جدول مقایسه سریع'],
            },
            {
              id: makeId('it'),
              type: 'cluster',
              title: `مشاوره و انتخاب بهترین گزینه برای ${gapKw}`,
              status: 'needs-content',
              pageGoal: 'service_sales',
              researchSource: 'perplexity',
              subtopics: ['مزیت‌های رقابتی برند', 'رفع تردید و ثبت درخواست'],
            },
          ],
        };

        setState((prev) => ({
          ...prev,
          folders: [newFolder, ...prev.folders],
          workflowProgress: { ...prev.workflowProgress, clustersCompleted: true },
          activities: pushActivity(
            prev,
            `اجرای سناریوی پوشش ۳ سطحی دستیار: افزودن پیلار و ۲ کلاستر برای «${gapKw}».`
          ),
        }));
        notify(`پیلار و ۲ کلاستر جدید برای «${gapKw}» به درخت موضوعی اضافه شد.`, 'success');
        return { href: '/clusters', summary: `پیلار «${gapKw}» به درخت موضوعی افزوده شد.` };
      }

      // Scenario 3: multichannel_feedback_publish
      const feedbackSource = state.queue.find((q) => q.feedbackNote)?.title || state.studioDoc.title;
      const publishTitle = customTopic || `به‌روزرسانی و انتشار چندکاناله: ${feedbackSource}`;
      setState((prev) => {
        const defaultChannelId: PublishChannelId =
          prev.publishSettings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress';
        const newQueueItem: QueueItem = {
          id: makeId('q'),
          title: publishTitle,
          channelId: defaultChannelId,
          platform:
            defaultChannelId === 'custom-api' ? 'درگاه اتصال اختصاصی' : 'وردپرس و ووکامرس',
          scheduledDateJalali: todayKey,
          scheduledTime: prev.publishSettings.scheduleSlots[0] || '14:00',
          status: 'ready',
          siteStatus: prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published',
          attempts: 0,
          maxAttempts: 3,
          note: 'ایجادشده از سناریوی انتشار چندکاناله دستیار هوشمند + همگام‌سازی llms.txt',
        };
        return {
          ...prev,
          queue: [newQueueItem, ...prev.queue],
          publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
          activities: pushActivity(
            prev,
            `اجرای سناریوی انتشار چندکاناله دستیار برای «${publishTitle}» و به‌روزرسانی llms.txt.`
          ),
        };
      });
      notify('سناریوی انتشار چندکاناله در صف زمان‌بندی ثبت و فایل llms.txt به‌روزرسانی شد.', 'success');
      return { href: '/publishing#schedule', summary: 'صف انتشار و llms.txt آماده اجرا شد.' };
    },
    [notify, pushActivity, state]
  );

  const startBackgroundGeneration = useCallback(
    (options: BackgroundGenOptions) => {
      const { mode, topics, targets, autoEnqueueOnFinish } = options;
      if (topics.length === 0) return;

      bgTimersRef.current.forEach((id) => window.clearTimeout(id));
      bgTimersRef.current = [];

      const total = topics.length;
      const initialStatuses: Record<string, 'queued' | 'generating' | 'ready'> = {};
      topics.forEach((t) => {
        initialStatuses[t.id] = 'queued';
      });

      setBackgroundGenJob({
        running: true,
        mode,
        completed: 0,
        total,
        currentTitle: topics[0].title,
        topicIds: topics.map((t) => t.id),
        topicStatuses: initialStatuses,
        autoEnqueueOnFinish,
      });

      const stepMs = Math.max(700, Math.min(1150, Math.round(5200 / Math.max(total, 1))));

      topics.forEach((entry, idx) => {
        const startTimer = window.setTimeout(() => {
          setBackgroundGenJob((prev) => ({
            ...prev,
            running: true,
            completed: idx,
            currentTitle: entry.title,
            topicStatuses: {
              ...prev.topicStatuses,
              [entry.id]: 'generating',
            },
          }));
        }, idx * stepMs + 60);
        bgTimersRef.current.push(startTimer);

        const doneTimer = window.setTimeout(() => {
          setState((prev) => {
            const proj = prev.projects[prev.activeProjectId];
            const bb = prev.brandBooks[prev.activeProjectId];
            const brandLabel = bb.siteName || proj.name;

            const nextFolders = entry.folderId
              ? prev.folders.map((f) =>
                  f.id === entry.folderId
                    ? {
                        ...f,
                        items: f.items.map((it) =>
                          it.id === entry.id ? { ...it, status: 'published' as const } : it
                        ),
                      }
                    : f
                )
              : prev.folders;

            const isLast = idx === total - 1;
            let nextStudioDoc = prev.studioDoc;

            if (isLast) {
              const prevFlags = prev.studioDoc.generatedFlags ?? {
                article: false,
                cover: false,
                inlineImages: false,
                seoLlms: false,
              };
              const nextFlags = { ...prevFlags };
              let patch: Partial<StudioDocument> = {
                title: entry.title,
                linkedTopicId: entry.id,
                folderPath: `${entry.folderParent} > ${entry.folderTitle}`,
                lastSavedText: 'تولید پس‌زمینه تکمیل شد',
              };

              if (targets.article) {
                patch = {
                  ...patch,
                  directAnswer: `پاسخ کوتاه: برای نتیجه مطمئن در موضوع «${entry.title}»، ابتدا نیاز واقعی و بودجه خود را مشخص کنید و سپس بر اساس معیارهای مقایسه و پشتیبانی معتبر در ${brandLabel} انتخاب نهایی را انجام دهید.`,
                  markdownBody: [
                    `## مقدمه و جمع‌بندی سریع`,
                    `این مقاله با هدف پوشش کامل موضوع «${entry.title}» و بر پایه لحن ${bb.tone || 'تخصصی و شفاف'} تولید شده است.`,
                    '',
                    `## معیارهای اصلی برای تصمیم‌گیری`,
                    `- بررسی تناسب ویژگی‌ها با نیاز روزمره کاربر`,
                    `- مقایسه هزینه واقعی در کنار کیفیت ساخت و خدمات پس از فروش`,
                    `- توجه به ضمانت معتبر و پاسخ‌گویی شفاف (${brandLabel})`,
                    '',
                    `## جدول مقایسه سریع گزینه‌ها`,
                    `| معیار | گزینه اقتصادی | گزینه متوازن (پیشنهادی) | گزینه حرفه‌ای |`,
                    `| --- | --- | --- | --- |`,
                    `| کارایی | مناسب کارهای سبک | مناسب استفاده روزمره و کاری | مناسب پروژه‌های سنگین |`,
                    `| ارزش خرید | بالا | بسیار بالا | تخصصی |`,
                    '',
                    `## سؤالات متداول کاربران`,
                    `**۱. بهترین روش انتخاب در موضوع «${entry.title}» چیست؟**`,
                    `مقایسه شفاف مشخصات فنی، ضمانت معتبر و نیاز واقعی کاربر پیش از ثبت تصمیم نهایی.`,
                  ].join('\n'),
                  hasFaq: true,
                  hasComparisonTable: true,
                };
                nextFlags.article = true;
              }

              if (targets.cover) {
                const prompt =
                  entry.featuredImagePrompt?.trim() || prev.studioDoc.imagePrompt || entry.title;
                patch = {
                  ...patch,
                  coverImage: generateEditorialCoverDataUrl(prompt, proj.name, 0),
                  coverFilename: `cover-${prev.studioDoc.slug || Date.now()}.svg`,
                };
                nextFlags.cover = true;
              }

              if (targets.inlineImages) {
                const prompts =
                  prev.studioDoc.inlineImagePrompts && prev.studioDoc.inlineImagePrompts.length > 0
                    ? prev.studioDoc.inlineImagePrompts
                    : [
                        `اینفوگرافیک مقایسه معیارهای کلیدی برای ${entry.title}`,
                        `چک‌لیست انتخاب نهایی در ${brandLabel}`,
                      ];
                const builtInline: StudioInlineImage[] = prompts.map((p, pIdx) => ({
                  id: `inl-${Date.now()}-${pIdx}`,
                  sectionTitle: `تصویر بخش ${pIdx + 1}`,
                  prompt: p,
                  imageUrl: generateEditorialCoverDataUrl(p, proj.name, pIdx + 1),
                }));
                patch = { ...patch, inlineImages: builtInline };
                nextFlags.inlineImages = true;
              }

              if (targets.seoLlms) {
                patch = {
                  ...patch,
                  metaTitle: `${entry.title} | ${brandLabel}`,
                  metaDescription: `بررسی تخصصی «${entry.title}» همراه با پاسخ کوتاه، جدول مقایسه و راهنمای تصمیم‌گیری در ${brandLabel}.`,
                  hasSchema: true,
                  hasLlmsTxt: true,
                  llmsOneLiner: `راهنمای تخصصی و مقایسه معیارهای کلیدی «${entry.title}» در ${brandLabel}.`,
                };
                nextFlags.seoLlms = true;
              }

              nextStudioDoc = {
                ...prev.studioDoc,
                ...patch,
                generatedFlags: nextFlags,
              };
            }

            let nextQueue = prev.queue;
            if (isLast && autoEnqueueOnFinish) {
              const today = formatJalaliKey(getTodayJalaliTehran());
              const slots = prev.publishSettings.scheduleSlots;
              const defaultChannelId: PublishChannelId =
                prev.publishSettings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress';
              const defaultPlatform =
                defaultChannelId === 'custom-api' ? 'سایت اختصاصی (API)' : 'وردپرس و ووکامرس';
              const existingTitles = new Set(prev.queue.map((q) => q.title));
              const newItems: QueueItem[] = topics
                .filter((topic) => !existingTitles.has(topic.title))
                .map((topic, qIdx) => ({
                  id: makeId('q'),
                  title: topic.title,
                  channelId: defaultChannelId,
                  platform: defaultPlatform,
                  scheduledDateJalali: today,
                  scheduledTime: slots[qIdx % Math.max(slots.length, 1)] || '14:00',
                  status: 'ready' as const,
                  siteStatus:
                    prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published',
                  attempts: 0,
                  maxAttempts: 3,
                  note: `تولید در پس‌زمینه از پوشه «${topic.folderTitle}»`,
                }));
              if (newItems.length > 0) {
                nextQueue = [...newItems, ...prev.queue];
              }
            }

            return {
              ...prev,
              folders: nextFolders,
              studioDoc: nextStudioDoc,
              queue: nextQueue,
              publishSettings: isLast
                ? buildUpdatedLlmsPublishSettings(prev.publishSettings)
                : prev.publishSettings,
              activities: isLast
                ? pushActivity(
                    prev,
                    autoEnqueueOnFinish
                      ? `تکمیل تولید پس‌زمینه ${total} مطلب و افزودن به صف انتشار.`
                      : `تکمیل تولید پس‌زمینه ${total} مقاله در استودیو.`
                  )
                : prev.activities,
            };
          });

          const isLast = idx === total - 1;
          setBackgroundGenJob((prev) => ({
            ...prev,
            running: !isLast,
            completed: idx + 1,
            currentTitle: entry.title,
            topicStatuses: {
              ...prev.topicStatuses,
              [entry.id]: 'ready',
            },
            finishedAtText: isLast ? getCurrentTehranTimeText() : prev.finishedAtText,
          }));

          if (isLast) {
            notify(
              autoEnqueueOnFinish
                ? `تولید ${total} مطلب در پس‌زمینه کامل شد و به صف انتشار اضافه گردید.`
                : `تولید ${total} مقاله انتخاب‌شده در پس‌زمینه تکمیل شد و آماده ارسال یا دانلود ZIP است.`,
              'success'
            );
          }
        }, (idx + 1) * stepMs);
        bgTimersRef.current.push(doneTimer);
      });
    },
    [notify, pushActivity]
  );

  const saveStudioToQueue = useCallback(
    (scheduledDateJalali?: string, scheduledTime?: string) => {
      const todayKey = scheduledDateJalali || formatJalaliKey(getTodayJalaliTehran());
      setState((prev) => {
        const nextItem: QueueItem = {
          id: makeId('q'),
          title: prev.studioDoc.title,
          channelId: prev.publishSettings.connectionType,
          platform:
            prev.publishSettings.connectionType === 'wordpress'
              ? 'وردپرس و ووکامرس'
              : 'درگاه اتصال اختصاصی',
          scheduledDateJalali: todayKey,
          scheduledTime: scheduledTime || prev.publishSettings.scheduleSlots[0] || '20:00',
          status: 'ready',
          siteStatus: prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published',
          attempts: 0,
          maxAttempts: 3,
          note: 'افزوده‌شده از استودیوی تولید محتوا',
        };
        return {
          ...prev,
          queue: [nextItem, ...prev.queue],
          activities: pushActivity(prev, `افزودن مقاله «${nextItem.title}» به صف انتشار.`),
        };
      });
      notify('مقاله با موفقیت در صف انتشار زمان‌بندی شد.');
    },
    [notify, pushActivity]
  );

  const publishStudioNow = useCallback(() => {
    const todayKey = formatJalaliKey(getTodayJalaliTehran());
    const nowText = getCurrentTehranTimeText();
    setState((prev) => {
      const pid = prev.activeProjectId;
      const proj = prev.projects[pid];
      const slug = prev.studioDoc.slug || 'new-article';
      const siteStatus = prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published';
      const nextItem: QueueItem = {
        id: makeId('q'),
        title: prev.studioDoc.title,
        channelId: prev.publishSettings.connectionType,
        platform:
          prev.publishSettings.connectionType === 'wordpress'
            ? 'وردپرس و ووکامرس'
            : 'درگاه اتصال اختصاصی',
        scheduledDateJalali: todayKey,
        scheduledTime: 'همین لحظه',
        status: 'published',
        siteStatus,
        lastUpdatedOnSiteText: nowText,
        attempts: 1,
        maxAttempts: 3,
        targetUrl: `https://${proj.domain}/blog/${slug}`,
      };
      return {
        ...prev,
        projects: {
          ...prev.projects,
          [pid]: {
            ...proj,
            quotaUsed: Math.min(proj.quotaUsed + 1, proj.quotaTotal),
          },
        },
        queue: [nextItem, ...prev.queue],
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(
          prev,
          siteStatus === 'draft'
            ? `ذخیره مقاله «${nextItem.title}» به‌عنوان پیش‌نویس روی ${proj.domain}.`
            : `انتشار فوری مقاله «${nextItem.title}» روی ${proj.domain}.`
        ),
      };
    });
    notify('مقاله با موفقیت به سایت ارسال شد.');
  }, [notify, pushActivity]);

  // Publishing & Queue
  const updatePublishSettings = useCallback(
    (patch: Partial<PublishSettings>) => {
      setState((prev) => ({
        ...prev,
        publishSettings: { ...prev.publishSettings, ...patch },
      }));
      notify('تنظیمات اتصال و زمان‌بندی ذخیره شد.');
    },
    [notify]
  );

  const toggleLlmsAutoPush = useCallback(
    (enabled: boolean) => {
      const nowText = getCurrentTehranTimeText();
      setState((prev) => {
        const connected = hasDirectSiteConnection(prev.publishSettings);
        const shouldSyncNow = enabled && connected && prev.publishSettings.llmsSyncStatus === 'pending';
        return {
          ...prev,
          publishSettings: {
            ...prev.publishSettings,
            llmsAutoPush: enabled,
            llmsSyncStatus: shouldSyncNow ? 'synced' : prev.publishSettings.llmsSyncStatus,
            llmsLastPushedText: shouldSyncNow ? nowText : prev.publishSettings.llmsLastPushedText,
          },
          activities: pushActivity(
            prev,
            enabled
              ? 'فعال‌سازی ارسال خودکار فایل llms.txt به سایت پس از هر تغییر محتوا.'
              : 'غیرفعال‌سازی ارسال خودکار فایل llms.txt.'
          ),
        };
      });
      notify(
        enabled
          ? 'ارسال خودکار (Push) فایل llms.txt به سایت فعال شد.'
          : 'ارسال خودکار فایل llms.txt غیرفعال شد.',
        'info'
      );
    },
    [notify, pushActivity]
  );

  const pushLlmsTxtNow = useCallback((): { ok: boolean; reason?: 'no-connection' } => {
    if (!hasDirectSiteConnection(state.publishSettings)) {
      return { ok: false, reason: 'no-connection' };
    }
    const nowText = getCurrentTehranTimeText();
    const targetDomain = state.projects[state.activeProjectId].domain;
    setState((prev) => ({
      ...prev,
      publishSettings: {
        ...prev.publishSettings,
        llmsSyncStatus: 'synced',
        llmsLastPushedText: nowText,
        llmsLastUpdatedText: prev.publishSettings.llmsLastUpdatedText || nowText,
      },
      activities: pushActivity(prev, `ارسال فوری فایل واحد llms.txt به سایت ${targetDomain}.`),
    }));
    notify(`فایل واحد llms.txt با موفقیت به ${targetDomain} ارسال و همگام شد.`);
    return { ok: true };
  }, [notify, pushActivity, state.activeProjectId, state.projects, state.publishSettings]);

  const toggleChannelConnection = useCallback(
    (channelId: PublishChannelId) => {
      setState((prev) => {
        const channels = prev.publishSettings.channels.map((ch) =>
          ch.id === channelId ? normalizeChannelConnection({ ...ch, connected: !ch.connected }) : ch
        );
        return {
          ...prev,
          publishSettings: { ...prev.publishSettings, channels },
        };
      });
      notify('وضعیت اتصال کانال به‌روزرسانی شد.', 'info');
    },
    [notify]
  );

  const updateChannelConfig = useCallback(
    (
      channelId: PublishChannelId,
      payload: {
        mode: ChannelDeliveryMode;
        status: ChannelStatus;
        config: Record<string, string>;
        handle?: string;
      }
    ) => {
      setState((prev) => {
        const channels = prev.publishSettings.channels.map((ch) => {
          if (ch.id !== channelId) return ch;
          const next = normalizeChannelConnection({
            ...ch,
            mode: payload.mode,
            status: payload.status,
            config: payload.config,
            handle: payload.handle !== undefined ? payload.handle : ch.handle,
            connected: payload.status === 'connected',
          });
          return next;
        });

        // Keep top-level WordPress / Custom API settings synced when edited via modal
        const nextSettings: PublishSettings = {
          ...prev.publishSettings,
          channels,
        };
        if (channelId === 'wordpress' && payload.status === 'connected') {
          nextSettings.endpointUrl = payload.config.siteUrl || prev.publishSettings.endpointUrl;
          nextSettings.wpUsername = payload.config.username || prev.publishSettings.wpUsername;
          nextSettings.wpAppPasswordHint =
            payload.config.appPassword || prev.publishSettings.wpAppPasswordHint;
        }
        if (channelId === 'custom-api' && payload.status === 'connected') {
          nextSettings.endpointUrl = payload.config.endpointUrl || prev.publishSettings.endpointUrl;
          nextSettings.apiKeyHint = payload.config.apiKey || prev.publishSettings.apiKeyHint;
        }

        const targetName =
          prev.publishSettings.channels.find((c) => c.id === channelId)?.name ?? 'کانال';
        const statusLabel =
          payload.status === 'connected'
            ? 'متصل'
            : payload.status === 'copy-pack'
              ? 'بسته آماده کپی'
              : 'تنظیم‌نشده';

        return {
          ...prev,
          publishSettings: nextSettings,
          activities: pushActivity(
            prev,
            `به‌روزرسانی تنظیمات کانال «${targetName}» (وضعیت: ${statusLabel}).`
          ),
        };
      });
    },
    [pushActivity]
  );

  const addQueueItem = useCallback(
    (item: Omit<QueueItem, 'id'>) => {
      setState((prev) => ({
        ...prev,
        queue: [{ ...item, id: makeId('q') }, ...prev.queue],
        activities: pushActivity(prev, `زمان‌بندی انتشار «${item.title}» در ${item.platform}.`),
      }));
      notify('مورد جدید به صف انتشار اضافه شد.');
    },
    [notify, pushActivity]
  );

  const enqueueBatchItems = useCallback(
    (items: Array<Omit<QueueItem, 'id'>>) => {
      if (items.length === 0) return;
      const stamped: QueueItem[] = items.map((item) => ({ ...item, id: makeId('q') }));
      setState((prev) => ({
        ...prev,
        queue: [...stamped, ...prev.queue],
        activities: pushActivity(
          prev,
          `تولید خودکار و افزودن ${stamped.length} مطلب به صف انتشار.`
        ),
      }));
      notify(`${stamped.length} مطلب تولید و به صف انتشار منتقل شد.`, 'success');
    },
    [notify, pushActivity]
  );

  const updateQueueItem = useCallback(
    (id: string, patch: Partial<Omit<QueueItem, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        queue: prev.queue.map((q) => (q.id === id ? { ...q, ...patch } : q)),
      }));
      notify('زمان‌بندی انتشار ویرایش شد.');
    },
    [notify]
  );

  const updatePublishedSiteItem = useCallback(
    (
      id: string,
      patch: { title: string; siteStatus: 'draft' | 'published'; targetUrl?: string; note?: string }
    ) => {
      const nowText = getCurrentTehranTimeText();
      setState((prev) => ({
        ...prev,
        queue: prev.queue.map((q) =>
          q.id === id
            ? {
                ...q,
                title: patch.title.trim() || q.title,
                siteStatus: patch.siteStatus,
                targetUrl: patch.targetUrl?.trim() || q.targetUrl,
                note: patch.note?.trim() || undefined,
                lastUpdatedOnSiteText: nowText,
              }
            : q
        ),
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(
          prev,
          `به‌روزرسانی مطلب «${patch.title.trim()}» روی سایت (${patch.siteStatus === 'draft' ? 'پیش‌نویس' : 'منتشرشده'}).`
        ),
      }));
      notify(
        `مطلب «${patch.title.trim()}» با وضعیت ${patch.siteStatus === 'draft' ? 'پیش‌نویس (Draft)' : 'منتشرشده (Publish)'} مجدداً به سایت ارسال شد.`,
        'success'
      );
    },
    [notify, pushActivity]
  );

  const deleteQueueItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        queue: prev.queue.filter((q) => q.id !== id),
      }));
      notify('مورد از صف انتشار حذف شد.', 'info');
    },
    [notify]
  );

  const runQueueNow = useCallback(() => {
    const nowText = getCurrentTehranTimeText();
    let modeLabel = 'انتشار مستقیم';
    setState((prev) => {
      const domain = prev.projects[prev.activeProjectId].domain;
      const targetSiteStatus = prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published';
      modeLabel = targetSiteStatus === 'draft' ? 'ذخیره به‌عنوان پیش‌نویس (Draft)' : 'انتشار مستقیم (Publish)';
      const nextQueue = prev.queue.map((q) =>
        q.status === 'ready' || q.status === 'sending'
          ? {
              ...q,
              status: 'published' as const,
              siteStatus: targetSiteStatus as 'draft' | 'published',
              lastUpdatedOnSiteText: nowText,
              attempts: Math.max(1, q.attempts),
              note: undefined,
              targetUrl: q.targetUrl || `https://${domain}/blog/${q.id}`,
            }
          : q
      );
      return {
        ...prev,
        queue: nextQueue,
        publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
        activities: pushActivity(
          prev,
          `ارسال موارد آماده در صف انتشار با حالت «${modeLabel}».`
        ),
      };
    });
    notify(`صف انتشار اجرا شد و موارد آماده با حالت ${modeLabel} به سایت ارسال شدند.`);
  }, [notify, pushActivity]);

  const retryQueueItem = useCallback(
    (id: string) => {
      const nowText = getCurrentTehranTimeText();
      setState((prev) => {
        const domain = prev.projects[prev.activeProjectId].domain;
        const targetSiteStatus =
          prev.publishSettings.publishMode === 'draft' ? 'draft' : 'published';
        return {
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === id
              ? {
                  ...q,
                  status: 'published' as const,
                  siteStatus: targetSiteStatus as 'draft' | 'published',
                  lastUpdatedOnSiteText: nowText,
                  attempts: Math.min(q.maxAttempts, q.attempts + 1),
                  errorMessage: undefined,
                  targetUrl: q.targetUrl || `https://${domain}/blog/${q.id}`,
                }
              : q
          ),
        };
      });
      notify('ارسال مجدد با موفقیت انجام شد.');
    },
    [notify]
  );

  const saveQueueFeedback = useCallback(
    (id: string, feedbackNote: string) => {
      setState((prev) => ({
        ...prev,
        queue: prev.queue.map((q) => (q.id === id ? { ...q, feedbackNote } : q)),
        activities: pushActivity(prev, 'ثبت بازخورد عملکرد برای محتوای منتشرشده.'),
      }));
      notify('بازخورد با موفقیت ثبت شد.');
    },
    [notify, pushActivity]
  );

  // Orders CRUD
  const addOrder = useCallback(
    (
      order: Omit<ServiceOrder, 'id' | 'code' | 'status' | 'deliveryLabel' | 'createdAtJalali'>
    ): ServiceOrder => {
      const todayKey = formatJalaliKey(getTodayJalaliTehran());
      const created: ServiceOrder = {
        ...order,
        id: makeId('ord'),
        code: `GSX-1405-${Math.floor(10 + Math.random() * 89)}`,
        status: 'pending',
        deliveryLabel: 'در انتظار بررسی و قیمت‌گذاری',
        createdAtJalali: todayKey,
      };
      setState((prev) => ({
        ...prev,
        orders: [created, ...prev.orders],
        activities: pushActivity(
          prev,
          `ثبت سفارش جدید «${created.serviceName}» توسط ${created.brandName}.`
        ),
      }));
      notify(`سفارش شما با کد ${created.code} ثبت شد.`);
      return created;
    },
    [notify, pushActivity]
  );

  const updateOrder = useCallback(
    (id: string, patch: Partial<Omit<ServiceOrder, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => (ord.id === id ? { ...ord, ...patch } : ord)),
      }));
      notify('اطلاعات سفارش با موفقیت ویرایش شد.');
    },
    [notify]
  );

  const deleteOrder = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((ord) => ord.id !== id),
      }));
      notify('سفارش حذف شد.', 'info');
    },
    [notify]
  );

  const approveOrder = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) =>
          ord.id === id
            ? {
                ...ord,
                status: 'approved',
                deliveryLabel: 'تأیید‌شده — در حال اجرا',
              }
            : ord
        ),
        activities: pushActivity(prev, 'تأیید سفارش خدمات اختصاصی و صدور پیش‌فاکتور.'),
      }));
      notify('سفارش تأیید شد و پیش‌فاکتور صادر گردید.');
    },
    [notify, pushActivity]
  );

  // Admin Customers CRUD
  const addCustomer = useCallback(
    (customer: Omit<AdminCustomer, 'id'>) => {
      setState((prev) => ({
        ...prev,
        customers: [{ ...customer, id: makeId('cust') }, ...prev.customers],
        activities: pushActivity(prev, `افزودن مشتری جدید «${customer.brand}».`),
      }));
      notify('مشتری جدید با موفقیت افزوده شد.');
    },
    [notify, pushActivity]
  );

  const updateCustomer = useCallback(
    (id: string, patch: Partial<Omit<AdminCustomer, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      notify('اطلاعات مشتری ویرایش شد.');
    },
    [notify]
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      notify('مشتری از فهرست حذف شد.', 'info');
    },
    [notify]
  );

  // Admin Team CRUD
  const addTeamMember = useCallback(
    (member: Omit<TeamMember, 'id' | 'initials'>) => {
      setState((prev) => ({
        ...prev,
        team: [
          {
            ...member,
            id: makeId('tm'),
            initials: makeInitials(member.name),
          },
          ...prev.team,
        ],
        activities: pushActivity(prev, `افزودن همکار جدید «${member.name}» با نقش ${member.accessLevel}.`),
      }));
      notify('همکار جدید به تیم افزوده شد.');
    },
    [notify, pushActivity]
  );

  const updateTeamMember = useCallback(
    (id: string, patch: Partial<Omit<TeamMember, 'id'>>) => {
      const target = state.team.find((tm) => tm.id === id);
      if (!target) {
        return { ok: false, error: 'همکار مورد نظر یافت نشد.' };
      }

      const activeAdmins = state.team.filter(
        (tm) => tm.accessLevel === 'مدیر کل' && tm.isActive
      );
      const isTargetActiveAdmin = target.accessLevel === 'مدیر کل' && target.isActive;
      const nextLevel = patch.accessLevel ?? target.accessLevel;
      const nextActive = patch.isActive ?? target.isActive;

      if (
        isTargetActiveAdmin &&
        activeAdmins.length <= 1 &&
        (nextLevel !== 'مدیر کل' || !nextActive)
      ) {
        notify(LAST_ADMIN_ERROR, 'error');
        return { ok: false, error: LAST_ADMIN_ERROR };
      }

      setState((prev) => ({
        ...prev,
        team: prev.team.map((tm) =>
          tm.id === id
            ? {
                ...tm,
                ...patch,
                initials: patch.name ? makeInitials(patch.name) : tm.initials,
              }
            : tm
        ),
        activities: pushActivity(prev, `ویرایش دسترسی یا اطلاعات «${patch.name ?? target.name}».`),
      }));
      notify('اطلاعات همکار ویرایش شد.');
      return { ok: true };
    },
    [notify, pushActivity, state.team]
  );

  const deleteTeamMember = useCallback(
    (id: string) => {
      const target = state.team.find((tm) => tm.id === id);
      if (!target) {
        return { ok: false, error: 'همکار مورد نظر یافت نشد.' };
      }

      const activeAdmins = state.team.filter(
        (tm) => tm.accessLevel === 'مدیر کل' && tm.isActive
      );
      if (target.accessLevel === 'مدیر کل' && target.isActive && activeAdmins.length <= 1) {
        notify(LAST_ADMIN_ERROR, 'error');
        return { ok: false, error: LAST_ADMIN_ERROR };
      }

      setState((prev) => ({
        ...prev,
        team: prev.team.filter((tm) => tm.id !== id),
        activities: pushActivity(prev, `حذف همکار «${target.name}» از تیم.`),
      }));
      notify('همکار از تیم حذف شد.', 'info');
      return { ok: true };
    },
    [notify, pushActivity, state.team]
  );

  // Bulk keywords (CSV / AI / preset lists)
  const addKeywordsBulk = useCallback(
    (items: Array<Omit<KeywordItem, 'id'>>) => {
      if (items.length === 0) return;
      const newRows: KeywordItem[] = items.map((item) => ({
        ...item,
        id: makeId('kw'),
      }));
      setState((prev) => {
        const existingSet = new Set(prev.keywords.map((k) => k.keyword.trim().toLowerCase()));
        const uniqueRows = newRows.filter(
          (row) => !existingSet.has(row.keyword.trim().toLowerCase())
        );
        if (uniqueRows.length === 0) return prev;
        return {
          ...prev,
          workflowProgress: {
            ...prev.workflowProgress,
            keywordsCompleted: true,
          },
          keywords: [...uniqueRows, ...prev.keywords],
          activities: pushActivity(
            prev,
            `${uniqueRows.length} کلیدواژه جدید به فهرست اضافه شد.`
          ),
        };
      });
      notify(`${items.length} کلیدواژه بررسی و به فهرست اضافه شد.`);
    },
    [notify, pushActivity]
  );

  // AI-suggested topic folders
  const addSuggestedFolders = useCallback(
    (folders: TopicFolder[]) => {
      if (folders.length === 0) return;
      setState((prev) => {
        const existingTitles = new Set(prev.folders.map((f) => f.title.trim()));
        const toAdd = folders.filter((f) => !existingTitles.has(f.title.trim()));
        if (toAdd.length === 0) return prev;
        return {
          ...prev,
          workflowProgress: {
            ...prev.workflowProgress,
            clustersCompleted: true,
          },
          folders: [...toAdd, ...prev.folders],
          publishSettings: buildUpdatedLlmsPublishSettings(prev.publishSettings),
          activities: pushActivity(
            prev,
            `ساختار درختی هوشمند شامل ${toAdd.length} پوشه جدید پیشنهاد و افزوده شد.`
          ),
        };
      });
      notify('ساختار درختی پیشنهادی هوش مصنوعی اضافه شد.');
    },
    [notify, pushActivity]
  );

  // Cart & Checkout
  const setCartPlan = useCallback(
    (plan: CartPlanItem | null) => {
      setState((prev) => ({
        ...prev,
        cart: { ...prev.cart, plan },
      }));
      if (plan) {
        notify(`پلن «${plan.title}» در سبد خرید انتخاب شد.`);
      } else {
        notify('پلن اشتراک از سبد خرید حذف شد.', 'info');
      }
    },
    [notify]
  );

  const addCartService = useCallback(
    (service: CartServiceItem) => {
      setState((prev) => {
        const exists = prev.cart.services.some((s) => s.id === service.id);
        const nextServices = exists
          ? prev.cart.services.map((s) => (s.id === service.id ? service : s))
          : [...prev.cart.services, service];
        return {
          ...prev,
          cart: { ...prev.cart, services: nextServices },
        };
      });
      notify(`خدمت «${service.name}» به سبد خرید اضافه شد.`);
    },
    [notify]
  );

  const removeCartService = useCallback(
    (serviceId: string) => {
      setState((prev) => ({
        ...prev,
        cart: {
          ...prev.cart,
          services: prev.cart.services.filter((s) => s.id !== serviceId),
        },
      }));
      notify('خدمت از سبد خرید حذف شد.', 'info');
    },
    [notify]
  );

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cart: { plan: null, services: [] },
    }));
  }, []);

  const checkoutCart = useCallback(
    (contact: {
      brandName: string;
      siteUrl: string;
      phone: string;
      email: string;
      notes: string;
      dueDateJalali: string;
    }): ServiceOrder | null => {
      const plan = state.cart.plan;
      const services = state.cart.services;
      if (!plan && services.length === 0) return null;

      const planPrice = plan?.monthlyPriceToman ?? 0;
      const servicesPrice = services.reduce((sum, s) => sum + s.priceToman, 0);
      const total = planPrice + servicesPrice;
      const todayKey = formatJalaliKey(getTodayJalaliTehran());
      const seq = 90 + state.orders.length;

      const summaryParts: string[] = [];
      if (plan) summaryParts.push(`اشتراک ماهانه ${plan.title}`);
      if (services.length === 1) summaryParts.push(services[0].name);
      if (services.length > 1) summaryParts.push(`${services.length} خدمت اختصاصی`);

      const orderKind: ServiceOrder['orderKind'] =
        plan && services.length > 0 ? 'bundle' : plan ? 'plan' : 'service';

      const created: ServiceOrder = {
        id: makeId('ord'),
        code: `GSX-1405-${seq}`,
        serviceName: summaryParts.join(' + '),
        orderKind,
        planName: plan?.plan,
        basePriceToman: total,
        budgetMinToman: total,
        budgetMaxToman: total,
        timeline: services[0]?.timeline ?? 'فعال‌سازی فوری اشتراک',
        dueDateJalali: contact.dueDateJalali || todayKey,
        brandName: contact.brandName.trim() || state.projects[state.activeProjectId].name,
        siteUrl: contact.siteUrl.trim() || `https://${state.projects[state.activeProjectId].domain}`,
        phone: contact.phone.trim(),
        email: contact.email.trim(),
        notes:
          contact.notes.trim() ||
          [
            plan ? `پلن: ${plan.title} (${plan.quotaTotal} محتوا/ماه)` : '',
            ...services.map((s) => `خدمت: ${s.name}`),
          ]
            .filter(Boolean)
            .join(' | '),
        status: 'pending',
        deliveryLabel: plan ? 'اشتراک فعال شد · خدمات در صف بررسی' : 'در انتظار بررسی تیم فنی',
        createdAtJalali: todayKey,
      };

      setState((prev) => {
        const activeProj = prev.projects[prev.activeProjectId];
        const nextProjects = plan
          ? {
              ...prev.projects,
              [prev.activeProjectId]: {
                ...activeProj,
                activePlan: plan.plan,
                quotaTotal: plan.quotaTotal,
              },
            }
          : prev.projects;

        const nextCustomers = plan
          ? prev.customers.map((c) =>
              c.domain === activeProj.domain
                ? {
                    ...c,
                    plan: plan.plan,
                    monthlyPriceToman: plan.monthlyPriceToman,
                    quotaTotal: plan.quotaTotal,
                    status: 'فعال' as const,
                  }
                : c
            )
          : prev.customers;

        return {
          ...prev,
          projects: nextProjects,
          customers: nextCustomers,
          orders: [created, ...prev.orders],
          cart: { plan: null, services: [] },
          activities: pushActivity(
            prev,
            `سفارش جدید ${created.code} (${created.serviceName}) با موفقیت ثبت شد.`
          ),
        };
      });

      notify(`سفارش شما با کد ${created.code} ثبت و در پنل مدیریت قرار گرفت.`);
      return created;
    },
    [notify, pushActivity, state.activeProjectId, state.cart.plan, state.cart.services, state.orders.length, state.projects]
  );

  // CRM Interactions CRUD
  const addCrmInteraction = useCallback(
    (item: Omit<CrmInteraction, 'id'>) => {
      setState((prev) => ({
        ...prev,
        crmInteractions: [{ ...item, id: makeId('crm') }, ...prev.crmInteractions],
        activities: pushActivity(prev, `ثبت یادداشت پیگیری برای «${item.customerBrand}».`),
      }));
      notify('یادداشت پیگیری CRM با موفقیت ثبت شد.');
    },
    [notify, pushActivity]
  );

  const deleteCrmInteraction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        crmInteractions: prev.crmInteractions.filter((x) => x.id !== id),
      }));
      notify('یادداشت پیگیری حذف شد.', 'info');
    },
    [notify]
  );

  // Accounting Invoices CRUD
  const addInvoice = useCallback(
    (item: Omit<AccountingInvoice, 'id'>) => {
      setState((prev) => ({
        ...prev,
        invoices: [{ ...item, id: makeId('inv') }, ...prev.invoices],
        activities: pushActivity(prev, `صدور فاکتور ${item.code} برای «${item.customerBrand}».`),
      }));
      notify('فاکتور جدید با موفقیت ثبت شد.');
    },
    [notify, pushActivity]
  );

  const updateInvoice = useCallback(
    (id: string, patch: Partial<Omit<AccountingInvoice, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) => (inv.id === id ? { ...inv, ...patch } : inv)),
      }));
      notify('وضعیت فاکتور به‌روزرسانی شد.');
    },
    [notify]
  );

  const deleteInvoice = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.filter((inv) => inv.id !== id),
      }));
      notify('فاکتور حذف شد.', 'info');
    },
    [notify]
  );

  // Dynamic Blog CRUD
  const addBlogPost = useCallback(
    (post: BlogPost) => {
      setState((prev) => {
        const cleanSlug = post.slug.trim() || `post-${Date.now()}`;
        const exists = prev.blogPosts.some((p) => p.slug === cleanSlug);
        const finalSlug = exists ? `${cleanSlug}-${Math.floor(Math.random() * 90 + 10)}` : cleanSlug;
        return {
          ...prev,
          blogPosts: [{ ...post, slug: finalSlug }, ...prev.blogPosts],
          activities: pushActivity(prev, `انتشار مقاله جدید در وبلاگ: «${post.title}».`),
        };
      });
      notify('مقاله جدید در وبلاگ ذخیره شد.');
    },
    [notify, pushActivity]
  );

  const updateBlogPost = useCallback(
    (slug: string, patch: Partial<BlogPost>) => {
      setState((prev) => ({
        ...prev,
        blogPosts: prev.blogPosts.map((p) => (p.slug === slug ? { ...p, ...patch } : p)),
      }));
      notify('مقاله وبلاگ به‌روزرسانی شد.');
    },
    [notify]
  );

  const deleteBlogPost = useCallback(
    (slug: string) => {
      setState((prev) => ({
        ...prev,
        blogPosts: prev.blogPosts.filter((p) => p.slug !== slug),
      }));
      notify('مقاله از وبلاگ حذف شد.', 'info');
    },
    [notify]
  );

  // AI & Search Settings
  const updateAiSettings = useCallback(
    (patch: Partial<AiSearchSettings>) => {
      setState((prev) => ({
        ...prev,
        aiSettings: { ...prev.aiSettings, ...patch },
        activities: pushActivity(prev, 'به‌روزرسانی تنظیمات ارائه‌دهنده هوش مصنوعی و جست‌وجو.'),
      }));
      notify('تنظیمات هوش مصنوعی و موتور جست‌وجو ذخیره شد.');
    },
    [notify, pushActivity]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      hydrated,
      toasts,
      backgroundGenJob,
      notify,
      dismissToast,
      resetDemoData,
      login,
      register,
      loginDemo,
      logout,
      switchProject,
      updateSiteType,
      updateBrandBook,
      addKeyword,
      addKeywordsBulk,
      updateKeyword,
      deleteKeyword,
      toggleKeywordSelect,
      syncSearchConsole,
      recordGscUpload,
      addFolder,
      updateFolder,
      deleteFolder,
      addTopicItem,
      updateTopicItem,
      deleteTopicItem,
      promoteClusterToPillar,
      addSuggestedFolders,
      setSelectedTopicIds,
      toggleTopicSelection,
      toggleFolderTopicsSelection,
      bulkUpdateTopicStatus,
      applyWebResearchResults,
      mergeDoorwayTopics,
      reangleDoorwayTopic,
      updateStudioDoc,
      setStudioPageGoal,
      runStudioAutoFix,
      startBackgroundGeneration,
      loadTopicIntoStudio,
      saveStudioToQueue,
      publishStudioNow,
      executeAssistantScenario,
      updatePublishSettings,
      toggleLlmsAutoPush,
      pushLlmsTxtNow,
      toggleChannelConnection,
      updateChannelConfig,
      addQueueItem,
      enqueueBatchItems,
      updateQueueItem,
      updatePublishedSiteItem,
      deleteQueueItem,
      runQueueNow,
      retryQueueItem,
      saveQueueFeedback,
      setCartPlan,
      addCartService,
      removeCartService,
      clearCart,
      checkoutCart,
      addOrder,
      updateOrder,
      deleteOrder,
      approveOrder,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      addTeamMember,
      updateTeamMember,
      deleteTeamMember,
      addCrmInteraction,
      deleteCrmInteraction,
      addInvoice,
      updateInvoice,
      deleteInvoice,
      addBlogPost,
      updateBlogPost,
      deleteBlogPost,
      updateAiSettings,
    }),
    [
      state,
      hydrated,
      toasts,
      backgroundGenJob,
      notify,
      dismissToast,
      resetDemoData,
      login,
      register,
      loginDemo,
      logout,
      switchProject,
      updateSiteType,
      updateBrandBook,
      addKeyword,
      addKeywordsBulk,
      updateKeyword,
      deleteKeyword,
      toggleKeywordSelect,
      syncSearchConsole,
      recordGscUpload,
      addFolder,
      updateFolder,
      deleteFolder,
      addTopicItem,
      updateTopicItem,
      deleteTopicItem,
      promoteClusterToPillar,
      addSuggestedFolders,
      setSelectedTopicIds,
      toggleTopicSelection,
      toggleFolderTopicsSelection,
      bulkUpdateTopicStatus,
      applyWebResearchResults,
      mergeDoorwayTopics,
      reangleDoorwayTopic,
      updateStudioDoc,
      setStudioPageGoal,
      runStudioAutoFix,
      startBackgroundGeneration,
      loadTopicIntoStudio,
      saveStudioToQueue,
      publishStudioNow,
      executeAssistantScenario,
      updatePublishSettings,
      toggleLlmsAutoPush,
      pushLlmsTxtNow,
      toggleChannelConnection,
      updateChannelConfig,
      addQueueItem,
      enqueueBatchItems,
      updateQueueItem,
      updatePublishedSiteItem,
      deleteQueueItem,
      runQueueNow,
      retryQueueItem,
      saveQueueFeedback,
      setCartPlan,
      addCartService,
      removeCartService,
      clearCart,
      checkoutCart,
      addOrder,
      updateOrder,
      deleteOrder,
      approveOrder,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      addTeamMember,
      updateTeamMember,
      deleteTeamMember,
      addCrmInteraction,
      deleteCrmInteraction,
      addInvoice,
      updateInvoice,
      deleteInvoice,
      addBlogPost,
      updateBlogPost,
      deleteBlogPost,
      updateAiSettings,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp باید داخل AppProvider فراخوانی شود.');
  return ctx;
}
