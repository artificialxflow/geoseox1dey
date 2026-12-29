'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  CheckCircle2,
  ArrowLeft,
  CreditCard,
  Layers,
  ClipboardList,
} from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { useApp } from '@/context/AppContext';
import { SUBSCRIPTION_PLANS } from '@/data/catalog';
import type { ServiceOrder } from '@/types';
import { formatToman, formatNumber, toLatinDigits } from '@/utils/format';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';

export default function CartPage() {
  const {
    state,
    setCartPlan,
    checkoutCart,
  } = useApp();

  const activeProject = state.projects[state.activeProjectId];
  const { plan } = state.cart;

  const [brandName, setBrandName] = useState(activeProject.name);
  const [siteUrl, setSiteUrl] = useState(`https://${activeProject.domain}`);
  const [phone, setPhone] = useState('09123456789');
  const [email, setEmail] = useState(state.authUser?.email || 'ali@laptopmarket.ir');
  const [notes, setNotes] = useState('');
  const [dueDateJalali, setDueDateJalali] = useState(() =>
    formatJalaliKey(getTodayJalaliTehran())
  );
  const [receipt, setReceipt] = useState<ServiceOrder | null>(null);

  const planTotal = plan?.monthlyPriceToman ?? 0;
  const grandTotal = planTotal;
  const hasItems = Boolean(plan);

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasItems) return;
    const created = checkoutCart({
      brandName,
      siteUrl,
      phone: toLatinDigits(phone).trim(),
      email,
      notes,
      dueDateJalali,
    });
    if (created) {
      setReceipt(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-canvas text-text-primary min-h-dvh flex flex-col">
      <PublicHeader />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-[24px] sm:text-[30px] text-text-primary flex items-center gap-2.5">
              <ShoppingCart className="w-6 h-6 text-primary shrink-0" />
              <span>سبد خرید و پیش‌فاکتور</span>
            </h1>
            <p className="text-[13px] text-text-secondary mt-1">
              سبد خرید ویژه انتخاب و فعال‌سازی پلن‌های اشتراک آماده جئوسئوایکس است.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary"
          >
            <ClipboardList className="w-4 h-4 text-primary" />
            <span>استعلام قیمت خدمات اختصاصی</span>
          </Link>
        </div>

        {/* Payment Success Receipt */}
        {receipt && (
          <section className="rounded-3xl bg-geo-teal-soft/75 border border-geo-teal/35 p-6 sm:p-8 flex flex-col gap-4 card-elevated">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-on-geo-teal-soft shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-[19px] text-on-geo-teal-soft">
                  سفارش شما با موفقیت ثبت و پرداخت (نمایشی) تأیید شد
                </h2>
                <p className="text-[14px] text-text-primary mt-1 leading-relaxed">
                  کد پیگیری: <strong className="tabular-nums">{receipt.code}</strong> ·{' '}
                  {receipt.serviceName}
                </p>
                <p className="text-[13px] text-text-secondary mt-1">
                  این سفارش در پنل مدیریت مرکزی ثبت شده و در صورت انتخاب پلن اشتراک، سهمیه پروژه «
                  {activeProject.name}» بلافاصله به‌روزرسانی شده است.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold"
              >
                بازگشت به داشبورد ({activeProject.activePlan})
              </Link>
              <Link
                href="/admin"
                className="px-5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary"
              >
                مشاهده سفارش در پنل ادمین
              </Link>
            </div>
          </section>
        )}

        {!hasItems ? (
          <section className="bg-surface border border-border rounded-3xl p-6 sm:p-8 card-elevated flex flex-col gap-6">
            <div className="text-center max-w-lg mx-auto flex flex-col gap-2">
              <h2 className="font-bold text-[19px] text-text-primary">سبد خرید شما فعلاً خالی است</h2>
              <p className="text-[13px] text-text-secondary leading-relaxed">
                از لیست سریع زیر می‌توانید یک پلن اشتراک یا خدمت اختصاصی انتخاب کنید تا پیش‌فاکتور
                آن ساخته شود.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="flex flex-col gap-3">
                <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  <span>انتخاب سریع پلن اشتراک</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SUBSCRIPTION_PLANS.map((p) => (
                    <button
                      key={p.plan}
                      type="button"
                      onClick={() =>
                        setCartPlan({
                          plan: p.plan,
                          title: p.title,
                          monthlyPriceToman: p.monthlyPriceToman,
                          quotaTotal: p.quotaTotal,
                          description: p.description,
                        })
                      }
                      className="text-right p-4 rounded-2xl border border-border bg-canvas hover:border-primary transition-colors flex flex-col gap-1 cursor-pointer"
                    >
                      <span className="font-bold text-[14px] text-text-primary">{p.title}</span>
                      <span className="text-[11px] font-medium text-primary">{p.suitableFor}</span>
                      <span className="text-[13px] font-bold text-primary tabular-nums mt-0.5">
                        {p.monthlyPriceToman === 0
                          ? 'رایگان'
                          : `${formatToman(p.monthlyPriceToman)} / ماه`}
                      </span>
                      <span className="text-[11px] text-text-muted tabular-nums">
                        سقف {formatNumber(p.quotaTotal)} محتوا در ماه
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-geo-teal" />
                  <span>نیاز به خدمات اختصاصی پروژه‌ای دارید؟</span>
                </h3>
                <div className="rounded-2xl bg-primary-soft/45 border border-primary/20 p-5 flex flex-col gap-3">
                  <p className="text-[13px] text-text-secondary leading-relaxed">
                    طراحی سایت و فروشگاه، CRM/ERP، اتوماسیون، گرافیک، ویدیوی هوش مصنوعی و اتصال API اختصاصی از طریق ویزارد ۳ مرحله‌ای استعلام قیمت ثبت می‌شوند.
                  </p>
                  <Link
                    href="/services"
                    className="self-start inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>دریافت مظنه و ثبت سفارش</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleCheckout}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Right Column: Selected Items + Contact */}
            <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
              {/* Plan Slot */}
              <section className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                  <h2 className="font-bold text-[16px] text-text-primary flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    <span>پلن اشتراک ماهانه (حداکثر ۱ پلن)</span>
                  </h2>
                  {plan && (
                    <button
                      type="button"
                      onClick={() => setCartPlan(null)}
                      className="text-[12px] text-error hover:underline cursor-pointer"
                    >
                      حذف پلن
                    </button>
                  )}
                </div>

                {plan ? (
                  <div className="p-4 rounded-xl bg-primary-soft/60 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[15px] text-text-primary">{plan.title}</p>
                      <p className="text-[12px] text-text-secondary mt-0.5 tabular-nums">
                        {plan.description} · سقف {formatNumber(plan.quotaTotal)} محتوا در ماه
                      </p>
                    </div>
                    <span className="font-bold text-[15px] text-primary tabular-nums shrink-0">
                      {plan.monthlyPriceToman === 0
                        ? 'رایگان'
                        : formatToman(plan.monthlyPriceToman)}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {SUBSCRIPTION_PLANS.map((p) => (
                      <button
                        key={p.plan}
                        type="button"
                        onClick={() =>
                          setCartPlan({
                            plan: p.plan,
                            title: p.title,
                            monthlyPriceToman: p.monthlyPriceToman,
                            quotaTotal: p.quotaTotal,
                            description: p.description,
                          })
                        }
                        className="px-3 py-2 rounded-xl border border-border bg-canvas hover:border-primary text-[12px] font-medium text-text-primary cursor-pointer"
                      >
                        + {p.title}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Info Banner linking custom services to quote wizard */}
              <div className="rounded-2xl bg-geo-teal-soft/45 border border-geo-teal/25 p-4 flex flex-wrap items-center justify-between gap-3 text-[12px]">
                <span className="text-text-primary">
                  برای سفارش پروژه‌های اختصاصی (سایت، CRM، اتوماسیون یا اتصال API) از فرم استعلام قیمت استفاده کنید.
                </span>
                <Link href="/services" className="font-bold text-on-geo-teal-soft hover:underline whitespace-nowrap">
                  مشاهده خدمات اختصاصی
                </Link>
              </div>

              {/* Brand & Contact Confirmation */}
              <section className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-4">
                <h2 className="font-bold text-[16px] text-text-primary pb-2 border-b border-border">
                  تأیید اطلاعات برند و تماس
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-text-primary">نام برند / فروشگاه</span>
                    <input
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-text-primary">نشانی سایت</span>
                    <input
                      type="url"
                      dir="ltr"
                      value={siteUrl}
                      onChange={(e) => setSiteUrl(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-text-primary">شماره تماس</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(toLatinDigits(e.target.value))}
                      className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-text-primary">ایمیل فاکتور</span>
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>

                <JalaliDatePicker
                  label="تاریخ شروع یا تحویل مدنظر (شمسی)"
                  value={dueDateJalali}
                  onChange={setDueDateJalali}
                />

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-text-primary">
                    توضیحات تکمیلی پیش‌فاکتور (اختیاری)
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="اگر نکته خاصی برای تیم فنی یا مالی دارید اینجا بنویسید..."
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              </section>
            </div>

            {/* Left Column: Sticky Proforma Invoice */}
            <aside className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated lg:sticky lg:top-20 flex flex-col gap-4">
              <h2 className="font-bold text-[17px] text-text-primary pb-2.5 border-b border-border">
                پیش‌فاکتور نهایی
              </h2>

              <div className="flex flex-col gap-3 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-secondary">اشتراک ماهانه انتخاب‌شده</span>
                  <span className="font-medium text-text-primary tabular-nums">
                    {formatToman(planTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                  <span className="font-bold text-[15px] text-text-primary">مبلغ قابل پرداخت</span>
                  <span className="font-bold text-[20px] text-primary tabular-nums">
                    {grandTotal === 0 ? 'رایگان' : formatToman(grandTotal)}
                  </span>
                </div>
              </div>

              <div className="text-[12px] text-text-secondary leading-relaxed bg-primary-soft/45 border border-primary/25 rounded-xl p-3">
                <p className="font-bold text-text-primary mb-0.5">
                  پرداخت نمایشی — بدون نیاز به کارت بانکی
                </p>
                <p>
                  پرداخت در این پروتوتایپ به‌صورت نمایشی انجام می‌شود؛ بلافاصله سفارش در پنل ادمین
                  ثبت و وضعیت اشتراک پروژه به‌روزرسانی خواهد شد.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>تکمیل سریع و فعال‌سازی (نمایشی)</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <Link
                href="/checkout"
                className="w-full py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-text-primary text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>ادامه در صفحه اختصاصی تسویه‌حساب</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </aside>
          </form>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
