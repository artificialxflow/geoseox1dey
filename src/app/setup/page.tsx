'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Loader2,
  ShoppingBag,
  BookOpen,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { WizardStepper, WizardBottomBar } from '@/components/shared/WizardNav';
import { useApp } from '@/context/AppContext';
import type { BrandBook, SiteType } from '@/types';

const SITE_TYPE_CARDS: Array<{
  value: SiteType;
  title: string;
  desc: string;
  icon: typeof ShoppingBag;
}> = [
  {
    value: 'فروشگاهی',
    title: 'فروشگاهی',
    desc: 'صفحات محصول، راهنمای خرید و همگام‌سازی با ترب، باسلام و ووکامرس.',
    icon: ShoppingBag,
  },
  {
    value: 'محتوایی',
    title: 'محتوایی',
    desc: 'وبلاگ، مجله تخصصی، مقالات مقایسه‌ای و ساختار پیلار-کلاستر.',
    icon: BookOpen,
  },
  {
    value: 'شرکتی',
    title: 'شرکتی',
    desc: 'معرفی خدمات، نمونه‌کار، سؤالات متداول و جذب سرنخ تجاری.',
    icon: Building2,
  },
];

function buildSmartBrandBook(
  businessBrief: string,
  siteType: SiteType,
  projectName: string
): Partial<BrandBook> {
  const cleanBrief = businessBrief.trim();
  const topicSnippet = cleanBrief.length > 0 ? cleanBrief : projectName;

  if (siteType === 'فروشگاهی') {
    return {
      siteDescription:
        cleanBrief ||
        `فروشگاه تخصصی ${projectName} با مشاوره شفاف پیش از خرید و ارسال سریع به سراسر ایران.`,
      tone: 'صمیمی، مشاوره‌ای، شفاف و بدون اغراق تبلیغاتی',
      audience: `خریداران نهایی و علاقه‌مندان به «${topicSnippet.slice(0, 48)}» که به مقایسه واقعی و گارانتی معتبر اهمیت می‌دهند.`,
      advantages: 'تضمین اصالت کالا، مقایسه ساده مشخصات فنی، مشاوره تخصصی و ارسال سریع.',
      redLines: 'پرهیز از ادعای «ارزان‌ترین در کشور» یا ارائه مشخصات فنی تأییدنشده.',
    };
  }
  if (siteType === 'محتوایی') {
    return {
      siteDescription:
        cleanBrief || `رسانه و مجله تخصصی ${projectName} برای بررسی بی‌طرفانه و راهنمای خرید کاربردی.`,
      tone: 'تحلیلی، بی‌طرف، روشن و قابل فهم برای همه مخاطبان',
      audience: `خوانندگانی که درباره «${topicSnippet.slice(0, 48)}» دنبال پاسخ کوتاه و مقایسه مستند هستند.`,
      advantages: 'پاسخ کوتاه و مستقیم در ابتدای هر مقاله، جدول مقایسه واقعی و جمع‌بندی بی‌طرفانه.',
      redLines: 'عدم طرفداری تبلیغاتی از یک برند خاص یا کپی‌برداری از منابع دیگر.',
    };
  }
  return {
    siteDescription:
      cleanBrief || `مجموعه خدماتی ${projectName} ارائه‌دهنده راهکارهای تخصصی با پشتیبانی مستقیم.`,
    tone: 'حرفه‌ای، قابل اعتماد، ساده و نتیجه‌محور',
    audience: `مدیران کسب‌وکار و صاحبان برندهایی که برای «${topicSnippet.slice(0, 48)}» دنبال شریک اجرایی مطمئن هستند.`,
    advantages: 'زمان‌بندی شفاف، تحویل مرحله‌به‌مرحله، پشتیبانی واقعی و مستندات کامل.',
    redLines: 'پرهیز از وعده نتایج تضمینی غیرواقعی یا اصطلاحات پیچیده بدون توضیح.',
  };
}

