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
  Sparkles,
  CheckCircle2,
  Link2,
  TrendingUp,
  Radio,
  Scale,
  Database,
  Activity,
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
  iot: Radio,
};

export default function LandingPage() {
  const latestPosts = BLOG_POSTS.slice(0, 3);

  return (
    <div className="bg-canvas text-text-primary min-h-dvh flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Vibrant, Bright Emerald Hero Section */}
        <section className="hero-mist relative overflow-hidden border-b border-border">
          <div className="hero-grid-pattern absolute inset-0 pointer-events-none opacity-65" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Right Column (RTL): Simple Non-Technical Display Copy & Clear Primary CTA */}
              <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
                <p className="text-[13px] font-bold text-primary flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>دستیار خودکار تولید و انتشار محتوا برای گوگل و پاسخ‌های هوش مصنوعی</span>
                </p>

                <h1 className="font-bold text-[28px] leading-[44px] sm:text-[42px] sm:leading-[60px] text-text-primary text-balance">
                  مشتری‌ها در <span className="text-primary">گوگل</span> و{' '}
                  <span className="text-geo-teal">هوش مصنوعی</span>، مستقیم سایت شما را پیدا کنند
                </h1>

                <p className="text-[15px] leading-[29px] text-text-secondary max-w-xl">
                  فقط در دو خط بگویید کسب‌وکار شما چیست؛ جئوسئوایکس به‌صورت خودکار موضوعات پربازده را
                  پیدا می‌کند، مقاله و تصویر استاندارد می‌سازد و با تأیید شما روی سایت و شبکه‌های
                  ایرانی منتشر می‌کند — بدون نیاز به دانش فنی.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14.5px] font-bold shadow-sm transition-colors whitespace-nowrap"
                  >
                    <Rocket className="w-4 h-4 shrink-0" />
                    <span>شروع پروژهٔ رایگان</span>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-surface hover:bg-primary-soft border border-border-strong text-text-primary text-[14px] font-bold transition-colors whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4 text-geo-teal shrink-0" />
                    <span>مشاهده فضای کار</span>
                  </Link>
                </div>

                {/* Plain-Persian Glossary Micro-Strip */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[12.5px] text-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>شروع فوری بدون رمز عبور و کارت بانکی</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>بهینه‌سازی پاسخ هوش مصنوعی (GEO)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>ساخت خودکار فایل راهنمای هوش مصنوعی (llms.txt) و کد معرفی به گوگل (Schema)</span>
                  </span>
                </div>
              </div>

              {/* Left Column (RTL): Rich Live Product Output Showcase */}
              <div className="lg:col-span-6 min-w-0">
                <div className="bg-surface border border-border rounded-3xl p-5 sm:p-6 card-elevated-lg flex flex-col gap-4">
                  {/* Top Bar of Showcase */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-text-secondary">
                        خروجی زنده پروژه فعال · laptopmarket.ir
                      </p>
                      <p className="font-bold text-[16px] text-text-primary truncate mt-0.5">
                        فروشگاه لپ‌تاپ‌مارکت
                      </p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary-soft border border-primary/20 shrink-0">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <span className="text-[12.5px] font-bold text-on-primary-soft tabular-nums">
                        امتیاز GEO: ۹۳٪
                      </span>
                    </div>
                  </div>

                  {/* Key Live Metrics Row */}
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-canvas border border-border p-3">
                      <p className="font-bold text-[21px] text-primary tabular-nums">۱۸۴</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">صفحه همگام</p>
                    </div>
                    <div className="rounded-xl bg-canvas border border-border p-3">
                      <p className="font-bold text-[21px] text-geo-teal tabular-nums">۱۲</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">کلاستر متصل</p>
                    </div>
                    <div className="rounded-xl bg-canvas border border-border p-3">
                      <p className="font-bold text-[21px] text-text-primary tabular-nums">+۴.۳×</p>
                      <p className="text-[11px] text-text-secondary mt-0.5">ارجاع AI</p>
                    </div>
                  </div>

                  {/* Mini Pillar -> Cluster Linkage Showcase */}
                  <div className="rounded-2xl bg-canvas border border-border p-3.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-bold text-text-primary">
                        ساختار پیلار ← کلاستر و لینک داخلی
                      </span>
                      <span className="text-primary font-bold">آماده تولید در استودیو</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-5 rounded-xl bg-primary text-on-primary p-3">
                        <p className="text-[10.5px] text-white/85">پیلار اصلی</p>
                        <p className="font-bold text-[12.5px] mt-0.5 leading-snug">
                          راهنمای جامع خرید لپ‌تاپ دانشجویی ۱۴۰۵
                        </p>
                      </div>
                      <div className="sm:col-span-7 flex flex-col gap-1.5">
                        <div className="rounded-lg bg-surface border border-primary/30 px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-medium text-text-primary truncate">
                            مقایسه لپ‌تاپ ایسوس و لنوو
                          </span>
                          <span className="inline-flex items-center gap-1 text-primary font-bold shrink-0">
                            <Link2 className="w-3 h-3" />
                            تأییدشده
                          </span>
                        </div>
                        <div className="rounded-lg bg-surface border border-border px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-medium text-text-primary truncate">
                            بهترین لپ‌تاپ برنامه‌نویسی تا ۵۰ میلیون
                          </span>
                          <span className="inline-flex items-center gap-1 text-geo-teal font-bold shrink-0">
                            <Link2 className="w-3 h-3" />
                            آماده
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ready AI Direct Answer Snippet */}
                  <div className="rounded-2xl bg-primary-soft border border-primary/25 p-3.5 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-on-primary-soft">
                        پاسخ کوتاه بهینه برای هوش مصنوعی (GEO)
                      </span>
                      <span className="text-geo-teal font-bold tabular-nums">llms.txt فعال</span>
                    </div>
                    <p className="text-[12.5px] text-text-primary leading-relaxed">
                      برای برنامه‌نویسی تا ۵۰ میلیون تومان، سری IdeaPad لنوو به‌خاطر کیبورد راحت،
                      وزن مناسب و قابلیت ارتقای رم گزینهٔ مطمئن‌تری است.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Concise Channels Strip */}
            <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]">
              <span className="font-bold text-on-primary-soft shrink-0">
                انتشار مستقیم و سازگار با:
              </span>
              <p className="text-text-secondary leading-7 font-medium">
                {CHANNELS.join('  ·  ')}
              </p>
            </div>
          </div>
        </section>

        {/* Core Workflow Pillars */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۱. کتابچه برند و تحقیق کلیدواژه
              </h2>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">
                لحن، مخاطب و مزیت‌های برند شما یک‌بار ثبت می‌شود و کلیدواژه‌ها از هوش مصنوعی یا فایل
                سرچ کنسول گوگل تحلیل می‌شوند.
              </p>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-geo-teal-soft text-geo-teal flex items-center justify-center">
                <FolderTree className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۲. ماتریس پیلار-کلاستر و نقشه لینک
              </h2>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">
                ساختار پیلارها و کلاسترها را در نمای ماتریسی و گراف درختی ببینید، گروهی انتخاب کنید
                و پرامپت متن، تصویر و سئو را تأیید نمایید.
              </p>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6 card-elevated flex flex-col gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <Send className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-[16px] text-text-primary">
                ۰۳. تولید گروهی و انتشار زمان‌بندی‌شده
              </h2>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">
                مقالات انتخاب‌شده را با ردیابی وضعیت زنده تولید کنید و با زمان‌بندی به وقت تهران در
                وردپرس، API اختصاصی یا کانال‌های ایرانی منتشر نمایید.
              </p>
            </div>
          </div>
        </section>

        {/* Before / After Proof */}
        <section id="comparison" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="bg-surface border border-border rounded-3xl p-6 sm:p-8 card-elevated grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <span className="text-[12.5px] font-bold text-primary">نتایج واقعی در ۳ ماه نخست</span>
              <h2 className="font-bold text-[22px] sm:text-[26px] leading-snug text-text-primary text-balance">
                رشد ملموس در کلیک گوگل و ارجاع هوش مصنوعی
              </h2>
              <p className="text-[14px] leading-relaxed text-text-secondary">
                ترکیب صفحهٔ راهنمای جامع (پیلار)، پاسخ کوتاه ساختاریافته برای پاسخ‌های هوش مصنوعی
                (GEO)، کد معرفی صفحه به گوگل (Schema) و فایل راهنمای هوش مصنوعی (llms.txt) باعث
                می‌شود گوگل و چت‌بات‌های هوش مصنوعی برند شما را سریع‌تر معرفی کنند.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-primary-soft border border-primary/20">
                  <p className="text-[11px] text-on-primary-soft">رشد ارجاع هوش مصنوعی</p>
                  <p className="font-bold text-[21px] text-primary tabular-nums mt-0.5">+۴.۳ برابر</p>
                </div>
                <div className="p-3.5 rounded-xl bg-canvas border border-border">
                  <p className="text-[11px] text-text-secondary">کاهش زمان تولید</p>
                  <p className="font-bold text-[21px] text-geo-teal tabular-nums mt-0.5">۷۸٪ سریع‌تر</p>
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
                  plan.featured ? 'border-primary ring-1 ring-primary/25' : 'border-border'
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
                  <div className="rounded-xl bg-canvas border border-border px-3 py-2 text-[11.5px] leading-relaxed">
                    <span className="font-bold text-primary">مناسب چه کسی است؟ </span>
                    <span className="text-text-primary">{plan.suitableFor}</span>
                  </div>
                  <ul className="flex flex-col gap-2 pt-2 border-t border-border text-[12.5px] text-text-primary">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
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

        {/* Secondary Specialized Path: IoT & Hardware-to-Software Integration */}
        <section id="iot-integration" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-surface border border-border rounded-3xl p-6 sm:p-8 card-elevated flex flex-col gap-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border">
              <div className="flex items-start gap-3.5 max-w-2xl">
                <span className="w-11 h-11 rounded-2xl bg-geo-teal-soft text-geo-teal flex items-center justify-center shrink-0 mt-0.5">
                  <Radio className="w-5 h-5" />
                </span>
                <div>
                  <span className="text-[12px] font-bold text-geo-teal">
                    مسیر تخصصی دوم · یکپارچه‌سازی تجهیزات صنعتی و فروشگاهی
                  </span>
                  <h2 className="font-bold text-[20px] sm:text-[24px] text-text-primary mt-0.5">
                    اتصال تجهیزات و اینترنت اشیا (IoT) به نرم‌افزار
                  </h2>
                  <p className="text-[13.5px] text-text-secondary leading-relaxed mt-1.5">
                    علاوه بر رشد ارگانیک سئو و GEO، تیم فنی جئوسئوایکس داده‌های تجهیزات فیزیکی شما را
                    به‌صورت مستقیم و ایمن به نرم‌افزار حسابداری، وب‌سایت، اپلیکیشن یا ERP متصل می‌کند.
                  </p>
                </div>
              </div>

              <Link
                href="/services?service=svc-iot"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[13.5px] font-bold shadow-sm transition-opacity whitespace-nowrap shrink-0 self-start lg:self-center"
              >
                <span>ثبت سفارش اتصال سخت‌افزار</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-canvas border border-border p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-[14px] text-text-primary leading-snug">
                    ارسال مستقیم وزن ترازو و باسکول
                  </h3>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed mt-1">
                    ارسال مستقیم وزن ترازو و باسکول از طریق پورت ترازو به سیستم حسابداری و وب بدون
                    ورود دستی و خطای اپراتوری.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-canvas border border-border p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-geo-teal-soft text-geo-teal flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-[14px] text-text-primary leading-snug">
                    ثبت خودکار تراکنش و موجودی
                  </h3>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed mt-1">
                    ثبت خودکار تراکنش و موجودی در سایت یا اپلیکیشن هم‌زمان با توزین، اسکن یا خروج کالا
                    از انبار.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-canvas border border-border p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-[14px] text-text-primary leading-snug">
                    مانیتورینگ و گزارش‌گیری لحظه‌ای
                  </h3>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed mt-1">
                    مانیتورینگ دستگاه‌ها و گزارش‌گیری لحظه‌ای از وضعیت اتصال، میزان تولید و شاخص‌های
                    عملیاتی در داشبورد یکپارچه.
                  </p>
                </div>
              </div>
            </div>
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
