'use client';

import { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Search,
  Check,
  UserPlus,
  AlertCircle,
  MessageSquareText,
  Receipt,
  Users,
  UserCog,
} from 'lucide-react';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { useApp } from '@/context/AppContext';
import type {
  AccountingInvoice,
  AdminCustomer,
  CrmInteraction,
  CustomerStatus,
  InvoiceStatus,
  SiteType,
  SubscriptionPlan,
  TeamAccessLevel,
  TeamMember,
} from '@/types';
import {
  formatNumber,
  formatToman,
  normalizePersianText,
  parseNumericInput,
  toPersianDigits,
} from '@/utils/format';
import { formatJalaliDisplay, formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';

const PLAN_PRICES: Record<SubscriptionPlan, number> = {
  رایگان: 0,
  پایه: 1900000,
  حرفه‌ای: 4500000,
  آژانس: 11800000,
};

type CrmSubView = 'customers' | 'invoices' | 'interactions' | 'team';

export function AdminCrmTab({
  onOpenCustomerDrawer,
  onOpenTeamDrawer,
}: {
  onOpenCustomerDrawer: (c: AdminCustomer) => void;
  onOpenTeamDrawer: (t: TeamMember) => void;
}) {
  const {
    state,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    addCrmInteraction,
    deleteCrmInteraction,
  } = useApp();

  const [subView, setSubView] = useState<CrmSubView>('customers');
  const [teamGuardError, setTeamGuardError] = useState<string | null>(null);

  // Customers state
  const [custSearch, setCustSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | SubscriptionPlan>('all');
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [editingCust, setEditingCust] = useState<AdminCustomer | null>(null);
  const [deletingCust, setDeletingCust] = useState<AdminCustomer | null>(null);
  const [custForm, setCustForm] = useState({
    brand: '',
    domain: '',
    siteType: 'فروشگاهی' as SiteType,
    plan: 'حرفه‌ای' as SubscriptionPlan,
    quotaUsed: '0',
    quotaTotal: '50',
    status: 'فعال' as CustomerStatus,
    renewalDateJalali: formatJalaliKey(getTodayJalaliTehran()),
  });

  // Invoices state
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [deletingInv, setDeletingInv] = useState<AccountingInvoice | null>(null);
  const [invForm, setInvForm] = useState({
    customerBrand: state.customers[0]?.brand || '',
    title: '',
    amountToman: '4500000',
    dueDateJalali: formatJalaliKey(getTodayJalaliTehran()),
    status: 'pending' as InvoiceStatus,
    paymentMethod: 'کارت‌به‌کارت / درگاه',
  });

  // Interactions state
  const [intModalOpen, setIntModalOpen] = useState(false);
  const [deletingInt, setDeletingInt] = useState<CrmInteraction | null>(null);
  const [intForm, setIntForm] = useState({
    customerBrand: state.customers[0]?.brand || '',
    channel: 'تماس تلفنی' as CrmInteraction['channel'],
    summary: '',
  });

  // Team state
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamMember | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<TeamMember | null>(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    email: '',
    roleSummary: '',
    accessLevel: 'سئو و محتوا' as TeamAccessLevel,
    isActive: true,
  });

  const filteredCustomers = useMemo(() => {
    const q = normalizePersianText(custSearch);
    return state.customers.filter((c) => {
      const matchQ =
        !q ||
        normalizePersianText(c.brand).includes(q) ||
        normalizePersianText(c.domain).includes(q) ||
        normalizePersianText(c.plan).includes(q);
      const matchPlan = planFilter === 'all' || c.plan === planFilter;
      return matchQ && matchPlan;
    });
  }, [state.customers, custSearch, planFilter]);

  const paidRevenue = useMemo(
    () =>
      state.invoices
        .filter((inv) => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.amountToman, 0),
    [state.invoices]
  );

  const overdueTotal = useMemo(
    () =>
      state.invoices
        .filter((inv) => inv.status === 'overdue')
        .reduce((sum, inv) => sum + inv.amountToman, 0),
    [state.invoices]
  );

  const pendingTotal = useMemo(
    () =>
      state.invoices
        .filter((inv) => inv.status === 'pending')
        .reduce((sum, inv) => sum + inv.amountToman, 0),
    [state.invoices]
  );

  const activeAdminsCount = useMemo(
    () => state.team.filter((t) => t.accessLevel === 'مدیر کل' && t.isActive).length,
    [state.team]
  );

  // Customer CRUD handlers
  const openAddCustomer = () => {
    setEditingCust(null);
    setCustForm({
      brand: '',
      domain: '',
      siteType: 'فروشگاهی',
      plan: 'پایه',
      quotaUsed: '0',
      quotaTotal: '20',
      status: 'فعال',
      renewalDateJalali: formatJalaliKey(getTodayJalaliTehran()),
    });
    setCustModalOpen(true);
  };

  const openEditCustomer = (c: AdminCustomer) => {
    setEditingCust(c);
    setCustForm({
      brand: c.brand,
      domain: c.domain,
      siteType: c.siteType,
      plan: c.plan,
      quotaUsed: String(c.quotaUsed),
      quotaTotal: String(c.quotaTotal),
      status: c.status,
      renewalDateJalali: c.renewalDateJalali,
    });
    setCustModalOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custForm.brand.trim() || !custForm.domain.trim()) return;
    const payload = {
      brand: custForm.brand.trim(),
      domain: custForm.domain.trim(),
      siteType: custForm.siteType,
      plan: custForm.plan,
      monthlyPriceToman: PLAN_PRICES[custForm.plan],
      quotaUsed: Math.max(0, Math.round(parseNumericInput(custForm.quotaUsed))),
      quotaTotal: Math.max(1, Math.round(parseNumericInput(custForm.quotaTotal))),
      status: custForm.status,
      renewalDateJalali: custForm.renewalDateJalali,
    };
    if (editingCust) updateCustomer(editingCust.id, payload);
    else addCustomer(payload);
    setCustModalOpen(false);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.customerBrand.trim() || !invForm.title.trim()) return;
    const today = formatJalaliKey(getTodayJalaliTehran());
    addInvoice({
      code: `INV-1405-${Math.floor(110 + Math.random() * 880)}`,
      customerBrand: invForm.customerBrand.trim(),
      title: invForm.title.trim(),
      amountToman: Math.max(0, Math.round(parseNumericInput(invForm.amountToman))),
      issueDateJalali: today,
      dueDateJalali: invForm.dueDateJalali || today,
      status: invForm.status,
      paymentMethod: invForm.paymentMethod.trim() || undefined,
    });
    setInvModalOpen(false);
  };

  const handleSaveInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intForm.summary.trim()) return;
    addCrmInteraction({
      customerBrand: intForm.customerBrand.trim() || 'مشتری جدید',
      channel: intForm.channel,
      summary: intForm.summary.trim(),
      authorName: state.authUser?.fullName || 'مدیر سیستم',
      dateJalali: formatJalaliKey(getTodayJalaliTehran()),
    });
    setIntModalOpen(false);
    setIntForm((prev) => ({ ...prev, summary: '' }));
  };

  // Team CRUD handlers (preserving last active admin protection)
  const openAddTeam = () => {
    setTeamGuardError(null);
    setEditingTeam(null);
    setTeamForm({
      name: '',
      email: '',
      roleSummary: '',
      accessLevel: 'سئو و محتوا',
      isActive: true,
    });
    setTeamModalOpen(true);
  };

  const openEditTeam = (tm: TeamMember) => {
    setTeamGuardError(null);
    setEditingTeam(tm);
    setTeamForm({
      name: tm.name,
      email: tm.email,
      roleSummary: tm.roleSummary,
      accessLevel: tm.accessLevel,
      isActive: tm.isActive,
    });
    setTeamModalOpen(true);
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamForm.name.trim()) return;
    const payload = {
      name: teamForm.name.trim(),
      email: teamForm.email.trim() || 'team@geoseox.ir',
      roleSummary: teamForm.roleSummary.trim() || 'همکار تیم جئوسئوایکس',
      accessLevel: teamForm.accessLevel,
      isActive: teamForm.isActive,
    };
    if (editingTeam) {
      const res = updateTeamMember(editingTeam.id, payload);
      if (!res.ok) {
        setTeamGuardError(res.error ?? 'حداقل یک مدیر کل فعال باید در سیستم باقی بماند.');
        return;
      }
    } else {
      addTeamMember(payload);
    }
    setTeamGuardError(null);
    setTeamModalOpen(false);
  };

  const handleConfirmDeleteTeam = () => {
    if (!deletingTeam) return;
    const res = deleteTeamMember(deletingTeam.id);
    if (!res.ok) {
      setTeamGuardError(res.error ?? 'حداقل یک مدیر کل فعال باید در سیستم باقی بماند.');
    } else {
      setTeamGuardError(null);
    }
  };

  const invStatusLabel = (s: InvoiceStatus) => {
    if (s === 'paid') return 'تسویه‌شده';
    if (s === 'overdue') return 'معوق';
    return 'در انتظار پرداخت';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Accounting KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-canvas border border-border p-3.5 flex flex-col gap-1">
          <span className="text-[11px] text-text-secondary">درآمد تسویه‌شده</span>
          <span className="font-bold text-[17px] text-on-geo-teal-soft tabular-nums">
            {formatToman(paidRevenue)}
          </span>
        </div>
        <div className="rounded-xl bg-canvas border border-border p-3.5 flex flex-col gap-1">
          <span className="text-[11px] text-text-secondary">فاکتورهای در انتظار</span>
          <span className="font-bold text-[17px] text-on-warning-soft tabular-nums">
            {formatToman(pendingTotal)}
          </span>
        </div>
        <div className="rounded-xl bg-canvas border border-border p-3.5 flex flex-col gap-1">
          <span className="text-[11px] text-text-secondary">مطالبات معوق</span>
          <span className="font-bold text-[17px] text-error tabular-nums">
            {formatToman(overdueTotal)}
          </span>
        </div>
        <div className="rounded-xl bg-canvas border border-border p-3.5 flex flex-col gap-1">
          <span className="text-[11px] text-text-secondary">مشتریان فعال</span>
          <span className="font-bold text-[17px] text-primary tabular-nums">
            {formatNumber(state.customers.length)} برند
          </span>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto max-w-full border-b border-border pb-3">
        {[
          { id: 'customers' as const, label: 'پروفایل مشتریان', icon: Users, count: state.customers.length },
          { id: 'invoices' as const, label: 'فاکتورها و حسابداری', icon: Receipt, count: state.invoices.length },
          { id: 'interactions' as const, label: 'یادداشت‌های پیگیری', icon: MessageSquareText, count: state.crmInteractions.length },
          { id: 'team' as const, label: 'همکاران و دسترسی', icon: UserCog, count: state.team.length },
        ].map((item) => {
          const Icon = item.icon;
          const active = subView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSubView(item.id);
                setTeamGuardError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-primary-soft text-primary'
                  : 'text-text-secondary hover:bg-canvas hover:text-text-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              <span className="tabular-nums opacity-75">({formatNumber(item.count)})</span>
            </button>
          );
        })}
      </div>

      {teamGuardError && subView === 'team' && (
        <div className="p-3.5 rounded-xl bg-error-soft border border-error/25 text-error text-[13px] font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{teamGuardError}</span>
        </div>
      )}

      {/* Sub-view 1: Customers */}
      {subView === 'customers' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder="جست‌وجوی برند یا دامنه..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value as 'all' | SubscriptionPlan)}
                aria-label="فیلتر پلن"
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="all">همه پلن‌ها</option>
                <option value="رایگان">رایگان</option>
                <option value="پایه">پایه</option>
                <option value="حرفه‌ای">حرفه‌ای</option>
                <option value="آژانس">آژانس</option>
              </select>
            </div>
            <button
              type="button"
              onClick={openAddCustomer}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن مشتری</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-right border-collapse min-w-[740px]">
              <thead className="bg-canvas border-b border-border text-[12px] text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-bold">برند و دامنه</th>
                  <th className="px-4 py-3 font-bold">پلن / مبلغ ماهانه</th>
                  <th className="px-4 py-3 font-bold">مصرف</th>
                  <th className="px-4 py-3 font-bold">وضعیت</th>
                  <th className="px-4 py-3 font-bold">تمدید (شمسی)</th>
                  <th className="px-4 py-3 font-bold text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface text-[13px]">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-[13px] text-text-secondary">
                          {state.customers.length === 0
                            ? 'هنوز مشتری‌ای در سامانه ثبت نشده است.'
                            : 'مشتری‌ای با این فیلتر یا جست‌وجو یافت نشد.'}
                        </p>
                        {state.customers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCustSearch('');
                              setPlanFilter('all');
                            }}
                            className="px-3.5 py-1.5 rounded-xl border border-border bg-canvas hover:border-primary text-[12px] font-bold text-primary cursor-pointer"
                          >
                            پاک کردن فیلترها
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onOpenCustomerDrawer(c)}
                        className="text-right group cursor-pointer"
                      >
                        <p className="font-bold text-text-primary group-hover:text-primary">{c.brand}</p>
                        <p className="text-[11px] text-text-muted" dir="ltr">
                          {c.domain} · {c.siteType}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <p className="font-medium text-text-primary">{c.plan}</p>
                      <p className="text-[11px] text-text-muted">{formatToman(c.monthlyPriceToman)}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {toPersianDigits(c.quotaUsed)} از {toPersianDigits(c.quotaTotal)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          c.status === 'فعال'
                            ? 'text-on-geo-teal-soft font-bold'
                            : c.status === 'معلق'
                              ? 'text-error font-bold'
                              : 'text-on-warning-soft font-bold'
                        }
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-text-secondary">
                      {formatJalaliDisplay(c.renewalDateJalali)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenCustomerDrawer(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-primary-soft/60 text-[12px] font-bold text-primary cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>جزئیات</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCustomer(c)}
                          className="p-1.5 rounded-lg border border-border bg-canvas text-text-primary hover:border-primary cursor-pointer"
                          aria-label={`ویرایش ${c.brand}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingCust(c)}
                          className="p-1.5 rounded-lg border border-border bg-canvas text-error hover:bg-error-soft cursor-pointer"
                          aria-label={`حذف ${c.brand}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-view 2: Invoices & Accounting */}
      {subView === 'invoices' && (
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center gap-2">
            <p className="text-[13px] text-text-secondary">
              مدیریت فاکتورها، پیش‌فاکتورها و وضعیت پرداخت مشتریان.
            </p>
            <button
              type="button"
              onClick={() => setInvModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>صدور فاکتور جدید</span>
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-right border-collapse min-w-[740px]">
              <thead className="bg-canvas border-b border-border text-[12px] text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-bold">کد / مشتری</th>
                  <th className="px-4 py-3 font-bold">شرح فاکتور</th>
                  <th className="px-4 py-3 font-bold">مبلغ</th>
                  <th className="px-4 py-3 font-bold">سررسید</th>
                  <th className="px-4 py-3 font-bold">وضعیت</th>
                  <th className="px-4 py-3 font-bold text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface text-[13px]">
                {state.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-primary tabular-nums" dir="ltr">
                        {inv.code}
                      </p>
                      <p className="text-[12px] text-text-primary">{inv.customerBrand}</p>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      <p>{inv.title}</p>
                      {inv.paymentMethod && (
                        <p className="text-[11px] text-text-muted">{inv.paymentMethod}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums">{formatToman(inv.amountToman)}</td>
                    <td className="px-4 py-3 tabular-nums text-text-secondary">
                      {formatJalaliDisplay(inv.dueDateJalali)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[12px] font-bold ${
                          inv.status === 'paid'
                            ? 'text-on-geo-teal-soft'
                            : inv.status === 'overdue'
                              ? 'text-error'
                              : 'text-on-warning-soft'
                        }`}
                      >
                        {invStatusLabel(inv.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => updateInvoice(inv.id, { status: 'paid' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-geo-teal text-on-geo-teal text-[11px] font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>تسویه شد</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeletingInv(inv)}
                          className="p-1.5 rounded-lg border border-border bg-canvas text-error hover:bg-error-soft cursor-pointer"
                          aria-label={`حذف فاکتور ${inv.code}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-view 3: CRM Interactions */}
      {subView === 'interactions' && (
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center gap-2">
            <p className="text-[13px] text-text-secondary">
              تاریخچه تماس‌ها، جلسات و یادداشت‌های پیگیری مشتریان.
            </p>
            <button
              type="button"
              onClick={() => setIntModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت یادداشت پیگیری</span>
            </button>
          </div>
          <div className="flex flex-col gap-2.5">
            {state.crmInteractions.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-canvas border border-border flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="font-bold text-text-primary">{item.customerBrand}</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-primary font-medium">{item.channel}</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-text-muted tabular-nums">
                      {formatJalaliDisplay(item.dateJalali)}
                    </span>
                  </div>
                  <p className="text-[13px] text-text-secondary leading-relaxed">{item.summary}</p>
                  <span className="text-[11px] text-text-muted">ثبت‌کننده: {item.authorName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeletingInt(item)}
                  className="p-1.5 rounded-lg border border-border bg-surface text-error hover:bg-error-soft cursor-pointer shrink-0"
                  aria-label="حذف یادداشت پیگیری"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-view 4: Team Access (Last-Admin Guard Preserved) */}
      {subView === 'team' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-text-secondary">
              برای امنیت سیستم، امکان حذف یا تنزل نقش آخرین مدیر کل فعال مسدود شده است.
            </p>
            <button
              type="button"
              onClick={openAddTeam}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>افزودن همکار</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.team.map((tm) => {
              const isLastActiveAdmin =
                tm.accessLevel === 'مدیر کل' && tm.isActive && activeAdminsCount <= 1;
              return (
                <div
                  key={tm.id}
                  className="p-4 rounded-xl bg-canvas border border-border flex flex-col gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTeamDrawer(tm)}
                    className="flex items-center gap-3 min-w-0 text-right cursor-pointer group"
                  >
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 ${
                        tm.accessLevel === 'مدیر کل'
                          ? 'bg-violet-soft text-on-violet-soft'
                          : 'bg-primary-soft text-on-primary-soft'
                      }`}
                    >
                      {tm.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-[14px] text-text-primary group-hover:text-primary truncate">
                        {tm.name}
                      </p>
                      <p className="text-[12px] text-text-secondary truncate">
                        {tm.accessLevel} · {tm.isActive ? 'فعال' : 'غیرفعال'}
                        {isLastActiveAdmin ? ' · تنها مدیر کل فعال' : ''}
                      </p>
                      <p className="text-[11px] text-text-muted truncate" dir="ltr">
                        {tm.email}
                      </p>
                    </div>
                  </button>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-border/70">
                    <button
                      type="button"
                      onClick={() => onOpenTeamDrawer(tm)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-primary-soft/60 text-[12px] font-bold text-primary cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>جزئیات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTeam(tm)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-text-primary hover:border-primary cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>ویرایش</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTeam(tm)}
                      title={
                        isLastActiveAdmin
                          ? 'حداقل یک مدیر کل فعال باید در سیستم باقی بماند'
                          : `حذف ${tm.name}`
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-error hover:bg-error-soft cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Customer Modal */}
      <Modal
        open={custModalOpen}
        onClose={() => setCustModalOpen(false)}
        title={editingCust ? 'ویرایش مشتری' : 'افزودن مشتری جدید'}
      >
        <form onSubmit={handleSaveCustomer} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">نام برند</span>
              <input
                type="text"
                required
                value={custForm.brand}
                onChange={(e) => setCustForm({ ...custForm, brand: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">دامنه</span>
              <input
                type="text"
                required
                dir="ltr"
                value={custForm.domain}
                onChange={(e) => setCustForm({ ...custForm, domain: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">نوع سایت</span>
              <select
                value={custForm.siteType}
                onChange={(e) => setCustForm({ ...custForm, siteType: e.target.value as SiteType })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              >
                <option value="فروشگاهی">فروشگاهی</option>
                <option value="محتوایی">محتوایی</option>
                <option value="شرکتی">شرکتی</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">پلن</span>
              <select
                value={custForm.plan}
                onChange={(e) => setCustForm({ ...custForm, plan: e.target.value as SubscriptionPlan })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              >
                <option value="رایگان">رایگان</option>
                <option value="پایه">پایه</option>
                <option value="حرفه‌ای">حرفه‌ای</option>
                <option value="آژانس">آژانس</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">وضعیت</span>
              <select
                value={custForm.status}
                onChange={(e) => setCustForm({ ...custForm, status: e.target.value as CustomerStatus })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              >
                <option value="فعال">فعال</option>
                <option value="آزمایشی">آزمایشی</option>
                <option value="نزدیک به تمدید">نزدیک به تمدید</option>
                <option value="معلق">معلق</option>
              </select>
            </label>
          </div>
          <JalaliDatePicker
            label="تاریخ تمدید (شمسی)"
            value={custForm.renewalDateJalali}
            onChange={(val) => setCustForm({ ...custForm, renewalDateJalali: val })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setCustModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره
            </button>
          </div>
        </form>
      </Modal>

      {/* Invoice Modal */}
      <Modal open={invModalOpen} onClose={() => setInvModalOpen(false)} title="صدور فاکتور جدید">
        <form onSubmit={handleSaveInvoice} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">برند مشتری</span>
            <input
              type="text"
              required
              value={invForm.customerBrand}
              onChange={(e) => setInvForm({ ...invForm, customerBrand: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">شرح فاکتور</span>
            <input
              type="text"
              required
              value={invForm.title}
              onChange={(e) => setInvForm({ ...invForm, title: e.target.value })}
              placeholder="مثلاً: تمدید اشتراک حرفه‌ای یا پیش‌پرداخت پروژه"
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">مبلغ (تومان)</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                required
                value={invForm.amountToman}
                onChange={(e) => setInvForm({ ...invForm, amountToman: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">وضعیت</span>
              <select
                value={invForm.status}
                onChange={(e) => setInvForm({ ...invForm, status: e.target.value as InvoiceStatus })}
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              >
                <option value="pending">در انتظار پرداخت</option>
                <option value="paid">تسویه‌شده</option>
                <option value="overdue">معوق</option>
              </select>
            </label>
          </div>
          <JalaliDatePicker
            label="تاریخ سررسید (شمسی)"
            value={invForm.dueDateJalali}
            onChange={(val) => setInvForm({ ...invForm, dueDateJalali: val })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setInvModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ثبت فاکتور
            </button>
          </div>
        </form>
      </Modal>

      {/* Interaction Modal */}
      <Modal
        open={intModalOpen}
        onClose={() => setIntModalOpen(false)}
        title="ثبت یادداشت پیگیری مشتری"
      >
        <form onSubmit={handleSaveInteraction} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">برند مشتری</span>
              <input
                type="text"
                required
                value={intForm.customerBrand}
                onChange={(e) => setIntForm({ ...intForm, customerBrand: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">کانال ارتباط</span>
              <select
                value={intForm.channel}
                onChange={(e) =>
                  setIntForm({
                    ...intForm,
                    channel: e.target.value as CrmInteraction['channel'],
                  })
                }
                className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
              >
                <option value="تماس تلفنی">تماس تلفنی</option>
                <option value="پیام‌رسان">پیام‌رسان</option>
                <option value="ایمیل">ایمیل</option>
                <option value="جلسه آنلاین">جلسه آنلاین</option>
                <option value="یادداشت داخلی">یادداشت داخلی</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">خلاصه گفتگو یا پیگیری</span>
            <textarea
              rows={3}
              required
              value={intForm.summary}
              onChange={(e) => setIntForm({ ...intForm, summary: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIntModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ثبت یادداشت
            </button>
          </div>
        </form>
      </Modal>

      {/* Team Modal */}
      <Modal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={editingTeam ? 'ویرایش همکار و دسترسی' : 'افزودن همکار جدید'}
      >
        <form onSubmit={handleSaveTeam} className="flex flex-col gap-3">
          {teamGuardError && (
            <div className="p-3 rounded-xl bg-error-soft text-error text-[12px] font-medium">
              {teamGuardError}
            </div>
          )}
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">نام و نام خانوادگی</span>
            <input
              type="text"
              required
              value={teamForm.name}
              onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">ایمیل</span>
            <input
              type="email"
              dir="ltr"
              value={teamForm.email}
              onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">سطح دسترسی</span>
            <select
              value={teamForm.accessLevel}
              onChange={(e) =>
                setTeamForm({ ...teamForm, accessLevel: e.target.value as TeamAccessLevel })
              }
              className="px-3 py-2 rounded-xl border border-border bg-canvas text-[13px]"
            >
              <option value="مدیر کل">مدیر کل</option>
              <option value="سئو و محتوا">سئو و محتوا</option>
              <option value="فنی و اتصال">فنی و اتصال</option>
              <option value="پشتیبانی">پشتیبانی</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={teamForm.isActive}
              onChange={(e) => setTeamForm({ ...teamForm, isActive: e.target.checked })}
              className="accent-primary w-4 h-4"
            />
            <span>حساب فعال باشد</span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setTeamModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deletingCust)}
        onClose={() => setDeletingCust(null)}
        onConfirm={() => deletingCust && deleteCustomer(deletingCust.id)}
        title="تأیید حذف مشتری"
        itemLabel={deletingCust?.brand ?? ''}
      />
      <ConfirmDeleteModal
        open={Boolean(deletingInv)}
        onClose={() => setDeletingInv(null)}
        onConfirm={() => deletingInv && deleteInvoice(deletingInv.id)}
        title="تأیید حذف فاکتور"
        itemLabel={deletingInv?.code ?? ''}
      />
      <ConfirmDeleteModal
        open={Boolean(deletingInt)}
        onClose={() => setDeletingInt(null)}
        onConfirm={() => deletingInt && deleteCrmInteraction(deletingInt.id)}
        title="تأیید حذف یادداشت پیگیری"
        itemLabel={deletingInt?.customerBrand ?? ''}
      />
      <ConfirmDeleteModal
        open={Boolean(deletingTeam)}
        onClose={() => setDeletingTeam(null)}
        onConfirm={handleConfirmDeleteTeam}
        title="تأیید حذف همکار"
        itemLabel={deletingTeam?.name ?? ''}
      />
    </div>
  );
}