export default function SetupPage() {
  const router = useRouter();
  const { state, updateSiteType, updateBrandBook, notify } = useApp();
  const activeProject = state.projects[state.activeProjectId];
  const currentBrand = state.brandBooks[state.activeProjectId];

  const [form, setForm] = useState<BrandBook>(currentBrand);
  const [aiBrief, setAiBrief] = useState(currentBrand.siteDescription);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setForm(currentBrand);
    setAiBrief(currentBrand.siteDescription);
  }, [state.activeProjectId, currentBrand]);

  const handleAiAutofill = () => {
    if (!aiBrief.trim()) {
      notify('لطفاً ابتدا خلاصه‌ای درباره کسب‌وکار خود بنویسید.', 'warning');
      return;
    }
    setAiLoading(true);
    window.setTimeout(() => {
      const patch = buildSmartBrandBook(aiBrief, activeProject.siteType, activeProject.name);
      setForm((prev) => ({ ...prev, ...patch }));
      setAiLoading(false);
      notify('کتابچه برند به‌صورت خودکار تکمیل شد؛ پیش از ذخیره می‌توانید ویرایش کنید.');
    }, 280);
  };

  const handleSaveAndContinue = () => {
    updateBrandBook(form);
    router.push('/keywords');
  };

  return (
    <AppShell
      title="نوع سایت و کتابچه برند"
      stepText="گام ۱ و ۲ از ۶"
      subtitle={`پروژه فعال: ${activeProject.name} (${activeProject.domain})`}
    >
      <WizardStepper currentStep={1} />

      {/* Step 1: 3 Equal-Height Clean Site Type Cards */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-4">
        <div>
          <h2 className="font-bold text-[16px] text-text-primary">گام ۱: نوع سایت خود را انتخاب کنید</h2>
          <p className="text-[13px] text-text-secondary mt-0.5">
            ساختار درخت موضوعی و قالب محتوای تولیدی بر اساس نوع سایت شما تنظیم می‌شود.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-stretch">
          {SITE_TYPE_CARDS.map((card) => {
            const Icon = card.icon;
            const selected = activeProject.siteType === card.value;
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => updateSiteType(card.value)}
                aria-pressed={selected}
                className={`text-right rounded-2xl p-4 sm:p-5 border transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                  selected
                    ? 'bg-primary-soft/65 border-primary ring-1 ring-primary/20'
                    : 'bg-canvas border-border hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  {selected && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
                </div>
                <div>
                  <p className="font-bold text-[15px] text-text-primary">{card.title}</p>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed mt-1">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Concise Brand Book + AI Autofill Box */}
      <section className="bg-surface border border-border rounded-2xl p-5 sm:p-6 card-elevated flex flex-col gap-5">
        <div>
          <h2 className="font-bold text-[16px] text-text-primary">گام ۲: کتابچه برند</h2>
          <p className="text-[13px] text-text-secondary mt-0.5">
            هویت و لحن برند شما یک‌بار ثبت می‌شود تا تمام مقالات و توضیحات یکدست باشند.
          </p>
        </div>

        {/* AI Autofill Box */}
        <div className="rounded-2xl p-4 bg-primary-soft/55 border border-primary/20 flex flex-col gap-3">
          <label
            htmlFor="ai-brand-brief"
            className="font-bold text-[13.5px] text-text-primary flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span>تکمیل خودکار با هوش مصنوعی</span>
          </label>
          <textarea
            id="ai-brand-brief"
            rows={2}
            value={aiBrief}
            onChange={(e) => setAiBrief(e.target.value)}
            placeholder="دو خط کوتاه درباره محصولات یا خدمات، مزیت اصلی و مشتریان خود بنویسید..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
          />
          <div>
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAiAutofill}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[12.5px] font-bold transition-opacity cursor-pointer disabled:opacity-70"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {aiLoading ? 'در حال تکمیل کتابچه برند...' : 'تکمیل خودکار فیلدها با هوش مصنوعی'}
              </span>
            </button>
          </div>
        </div>

        {/* Clean 2-Column Concise Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">نام برند یا سایت</span>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">لحن نوشتار</span>
            <input
              type="text"
              value={form.tone}
              onChange={(e) => setForm({ ...form, tone: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="text-[12.5px] font-bold text-text-primary">معرفی کوتاه کسب‌وکار</span>
            <textarea
              rows={2}
              value={form.siteDescription}
              onChange={(e) => setForm({ ...form, siteDescription: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">مخاطب هدف</span>
            <textarea
              rows={2}
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">مزیت رقابتی و خطوط قرمز</span>
            <textarea
              rows={2}
              value={`${form.advantages}${form.redLines ? `\nخطوط قرمز: ${form.redLines}` : ''}`}
              onChange={(e) => {
                const [adv, ...rest] = e.target.value.split('\nخطوط قرمز:');
                setForm({
                  ...form,
                  advantages: adv.trim(),
                  redLines: rest.join('\n').trim(),
                });
              }}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Single Unified Primary CTA */}
      <WizardBottomBar
        prevHref="/dashboard"
        prevLabel="بازگشت به داشبورد"
        onNext={handleSaveAndContinue}
        nextLabel="ذخیره و ادامه"
        helperText="اطلاعات کتابچه برند ذخیره و به گام ۳ (کلیدواژه) منتقل می‌شوید."
      />
    </AppShell>
  );
}
