'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Plus,
  Pencil,
  Trash2,
  RotateCw,
  MessageSquareText,
  Clock,
  Send,
  Copy,
  Globe,
  Code2,
  FolderDown,
  Download,
  ClipboardCheck,
  CheckCircle2,
  CalendarClock,
  ArrowRight,
  LayoutDashboard,
  AlertTriangle,
  Settings2,
  Loader2,
  PackageCheck,
  Bot,
  UploadCloud,
  ChevronDown,
  ChevronUp,
  Clock3,
  FilePenLine,
  FileCheck2,
  RefreshCw,
  ExternalLink,
  Search,
  Info,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { ServiceQuoteModal } from '@/components/shared/ServiceQuoteModal';
import { ChannelConfigModal } from '@/components/publishing/ChannelConfigModal';
import { CollapsibleAdvanced, StepRoleBadge } from '@/components/shared/SimpleModeUI';
import { useApp } from '@/context/AppContext';
import { SERVICE_CATALOG } from '@/data/catalog';
import type {
  ChannelConnection,
  PublishCadence,
  PublishChannelId,
  QueueItem,
  QueueStatus,
  SitePublishMode,
} from '@/types';
import { formatJalaliDisplay, formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import { formatNumber, normalizePersianText, toPersianDigits } from '@/utils/format';
import {
  CHANNEL_SPECS,
  getChannelStatusMeta,
  resolveChannelStatus,
} from '@/utils/channelConfig';
import { downloadManualPublishZip } from '@/utils/manualPublishZip';
import { buildSiteLlmsTxt, downloadLlmsTxtFile } from '@/utils/llmsTxt';

type DeliveryTab = 'wordpress' | 'custom-api' | 'manual-download';

const CADENCE_OPTIONS: Array<{ value: PublishCadence; label: string; desc: string }> = [
  { value: 'daily', label: 'روزانه', desc: 'یک مطلب در هر روز' },
  { value: 'every-other-day', label: 'یک روز در میان', desc: 'رشد پیوسته و متعادل' },
  { value: 'weekly', label: 'هفتگی', desc: 'یک مقاله جامع در هفته' },
  { value: 'custom-date', label: 'تاریخ شمسی دلخواه', desc: 'انتخاب دستی روز انتشار' },
];

function triggerJsonDownload(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PublishingPage() {
  const {
    state,
    updatePublishSettings,
    toggleLlmsAutoPush,
    pushLlmsTxtNow,
    updateStudioDoc,
    updateChannelConfig,
    addQueueItem,
    updateQueueItem,
    updatePublishedSiteItem,
    deleteQueueItem,
    runQueueNow,
    retryQueueItem,
    saveQueueFeedback,
    notify,
  } = useApp();

  const settings = state.publishSettings;
  const activePublishMode: SitePublishMode = settings.publishMode || 'draft';
  const activeProject = state.projects[state.activeProjectId];
  const apiService = SERVICE_CATALOG.find((s) => s.id === 'svc-api');

  // Step 5: Destination & Channel Modals
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [deliveryTab, setDeliveryTab] = useState<DeliveryTab>(
    settings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress'
  );
  const [activeChannelModal, setActiveChannelModal] = useState<ChannelConnection | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [llmsPreviewOpen, setLlmsPreviewOpen] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);

  // Step 6 (#schedule): Schedule & Queue
  const [scheduleDate, setScheduleDate] = useState(() =>
    formatJalaliKey(getTodayJalaliTehran())
  );
  const [scheduleTime, setScheduleTime] = useState(settings.scheduleSlots[0] || '14:00');
  const publishCadence = state.studioDoc.publishCadence || 'daily';

  const [statusFilter, setStatusFilter] = useState<'all' | QueueStatus>('all');
  const [queueSearch, setQueueSearch] = useState('');
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [editingQueue, setEditingQueue] = useState<QueueItem | null>(null);
  const [deletingQueue, setDeletingQueue] = useState<QueueItem | null>(null);
  const [queueForm, setQueueForm] = useState({
    title: '',
    channelId: 'wordpress' as PublishChannelId,
    scheduledDateJalali: formatJalaliKey(getTodayJalaliTehran()),
    scheduledTime: '14:00',
    status: 'ready' as QueueStatus,
    note: '',
  });
  const [feedbackTarget, setFeedbackTarget] = useState<QueueItem | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [editingPublished, setEditingPublished] = useState<QueueItem | null>(null);
  const [publishedForm, setPublishedForm] = useState<{
    title: string;
    siteStatus: 'draft' | 'published';
    targetUrl: string;
    note: string;
  }>({
    title: '',
    siteStatus: 'published',
    targetUrl: '',
    note: '',
  });

  // Smooth scroll & auto-expand when navigating to /publishing#channels, #schedule, #llms-manager, or #published-manager
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => {
      const hash = window.location.hash;
      if (hash === '#channels' || hash === '#llms-manager' || hash === '#published-manager') {
        setAdvancedOpen(true);
      }
      if (
        hash === '#channels' ||
        hash === '#schedule' ||
        hash === '#llms-manager' ||
        hash === '#published-manager'
      ) {
        window.setTimeout(() => {
          const el = document.getElementById(hash.slice(1));
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 160);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const llmsBundle = useMemo(() => buildSiteLlmsTxt(state), [state]);

  const channelSummary = useMemo(() => {
    let connected = 0;
    let copyPack = 0;
    let unconfigured = 0;
    settings.channels.forEach((ch) => {
      const st = resolveChannelStatus(ch);
      if (st === 'connected') connected += 1;
      else if (st === 'copy-pack') copyPack += 1;
      else unconfigured += 1;
    });
    return { connected, copyPack, unconfigured };
  }, [settings.channels]);

  const queueStats = useMemo(() => {
    const ready = state.queue.filter((q) => q.status === 'ready').length;
    const published = state.queue.filter((q) => q.status === 'published').length;
    const sending = state.queue.filter((q) => q.status === 'sending').length;
    const failed = state.queue.filter((q) => q.status === 'failed').length;
    return { ready, published, sending, failed, total: state.queue.length };
  }, [state.queue]);

  const filteredQueue = useMemo(() => {
    const q = normalizePersianText(queueSearch);
    return state.queue.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchQuery =
        !q ||
        normalizePersianText(item.title).includes(q) ||
        normalizePersianText(item.platform).includes(q) ||
        normalizePersianText(item.scheduledDateJalali).includes(q);
      return matchStatus && matchQuery;
    });
  }, [state.queue, statusFilter, queueSearch]);

  const publishedSiteItems = useMemo(
    () => state.queue.filter((item) => item.status === 'published'),
    [state.queue]
  );

  const publishedBreakdown = useMemo(() => {
    const drafts = publishedSiteItems.filter((item) => item.siteStatus === 'draft').length;
    const live = publishedSiteItems.length - drafts;
    return { drafts, live, total: publishedSiteItems.length };
  }, [publishedSiteItems]);

  const totalClusterArticles = useMemo(
    () => state.folders.reduce((sum, f) => sum + f.items.length, 0),
    [state.folders]
  );

  const wpChannel = settings.channels.find((c) => c.id === 'wordpress') ?? null;
  const apiChannel = settings.channels.find((c) => c.id === 'custom-api') ?? null;

  const hasDirectSiteConnection =
    (wpChannel ? resolveChannelStatus(wpChannel) === 'connected' : false) ||
    (apiChannel ? resolveChannelStatus(apiChannel) === 'connected' : false);

  const llmsUnified: {
    state: 'synced' | 'pending' | 'zip-ready';
    label: string;
    detail: string;
  } = hasDirectSiteConnection
    ? settings.llmsSyncStatus === 'synced'
      ? {
          state: 'synced',
          label: 'همگام با سایت',
          detail: 'فایل راهنمای هوش مصنوعی روی سایت متصل شما به‌روز است.',
        }
      : {
          state: 'pending',
          label: 'تغییر جدید',
          detail: 'صفحات جدید اضافه شده‌اند و آماده ارسال به سایت متصل هستند.',
        }
    : {
        state: 'zip-ready',
        label: 'آماده دانلود ZIP',
        detail: 'اتصال مستقیم سایت فعال نیست؛ این فایل همراه بسته فشرده (ZIP) آماده دانلود است.',
      };

  const destinationLabel =
    deliveryTab === 'wordpress'
      ? 'وردپرس و ووکامرس'
      : deliveryTab === 'custom-api'
        ? 'درگاه اتصال اختصاصی (API)'
        : 'بسته کامل انتشار دستی (ZIP)';

  const cadenceLabel =
    CADENCE_OPTIONS.find((opt) => opt.value === publishCadence)?.label || 'روزانه';

  const samplePayloadObj = {
    title: state.studioDoc.title,
    slug: state.studioDoc.slug,
    content_markdown: state.studioDoc.markdownBody.slice(0, 160) + '...',
    direct_answer: state.studioDoc.directAnswer,
    featured_image: `https://${activeProject.domain}/uploads/${state.studioDoc.coverFilename}`,
    seo_meta: {
      meta_title: state.studioDoc.metaTitle,
      meta_description: state.studioDoc.metaDescription,
      schema_enabled: state.studioDoc.hasSchema,
    },
  };
  const samplePayload = JSON.stringify(samplePayloadObj, null, 2);

  const handleDownloadOpenApiSpec = () => {
    const spec = {
      openapi: '3.1.0',
      info: {
        title: 'GeoSEOx Content Delivery API',
        version: '1.0.0',
      },
      servers: [
        {
          url:
            apiChannel?.config?.endpointUrl ||
            settings.endpointUrl ||
            `https://${activeProject.domain}/api/geoseox`,
        },
      ],
      paths: {
        '/publish': {
          post: {
            summary: 'دریافت مقاله، تصویر شاخص و تنظیمات سئو از جئوسئوایکس',
            requestBody: {
              required: true,
              content: { 'application/json': { example: samplePayloadObj } },
            },
            responses: { '200': { description: 'موفق' } },
          },
        },
      },
    };
    triggerJsonDownload(`geoseox-api-spec-${activeProject.shortCode}.json`, spec);
    notify('فایل استاندارد JSON/API دانلود شد.', 'success');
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

  const handleTestPublish = () => {
    if (deliveryTab === 'wordpress' && wpChannel && resolveChannelStatus(wpChannel) !== 'connected') {
      notify('ابتدا اطلاعات اتصال وردپرس را در «تنظیمات اتصال» وارد و ذخیره کنید.', 'warning');
      setActiveChannelModal(wpChannel);
      return;
    }
    if (deliveryTab === 'custom-api' && apiChannel && resolveChannelStatus(apiChannel) !== 'connected') {
      notify('ابتدا آدرس وب‌هوک و کلید امنیتی درگاه اختصاصی را تنظیم کنید.', 'warning');
      setActiveChannelModal(apiChannel);
      return;
    }
    const modeLabel =
      activePublishMode === 'draft' ? 'پیش‌نویس (Draft)' : 'انتشار مستقیم (Publish)';
    setTestResult(
      `اتصال با «${destinationLabel}» بررسی شد و مطلب «${state.studioDoc.title}» با حالت «${modeLabel}» آماده ارسال به سایت است.`
    );
    notify(`انتشار تستی در حالت ${modeLabel} با موفقیت بررسی شد.`, 'success');
  };

  const handleSelectPublishMode = (mode: SitePublishMode) => {
    updatePublishSettings({ publishMode: mode });
    notify(
      mode === 'draft'
        ? 'حالت ارسال مطالب روی «ذخیره به‌عنوان پیش‌نویس (Draft)» تنظیم شد.'
        : 'حالت ارسال مطالب روی «انتشار مستقیم (Publish)» تنظیم شد.',
      'success'
    );
  };

  const openEditPublished = (item: QueueItem) => {
    setEditingPublished(item);
    setPublishedForm({
      title: item.title,
      siteStatus: item.siteStatus === 'draft' ? 'draft' : 'published',
      targetUrl: item.targetUrl || `https://${activeProject.domain}/blog/${item.id}`,
      note: item.note || '',
    });
  };

  const handleSavePublishedEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPublished || !publishedForm.title.trim()) return;
    updatePublishedSiteItem(editingPublished.id, {
      title: publishedForm.title.trim(),
      siteStatus: publishedForm.siteStatus,
      targetUrl: publishedForm.targetUrl.trim() || undefined,
      note: publishedForm.note.trim() || undefined,
    });
    setEditingPublished(null);
  };

  const handlePushLlmsNow = () => {
    const res = pushLlmsTxtNow();
    if (!res.ok && res.reason === 'no-connection') {
      notify(
        'هنوز اتصال وردپرس یا API اختصاصی ثبت نشده است؛ ابتدا تنظیمات اتصال وردپرس را تکمیل کنید.',
        'warning'
      );
      if (wpChannel) {
        setActiveChannelModal(wpChannel);
      }
    }
  };

  const handleDownloadLlms = () => {
    downloadLlmsTxtFile(llmsBundle.content, activeProject.domain);
    notify('فایل واحد llms.txt با فرمت استاندارد Markdown دانلود شد.', 'success');
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} در حافظه کپی شد.`, 'success');
    } catch {
      notify('امکان کپی خودکار نبود.', 'info');
    }
  };

  const openAddQueue = () => {
    setEditingQueue(null);
    setQueueForm({
      title: state.studioDoc.title || '',
      channelId: deliveryTab === 'custom-api' ? 'custom-api' : 'wordpress',
      scheduledDateJalali: scheduleDate,
      scheduledTime: scheduleTime,
      status: 'ready',
      note: '',
    });
    setQueueModalOpen(true);
  };

  const openEditQueue = (item: QueueItem) => {
    setEditingQueue(item);
    setQueueForm({
      title: item.title,
      channelId: item.channelId,
      scheduledDateJalali: item.scheduledDateJalali,
      scheduledTime: item.scheduledTime,
      status: item.status,
      note: item.note || '',
    });
    setQueueModalOpen(true);
  };

  const handleSaveQueue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queueForm.title.trim()) return;
    const ch = settings.channels.find((c) => c.id === queueForm.channelId);
    const payload = {
      title: queueForm.title.trim(),
      channelId: queueForm.channelId,
      platform: ch?.name || 'وردپرس و ووکامرس',
      scheduledDateJalali: queueForm.scheduledDateJalali,
      scheduledTime: queueForm.scheduledTime,
      status: queueForm.status,
      attempts: editingQueue?.attempts ?? 0,
      maxAttempts: 3,
      note: queueForm.note.trim() || undefined,
    };
    if (editingQueue) {
      updateQueueItem(editingQueue.id, payload);
    } else {
      addQueueItem(payload);
    }
    setQueueModalOpen(false);
  };

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    saveQueueFeedback(feedbackTarget.id, feedbackText.trim());
    setFeedbackTarget(null);
    setFeedbackText('');
  };

  const statusText = (status: QueueStatus) => {
    if (status === 'published') return 'منتشرشده';
    if (status === 'sending') return 'در حال ارسال';
    if (status === 'failed') return 'ناموفق';
    return 'آماده انتشار';
  };

  const scrollToSchedule = () => {
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/publishing#schedule');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    document.getElementById('schedule')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSimpleConfirmAndPublish = () => {
    runQueueNow();
    if (settings.llmsAutoPush) {
      const res = pushLlmsTxtNow();
      if (!res.ok && res.reason === 'no-connection') {
        notify(
          'فایل راهنمای هوش مصنوعی (llms.txt) به‌روزرسانی شد و آماده دانلود داخل بسته فشرده (ZIP) است.',
          'info'
        );
      }
    }
  };

  return (
    <AppShell
      title="انتشار، اتصال کانال‌ها و زمان‌بندی"
      mobileTitle="انتشار و صف"
      stepText="گام ۵ و ۶ از ۶"
      subtitle="محتوای آماده را با یک کلیک تأیید و منتشر کنید؛ فایل راهنمای هوش مصنوعی (llms.txt) خودکار همگام می‌شود."
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StepRoleBadge
          role="confirm"
          extraText="گام ۵ و ۶ از ۶ · تأیید انتشار و همگام‌سازی خودکار llms.txt"
        />
      </div>

      {/* =========================================================
          SIMPLE MODE (Auto-Pilot Default): Calm Confirmation + 1-Click Publish + llms.txt Switch
         ========================================================= */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1">
            <h2 className="font-bold text-[16.5px] text-text-primary">
              تأیید و انتشار محتوای آماده
            </h2>
            <p className="text-[13px] text-text-secondary leading-relaxed">
              مقصد فعلی: <strong className="text-text-primary">{destinationLabel}</strong> · حالت
              ارسال:{' '}
              <strong className="text-text-primary">
                {activePublishMode === 'draft' ? 'پیش‌نویس برای بازبینی' : 'انتشار مستقیم روی سایت'}
              </strong>{' '}
              · صف آماده:{' '}
              <strong className="text-primary tabular-nums">
                {formatNumber(queueStats.ready)} مطلب
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSimpleConfirmAndPublish}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>تأیید و انتشار</span>
            </button>
            <button
              type="button"
              disabled={downloadingZip}
              onClick={() => void handleDownloadManualZip()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {downloadingZip ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
              ) : (
                <FolderDown className="w-4 h-4 text-primary shrink-0" />
              )}
              <span>دانلود بسته فشرده آماده (ZIP)</span>
            </button>
          </div>
        </div>

        {/* Unified 3-State llms.txt Summary & Auto-Sync Switch (Default ON) */}
        <div className="rounded-xl bg-canvas border border-border p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Bot className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                <span className="font-bold text-text-primary">
                  فایل راهنمای هوش مصنوعی سایت (<span dir="ltr">llms.txt</span>)
                </span>
                {llmsUnified.state === 'synced' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary border border-primary/25 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{llmsUnified.label}</span>
                  </span>
                ) : llmsUnified.state === 'pending' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-soft text-on-warning-soft border border-warning/30 text-[11px] font-bold">
                    <Clock3 className="w-3.5 h-3.5 text-warning shrink-0" />
                    <span>{llmsUnified.label}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-geo-teal-soft text-on-geo-teal-soft border border-geo-teal/25 text-[11px] font-bold">
                    <FolderDown className="w-3.5 h-3.5 shrink-0" />
                    <span>{llmsUnified.label}</span>
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-text-secondary mt-1 tabular-nums leading-relaxed">
                {formatNumber(llmsBundle.includedCount)} از {formatNumber(llmsBundle.totalCount)}{' '}
                صفحه در این فایل راهنما ثبت شده است — {llmsUnified.detail}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-[12px] font-bold text-text-primary shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={settings.llmsAutoPush}
              aria-label="به‌روزرسانی خودکار فایل راهنمای هوش مصنوعی llms.txt"
              onClick={() => toggleLlmsAutoPush(!settings.llmsAutoPush)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.llmsAutoPush ? 'bg-primary' : 'bg-border-strong'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.llmsAutoPush ? '-translate-x-5.5' : '-translate-x-1'
                }`}
              />
            </button>
            <span>به‌روزرسانی خودکار llms.txt</span>
          </label>
        </div>
      </section>

      {/* =========================================================
          SIMPLE MODE — صف و زمان‌بندی یکپارچه (#schedule)
         ========================================================= */}
      <section
        id="schedule"
        className="scroll-mt-20 bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-border">
          <div>
            <h2 className="font-bold text-[16.5px] text-text-primary flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-primary shrink-0" />
              <span>صف و زمان‌بندی انتشار</span>
            </h2>
            <p className="text-[12.5px] text-text-secondary mt-0.5">
              ریتم انتشار به وقت تهران، تقویم شمسی و وضعیت مطالب آماده در صف را در همین کادر مدیریت
              کنید.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-[12.5px] font-bold text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoPublishActive}
              onChange={(e) => updatePublishSettings({ autoPublishActive: e.target.checked })}
              className="w-4 h-4 accent-geo-teal"
            />
            <span>انتشار خودکار فعال باشد</span>
          </label>
        </div>

        {/* Cadence Options */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {CADENCE_OPTIONS.map((opt) => {
            const active = publishCadence === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateStudioDoc({ publishCadence: opt.value })}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-soft border-primary'
                    : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <p
                  className={`text-[13px] font-bold ${
                    active ? 'text-primary' : 'text-text-primary'
                  }`}
                >
                  {opt.label}
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Jalali DatePicker & Tehran Time Slot */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          {publishCadence === 'custom-date' ? (
            <JalaliDatePicker
              label="تاریخ انتشار دلخواه (شمسی · به وقت تهران)"
              value={scheduleDate}
              onChange={setScheduleDate}
            />
          ) : (
            <div className="p-3 rounded-xl bg-canvas border border-border text-[12px] text-text-secondary">
              شروع برنامه از امروز ({formatJalaliDisplay(scheduleDate)}) با ریتم{' '}
              <strong className="text-text-primary">{cadenceLabel}</strong>
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">
              ساعت ارسال (به وقت تهران)
            </span>
            <select
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
            >
              {settings.scheduleSlots.map((slot) => (
                <option key={slot} value={slot}>
                  ساعت {toPersianDigits(slot)} به وقت تهران
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Queue KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-border">
          <div className="bg-canvas border border-border rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11.5px] text-text-secondary">منتشرشده</span>
            <span className="font-bold text-[22px] text-primary tabular-nums">
              {formatNumber(queueStats.published)}
            </span>
          </div>
          <div className="bg-canvas border border-border rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11.5px] text-text-secondary">در صف انتشار</span>
            <span className="font-bold text-[22px] text-geo-teal tabular-nums">
              {formatNumber(queueStats.ready + queueStats.sending)}
            </span>
          </div>
          <div className="bg-canvas border border-border rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11.5px] text-text-secondary">ناموفق</span>
            <span
              className={`font-bold text-[22px] tabular-nums ${
                queueStats.failed > 0 ? 'text-error' : 'text-text-primary'
              }`}
            >
              {formatNumber(queueStats.failed)}
            </span>
          </div>
          <div className="bg-canvas border border-border rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11.5px] text-text-secondary">کل موارد صف</span>
            <span className="font-bold text-[22px] text-text-primary tabular-nums">
              {formatNumber(queueStats.total)}
            </span>
          </div>
        </div>

        {/* Quiet 1-line Prototype Transparency Notice */}
        <p className="text-[11.5px] text-text-muted flex items-start sm:items-center gap-1.5 px-1">
          <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5 sm:mt-0" />
          <span>
            پیش‌نمایش محلی مرورگر: در این نسخهٔ نمایشی، اجرای صف و زمان‌بندی فقط داخل مرورگر شما
            شبیه‌سازی می‌شود و ارسال سروری یا زمان‌بند خودکار سرور اجرا نمی‌گردد.
          </span>
        </p>

        {/* Queue Toolbar & List */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>فهرست و گزارش صف انتشار</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-text-secondary absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  placeholder="جست‌وجو در صف..."
                  className="w-40 sm:w-48 pr-8 pl-2.5 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | QueueStatus)}
                aria-label="فیلتر وضعیت صف"
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="all">همه ({formatNumber(queueStats.total)})</option>
                <option value="ready">آماده انتشار ({formatNumber(queueStats.ready)})</option>
                <option value="published">منتشرشده ({formatNumber(queueStats.published)})</option>
                <option value="failed">ناموفق ({formatNumber(queueStats.failed)})</option>
              </select>
              <button
                type="button"
                onClick={openAddQueue}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-[12px] font-bold text-text-primary cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-primary" />
                <span>افزودن مورد</span>
              </button>
              <button
                type="button"
                onClick={handleSimpleConfirmAndPublish}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/40 bg-primary-soft text-primary hover:bg-primary hover:text-on-primary text-[12px] font-bold cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>اجرای فوری صف</span>
              </button>
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center flex flex-col items-center gap-3 text-[13px] text-text-secondary">
              <span>
                {state.queue.length === 0
                  ? 'هنوز مطلبی در صف انتشار ثبت نشده است.'
                  : 'موردی مطابق با جست‌وجو یا فیلتر فعلی در صف یافت نشد.'}
              </span>
              {(queueSearch.trim().length > 0 || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQueueSearch('');
                    setStatusFilter('all');
                  }}
                  className="px-3.5 py-1.5 rounded-xl border border-border bg-surface text-[12px] font-bold text-primary hover:border-primary cursor-pointer"
                >
                  پاک‌سازی فیلترها
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredQueue.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-[14px] text-text-primary leading-snug">
                        {item.title}
                      </h4>
                      <span
                        className={`text-[11px] font-bold ${
                          item.status === 'published'
                            ? 'text-primary'
                            : item.status === 'failed'
                              ? 'text-error'
                              : 'text-geo-teal'
                        }`}
                      >
                        · {statusText(item.status)}
                      </span>
                      {item.status === 'published' && (
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
                            item.siteStatus === 'draft'
                              ? 'bg-warning-soft text-on-warning-soft border-warning/30'
                              : 'bg-primary-soft text-primary border-primary/30'
                          }`}
                        >
                          {item.siteStatus === 'draft'
                            ? 'پیش‌نویس روی سایت (Draft)'
                            : 'منتشرشده (Publish)'}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-text-secondary mt-0.5 tabular-nums">
                      {item.platform} · {formatJalaliDisplay(item.scheduledDateJalali)} · ساعت{' '}
                      {toPersianDigits(item.scheduledTime)}
                    </p>
                    {item.errorMessage && (
                      <p className="text-[12px] text-error mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.errorMessage}</span>
                      </p>
                    )}
                    {item.feedbackNote && (
                      <p className="text-[12px] text-on-geo-teal-soft mt-1">
                        بازخورد: {item.feedbackNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {item.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => retryQueueItem(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>تلاش مجدد</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setFeedbackTarget(item);
                        setFeedbackText(item.feedbackNote || '');
                      }}
                      className="p-1.5 rounded-lg border border-border bg-surface text-geo-teal hover:border-geo-teal cursor-pointer"
                      title="ثبت بازخورد"
                      aria-label="ثبت بازخورد"
                    >
                      <MessageSquareText className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditQueue(item)}
                      className="p-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-primary cursor-pointer"
                      title="ویرایش"
                      aria-label="ویرایش"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingQueue(item)}
                      className="p-1.5 rounded-lg border border-border bg-surface text-error hover:bg-error-soft cursor-pointer"
                      title="حذف"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          COLLAPSIBLE ADVANCED: 10 Channels (#channels), WP/API, Draft Mode,
          Full llms.txt Manager (#llms-manager), Published Items (#published-manager)
         ========================================================= */}
      <CollapsibleAdvanced
        title="تنظیمات پیشرفته (اتصال ۱۰ کانال، وردپرس/API، حالت پیش‌نویس، متن llms.txt و مطالب منتشرشده)"
        subtitle="اتصال مستقیم وردپرس و ووکامرس، درگاه اختصاصی (رابط برنامه‌نویسی API)، پیام‌رسان‌ها و مارکت‌پلیس‌های ایرانی، کپی‌پک دستی و ویرایش کامل llms.txt"
        badgeText="تنظیم دستی (اختیاری)"
        open={advancedOpen}
        onToggle={setAdvancedOpen}
      >
        <section
          id="channels"
          className="scroll-mt-20 bg-canvas border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
            <div>
              <h2 className="font-bold text-[16px] text-text-primary">
                محل انتشار و اتصال کانال‌ها (گام ۵)
              </h2>
              <p className="text-[12.5px] text-text-secondary mt-0.5">
                اتصال مستقیم وردپرس و ووکامرس، رابط برنامه‌نویسی اختصاصی (API) یا دانلود بسته فشرده
                دستی (ZIP)
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToSchedule}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:border-primary text-[12px] font-bold text-text-primary cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarClock className="w-4 h-4 text-primary" />
              <span>بازگشت به صف و زمان‌بندی</span>
            </button>
          </div>

          {/* 3 Delivery Method Cards */}
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
            role="tablist"
            aria-label="روش تحویل محتوا"
          >
            <button
              type="button"
              role="tab"
              aria-selected={deliveryTab === 'wordpress'}
              onClick={() => setDeliveryTab('wordpress')}
              className={`p-4 rounded-xl border text-right flex items-center gap-3 transition-colors cursor-pointer ${
                deliveryTab === 'wordpress'
                  ? 'bg-primary-soft border-primary'
                  : 'bg-canvas border-border hover:border-border-strong'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5 text-primary" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[14px] text-text-primary">وردپرس و ووکامرس</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  ارسال مستقیم با رمز عبور اپلیکیشن
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deliveryTab === 'custom-api'}
              onClick={() => setDeliveryTab('custom-api')}
              className={`p-4 rounded-xl border text-right flex items-center gap-3 transition-colors cursor-pointer ${
                deliveryTab === 'custom-api'
                  ? 'bg-geo-teal-soft border-geo-teal'
                  : 'bg-canvas border-border hover:border-border-strong'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                <Code2 className="w-5 h-5 text-geo-teal" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[14px] text-text-primary">درگاه اختصاصی (API)</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  ارسال بسته ساخت‌یافته (JSON) به سایت اختصاصی
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deliveryTab === 'manual-download'}
              onClick={() => setDeliveryTab('manual-download')}
              className={`p-4 rounded-xl border text-right flex items-center gap-3 transition-colors cursor-pointer ${
                deliveryTab === 'manual-download'
                  ? 'bg-primary-soft border-primary'
                  : 'bg-canvas border-border hover:border-border-strong'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                <FolderDown className="w-5 h-5 text-primary" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[14px] text-text-primary">دانلود بسته انتشار دستی (ZIP)</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  نقشه SVG/PNG، فایل راهنمای llms.txt، مقالات و تصاویر
                </p>
              </div>
            </button>
          </div>

          {/* Active Delivery Panel */}
          {deliveryTab === 'wordpress' && wpChannel && (
            <div className="rounded-xl bg-surface border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-[14px] text-text-primary">اتصال مستقیم وردپرس و ووکامرس</p>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                      getChannelStatusMeta(resolveChannelStatus(wpChannel)).badgeClass
                    }`}
                  >
                    {getChannelStatusMeta(resolveChannelStatus(wpChannel)).label}
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary mt-1 break-all" dir="ltr">
                  {wpChannel.config?.siteUrl || 'نشانی سایت هنوز ثبت نشده است (/wp-json/wp/v2)'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveChannelModal(wpChannel)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>تنظیمات اتصال وردپرس</span>
                </button>
                <button
                  type="button"
                  onClick={handleTestPublish}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-geo-teal bg-geo-teal-soft text-on-geo-teal-soft hover:bg-geo-teal hover:text-on-geo-teal text-[12px] font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>انتشار تستی</span>
                </button>
              </div>
            </div>
          )}

          {deliveryTab === 'custom-api' && apiChannel && (
            <div className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-[14px] text-text-primary">درگاه اتصال اختصاصی (API)</p>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                        getChannelStatusMeta(resolveChannelStatus(apiChannel)).badgeClass
                      }`}
                    >
                      {getChannelStatusMeta(resolveChannelStatus(apiChannel)).label}
                    </span>
                  </div>
                  <p className="text-[12px] text-text-secondary mt-1 break-all" dir="ltr">
                    {apiChannel.config?.endpointUrl || 'آدرس وب‌هوک و کلید امنیتی هنوز ثبت نشده است'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveChannelModal(apiChannel)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    <span>تنظیمات اتصال API</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadOpenApiSpec}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود JSON استاندارد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyText(samplePayload, 'نمونه JSON')}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-border bg-canvas text-[12px] font-bold text-text-secondary hover:text-primary cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی</span>
                  </button>
                  {apiService && (
                    <button
                      type="button"
                      onClick={() => setQuoteOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-primary-soft text-primary text-[12px] font-bold cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>سفارش پیاده‌سازی اتصال</span>
                    </button>
                  )}
                </div>
              </div>
              <pre
                dir="ltr"
                className="text-left text-[11px] leading-relaxed p-3 rounded-lg bg-canvas border border-border overflow-x-auto text-text-primary font-mono"
              >
                {samplePayload}
              </pre>
            </div>
          )}

          {deliveryTab === 'manual-download' && (
            <div className="rounded-xl bg-surface border border-primary/30 p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="font-bold text-[15px] text-text-primary flex items-center gap-2">
                    <PackageCheck className="w-5 h-5 text-primary shrink-0" />
                    <span>بسته کامل خوشه‌بندی‌شده برای انتشار دستی (ZIP)</span>
                  </p>
                  <p className="text-[12px] text-text-secondary tabular-nums leading-relaxed">
                    شامل {formatNumber(state.folders.length)} پوشه پیلار و{' '}
                    {formatNumber(totalClusterArticles)} مقاله، نقشه درختی{' '}
                    <code className="font-mono text-text-primary">SVG + PNG</code>، فایل راهنمای{' '}
                    <code className="font-mono text-text-primary">llms.txt</code>، نقشه لینک داخلی
                    (JSON)، جدول اکسل متادیتا (CSV)، تصاویر کاور و راهنمای فارسی{' '}
                    <code className="font-mono text-text-primary">README.fa.md</code>.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={downloadingZip}
                  onClick={() => void handleDownloadManualZip()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {downloadingZip ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>دانلود کامل بسته انتشار دستی (ZIP)</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px] text-text-secondary">
                <div className="rounded-lg bg-canvas border border-border px-3 py-2 font-mono" dir="ltr">
                  00-map/topic-tree.svg &amp; .png
                </div>
                <div className="rounded-lg bg-canvas border border-border px-3 py-2 font-mono" dir="ltr">
                  00-seo/llms.txt + links + csv
                </div>
                <div className="rounded-lg bg-canvas border border-border px-3 py-2 font-mono" dir="ltr">
                  clusters/[pillar]/pillar.md + images/
                </div>
              </div>
            </div>
          )}

          {testResult && (
            <div className="rounded-xl bg-primary-soft border border-primary/30 p-3.5 flex items-start gap-2.5 text-[12.5px] text-on-primary-soft font-medium">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>{testResult}</span>
            </div>
          )}

          {/* Site Delivery Mode: Draft vs Direct Publish */}
          <div className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-[14px] text-text-primary">
                  وضعیت پیش‌فرض ارسال مطالب به سایت
                </h3>
                <p className="text-[12px] text-text-secondary mt-0.5">
                  مشخص کنید مطالب پس از ارسال از استودیو یا صف زمان‌بندی، پیش‌نویس شوند یا مستقیم منتشر گردند.
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap ${
                  activePublishMode === 'draft'
                    ? 'bg-warning-soft text-on-warning-soft border-warning/30'
                    : 'bg-primary-soft text-primary border-primary/30'
                }`}
              >
                حالت فعال: {activePublishMode === 'draft' ? 'پیش‌نویس (Draft)' : 'انتشار مستقیم (Publish)'}
              </span>
            </div>

            <div
              className="grid grid-cols-1 md:grid-cols-2 gap-3"
              role="radiogroup"
              aria-label="وضعیت ارسال مطالب به سایت"
            >
              <button
                type="button"
                role="radio"
                aria-checked={activePublishMode === 'draft'}
                onClick={() => handleSelectPublishMode('draft')}
                className={`p-3.5 rounded-xl border text-right flex items-start gap-3 transition-colors cursor-pointer ${
                  activePublishMode === 'draft'
                    ? 'bg-primary-soft border-primary'
                    : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                    activePublishMode === 'draft'
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-text-secondary border-border'
                  }`}
                >
                  <FilePenLine className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-bold text-[13.5px] text-text-primary">
                      ذخیره به‌عنوان پیش‌نویس (Draft)
                    </p>
                    <span className="px-2 py-0.5 rounded-md bg-surface border border-border text-[10px] font-bold text-text-secondary">
                      پیشنهادی برای بازبینی
                    </span>
                  </div>
                  <p className="text-[11.5px] text-text-secondary mt-1 leading-relaxed">
                    مطالب روی وردپرس یا سایت به‌صورت پیش‌نویس ذخیره می‌شوند تا پیش از نمایش عمومی بررسی و تأیید شوند.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={activePublishMode === 'publish'}
                onClick={() => handleSelectPublishMode('publish')}
                className={`p-3.5 rounded-xl border text-right flex items-start gap-3 transition-colors cursor-pointer ${
                  activePublishMode === 'publish'
                    ? 'bg-primary-soft border-primary'
                    : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                    activePublishMode === 'publish'
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-text-secondary border-border'
                  }`}
                >
                  <FileCheck2 className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-[13.5px] text-text-primary">
                    انتشار مستقیم (Publish)
                  </p>
                  <p className="text-[11.5px] text-text-secondary mt-1 leading-relaxed">
                    مطالب بلافاصله پس از ارسال به‌صورت عمومی در سایت منتشر و برای خزش گوگل و هوش مصنوعی آماده می‌شوند.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Authentic 10-Channel Connection Cards (Truthful 3-State Badges) */}
          <div className="flex flex-col gap-3 pt-4 border-t border-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-[15px] text-text-primary">
                  اتصال واقعی ۱۰ کانال انتشار (وب، پیام‌رسان‌ها و مارکت‌پلیس‌ها)
                </h3>
                <p className="text-[12px] text-text-secondary mt-0.5">
                  هیچ کانالی بدون ثبت کلید یا پیکربندی واقعی وضعیت «متصل» نمی‌گیرد. برای هر کانال روی
                  «تنظیمات اتصال» کلیک کنید.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                <span className="px-2.5 py-1 rounded-lg bg-primary-tint text-on-primary-soft border border-primary/30">
                  متصل: {formatNumber(channelSummary.connected)}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-geo-teal-soft text-on-geo-teal-soft border border-geo-teal/30">
                  بسته آماده کپی: {formatNumber(channelSummary.copyPack)}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-surface-subtle text-text-secondary border border-border">
                  تنظیم‌نشده: {formatNumber(channelSummary.unconfigured)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {settings.channels.map((ch) => {
                const status = resolveChannelStatus(ch);
                const meta = getChannelStatusMeta(status);
                const spec = CHANNEL_SPECS[ch.id];
                return (
                  <div
                    key={ch.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${meta.cardClass}`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[13.5px] text-text-primary leading-snug">
                          {spec.title}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-text-secondary leading-relaxed line-clamp-2">
                        {ch.note}
                      </p>
                      <p className="text-[11px] text-text-muted break-all" dir="ltr">
                        {status === 'unconfigured' ? 'کلید یا مقصد ثبت نشده' : ch.handle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveChannelModal(ch)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:border-primary hover:text-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5 shrink-0" />
                      <span>تنظیمات اتصال</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================
            UNIFIED SITE-WIDE llms.txt MANAGER & AUTO-SYNC
           ========================================================= */}
        <section
          id="llms-manager"
          className="scroll-mt-20 bg-surface border border-border rounded-2xl p-4 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-bold text-[16px] text-text-primary">
                  مدیریت واحد فایل راهنمای هوش مصنوعی (<span dir="ltr">llms.txt</span>)
                </h2>
                <p className="text-[12px] text-text-secondary mt-0.5 leading-relaxed">
                  تمام پیلارها و مقاله‌های تیک‌خورده به‌صورت خودکار با فرمت استاندارد Markdown تجمیع و
                  در بسته فشرده (ZIP) و ارسال مستقیم به سایت به‌روزرسانی می‌شوند.
                </p>
              </div>
            </div>

            <Link
              href="/studio"
              className="text-[12px] font-bold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              ویرایش صفحات درج‌شده در استودیو ←
            </Link>
          </div>

          {/* Compact Status Strip (Unified 3-State) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-canvas border border-border px-3.5 py-3 flex flex-col gap-1">
              <span className="text-[11px] text-text-secondary">تعداد صفحات درج‌شده</span>
              <p className="font-bold text-[15px] text-text-primary tabular-nums">
                {formatNumber(llmsBundle.includedCount)} از {formatNumber(llmsBundle.totalCount)} صفحه
              </p>
            </div>

            <div className="rounded-xl bg-canvas border border-border px-3.5 py-3 flex flex-col gap-1">
              <span className="text-[11px] text-text-secondary">زمان آخرین تغییر</span>
              <p className="font-bold text-[13px] text-text-primary tabular-nums leading-snug">
                {settings.llmsLastUpdatedText || 'همین لحظه'}
              </p>
            </div>

            <div className="rounded-xl bg-canvas border border-border px-3.5 py-3 flex flex-col gap-1">
              <span className="text-[11px] text-text-secondary">وضعیت همگام‌سازی</span>
              {llmsUnified.state === 'synced' ? (
                <p className="inline-flex items-center gap-1.5 font-bold text-[13px] text-primary">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{llmsUnified.label}</span>
                </p>
              ) : llmsUnified.state === 'pending' ? (
                <p className="inline-flex items-center gap-1.5 font-bold text-[13px] text-on-warning-soft">
                  <Clock3 className="w-4 h-4 text-warning shrink-0" />
                  <span>{llmsUnified.label}</span>
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 font-bold text-[13px] text-geo-teal">
                  <FolderDown className="w-4 h-4 shrink-0" />
                  <span>{llmsUnified.label}</span>
                </p>
              )}
            </div>
          </div>

          {/* Auto-Push Switch + Immediate Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-3 cursor-pointer text-[12.5px] font-bold text-text-primary">
              <button
                type="button"
                role="switch"
                aria-checked={settings.llmsAutoPush}
                aria-label="ارسال خودکار فایل llms.txt به سایت"
                onClick={() => toggleLlmsAutoPush(!settings.llmsAutoPush)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  settings.llmsAutoPush ? 'bg-primary' : 'bg-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                    settings.llmsAutoPush ? '-translate-x-5.5' : '-translate-x-1'
                  }`}
                />
              </button>
              <span>ارسال خودکار (Push) به سایت پس از هر تولید یا تغییر محتوا</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePushLlmsNow}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>ارسال فوری llms.txt به سایت</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadLlms}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>دانلود فایل llms.txt</span>
              </button>

              <button
                type="button"
                onClick={() => setLlmsPreviewOpen((prev) => !prev)}
                aria-expanded={llmsPreviewOpen}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{llmsPreviewOpen ? 'بستن پیش‌نمایش' : 'پیش‌نمایش Markdown'}</span>
                {llmsPreviewOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Unified Markdown Preview */}
          {llmsPreviewOpen && (
            <div className="rounded-xl border border-border bg-canvas p-3.5 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="font-mono text-text-secondary break-all" dir="ltr">
                  https://{activeProject.domain}/llms.txt
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(llmsBundle.content, 'متن فایل llms.txt')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:border-primary text-text-primary font-bold cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 text-primary" />
                  <span>کپی متن llms.txt</span>
                </button>
              </div>
              <pre
                dir="auto"
                className="text-right text-[11.5px] leading-relaxed p-3.5 rounded-lg bg-surface border border-border overflow-x-auto max-h-80 text-text-primary font-mono whitespace-pre-wrap break-words"
              >
                {llmsBundle.content}
              </pre>
            </div>
          )}
        </section>

        {/* =========================================================
            مدیریت مطالب منتشرشده روی سایت (#published-manager)
           ========================================================= */}
        <section
          id="published-manager"
          className="scroll-mt-20 bg-surface border border-border rounded-2xl p-4 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
            <div className="min-w-0">
              <h2 className="font-bold text-[16px] text-text-primary flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-primary shrink-0" />
                <span>مدیریت مطالب منتشرشده روی سایت</span>
              </h2>
              <p className="text-[12.5px] text-text-secondary mt-0.5">
                وضعیت مطالب ارسال‌شده را بین پیش‌نویس (Draft) و انتشار عمومی (Publish) تغییر دهید،
                عنوان یا لینک را به‌روزرسانی مجدد کنید یا حذف نمایید.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-primary-soft text-primary border border-primary/30">
                منتشرشده عمومی: {formatNumber(publishedBreakdown.live)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-warning-soft text-on-warning-soft border border-warning/30">
                پیش‌نویس: {formatNumber(publishedBreakdown.drafts)}
              </span>
            </div>
          </div>

          {publishedSiteItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-7 text-center text-[13px] text-text-secondary">
              هنوز مطلبی به سایت ارسال نشده است. پس از اجرای صف انتشار یا انتشار فوری از استودیو، مطالب
              اینجا قابل ویرایش، تغییر وضعیت و حذف خواهند بود.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {publishedSiteItems.map((item) => {
                const isDraft = item.siteStatus === 'draft';
                return (
                  <div
                    key={item.id}
                    className="p-3.5 sm:p-4 rounded-xl bg-canvas border border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-[14px] text-text-primary leading-snug">
                          {item.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${
                            isDraft
                              ? 'bg-warning-soft text-on-warning-soft border-warning/30'
                              : 'bg-primary-soft text-primary border-primary/30'
                          }`}
                        >
                          {isDraft ? 'پیش‌نویس روی سایت (Draft)' : 'منتشرشده عمومی (Publish)'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-text-secondary tabular-nums">
                        <span>{item.platform}</span>
                        <span>
                          آخرین به‌روزرسانی:{' '}
                          <strong className="text-text-primary">
                            {item.lastUpdatedOnSiteText ||
                              `${formatJalaliDisplay(item.scheduledDateJalali)} · ${toPersianDigits(item.scheduledTime)}`}
                          </strong>
                        </span>
                      </div>

                      {item.targetUrl && (
                        <p
                          className="text-[11.5px] text-primary font-mono break-all flex items-center gap-1 max-w-full"
                          dir="ltr"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>{item.targetUrl}</span>
                        </p>
                      )}

                      {item.note && (
                        <p className="text-[11.5px] text-text-secondary">
                          یادداشت: {item.note}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPublished(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/40 bg-primary-soft text-primary hover:bg-primary hover:text-on-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                        <span>به‌روزرسانی / ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingQueue(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-error hover:bg-error-soft hover:border-error/30 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </CollapsibleAdvanced>

      {/* Bottom Prev / Next Bar */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <Link
          href="/studio"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-bold text-text-primary"
        >
          <ArrowRight className="w-4 h-4" />
          <span>گام قبلی (استودیوی محتوا)</span>
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-primary/35 bg-primary-soft text-primary hover:bg-primary hover:text-on-primary text-[13px] font-bold transition-colors"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>پایان و بازگشت به داشبورد</span>
        </Link>
      </div>

      {/* Authentic Per-Channel Config Modal */}
      <ChannelConfigModal
        channel={activeChannelModal}
        onClose={() => setActiveChannelModal(null)}
        onSave={updateChannelConfig}
        onDownloadApiSpec={handleDownloadOpenApiSpec}
        onOpenApiOrder={() => setQuoteOpen(true)}
        onNotify={notify}
      />

      {/* Queue Create / Edit Modal */}
      <Modal
        open={queueModalOpen}
        onClose={() => setQueueModalOpen(false)}
        title={editingQueue ? 'ویرایش زمان‌بندی انتشار' : 'افزودن مورد به صف انتشار'}
      >
        <form onSubmit={handleSaveQueue} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عنوان مطلب</span>
            <input
              type="text"
              required
              autoFocus
              value={queueForm.title}
              onChange={(e) => setQueueForm({ ...queueForm, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">کانال</span>
              <select
                value={queueForm.channelId}
                onChange={(e) =>
                  setQueueForm({ ...queueForm, channelId: e.target.value as PublishChannelId })
                }
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                {settings.channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">ساعت ارسال</span>
              <input
                type="time"
                value={queueForm.scheduledTime}
                onChange={(e) => setQueueForm({ ...queueForm, scheduledTime: e.target.value })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
          </div>
          <JalaliDatePicker
            label="تاریخ انتشار (شمسی)"
            value={queueForm.scheduledDateJalali}
            onChange={(val) => setQueueForm({ ...queueForm, scheduledDateJalali: val })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setQueueModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره
            </button>
          </div>
        </form>
      </Modal>

      {/* Queue Feedback Modal */}
      <Modal
        open={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        title="ثبت بازخورد انتشار"
      >
        <form onSubmit={handleSaveFeedback} className="flex flex-col gap-3">
          <p className="text-[12px] text-text-secondary">
            یادداشت یا بازخورد برای «
            <strong className="text-text-primary">{feedbackTarget?.title}</strong>»:
          </p>
          <textarea
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="مثلاً: لینک داخلی بررسی و تایید شد."
            className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setFeedbackTarget(null)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره بازخورد
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick-Edit Published Item Modal */}
      <Modal
        open={Boolean(editingPublished)}
        onClose={() => setEditingPublished(null)}
        title="به‌روزرسانی و ارسال مجدد مطلب به سایت"
      >
        <form onSubmit={handleSavePublishedEdit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">عنوان مطلب روی سایت</span>
            <input
              type="text"
              required
              autoFocus
              value={publishedForm.title}
              onChange={(e) => setPublishedForm({ ...publishedForm, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-bold text-text-primary">وضعیت انتشار روی سایت</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup">
              <button
                type="button"
                role="radio"
                aria-checked={publishedForm.siteStatus === 'draft'}
                onClick={() => setPublishedForm({ ...publishedForm, siteStatus: 'draft' })}
                className={`p-3 rounded-xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  publishedForm.siteStatus === 'draft'
                    ? 'bg-warning-soft border-warning text-on-warning-soft'
                    : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                }`}
              >
                <FilePenLine className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-[12.5px]">پیش‌نویس (Draft)</p>
                  <p className="text-[10.5px] opacity-85">پنهان از عموم برای بازبینی</p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={publishedForm.siteStatus === 'published'}
                onClick={() => setPublishedForm({ ...publishedForm, siteStatus: 'published' })}
                className={`p-3 rounded-xl border text-right flex items-center gap-2.5 cursor-pointer transition-colors ${
                  publishedForm.siteStatus === 'published'
                    ? 'bg-primary-soft border-primary text-primary'
                    : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                }`}
              >
                <FileCheck2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-[12.5px]">منتشرشده عمومی (Publish)</p>
                  <p className="text-[10.5px] opacity-85">قابل مشاهده در سایت و گوگل</p>
                </div>
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">نشانی صفحه (URL)</span>
            <input
              type="text"
              dir="ltr"
              value={publishedForm.targetUrl}
              onChange={(e) => setPublishedForm({ ...publishedForm, targetUrl: e.target.value })}
              placeholder={`https://${activeProject.domain}/blog/...`}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[12.5px] font-mono text-text-primary focus:border-primary focus:outline-none text-left"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">یادداشت ویرایش (اختیاری)</span>
            <textarea
              rows={2}
              value={publishedForm.note}
              onChange={(e) => setPublishedForm({ ...publishedForm, note: e.target.value })}
              placeholder="مثلاً: عنوان سئو و بخش سوالات متداول به‌روزرسانی شد."
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setEditingPublished(null)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>ذخیره و ارسال مجدد به سایت</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Queue Confirm Modal */}
      <ConfirmDeleteModal
        open={Boolean(deletingQueue)}
        onClose={() => setDeletingQueue(null)}
        onConfirm={() => {
          if (deletingQueue) {
            deleteQueueItem(deletingQueue.id);
            setDeletingQueue(null);
          }
        }}
        title="حذف مطلب"
        itemLabel={deletingQueue?.title || ''}
      />

      {/* Custom API Quote Modal */}
      <ServiceQuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        initialServiceId="svc-api"
      />
    </AppShell>
  );
}
