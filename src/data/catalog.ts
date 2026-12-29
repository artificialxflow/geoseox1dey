import type { CartPlanItem, SubscriptionPlan } from '@/types';

export interface PlanCatalogItem extends CartPlanItem {
  limitLabel: string;
  priceText: string;
  suitableFor: string;
  featured: boolean;
  features: string[];
}

export const SUBSCRIPTION_PLANS: PlanCatalogItem[] = [
  {
    plan: 'رایگان',
    title: 'رایگان (شروع همیشگی)',
    limitLabel: 'شروع سریع',
    priceText: '۰',
    monthlyPriceToman: 0,
    quotaTotal: 3,
    suitableFor: 'افرادی که می‌خواهند بدون هزینه، تولید محتوای خودکار را امتحان کنند',
    description: 'آشنایی ساده با مسیر ۶گامه سئو و دیده‌شدن در پاسخ‌های هوش مصنوعی.',
    featured: false,
    features: [
      '۳ محتوای بهینه برای گوگل و هوش مصنوعی در ماه',
      'ساخت خودکار کتابچه برند و نقشه ۵۰ صفحه',
      'بدون نیاز به کارت بانکی یا رمز عبور',
    ],
  },
  {
    plan: 'پایه',
    title: 'پایه',
    limitLabel: '۱ وب‌سایت',
    priceText: '۱,۹۰۰,۰۰۰',
    monthlyPriceToman: 1900000,
    quotaTotal: 20,
    suitableFor: 'فروشگاه‌های اینترنتی نوپا و کسب‌وکارهای کوچک با ۱ سایت',
    description: 'تولید منظم مقاله و صفحه محصول برای رشد پایدار ورودی گوگل.',
    featured: false,
    features: [
      '۲۰ مقاله یا صفحه محصول در ماه',
      'اتصال وردپرس و تحلیل فایل‌های سرچ کنسول گوگل',
      'درخت موضوعی و لینک داخلی خودکار',
    ],
  },
  {
    plan: 'حرفه‌ای',
    title: 'حرفه‌ای',
    limitLabel: 'پیشنهاد ویژه',
    priceText: '۴,۵۰۰,۰۰۰',
    monthlyPriceToman: 4500000,
    quotaTotal: 50,
    suitableFor: 'فروشگاه‌های فعال و تیم‌های بازاریابی که رشد سریع می‌خواهند',
    description: 'پوشش کامل گوگل، هوش مصنوعی و کانال‌های فروش و پیام‌رسان‌های ایرانی.',
    featured: true,
    features: [
      '۵۰ مقاله یا محصول در ماه با اصلاح خودکار تا امتیاز ۹۰+',
      'انتشار در بله، ایتا، روبیکا و خروجی ترب/باسلام',
      'مدیریت خودکار فایل راهنمای هوش مصنوعی (llms.txt)',
    ],
  },
  {
    plan: 'آژانس',
    title: 'آژانس',
    limitLabel: 'چندپروژه‌ای',
    priceText: '۱۱,۸۰۰,۰۰۰',
    monthlyPriceToman: 11800000,
    quotaTotal: 200,
    suitableFor: 'آژانس‌های دیجیتال مارکتینگ و برندهای دارای چند سایت یا شعبه',
    description: 'تولید انبوه محتوا و مدیریت یکپارچه چندین پروژه و مشتری.',
    featured: false,
    features: [
      '۲۰۰ مقاله یا محصول در ماه',
      'اتصال اختصاصی به فروشگاه و نرم‌افزار شما (API)',
      'مدیریت هم‌زمان چندین تیم و مشتری',
    ],
  },
];

export const PLAN_PRICES: Record<SubscriptionPlan, number> = {
  رایگان: 0,
  پایه: 1900000,
  حرفه‌ای: 4500000,
  آژانس: 11800000,
};

