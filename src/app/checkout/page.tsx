'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Layers,
  Info,
} from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { useApp } from '@/context/AppContext';
import { SUBSCRIPTION_PLANS } from '@/data/catalog';
import type { ServiceOrder } from '@/types';
import { formatToman, formatNumber, toLatinDigits } from '@/utils/format';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';

export default function CheckoutPage() {
  const { state, setCartPlan, checkoutCart } = useApp();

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

  const handleConfirmDemoCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;
    const created = checkoutCart({
      brandName: brandName.trim() || activeProject.name,
      siteUrl: siteUrl.trim(),
      phone: toLatinDigits(phone).trim(),
      email: email.trim(),
      notes: notes.trim(),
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

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col gap-6">
        {/* Transparent Demo Payment Banner */}
        <section
          role="status"
          className="rounded-2xl bg-primary-soft/70 border border-primary/30 p-4 sm:p-5 flex items-start gap-3 card-elevated"
        >
          <span className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <p className="font-bold text-[15px] text-text-primary">
              پرداخت نمایشی — بدون نیاز به کارت بانکی
            </p>
            <p className="text-[12.5px] sm:text-[13px] text-text-secondary leading-relaxed">
              این نسخه یک پیش‌نمایش تعاملی است و هیچ درگاه بانکی یا کسر وجه واقعی وجود ندارد. با
              تأیید سفارش در این صفحه، پلن انتخابی بلافاصله روی فضای کاری شما فعال و پیش‌فاکتور آن در
              پنل مدیریت ثبت می‌شود.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-[22px] sm:text-[28px] text-text-primary flex items-center gap-2.5">
              <CreditCard className="w-6 h-6 text-primary shrink-0" />
              <span>تسویه‌حساب نمایشی و فعال‌سازی پلن</span>
            </h1>
            <p className="text-[13px] text-text-secondary mt-1">
              پلن انتخابی خود را بررسی و با یک کلیک بدون ورود اطلاعات بانکی فعال کنید.
            </p>
          </div>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary"
          >
            <ArrowRight className="w-4 h-4 text-primary" />
            <span>بازگشت به سبد خرید</span>
          </Link>
        </div>

        {/* Receipt after demo checkout */}
        {receipt && (
          <section className="rounded-3xl bg-geo-teal-soft/75 border border-geo-teal/35 p-6 sm:p-8 flex flex-col gap-4 card-elevated">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-on-geo-teal-soft shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <h2 className="font-bold text-[18px] sm:text-[20px] text-on-geo-teal-soft">
                  فعال‌سازی نمایشی با موفقیت انجام شد
                </h2>
                <p className="text-[14px] text-text-primary leading-relaxed">
                  کد پیگیری: <strong className="tabular-nums">{receipt.code}</strong> ·{' '}
                  {receipt.serviceName}
                </p>
                <p className="text-[13px] text-text-secondary leading-relaxed">
                  سهمیه پروژه «{activeProject.name}» بلافاصله به پلن «{activeProject.activePlan}»
                  به‌روزرسانی شد و رسید نمایشی در پنل مدیریت ثبت گردید.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold"
              >
                ورود به داشبورد ({activeProject.activePlan})
              </Link>
              <Link
                href="/admin"
                className="px-5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary"
              >
                مشاهده فاکتور در پنل مدیریت
              </Link>
            </div>
          </section>
        )}

        {!plan ? (
          <section className="bg-surface border border-border rounded-3xl p-6 sm:p-8 card-elevated flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-bold text-[18px] text-text-primary flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary shrink-0" />
                <span>ابتدا یک پلن اشتراک برای تسویه انتخاب کنید</span>
              </h2>
              <p className="text-[13px] text-text-secondary">
                هنوز پلنی در سبد خرید شما نیست؛ از گزینه‌های زیر پلن متناسب با کسب‌وکار خود را
                انتخاب کنید.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
                  className="text-right p-4 rounded-2xl border border-border bg-canvas hover:border-primary transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-[15px] text-text-primary">{p.title}</span>
                    <span className="text-[11.5px] font-medium text-primary">{p.suitableFor}</span>
                    <span className="text-[12px] text-text-secondary leading-relaxed">
                      {p.description}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-border/70 flex flex-col gap-0.5">
                    <span className="text-[14px] font-bold text-primary tabular-nums">
                      {p.monthlyPriceToman === 0
                        ? 'رایگان'
                        : `${formatToman(p.monthlyPriceToman)} / ماه`}
                    </span>
                    <span className="text-[11px] text-text-muted tabular-nums">
                      سقف {formatNumber(p.quotaTotal)} محتوا در ماه
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleConfirmDemoCheckout}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
              {/* Selected Plan Summary */}
              <section className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                  <h2 className="font-bold text-[15.5px] text-text-primary flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    <span>پلن انتخاب‌شده</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCartPlan(null)}
                    className="text-[12px] text-primary hover:underline font-medium cursor-pointer"
                  >
                    تغییر پلن
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-primary-soft/55 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[15px] text-text-primary">{plan.title}</p>
                    <p className="text-[12px] text-text-secondary mt-0.5 tabular-nums">
                      {plan.description} · سقف {formatNumber(plan.quotaTotal)} محتوا در ماه
                    </p>
                  </div>
                  <span className="font-bold text-[16px] text-primary tabular-nums shrink-0">
                    {plan.monthlyPriceToman === 0
                      ? 'رایگان'
                      : formatToman(plan.monthlyPriceToman)}
                  </span>
                </div>
              </section>

              {/* Contact & Workspace Info */}
              <section className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-4">
                <h2 className="font-bold text-[15.5px] text-text-primary pb-2 border-b border-border">
                  مشخصات صاحب حساب برای ثبت پیش‌فاکتور
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-text-primary">
                      نام برند یا فروشگاه
                    </span>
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
                  label="تاریخ شروع مدنظر (شمسی)"
                  value={dueDateJalali}
                  onChange={setDueDateJalali}
                />

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-text-primary">
                    توضیحات تکمیلی (اختیاری)
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="اگر نکته‌ای برای تیم پشتیبانی دارید بنویسید..."
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              </section>
            </div>

            {/* Sticky Demo Invoice Card */}
            <aside className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated lg:sticky lg:top-20 flex flex-col gap-4">
              <h2 className="font-bold text-[16.5px] text-text-primary pb-2.5 border-b border-border">
                خلاصه تسویه‌حساب نمایشی
              </h2>

              <div className="flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-secondary">پلن انتخابی</span>
                  <span className="font-bold text-text-primary">{plan.title}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-secondary">سقف تولید محتوا</span>
                  <span className="font-medium text-text-primary tabular-nums">
                    {formatNumber(plan.quotaTotal)} محتوا در ماه
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-secondary">مبلغ فاکتور نمایشی</span>
                  <span className="font-bold text-[19px] text-primary tabular-nums">
                    {planTotal === 0 ? 'رایگان' : formatToman(planTotal)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-canvas border border-border p-3 text-[12px] text-text-secondary flex items-start gap-2 leading-relaxed">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>
                  نیازی به شماره کارت، رمز پویا یا درگاه بانکی نیست؛ با کلیک روی دکمه زیر اشتراک
                  به‌صورت آزمایشی فعال می‌شود.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تأیید و فعال‌سازی پلن (نمایشی)</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </aside>
          </form>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
