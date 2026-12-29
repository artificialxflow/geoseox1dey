'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Trash2,
  ArrowRight,
  ShoppingBag,
  Users,
  BookOpenText,
  Bot,
  Eye,
  Save,
  Phone,
  Mail,
  Globe,
  CheckCircle2,
  Send,
  AlertTriangle,
  RotateCw,
  FileEdit,
  Wallet,
  ClipboardList,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Drawer } from '@/components/shared/Drawer';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { AdminCrmTab } from '@/components/admin/AdminCrmTab';
import { AdminBlogTab } from '@/components/admin/AdminBlogTab';
import { AdminAiTab } from '@/components/admin/AdminAiTab';
import { useApp } from '@/context/AppContext';
import type {
  AdminCustomer,
  OrderStatus,
  ServiceOrder,
  TeamMember,
} from '@/types';
import {
  formatNumber,
  formatToman,
  normalizePersianText,
  parseNumericInput,
  toPersianDigits,
} from '@/utils/format';
import { formatJalaliDisplay } from '@/utils/jalali';

type AdminTab = 'orders' | 'crm' | 'blog' | 'ai';

const ORDER_STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: 'در انتظار بررسی', cls: 'text-on-warning-soft' },
  quoted: { label: 'قیمت‌گذاری شده', cls: 'text-primary' },
  customer_approved: { label: 'تأیید مشتری', cls: 'text-primary' },
  in_progress: { label: 'در حال اجرا', cls: 'text-primary' },
  approved: { label: 'تأیید‌شده', cls: 'text-on-geo-teal-soft' },
  completed: { label: 'تکمیل شده', cls: 'text-on-geo-teal-soft' },
  cancelled: { label: 'لغوشده', cls: 'text-error' },
};