export interface ServiceCatalogItem {
  id: string;
  name: string;
  shortDesc: string;
  expectedOutcome: string;
  basePriceToman: number;
  maxPriceToman: number;
  timeline: string;
  iconKey: 'globe' | 'crm' | 'automation' | 'design' | 'video' | 'api' | 'iot';
  requirements: string[];
}

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: 'svc-web',
    name: 'طراحی سایت و فروشگاه اختصاصی + سئو کامل',
    shortDesc: 'طراحی سریع و واکنش‌گرا با معماری آماده برای گوگل، هوش مصنوعی و فروشگاه‌های ایرانی.',
    expectedOutcome: 'سایت سریع، استاندارد برای گوگل و آمادهٔ نقل‌قول در هوش مصنوعی (GEO).',
    basePriceToman: 95000000,
    maxPriceToman: 180000000,
    timeline: 'استاندارد (۴ هفته)',
    iconKey: 'globe',
    requirements: [
      'فروشگاه اینترنتی با درگاه پرداخت',
      'بهینه‌سازی سرعت و موبایل (Core Web Vitals)',
      'ساختار آماده برای هوش مصنوعی و llms.txt',
      'اتصال به ترب، باسلام یا دیجی‌کالا',
    ],
  },
  {
    id: 'svc-crm',
    name: 'سیستم مدیریت مشتریان و فروش (CRM/ERP)',
    shortDesc: 'پنل یکپارچه برای پیگیری مشتریان، قیف فروش، انبار، فاکتورها و گزارش‌های مدیریتی.',
    expectedOutcome: 'یکپارچه‌سازی سرنخ‌ها، فاکتورها و پیگیری منظم مشتریان در یک پنل اختصاصی.',
    basePriceToman: 78000000,
    maxPriceToman: 145000000,
    timeline: 'منعطف (۶ تا ۸ هفته)',
    iconKey: 'crm',
    requirements: [
      'مدیریت سرنخ و تاریخچه تماس مشتریان',
      'صدور پیش‌فاکتور و پیگیری پرداخت‌ها',
      'گزارش‌های مدیریتی و عملکرد تیم فروش',
      'اتصال به سایت یا پیامک‌رسان',
    ],
  },
  {
    id: 'svc-automation',
    name: 'اتوماسیون و اتصال کانال‌های فروش ایرانی',
    shortDesc: 'خودکارسازی پاسخ‌گویی، همگام‌سازی ترب، باسلام، دیجی‌کالا، دیوار و پیام‌رسان‌ها.',
    expectedOutcome: 'حذف کارهای تکراری انتشار و همگام‌سازی خودکار فروشگاه با پیام‌رسان‌ها.',
    basePriceToman: 60000000,
    maxPriceToman: 110000000,
    timeline: 'استاندارد (۳ هفته)',
    iconKey: 'automation',
    requirements: [
      'انتشار خودکار در بله، ایتا و روبیکا',
      'همگام‌سازی موجودی و قیمت فروشگاه‌ها',
      'ارسال گزارش روزانه به مدیر مجموعه',
      'اتصال فرم‌های سفارش به پنل پیگیری',
    ],
  },
  {
    id: 'svc-design',
    name: 'طراحی گرافیک و هویت بصری برند',
    shortDesc: 'طراحی قالب پست اینستاگرام، بنر فروشگاه، کاور مقالات و راهنمای بصری یکدست.',
    expectedOutcome: 'هویت بصری هماهنگ و حرفه‌ای برای وبلاگ، فروشگاه و شبکه‌های اجتماعی.',
    basePriceToman: 24000000,
    maxPriceToman: 48000000,
    timeline: 'فوری (۲ هفته)',
    iconKey: 'design',
    requirements: [
      'کاور اختصاصی مقالات و دسته‌بندی‌ها',
      'قالب آماده پست و استوری اینستاگرام',
      'بنرهای تبلیغاتی فروشگاه',
      'راهنمای رنگ و تایپوگرافی برند',
    ],
  },
  {
    id: 'svc-video',
    name: 'تولید ویدیو و انیمیشن هوش مصنوعی',
    shortDesc: 'ساخت تیزر معرفی محصول، موشن‌گرافیک کوتاه و ریلز حرفه‌ای برای کمپین‌های فروش.',
    expectedOutcome: 'بستهٔ ویدیوهای کوتاه و استاندارد با زیرنویس فارسی برای افزایش فروش کمپین‌ها.',
    basePriceToman: 32000000,
    maxPriceToman: 65000000,
    timeline: 'فوری (۲ هفته)',
    iconKey: 'video',
    requirements: [
      'تیزر کوتاه معرفی محصول (۳۰ تا ۶۰ ثانیه)',
      'زیرنویس فارسی و گویندگی طبیعی',
      'فرمت عمودی مخصوص ریلز و روبیکا',
      'تولید ۵ ویدیوی کمپینی در یک بسته',
    ],
  },
  {
    id: 'svc-api',
    name: 'ساخت اتصال اختصاصی API توسط تیم فنی',
    shortDesc: 'پیاده‌سازی کامل درگاه دریافت و انتشار خودکار روی سایت یا فروشگاه اختصاصی شما.',
    expectedOutcome: 'اتصال امن و مستقیم سایت اختصاصی شما به انتشار خودکار جئوسئوایکس.',
    basePriceToman: 18000000,
    maxPriceToman: 35000000,
    timeline: 'سریع (۱۰ روز کاری)',
    iconKey: 'api',
    requirements: [
      'طراحی Endpoint امن دریافت مقاله و متا',
      'آپلود خودکار تصویر شاخص و تصاویر داخلی',
      'تست انتشار واقعی و مستندسازی فنی',
      'پشتیبانی ۳۰ روزه پس از راه‌اندازی',
    ],
  },
  {
    id: 'svc-iot',
    name: 'اتصال سخت‌افزار و اینترنت اشیا (IoT)',
    shortDesc: 'اتصال مستقیم ترازو، باسکول و تجهیزات صنعتی به سیستم حسابداری، سایت، اپلیکیشن یا ERP.',
    expectedOutcome: 'ارسال خودکار داده‌های سخت‌افزاری، ثبت لحظه‌ای موجودی و گزارش‌گیری دقیق بدون خطای انسانی.',
    basePriceToman: 42000000,
    maxPriceToman: 98000000,
    timeline: 'استاندارد (۳ تا ۴ هفته)',
    iconKey: 'iot',
    requirements: [
      'خوانش مستقیم وزن از پورت ترازو و باسکول به حسابداری و وب',
      'ثبت خودکار تراکنش و موجودی در سایت یا اپلیکیشن',
      'مانیتورینگ آنلاین وضعیت دستگاه‌ها و گزارش‌گیری لحظه‌ای',
      'اتصال امن از طریق پورت سریال، شبکه، API یا MQTT',
    ],
  },
];
