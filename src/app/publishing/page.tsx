'use client';

import { useMemo, useState } from 'react';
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
  ArrowLeft,
  ArrowRight,
  LayoutDashboard,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { ServiceQuoteModal } from '@/components/shared/ServiceQuoteModal';
import { useApp } from '@/context/AppContext';
import { SERVICE_CATALOG } from '@/data/catalog';
import type { PublishCadence, PublishChannelId, QueueItem, QueueStatus } from '@/types';
import { formatJalaliDisplay, formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import { formatNumber, toPersianDigits } from '@/utils/format';

const DIRECT_CHANNEL_IDS = new Set<PublishChannelId>([
  'wordpress',
  'custom-api',
  'bale',
  'eitaa',
  'rubika',
]);

type DeliveryTab = 'wordpress' | 'custom-api' | 'manual-download';
type PublishStep = 1 | 2 | 3 | 4;

const PUBLISH_STEPS: Array<{ step: PublishStep; label: string }> = [
  { step: 1, label: '۱. محل انتشار' },
  { step: 2, label: '۲. زمان‌بندی و کانال‌ها' },
  { step: 3, label: '۳. بررسی نهایی و تست' },
  { step: 4, label: '۴. نتیجه و گزارش' },
];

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
    updateStudioDoc,
    toggleChannelConnection,
    addQueueItem,
    updateQueueItem,
    deleteQueueItem,
    runQueueNow,
    retryQueueItem,
    saveQueueFeedback,
    notify,
  } = useApp();

  const settings = state.publishSettings;
  const activeProject = state.projects[state.activeProjectId];
  const apiService = SERVICE_CATALOG.find((s) => s.id === 'svc-api');

  const [step, setStep] = useState<PublishStep>(1);

  // Step 1: Destination
  const [deliveryTab, setDeliveryTab] = useState<DeliveryTab>(
    settings.connectionType === 'custom-api' ? 'custom-api' : 'wordpress'
  );
  const [endpointUrl, setEndpointUrl] = useState(settings.endpointUrl);
  const [wpUsername, setWpUsername] = useState(settings.wpUsername || 'admin_geoseox');
  const [wpAppPasswordHint, setWpAppPasswordHint] = useState(
    settings.wpAppPasswordHint || 'xxxx xxxx xxxx 4821'
  );
  const [apiKeyHint, setApiKeyHint] = useState(settings.apiKeyHint || 'gsx_live_••••_92f4');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);

  // Step 2: Schedule & Channels
  const [scheduleDate, setScheduleDate] = useState(() =>
    formatJalaliKey(getTodayJalaliTehran())
  );
  const [scheduleTime, setScheduleTime] = useState(settings.scheduleSlots[0] || '14:00');
  const publishCadence = state.studioDoc.publishCadence || 'daily';

  // Step 4: Queue & Report
  const [statusFilter, setStatusFilter] = useState<'all' | QueueStatus>('all');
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

  const queueStats = useMemo(() => {
    const ready = state.queue.filter((q) => q.status === 'ready').length;
    const published = state.queue.filter((q) => q.status === 'published').length;
    const sending = state.queue.filter((q) => q.status === 'sending').length;
    const failed = state.queue.filter((q) => q.status === 'failed').length;
    return { ready, published, sending, failed, total: state.queue.length };
  }, [state.queue]);

  const filteredQueue = useMemo(() => {
    return state.queue.filter((item) => statusFilter === 'all' || item.status === statusFilter);
  }, [state.queue, statusFilter]);

  const connectedChannels = useMemo(
    () => settings.channels.filter((c) => c.connected),
    [settings.channels]
  );

  const totalClusterArticles = useMemo(
    () => state.folders.reduce((sum, f) => sum + f.items.length, 0),
    [state.folders]
  );

  const destinationLabel =
    deliveryTab === 'wordpress'
      ? 'وردپرس و ووکامرس'
      : deliveryTab === 'custom-api'
        ? 'سایت اختصاصی (API)'
        : 'دانلود بسته خوشه‌بندی‌شده';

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
      servers: [{ url: endpointUrl || `https://${activeProject.domain}/api/geoseox` }],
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

  const handleDownloadClusterPackage = () => {
    const pkg = {
      packageName: `GeoSEOx-Clustered-Package-${activeProject.shortCode}`,
      exportedAtJalali: formatJalaliKey(getTodayJalaliTehran()),
      project: {
        name: activeProject.name,
        domain: activeProject.domain,
        siteType: activeProject.siteType,
      },
      folders: state.folders.map((folder) => ({
        folderName: folder.title,
        parentCategory: folder.parentCategory,
        summary: folder.summary,
        articles: folder.items.map((item) => ({
          title: item.title,
          type: item.type === 'pillar' ? 'صفحه اصلی موضوعی' : 'مقاله زیرمجموعه',
          status: item.status,
          subtopics: item.subtopics ?? [],
          prompts: item.promptPack ?? null,
        })),
      })),
      latestStudioArticle: {
        title: state.studioDoc.title,
        slug: state.studioDoc.slug,
        directAnswer: state.studioDoc.directAnswer,
        markdownBody: state.studioDoc.markdownBody,
      },
    };
    triggerJsonDownload(`geoseox-clustered-content-${activeProject.shortCode}.json`, pkg);
    notify('بسته خوشه‌بندی‌شده محتوا و تصاویر دانلود شد.', 'success');
  };

  const persistDestination = () => {
    updatePublishSettings({
      connectionType: deliveryTab === 'custom-api' ? 'custom-api' : 'wordpress',
      endpointUrl: endpointUrl.trim() || settings.endpointUrl,
      wpUsername: wpUsername.trim() || settings.wpUsername,
      wpAppPasswordHint: wpAppPasswordHint.trim() || settings.wpAppPasswordHint,
      apiKeyHint: apiKeyHint.trim() || settings.apiKeyHint,
    });
  };

  const handleTestPublish = () => {
    persistDestination();
    setTestResult(
      `اتصال با «${destinationLabel}» بررسی شد و یک پیش‌نویس تستی برای «${state.studioDoc.title}» با موفقیت آماده ارسال است.`
    );
    notify('انتشار تستی با موفقیت انجام شد.', 'success');
  };

  const handleConfirmAndPublishFinal = () => {
    persistDestination();
    runQueueNow();
    setStep(4);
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

  return (
    <AppShell
      title="تنظیم انتشار و گزارش نهایی"
      stepText={`مرحله ${toPersianDigits(step)} از ۴`}
      subtitle="در ۴ گام یکپارچه محل انتشار، زمان‌بندی، انتشار تستی و گزارش صف مطالب را مدیریت کنید"
    >
      {/* Single Unified 4-Step Publishing Bar (No duplicate top stepper) */}
      <nav
        aria-label="مراحل چهارگانه انتشار"
        className="bg-surface border border-border rounded-2xl p-2 card-elevated grid grid-cols-2 lg:grid-cols-4 gap-2"
      >
        {PUBLISH_STEPS.map((s) => {
          const active = step === s.step;
          const completed = step > s.step;
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => setStep(s.step)}
              className={`px-3 py-2.5 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : completed
                    ? 'bg-primary-soft text-on-primary-soft border border-primary/20'
                    : 'bg-canvas text-text-secondary hover:text-text-primary'
              }`}
            >
              {completed && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* STEP 1: DESTINATION */}
      {step === 1 && (
        <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
          <div>
            <h2 className="font-bold text-[17px] text-text-primary">
              محل انتشار مطالب را انتخاب کنید
            </h2>
            <p className="text-[12px] text-text-secondary mt-0.5">
              اتصال مستقیم وردپرس و ووکامرس، ارسال JSON به سایت اختصاصی یا دانلود بسته خوشه‌بندی‌شده
            </p>
          </div>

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
                  اتصال مستقیم با رمز اپلیکیشن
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
                <p className="font-bold text-[14px] text-text-primary">سایت اختصاصی (API)</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  ارسال JSON به آدرس اختصاصی شما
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
                <p className="font-bold text-[14px] text-text-primary">دانلود بسته خوشه‌بندی‌شده</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  خروجی منظم برای انتشار دستی
                </p>
              </div>
            </button>
          </div>

          {deliveryTab === 'wordpress' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">نشانی سایت وردپرس</span>
                <input
                  type="url"
                  dir="ltr"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  placeholder="https://example.ir/wp-json/wp/v2/posts"
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">نام کاربری مدیر</span>
                <input
                  type="text"
                  dir="ltr"
                  value={wpUsername}
                  onChange={(e) => setWpUsername(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">رمز عبور اپلیکیشن</span>
                <input
                  type="password"
                  dir="ltr"
                  value={wpAppPasswordHint}
                  onChange={(e) => setWpAppPasswordHint(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          )}

          {deliveryTab === 'custom-api' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">
                    نشانی دریافت‌کننده (Endpoint URL)
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">کلید امنیتی API</span>
                  <input
                    type="password"
                    dir="ltr"
                    value={apiKeyHint}
                    onChange={(e) => setApiKeyHint(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="rounded-xl bg-canvas border border-border p-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-text-primary">
                    نمونه ساختار JSON استاندارد ارسالی
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadOpenApiSpec}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-geo-teal text-on-geo-teal text-[11px] font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>دانلود JSON استاندارد</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(samplePayload, 'نمونه JSON')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[11px] font-bold text-text-secondary hover:text-primary cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>کپی</span>
                    </button>
                    {apiService && (
                      <button
                        type="button"
                        onClick={() => setQuoteOpen(true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-soft text-primary text-[11px] font-bold cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>سفارش اتصال اختصاصی</span>
                      </button>
                    )}
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="text-left text-[11px] leading-relaxed p-3 rounded-lg bg-surface border border-border overflow-x-auto text-text-primary font-mono"
                >
                  {samplePayload}
                </pre>
              </div>
            </div>
          )}

          {deliveryTab === 'manual-download' && (
            <div className="rounded-xl bg-canvas border border-border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="font-bold text-[15px] text-text-primary">
                  بسته یکپارچه برای آپلود دستی
                </p>
                <p className="text-[12px] text-text-secondary tabular-nums">
                  شامل {formatNumber(state.folders.length)} پوشه موضوعی و{' '}
                  {formatNumber(totalClusterArticles)} مقاله همراه با متادیتای سئو و تصاویر
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadClusterPackage}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>دانلود بسته خوشه‌بندی‌شده</span>
              </button>
            </div>
          )}

          {/* Step 1 Bottom Navigation */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
            <Link
              href="/studio"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-bold text-text-primary"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به استودیو</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                persistDestination();
                setStep(2);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm cursor-pointer"
            >
              <span>ادامه به زمان‌بندی و کانال‌ها</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: SCHEDULE & CHANNELS */}
      {step === 2 && (
        <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-border">
            <div>
              <h2 className="font-bold text-[17px] text-text-primary flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-primary" />
                <span>زمان‌بندی و انتخاب کانال‌ها</span>
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                دوره انتشار به وقت تهران و کانال‌های متصل (وب، مارکت‌پلیس و پیام‌رسان‌ها) را تنظیم
                کنید.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-[13px] font-bold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoPublishActive}
                onChange={(e) => updatePublishSettings({ autoPublishActive: e.target.checked })}
                className="w-4 h-4 accent-geo-teal"
              />
              <span>انتشار خودکار فعال باشد</span>
            </label>
          </div>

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

          {/* Channels Toggle Grid */}
          <div className="flex flex-col gap-3 pt-2 border-t border-border">
            <h3 className="font-bold text-[14px] text-text-primary">
              کانال‌های انتشار ({formatNumber(connectedChannels.length)} کانال فعال)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {settings.channels.map((ch) => {
                const isDirect = DIRECT_CHANNEL_IDS.has(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      ch.connected
                        ? 'bg-primary-soft/45 border-primary/35'
                        : 'bg-canvas border-border'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[13px] text-text-primary truncate">{ch.name}</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">
                        {isDirect ? 'ارسال مستقیم' : 'بسته آماده انتشار'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleChannelConnection(ch.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                        ch.connected
                          ? 'bg-surface border border-border text-text-secondary hover:text-error'
                          : 'bg-primary text-on-primary hover:bg-primary-hover'
                      }`}
                    >
                      {ch.connected ? 'متصل' : 'اتصال'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 2 Bottom Navigation */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-bold text-text-primary cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>مرحله قبل (محل انتشار)</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm cursor-pointer"
            >
              <span>ادامه به بررسی نهایی</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: FINAL REVIEW & TEST PUBLISH */}
      {step === 3 && (
        <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
          <div className="flex items-start gap-3 pb-3.5 border-b border-border">
            <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-[17px] text-text-primary">
                بررسی نهایی و انتشار تستی
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                پیش از اجرای نهایی صف، خلاصه تنظیمات را مرور کنید یا یک انتشار تستی انجام دهید.
              </p>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-1.5">
              <span className="text-[11.5px] text-text-secondary">محل انتشار</span>
              <p className="font-bold text-[14.5px] text-text-primary">{destinationLabel}</p>
              {deliveryTab !== 'manual-download' && (
                <p className="text-[11.5px] text-text-secondary truncate" dir="ltr">
                  {endpointUrl}
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-1.5">
              <span className="text-[11.5px] text-text-secondary">زمان‌بندی (به وقت تهران)</span>
              <p className="font-bold text-[14.5px] text-text-primary">
                {cadenceLabel} · ساعت {toPersianDigits(scheduleTime)}
              </p>
              <p className="text-[11.5px] text-text-secondary">
                {publishCadence === 'custom-date'
                  ? `تاریخ انتخابی: ${formatJalaliDisplay(scheduleDate)}`
                  : settings.autoPublishActive
                    ? 'انتشار خودکار فعال است'
                    : 'انتشار دستی (تأیید موردی)'}
              </p>
            </div>

            <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-1.5">
              <span className="text-[11.5px] text-text-secondary">وضعیت فعلی صف</span>
              <p className="font-bold text-[14.5px] text-primary tabular-nums">
                {formatNumber(queueStats.ready)} مورد آماده ارسال
              </p>
              <p className="text-[11.5px] text-text-secondary tabular-nums">
                مجموع صف: {formatNumber(queueStats.total)} · منتشرشده:{' '}
                {formatNumber(queueStats.published)}
              </p>
            </div>
          </div>

          {/* Active Channels Preview */}
          <div className="rounded-2xl bg-canvas border border-border p-4 flex flex-col gap-2">
            <span className="text-[12px] font-bold text-text-primary">
              کانال‌های متصل ({formatNumber(connectedChannels.length)})
            </span>
            <div className="flex flex-wrap gap-2">
              {connectedChannels.length === 0 ? (
                <span className="text-[12px] text-text-secondary">
                  هیچ کانالی فعال نیست — می‌توانید از مرحله قبل کانال‌ها را متصل کنید.
                </span>
              ) : (
                connectedChannels.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-3 py-1 rounded-lg bg-surface border border-primary/30 text-[12px] font-bold text-on-primary-soft"
                  >
                    {ch.name}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Test Publish Preview Feedback */}
          {testResult && (
            <div className="rounded-xl bg-primary-soft border border-primary/30 p-3.5 flex items-start gap-2.5 text-[12.5px] text-on-primary-soft font-medium">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>{testResult}</span>
            </div>
          )}

          {/* Step 3 Bottom Actions: Back + Secondary Test Publish + Primary Confirm & Final Send */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-bold text-text-primary cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>مرحله قبل (زمان‌بندی)</span>
            </button>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleTestPublish}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-geo-teal bg-geo-teal-soft text-on-geo-teal-soft hover:bg-geo-teal hover:text-on-geo-teal text-[13px] font-bold transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>انتشار تستی</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmAndPublishFinal}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>تأیید و ارسال نهایی</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 4: RESULT & REPORT */}
      {step === 4 && (
        <div className="flex flex-col gap-5">
          {/* Transparent Final Summary KPIs */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1">
              <span className="text-[12px] text-text-secondary">منتشرشده</span>
              <span className="font-bold text-[24px] text-primary tabular-nums">
                {formatNumber(queueStats.published)}
              </span>
            </div>
            <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1">
              <span className="text-[12px] text-text-secondary">در صف انتشار</span>
              <span className="font-bold text-[24px] text-geo-teal tabular-nums">
                {formatNumber(queueStats.ready + queueStats.sending)}
              </span>
            </div>
            <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1">
              <span className="text-[12px] text-text-secondary">ناموفق</span>
              <span
                className={`font-bold text-[24px] tabular-nums ${
                  queueStats.failed > 0 ? 'text-error' : 'text-text-primary'
                }`}
              >
                {formatNumber(queueStats.failed)}
              </span>
            </div>
            <div className="bg-surface border border-border rounded-2xl p-4 card-elevated flex flex-col gap-1">
              <span className="text-[12px] text-text-secondary">کل موارد صف</span>
              <span className="font-bold text-[24px] text-text-primary tabular-nums">
                {formatNumber(queueStats.total)}
              </span>
            </div>
          </section>

          {/* Queue Management List */}
          <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-bold text-[16px] text-text-primary flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <span>گزارش و مدیریت صف انتشار</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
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
                  onClick={runQueueNow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12px] font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>اجرای مجدد صف</span>
                </button>
              </div>
            </div>

            {filteredQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center text-[13px] text-text-secondary">
                موردی با این وضعیت در صف انتشار وجود ندارد.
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
                        <h3 className="font-bold text-[14px] text-text-primary">{item.title}</h3>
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

            {/* Step 4 Bottom Navigation -> Single Final Dashboard Button */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-bold text-text-primary cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت به بررسی نهایی</span>
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>بازگشت به داشبورد</span>
              </Link>
            </div>
          </section>
        </div>
      )}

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
            یادداشت یا بازخورد برای «<strong className="text-text-primary">{feedbackTarget?.title}</strong>»:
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
        title="حذف از صف انتشار"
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