export default function AdminPage() {
  const {
    state,
    hydrated,
    loginDemo,
    updateCustomer,
    updateOrder,
    deleteOrder,
    updateTeamMember,
    retryQueueItem,
    notify,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [showFailedPanel, setShowFailedPanel] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState<ServiceOrder | null>(null);

  const [detailTarget, setDetailTarget] = useState<
    | { kind: 'order'; id: string }
    | { kind: 'customer'; id: string }
    | { kind: 'team'; id: string }
    | null
  >(null);

  // Order drawer quote state
  const [proposedPriceInput, setProposedPriceInput] = useState('');
  const [orderStatusInput, setOrderStatusInput] = useState<OrderStatus>('pending');
  const [customerReplyInput, setCustomerReplyInput] = useState('');
  const [drawerNote, setDrawerNote] = useState('');

  const filteredOrders = useMemo(() => {
    const q = normalizePersianText(orderSearch);
    return state.orders.filter((o) => {
      const matchQ =
        !q ||
        normalizePersianText(o.brandName).includes(q) ||
        normalizePersianText(o.code).includes(q) ||
        normalizePersianText(o.serviceName).includes(q) ||
        normalizePersianText(o.phone).includes(q);
      const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      return matchQ && matchStatus;
    });
  }, [state.orders, orderSearch, orderStatusFilter]);

  const paidRevenue = useMemo(
    () =>
      state.invoices
        .filter((inv) => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.amountToman, 0),
    [state.invoices]
  );

  const pendingQuotesCount = useMemo(
    () => state.orders.filter((o) => o.status === 'pending').length,
    [state.orders]
  );

  const failedQueueItems = useMemo(
    () => state.queue.filter((item) => item.status === 'failed'),
    [state.queue]
  );

  const draftBlogCount = useMemo(
    () => state.blogPosts.filter((p) => (p.status ?? 'published') === 'draft').length,
    [state.blogPosts]
  );

  const selectedOrder = useMemo(
    () =>
      detailTarget?.kind === 'order'
        ? state.orders.find((o) => o.id === detailTarget.id) ?? null
        : null,
    [detailTarget, state.orders]
  );

  const selectedCustomer = useMemo(
    () =>
      detailTarget?.kind === 'customer'
        ? state.customers.find((c) => c.id === detailTarget.id) ?? null
        : null,
    [detailTarget, state.customers]
  );

  const selectedTeam = useMemo(
    () =>
      detailTarget?.kind === 'team'
        ? state.team.find((t) => t.id === detailTarget.id) ?? null
        : null,
    [detailTarget, state.team]
  );

  const openOrderDrawer = (o: ServiceOrder) => {
    setDetailTarget({ kind: 'order', id: o.id });
    setProposedPriceInput(String(o.proposedPriceToman ?? o.basePriceToman));
    setOrderStatusInput(o.status);
    setCustomerReplyInput(o.customerReplyNote || '');
    setDrawerNote(o.adminNote || '');
  };

  const openCustomerDrawer = (c: AdminCustomer) => {
    setDetailTarget({ kind: 'customer', id: c.id });
    setDrawerNote(c.adminNote || '');
  };

  const openTeamDrawer = (t: TeamMember) => {
    setDetailTarget({ kind: 'team', id: t.id });
    setDrawerNote(t.adminNote || '');
  };

  const handleSaveOrderQuote = () => {
    if (!selectedOrder) return;
    const price = Math.max(0, Math.round(parseNumericInput(proposedPriceInput)));
    const statusLabel = ORDER_STATUS_META[orderStatusInput].label;
    updateOrder(selectedOrder.id, {
      proposedPriceToman: price,
      status: orderStatusInput,
      deliveryLabel: statusLabel,
      customerReplyNote: customerReplyInput.trim() || undefined,
      adminNote: drawerNote.trim() || undefined,
    });
    notify(`پاسخ و قیمت پیشنهادی برای سفارش ${selectedOrder.code} ذخیره شد.`, 'success');
  };

  const isAdmin = state.authUser?.role === 'ADMIN';

  if (!hydrated) {
    return (
      <AppShell title="پنل مدیریت مرکزی" mobileTitle="مدیریت" subtitle="در حال بررسی سطح دسترسی...">
        <div className="max-w-xl mx-auto w-full my-10 bg-surface border border-border rounded-3xl p-8 card-elevated animate-pulse flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary" />
          <div className="h-5 w-48 rounded-lg bg-secondary" />
          <div className="h-4 w-64 rounded-lg bg-secondary" />
        </div>
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell
        title="پیگیری سفارش‌های من"
        mobileTitle="سفارش‌های من"
        subtitle="وضعیت سفارش‌ها و استعلام‌های ثبت‌شدهٔ خود را پیگیری کنید یا برای تست بخش مدیریت وارد حالت دمو مدیر شوید."
      >
        {/* Top Action Card: Demo Admin Switch + Quick Links */}
        <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex flex-col gap-1">
              <h2 className="font-bold text-[16.5px] text-text-primary leading-snug">
                پیگیری وضعیت سفارش‌ها و استعلام‌های من
              </h2>
              <p className="text-[12.5px] text-text-secondary leading-relaxed">
                {state.authUser
                  ? `شما با حساب «${state.authUser.fullName}» وارد شده‌اید. در این بخش می‌توانید وضعیت سفارش‌ها و پاسخ کارشناسان را ببینید یا برای بررسی پنل مدیریت کامل، وارد حالت دمو مدیر شوید.`
                  : 'وضعیت تمام سفارش‌ها و استعلام‌های ثبت‌شده در این مرورگر را اینجا ببینید. برای مشاهدهٔ پنل مدیریت کامل، می‌توانید با دکمهٔ روبه‌رو وارد دمو مدیر کل شوید.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loginDemo}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>ورود دمو به‌عنوان مدیر کل</span>
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-canvas hover:border-primary text-[12.5px] font-bold text-text-primary transition-colors whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به داشبورد</span>
            </Link>
          </div>
        </section>

        {/* My Orders List */}
        <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
              <ClipboardList className="w-4.5 h-4.5 text-primary shrink-0" />
              <span>فهرست سفارش‌ها و استعلام‌های من ({formatNumber(state.orders.length)})</span>
            </h3>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/35 bg-primary-soft text-primary hover:bg-primary hover:text-on-primary text-[12px] font-bold transition-colors"
            >
              <span>ثبت سفارش یا استعلام جدید</span>
            </Link>
          </div>

          {state.orders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center flex flex-col items-center gap-3">
              <p className="text-[13.5px] font-medium text-text-secondary">
                هنوز هیچ سفارش یا استعلام خدماتی ثبت نکرده‌اید.
              </p>
              <Link
                href="/services"
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold transition-colors"
              >
                مشاهدهٔ خدمات و ثبت استعلام
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {state.orders.map((ord) => {
                const meta = ORDER_STATUS_META[ord.status];
                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl bg-canvas border border-border flex flex-col gap-2.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md bg-primary-soft text-primary font-bold text-[11.5px] tabular-nums"
                          dir="ltr"
                        >
                          {ord.code}
                        </span>
                        <h4 className="font-bold text-[14px] text-text-primary leading-snug">
                          {ord.serviceName}
                        </h4>
                      </div>
                      <span
                        className={`text-[12px] font-bold whitespace-nowrap ${meta.cls}`}
                      >
                        وضعیت: {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-text-secondary tabular-nums">
                      <span>برند: {ord.brandName}</span>
                      <span>تاریخ ثبت: {formatJalaliDisplay(ord.createdAtJalali)}</span>
                      <span>زمان‌بندی: {ord.timeline}</span>
                      {ord.proposedPriceToman ? (
                        <strong className="text-on-geo-teal-soft">
                          قیمت پیشنهادی: {formatToman(ord.proposedPriceToman)}
                        </strong>
                      ) : (
                        <span>
                          بازهٔ تخمینی: {formatToman(ord.budgetMinToman)} تا{' '}
                          {formatToman(ord.budgetMaxToman)}
                        </span>
                      )}
                    </div>

                    {ord.customerReplyNote && (
                      <div className="rounded-lg bg-primary-soft/60 border border-primary/25 px-3 py-2 text-[12px] text-text-primary leading-relaxed">
                        <span className="font-bold text-primary">پاسخ کارشناس: </span>
                        {ord.customerReplyNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </AppShell>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; count?: number; icon: typeof ShoppingBag }> = [
    { id: 'orders', label: 'سفارش‌ها و استعلام‌ها', count: state.orders.length, icon: ShoppingBag },
    { id: 'crm', label: 'مشتریان (CRM) و حسابداری', count: state.customers.length, icon: Users },
    { id: 'blog', label: 'مدیریت وبلاگ', count: state.blogPosts.length, icon: BookOpenText },
    { id: 'ai', label: 'تنظیمات هوش مصنوعی', icon: Bot },
  ];

  return (
    <AppShell
      title="پنل مدیریت مرکزی"
      mobileTitle="مدیریت"
      subtitle="خلاصه کارهای فوری و مدیریت سفارش‌ها، CRM، وبلاگ و تنظیمات هوش مصنوعی"
    >
      {/* Urgent-Action Clickable KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('orders');
            setOrderStatusFilter('pending');
          }}
          className="bg-surface border border-border hover:border-primary rounded-2xl p-4 card-elevated text-right flex flex-col gap-1.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-text-secondary">استعلام‌های منتظر</span>
            <ClipboardList className="w-4 h-4 text-primary" />
          </div>
          <span className="font-bold text-[24px] text-on-warning-soft tabular-nums">
            {formatNumber(pendingQuotesCount)}
          </span>
          <span className="text-[11px] text-text-muted">کلیک برای بررسی فوری</span>
        </button>

        <button
          type="button"
          onClick={() => setShowFailedPanel((prev) => !prev)}
          className={`bg-surface border rounded-2xl p-4 card-elevated text-right flex flex-col gap-1.5 transition-colors cursor-pointer ${
            failedQueueItems.length > 0
              ? 'border-error/40 hover:border-error'
              : 'border-border hover:border-primary'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-text-secondary">انتشارهای ناموفق</span>
            <AlertTriangle
              className={`w-4 h-4 ${failedQueueItems.length > 0 ? 'text-error' : 'text-geo-teal'}`}
            />
          </div>
          <span
            className={`font-bold text-[24px] tabular-nums ${
              failedQueueItems.length > 0 ? 'text-error' : 'text-geo-teal'
            }`}
          >
            {formatNumber(failedQueueItems.length)}
          </span>
          <span className="text-[11px] text-text-muted">
            {failedQueueItems.length > 0 ? 'کلیک برای تلاش مجدد' : 'همه کانال‌ها سالم هستند'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('blog')}
          className="bg-surface border border-border hover:border-primary rounded-2xl p-4 card-elevated text-right flex flex-col gap-1.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-text-secondary">مقالات پیش‌نویس</span>
            <FileEdit className="w-4 h-4 text-primary" />
          </div>
          <span className="font-bold text-[24px] text-primary tabular-nums">
            {formatNumber(draftBlogCount)}
          </span>
          <span className="text-[11px] text-text-muted">
            از مجموع {formatNumber(state.blogPosts.length)} مقاله وبلاگ
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('crm')}
          className="bg-surface border border-border hover:border-primary rounded-2xl p-4 card-elevated text-right flex flex-col gap-1.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-text-secondary">درآمد ثبت‌شده</span>
            <Wallet className="w-4 h-4 text-geo-teal" />
          </div>
          <span className="font-bold text-[19px] leading-8 text-geo-teal tabular-nums">
            {formatToman(paidRevenue)}
          </span>
          <span className="text-[11px] text-text-muted">مشاهده فاکتورها و CRM</span>
        </button>
      </section>

      {/* Expandable Failed Publishes Quick-Action Drawer/Panel */}
      {showFailedPanel && (
        <section className="bg-surface border border-error/35 rounded-2xl p-4 sm:p-5 card-elevated flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-[14px] text-text-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-error" />
              <span>انتشارهای ناموفق نیازمند پیگیری ({formatNumber(failedQueueItems.length)})</span>
            </h2>
            <div className="flex items-center gap-2">
              <Link
                href="/publishing"
                className="text-[12px] font-bold text-primary hover:underline"
              >
                باز کردن صف انتشار
              </Link>
              <button
                type="button"
                onClick={() => setShowFailedPanel(false)}
                className="text-[12px] text-text-secondary hover:text-text-primary cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>

          {failedQueueItems.length === 0 ? (
            <p className="text-[13px] text-geo-teal font-medium">
              در حال حاضر هیچ مورد ناموفقی در صف انتشار وجود ندارد.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {failedQueueItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[13px] text-text-primary leading-snug">{item.title}</p>
                    <p className="text-[11px] text-error mt-0.5">
                      {item.platform} · {item.errorMessage || 'خطای اتصال به درگاه انتشار'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => retryQueueItem(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-bold cursor-pointer shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>تلاش مجدد</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main 4-Tab Workspace */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-6 card-elevated flex flex-col gap-5">
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-canvas border border-border"
          role="tablist"
          aria-label="ماژول‌های پنل مدیریت"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 rounded-xl text-[11.5px] sm:text-[12px] font-bold leading-snug text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-[10.5px] sm:text-[11px] tabular-nums shrink-0 ${
                      active ? 'text-white/90' : 'text-text-muted'
                    }`}
                  >
                    ({formatNumber(tab.count)})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Module 1: Orders & Quote Inquiries */}
        {activeTab === 'orders' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="جست‌وجوی کد سفارش یا برند..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                aria-label="فیلتر وضعیت سفارش"
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="all">همه وضعیت‌ها</option>
                <option value="pending">در انتظار بررسی</option>
                <option value="quoted">قیمت‌گذاری شده</option>
                <option value="customer_approved">تأیید مشتری</option>
                <option value="in_progress">در حال اجرا</option>
                <option value="completed">تکمیل شده</option>
              </select>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-strong bg-canvas p-8 text-center flex flex-col items-center gap-2.5">
                <p className="text-[13px] font-medium text-text-secondary">
                  {state.orders.length === 0
                    ? 'هنوز هیچ سفارش یا استعلام قیمتی ثبت نشده است.'
                    : 'درخواستی با این فیلتر یا جست‌وجو یافت نشد.'}
                </p>
                {state.orders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSearch('');
                      setOrderStatusFilter('all');
                    }}
                    className="px-3.5 py-1.5 rounded-xl border border-border bg-surface hover:border-primary text-[12px] font-bold text-primary cursor-pointer"
                  >
                    پاک کردن فیلترها
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="p-4 rounded-xl bg-canvas border border-border hover:border-primary/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => openOrderDrawer(ord)}
                        className="min-w-0 text-right cursor-pointer group flex-1"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-primary font-bold text-[12px] tabular-nums" dir="ltr">
                            {ord.code}
                          </span>
                          <span className="font-bold text-[14px] text-text-primary group-hover:text-primary">
                            {ord.serviceName}
                          </span>
                          <span className={`text-[12px] font-bold ${meta.cls}`}>
                            · {meta.label}
                          </span>
                        </div>
                        <p className="text-[12px] text-text-secondary mt-1 tabular-nums">
                          {ord.brandName} · ثبت: {formatJalaliDisplay(ord.createdAtJalali)} ·{' '}
                          {ord.proposedPriceToman ? (
                            <strong className="text-on-geo-teal-soft">
                              قیمت پیشنهادی: {formatToman(ord.proposedPriceToman)}
                            </strong>
                          ) : (
                            <span>
                              بازه تخمینی: {formatToman(ord.budgetMinToman)} تا{' '}
                              {formatToman(ord.budgetMaxToman)}
                            </span>
                          )}
                        </p>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openOrderDrawer(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-soft text-primary text-[12px] font-bold cursor-pointer hover:bg-primary hover:text-on-primary transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>بررسی و قیمت‌گذاری</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingOrder(ord)}
                          aria-label={`حذف سفارش ${ord.code}`}
                          className="p-1.5 rounded-lg border border-border bg-surface text-error hover:bg-error-soft cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Module 2: CRM & Accounting */}
        {activeTab === 'crm' && (
          <AdminCrmTab
            onOpenCustomerDrawer={openCustomerDrawer}
            onOpenTeamDrawer={openTeamDrawer}
          />
        )}

        {/* Module 3: Blog Management */}
        {activeTab === 'blog' && <AdminBlogTab />}

        {/* Module 4: Unified AI & Web Research Settings */}
        {activeTab === 'ai' && <AdminAiTab />}
      </section>

      {/* Left-Side Detail Drawer */}
      <Drawer
        open={Boolean(selectedOrder || selectedCustomer || selectedTeam)}
        onClose={() => setDetailTarget(null)}
        title={
          selectedOrder
            ? `استعلام ${selectedOrder.code}`
            : selectedCustomer
              ? selectedCustomer.brand
              : selectedTeam
                ? selectedTeam.name
                : 'جزئیات'
        }
        subtitle={
          selectedOrder
            ? selectedOrder.serviceName
            : selectedCustomer
              ? `${selectedCustomer.domain} · ${selectedCustomer.siteType}`
              : selectedTeam
                ? `${selectedTeam.accessLevel} · ${selectedTeam.isActive ? 'فعال' : 'غیرفعال'}`
                : ''
        }
        footer={
          selectedOrder ? (
            <>
              <button
                type="button"
                onClick={handleSaveOrderQuote}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>ثبت قیمت و ارسال پاسخ</span>
              </button>
              <button
                type="button"
                onClick={() => setDeletingOrder(selectedOrder)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-error-soft text-error text-[12px] font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            </>
          ) : undefined
        }
      >
        {/* Order Quote Pricing Workflow */}
        {selectedOrder && (
          <>
            <div className="p-4 rounded-2xl bg-canvas border border-border flex flex-col gap-2 text-[13px]">
              <h3 className="font-bold text-[14px] text-text-primary">مشخصات درخواست مشتری</h3>
              <p className="text-text-secondary">
                برند: <strong className="text-text-primary">{selectedOrder.brandName}</strong>
              </p>
              <p className="text-text-secondary tabular-nums">
                بازه تخمینی:{' '}
                <strong className="text-primary">
                  {formatToman(selectedOrder.budgetMinToman)} تا{' '}
                  {formatToman(selectedOrder.budgetMaxToman)}
                </strong>
              </p>
              <p className="text-text-secondary">زمان‌بندی: {selectedOrder.timeline}</p>
              <p className="flex items-center gap-2 text-text-secondary">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span dir="ltr" className="tabular-nums">{selectedOrder.phone}</span>
              </p>
              <p className="flex items-center gap-2 text-text-secondary">
                <Mail className="w-4 h-4 text-geo-teal shrink-0" />
                <span dir="ltr">{selectedOrder.email}</span>
              </p>
              {selectedOrder.siteUrl && (
                <p className="flex items-center gap-2 text-text-secondary">
                  <Globe className="w-4 h-4 text-primary shrink-0" />
                  <span dir="ltr" className="break-all">{selectedOrder.siteUrl}</span>
                </p>
              )}
              {selectedOrder.notes && (
                <p className="text-[12px] text-text-secondary leading-relaxed pt-2 border-t border-border">
                  {selectedOrder.notes}
                </p>
              )}
            </div>

            {selectedOrder.selectedRequirements && selectedOrder.selectedRequirements.length > 0 && (
              <div className="p-4 rounded-2xl bg-canvas border border-border flex flex-col gap-2">
                <h3 className="font-bold text-[13px] text-text-primary">
                  نیازهای کلیدی انتخاب‌شده
                </h3>
                <ul className="flex flex-col gap-1.5 text-[12px] text-text-primary">
                  {selectedOrder.selectedRequirements.map((req) => (
                    <li key={req} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-geo-teal shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-primary-soft/35 border border-primary/25 flex flex-col gap-3">
              <h3 className="font-bold text-[14px] text-text-primary">
                تعیین قیمت نهایی و تغییر وضعیت
              </h3>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  قیمت پیشنهادی / نهایی (تومان)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={proposedPriceInput}
                  onChange={(e) => setProposedPriceInput(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[13px] font-bold tabular-nums text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">وضعیت سفارش</span>
                <select
                  value={orderStatusInput}
                  onChange={(e) => setOrderStatusInput(e.target.value as OrderStatus)}
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[13px] text-text-primary focus:border-primary focus:outline-none"
                >
                  <option value="pending">در انتظار بررسی</option>
                  <option value="quoted">قیمت‌گذاری شده</option>
                  <option value="customer_approved">تأیید مشتری</option>
                  <option value="in_progress">در حال اجرا</option>
                  <option value="completed">تکمیل شده</option>
                  <option value="cancelled">لغوشده</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  پاسخ یا یادداشت ارسالی به مشتری
                </span>
                <textarea
                  rows={3}
                  value={customerReplyInput}
                  onChange={(e) => setCustomerReplyInput(e.target.value)}
                  placeholder="مثلاً: برآورد دقیق بر اساس نیازهای شما آماده شد؛ زمان اجرا ۲۵ روز کاری."
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-secondary">
                  یادداشت داخلی مدیر (مخفی از مشتری)
                </span>
                <textarea
                  rows={2}
                  value={drawerNote}
                  onChange={(e) => setDrawerNote(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          </>
        )}

        {/* Customer Drawer Details */}
        {selectedCustomer && (
          <>
            <div className="p-4 rounded-2xl bg-canvas border border-border flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-text-secondary">پلن فعال</span>
                <span className="font-bold text-primary">{selectedCustomer.plan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">مبلغ ماهانه</span>
                <span className="font-bold tabular-nums">
                  {formatToman(selectedCustomer.monthlyPriceToman)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">مصرف سهمیه</span>
                <span className="tabular-nums">
                  {toPersianDigits(selectedCustomer.quotaUsed)} از{' '}
                  {toPersianDigits(selectedCustomer.quotaTotal)}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-bold text-[13px] text-text-primary">یادداشت مدیر</span>
              <textarea
                rows={3}
                value={drawerNote}
                onChange={(e) => setDrawerNote(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              />
              <button
                type="button"
                onClick={() => updateCustomer(selectedCustomer.id, { adminNote: drawerNote })}
                className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ذخیره یادداشت</span>
              </button>
            </div>
          </>
        )}

        {/* Team Drawer Details */}
        {selectedTeam && (
          <div className="flex flex-col gap-3">
            <div className="p-4 rounded-2xl bg-canvas border border-border text-[13px] flex flex-col gap-1.5">
              <p className="font-bold text-text-primary">{selectedTeam.roleSummary}</p>
              <p className="text-text-secondary" dir="ltr">
                {selectedTeam.email}
              </p>
              <p className="text-primary font-bold">{selectedTeam.accessLevel}</p>
            </div>
            <textarea
              rows={3}
              value={drawerNote}
              onChange={(e) => setDrawerNote(e.target.value)}
              placeholder="یادداشت مدیریتی همکار..."
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
            <button
              type="button"
              onClick={() => updateTeamMember(selectedTeam.id, { adminNote: drawerNote })}
              className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>ذخیره یادداشت</span>
            </button>
          </div>
        )}
      </Drawer>

      <ConfirmDeleteModal
        open={Boolean(deletingOrder)}
        onClose={() => setDeletingOrder(null)}
        onConfirm={() => deletingOrder && deleteOrder(deletingOrder.id)}
        title="تأیید حذف سفارش"
        itemLabel={deletingOrder?.code ?? ''}
      />
    </AppShell>
  );
}
