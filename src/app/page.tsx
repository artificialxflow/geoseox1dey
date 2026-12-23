import Link from 'next/link';
import {
  Rocket,
  PlayCircle,
  Check,
  FolderTree,
  BookOpen,
  Send,
  Globe,
  Building2,
  Cpu,
  Clapperboard,
  Palette,
  Webhook,
  ArrowLeft,
} from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SafeImage } from '@/components/shared/SafeImage';
import { BeforeAfterComparisonChart } from '@/components/shared/Charts';
import { AddPlanButton, RequestQuoteButton } from '@/components/landing/PlanAndServiceButtons';
import { SUBSCRIPTION_PLANS, SERVICE_CATALOG } from '@/data/catalog';
import { BLOG_POSTS } from '@/data/blog';
import { toPersianDigits } from '@/utils/format';

const CHANNELS = [
  'وردپرس',
  'ووکامرس',
  'سرچ کنسول گوگل',
  'ترب',
  'باسلام',
  'دیجی‌کالا',
  'بله',
  'ایتا',
  'روبیکا',
  'اینستاگرام',
];

const SERVICE_ICONS = {
  globe: Globe,
  crm: Building2,
  automation: Cpu,
  design: Palette,
  video: Clapperboard,
  api: Webhook,
};

export default function LandingPage() {
  const latestPosts = BLOG_POSTS.slice(0, 3);

  return (
    <div className="bg-canvas text-text-primary min-h-dvh flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Compact, Focused Hero */}
        <section className="hero-mist border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
                <p className="text-[13px] font-bold text-geo-teal">
                  جئوسئوایکس · سئو و دیده‌شدن در پاسخ‌های هوش مصنوعی (GEO)
                </p>
                <h1 className="font-bold text-[28px] leading-[42px] sm:text-[40px] sm:leading-[56px] text-text-primary text-balance">
                  محتوایی بسازید که هم در{' '}
                  <span className="text-primary">گوگل رتبه بگیرد</span> و هم توسط{' '}
                  <span className="text-geo-teal">هوش مصنوعی</span> پیشنهاد شود
                </h1>
                <p className="text-[15px] leading-[28px] text-text-secondary max-w-2xl">
                  از کتابچه برند و تحلیل کلیدواژه تا درخت موضوعی، نگارش مقاله و انتشار خودکار در
                  وردپرس، ووکامرس و پیام‌رسان‌های ایرانی در یک مسیر سادهٔ ۶ گامه.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-bold transition-colors whitespace-nowrap"
                  >
                    <Rocket className="w-4 h-4 shrink-0" />
                    <span>شروع رایگان</span>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-surface hover:bg-surface-subtle border border-border text-text-primary text-[14px] font-medium transition-colors whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4 text-primary shrink-0" />
                    <span>مشاهده دمو</span>
                  </Link>
                </div>
              </div>

              {/* Compact Live Preview Card */}
              <div className="lg:col-span-5 min-w-0">
                <div className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <div className="min-w-0">
                      <p className="text-[11px] text-text-secondary">پیش‌نمایش پروژهٔ فعال</p>
                      <p className="font-bold text-[15px] text-text-primary truncate">
                        فروشگاه لپ‌تاپ‌مارکت
                      </p>
                    </div>
                    <span className="text-[12px] font-bold text-geo-teal shrink-0">
                      امتیاز GEO: ۹۳٪
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-canvas border border-border/80 p-3">
                      <p className="font-bold text-[20px] text-primary tabular-nums">۱۸۴</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">صفحهٔ همگام</p>
                    </div>
                    <div className="rounded-xl bg-canvas border border-border/80 p-3">
                      <p className="font-bold text-[20px] text-geo-teal tabular-nums">۳</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">پیلار اصلی</p>
                    </div>
                    <div className="rounded-xl bg-canvas border border-border/80 p-3">
                      <p className="font-bold text-[20px] text-text-primary tabular-nums">۱۴:۰۰</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">نوبت انتشار</p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-primary-soft/60 border border-primary/15 p-3.5 flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-primary">
                      پاسخ کوتاه آماده برای هوش مصنوعی
                    </span>
                    <p className="text-[12.5px] text-text-primary leading-relaxed">
                      برای برنامه‌نویسی تا ۵۰ میلیون تومان، سری IdeaPad لنوو به‌خاطر کیبورد راحت و
                      قابلیت ارتقای رم گزینهٔ مطمئن‌تری است.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Concise Channels Strip */}
            <div className="mt-8 pt-6 border-t border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]">
              <span className="font-bold text-text-secondary shrink-0">
                سازگار با کانال‌های ایرانی:
              </span>
              <p className="text-text-primary leading-7">
                {CHANNELS.join('  ·  ')}
              </p>
            </div>
          </div>
        </section>

        {/* Core Workflow Pillars */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۱. کتابچه برند و تحقیق کلیدواژه
              </h2>
              <p className="text-[13px] text-text-secondary leading-relaxed">
                لحن، مخاطب و مزیت‌های برند شما یک‌بار ثبت می‌شود و کلیدواژه‌ها از هوش مصنوعی یا فایل
                سرچ کنسول گوگل تحلیل می‌شوند.
              </p>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-geo-teal-soft text-on-geo-teal-soft flex items-center justify-center">
                <FolderTree className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۲. ماتریس پیلار-کلاستر و نقشه لینک
              </h2>
              <p className="text-[13px] text-text-secondary leading-relaxed">
                ساختار پیلارها و کلاسترها را در نمای ماتریسی و گراف درختی ببینید و پرامپت متن، تصویر
                و سئو را پیش از تولید تأیید کنید.
              </p>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <Send className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۳. تولید و انتشار زمان‌بندی‌شده
              </h2>
              <p className="text-[13px] text-text-secondary leading-relaxed">
                مقالات را به‌صورت انتخابی یا خودکار تولید کنید و با زمان‌بندی به وقت تهران در
                وردپرس، API اختصاصی یا کانال‌های ایرانی منتشر نمایید.
              </p>
            </div>
          </div>
        </section>

        {/* Before / After Proof */}
        <section id="comparison" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="bg-surface border border-border rounded-2xl p-5 sm:p-8 card-elevated grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <span className="text-[12px] font-bold text-geo-teal">نتایج واقعی در ۳ ماه نخست</span>
              <h2 className="font-bold text-[22px] sm:text-[26px] leading-snug text-text-primary text-balance">
                رشد ملموس در کلیک گوگل و ارجاع هوش مصنوعی
              </h2>
              <p className="text-[14px] leading-relaxed text-text-secondary">
                ترکیب صفحهٔ پیلار، پاسخ کوتاه ساختاریافته و فایل llms.txt باعث می‌شود موتورهای جست‌وجو
                و دستیارهای هوشمند برند شما را سریع‌تر بشناسند.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-canvas border border-border">
                  <p className="text-[11px] text-text-secondary">رشد ارجاع هوش مصنوعی</p>
                  <p className="font-bold text-[20px] text-primary tabular-nums mt-0.5">+۴.۳ برابر</p>
                </div>
                <div className="p-3.5 rounded-xl bg-canvas border border-border">
                  <p className="text-[11px] text-text-secondary">کاهش زمان تولید</p>
                  <p className="font-bold text-[20px] text-geo-teal tabular-nums mt-0.5">۷۸٪ سریع‌تر</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-7">
              <BeforeAfterComparisonChart />
            </div>
          </div>
        </section>

        {/* Subscription Plans */}
        <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-bold text-[22px] sm:text-[26px] text-text-primary">
                پلن‌های اشتراک ماهانه
              </h2>
              <p className="text-[13px] text-text-secondary mt-1">
                شروع رایگان بدون کارت بانکی و امکان ارتقا در هر لحظه
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.plan}
                className={`bg-surface rounded-2xl p-5 card-elevated flex flex-col justify-between gap-5 border ${
                  plan.featured ? 'border-primary ring-1 ring-primary/20' : 'border-border'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[16px] text-text-primary">{plan.title}</h3>
                    <span className="text-[11px] font-bold text-primary">{plan.limitLabel}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-[24px] text-text-primary tabular-nums">
                      {plan.priceText}
                    </span>
                    <span className="text-[12px] text-text-secondary">
                      {plan.monthlyPriceToman === 0 ? 'تومان' : 'تومان / ماه'}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed">
                    {plan.description}
                  </p>
                  <ul className="flex flex-col gap-2 pt-2 border-t border-border text-[12.5px] text-text-primary">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-geo-teal shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <AddPlanButton plan={plan} />
              </div>
            ))}
          </div>
        </section>

        {/* Clean Services Preview */}
        <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-bold text-[22px] sm:text-[26px] text-text-primary">
                خدمات اختصاصی و پیاده‌سازی پروژه‌ای
              </h2>
              <p className="text-[13px] text-text-secondary mt-1">
                برای پروژه‌های اختصاصی، کافی است در ۳ مرحله مظنه دقیق دریافت کنید.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline"
            >
              <span>مشاهده همه خدمات</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICE_CATALOG.map((svc) => {
              const Icon = SERVICE_ICONS[svc.iconKey];
              return (
                <div
                  key={svc.id}
                  className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="font-bold text-[15px] text-text-primary leading-snug">
                      {svc.name}
                    </h3>
                    <p className="text-[13px] text-text-secondary leading-relaxed">
                      {svc.expectedOutcome}
                    </p>
                  </div>
                  <RequestQuoteButton service={svc} />
                </div>
              );
            })}
          </div>
        </section>

        {/* Latest Blog Posts */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-bold text-[22px] sm:text-[26px] text-text-primary">
                تازه‌ترین راهنماهای سئو و GEO
              </h2>
              <p className="text-[13px] text-text-secondary mt-1">
                آموزش‌های کوتاه و عملی برای رشد ورودی گوگل و هوش مصنوعی
              </p>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline"
            >
              <span>آرشیو کامل وبلاگ</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestPosts.map((post) => (
              <article
                key={post.slug}
                className="bg-surface border border-border rounded-2xl overflow-hidden card-elevated flex flex-col justify-between group"
              >
                <div>
                  <Link href={`/blog/${post.slug}`} className="block overflow-hidden">
                    <SafeImage
                      src={post.coverImage}
                      alt={post.title}
                      width={640}
                      height={360}
                      className="w-full h-44 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </Link>
                  <div className="p-5 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[12px] text-text-secondary">
                      <span className="font-bold text-geo-teal">{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {toPersianDigits(post.readTimeMinutes)} دقیقه مطالعه
                      </span>
                    </div>
                    <Link href={`/blog/${post.slug}`}>
                      <h3 className="font-bold text-[15px] leading-snug text-text-primary group-hover:text-primary transition-colors">
                        {post.title}
                      </h3>
                    </Link>
                    <p className="text-[13px] text-text-secondary leading-relaxed line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-2 border-t border-border/60 flex justify-end">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline"
                  >
                    <span>مطالعه مقاله</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
