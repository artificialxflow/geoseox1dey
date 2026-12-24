import type {
  ChannelConnection,
  ChannelDeliveryMode,
  ChannelStatus,
  PublishChannelId,
} from '@/types';

export interface ChannelFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'url' | 'password';
  required?: boolean;
  dir?: 'ltr' | 'rtl';
  helper?: string;
}

export interface ChannelPlatformSpec {
  id: PublishChannelId;
  title: string;
  subtitle: string;
  supportsDirect: boolean;
  supportsCopyPack: boolean;
  directLabel?: string;
  copyPackLabel?: string;
  transparentNotice: string;
  setupSteps: string[];
  directFields: ChannelFieldSpec[];
  copyPackFields?: ChannelFieldSpec[];
}

export const CHANNEL_SPECS: Record<PublishChannelId, ChannelPlatformSpec> = {
  wordpress: {
    id: 'wordpress',
    title: 'وردپرس و ووکامرس',
    subtitle: 'ارسال مستقیم مقاله، تصویر شاخص، اسکیما و متادیتای سئو',
    supportsDirect: true,
    supportsCopyPack: false,
    directLabel: 'اتصال مستقیم REST API وردپرس',
    transparentNotice:
      'با استفاده از رمز عبور اپلیکیشن (Application Password) بدون نیاز به رمز اصلی مدیریت، مقالات مستقیماً به‌صورت پیش‌نویس یا منتشرشده به سایت ارسال می‌شوند.',
    setupSteps: [
      'در پیشخوان وردپرس وارد بخش «کاربران ← شناسنامه» شوید.',
      'در پایین صفحه یک Application Password جدید با نام GeoSEOx بسازید.',
      'نشانی سایت (/wp-json/wp/v2)، نام کاربری و رمز اپلیکیشن را وارد و تست اتصال بزنید.',
    ],
    directFields: [
      {
        key: 'siteUrl',
        label: 'نشانی سایت وردپرس (/wp-json/wp/v2)',
        placeholder: 'https://example.ir/wp-json/wp/v2',
        type: 'url',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'username',
        label: 'نام کاربری مدیر یا نویسنده',
        placeholder: 'editor_user',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'appPassword',
        label: 'رمز عبور اپلیکیشن (Application Password)',
        placeholder: 'xxxx xxxx xxxx xxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  'custom-api': {
    id: 'custom-api',
    title: 'درگاه اتصال اختصاصی (API)',
    subtitle: 'ارسال مستقیم ساختار استاندارد JSON به سایت یا فروشگاه اختصاصی',
    supportsDirect: true,
    supportsCopyPack: false,
    directLabel: 'ارسال مستقیم به وب‌هوک / Endpoint',
    transparentNotice:
      'اگر سایت شما اختصاصی است (Laravel، Next.js، Django، .NET)، کافی است یک اندپوینت POST با کلید امنیتی معرفی کنید یا پیاده‌سازی آن را به تیم فنی ما بسپارید.',
    setupSteps: [
      'فایل نمونه JSON استاندارد را دانلود و در اختیار برنامه‌نویس سایت قرار دهید.',
      'آدرس اندپوینت دریافت‌کننده (Webhook URL) و هدر/کلید امنیتی را در فیلدهای زیر ثبت کنید.',
      'در صورت نیاز به پیاده‌سازی سمت سایت، از دکمه «سفارش پیاده‌سازی اتصال» استفاده کنید.',
    ],
    directFields: [
      {
        key: 'endpointUrl',
        label: 'آدرس وب‌هوک / اندپوینت (Endpoint URL)',
        placeholder: 'https://api.example.ir/v1/geoseox/publish',
        type: 'url',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'apiKey',
        label: 'هدر یا کلید امنیتی (Authorization / X-API-Key)',
        placeholder: 'Bearer gsx_live_xxxxxxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  bale: {
    id: 'bale',
    title: 'بله (Bale)',
    subtitle: 'انتشار خودکار خلاصه مقاله، تصویر کاور و لینک در کانال بله',
    supportsDirect: true,
    supportsCopyPack: false,
    directLabel: 'ارسال مستقیم با ربات بازوی بله',
    transparentNotice:
      'انتشار مستقیم در کانال بله از طریق توکن ربات بازوی بله انجام می‌شود و بدون تنظیم توکن واقعی و شناسه کانال امکان ارسال وجود ندارد.',
    setupSteps: [
      'در پیام‌رسان بله وارد «بات‌فادر (@BotFather)» شوید و یک بازو (ربات) بسازید.',
      'ربات ساخته‌شده را به‌عنوان «مدیر کانال» با دسترسی ارسال پیام به کانال خود اضافه کنید.',
      'توکن ربات و شناسه کانال (@channel_id یا chat_id عددی) را زیر وارد کنید.',
    ],
    directFields: [
      {
        key: 'botToken',
        label: 'توکن ربات بازوی بله',
        placeholder: '123456789:BaleBotTokenHere...',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'channelId',
        label: 'شناسه کانال (@channel_id یا chat_id)',
        placeholder: '@my_bale_channel',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  eitaa: {
    id: 'eitaa',
    title: 'ایتا (Eitaa)',
    subtitle: 'انتشار زمان‌بندی‌شده پست آموزشی و لینک مقاله در کانال ایتا',
    supportsDirect: true,
    supportsCopyPack: false,
    directLabel: 'ارسال مستقیم از طریق سرویس ایتایار',
    transparentNotice:
      'برای ارسال خودکار به کانال ایتا نیاز به توکن فعال سرویس‌دهنده ایتایار و شناسه کانال دارید.',
    setupSteps: [
      'در پنل ایتایار (eitaayar.ir) وارد شوید و کانال مقصد را ثبت و تأیید کنید.',
      'توکن اختصاصی ارسال پیام را از بخش تنظیمات API ایتایار کپی کنید.',
      'توکن و شناسه کانال (@channel_id) را وارد و ذخیره کنید.',
    ],
    directFields: [
      {
        key: 'botToken',
        label: 'توکن سرویس‌دهنده / ربات ایتایار',
        placeholder: 'bot123456:eitaayar-token...',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'channelId',
        label: 'شناسه کانال ایتا (@channel_id)',
        placeholder: '@my_eitaa_channel',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  rubika: {
    id: 'rubika',
    title: 'روبیکا (Rubika)',
    subtitle: 'ارسال پست تصویری و خلاصه راهنمای خرید به کانال یا صفحه روبیکا',
    supportsDirect: true,
    supportsCopyPack: false,
    directLabel: 'ارسال مستقیم با توکن بات / درگاه روبیکا',
    transparentNotice:
      'انتشار مستقیم در روبیکا نیازمند توکن بات یا درگاه رسمی روبیکا و شناسه کانال/صفحه است.',
    setupSteps: [
      'در پنل ربات‌ها یا درگاه رسمی روبیکا، توکن دسترسی کانال یا صفحه خود را دریافت کنید.',
      'شناسه کانال یا صفحه روبیکا را دقیقاً مطابق تنظیمات کانال وارد کنید.',
      'پس از ذخیره، کانال در صف زمان‌بندی آماده ارسال خواهد شد.',
    ],
    directFields: [
      {
        key: 'botToken',
        label: 'توکن بات / درگاه روبیکا',
        placeholder: 'rubika_bot_token_...',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'channelId',
        label: 'شناسه کانال یا صفحه روبیکا',
        placeholder: '@my_rubika_page',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  instagram: {
    id: 'instagram',
    title: 'اینستاگرام (Instagram)',
    subtitle: 'کپشن استاندارد، هشتگ‌ها و کاور اختصاصی یا اتصال Graph API',
    supportsDirect: true,
    supportsCopyPack: true,
    directLabel: 'اتصال Graph API (با توکن و Page ID)',
    copyPackLabel: 'خروجی آماده کپشن و کاور (بسته آماده کپی)',
    transparentNotice:
      'می‌توانید پیج بیزینسی متصل به Meta Graph API را مستقیم وصل کنید، یا بدون نیاز به توکن از حالت «خروجی آماده کپشن و کاور» برای انتشار سریع دستی استفاده نمایید.',
    setupSteps: [
      'نام کاربری پیج اینستاگرام خود را وارد کنید.',
      'برای انتشار مستقیم: پیج باید Business و متصل به Facebook Page باشد و توکن Graph API + Page ID وارد شود.',
      'برای انتشار دستی سریع: گزینه «خروجی آماده کپشن و کاور» را انتخاب کنید تا وضعیت «بسته آماده کپی» فعال شود.',
    ],
    directFields: [
      {
        key: 'username',
        label: 'نام کاربری پیج',
        placeholder: '@your_page_ir',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'pageId',
        label: 'شناسه صفحه (Instagram / Facebook Page ID)',
        placeholder: '17841400123456789',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'accessToken',
        label: 'توکن دسترسی Graph API',
        placeholder: 'EAAJxxxxxxx...',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
    ],
    copyPackFields: [
      {
        key: 'username',
        label: 'نام کاربری پیج (برای درج امضا در کپشن)',
        placeholder: '@your_page_ir',
        type: 'text',
        required: true,
        dir: 'ltr',
      },
    ],
  },
  torob: {
    id: 'torob',
    title: 'ترب (Torob)',
    subtitle: 'لینک فید محصولات و خروجی استاندارد عنوان و توضیحات کالا',
    supportsDirect: false,
    supportsCopyPack: true,
    copyPackLabel: 'فید محصولات / خروجی استاندارد همگام‌سازی',
    transparentNotice:
      'توجه شفاف: ترب امکان انتشار مستقیم مقاله یا وبلاگ ندارد. در این بخش لینک فید محصولات فروشگاه خود را ثبت می‌کنید تا عنوان‌های بهینه و توضیحات کوتاه استاندارد برای همگام‌سازی کالاها آماده شود.',
    setupSteps: [
      'آدرس صفحه فروشگاه یا لینک فید محصولات (XML / JSON) خود در ترب را وارد کنید.',
      'خروجی بهینه عنوان و توضیحات کوتاه محصولات به‌صورت «بسته آماده کپی» تولید می‌شود.',
    ],
    directFields: [],
    copyPackFields: [
      {
        key: 'feedUrl',
        label: 'لینک فید محصولات یا صفحه فروشگاه در ترب (اختیاری)',
        placeholder: 'https://example.ir/torob-products-feed.xml',
        type: 'url',
        required: false,
        dir: 'ltr',
      },
    ],
  },
  basalam: {
    id: 'basalam',
    title: 'باسلام (Basalam)',
    subtitle: 'کلید API غرفه‌دار یا خروجی استاندارد برای کپی در غرفه',
    supportsDirect: true,
    supportsCopyPack: true,
    directLabel: 'اتصال با کلید API غرفه‌دار باسلام',
    copyPackLabel: 'خروجی استاندارد غرفه (بسته آماده کپی)',
    transparentNotice:
      'در صورت داشتن کلید API غرفه‌دار باسلام می‌توانید اتصال مستقیم را ثبت کنید؛ در غیر این صورت حالت «خروجی استاندارد غرفه» متن معرفی، ویژگی‌ها و برچسب‌های محصول را آماده کپی دستی می‌کند.',
    setupSteps: [
      'در پنل غرفه‌داران باسلام، نشانی غرفه خود را کپی کنید.',
      'اگر کلید API غرفه‌دار دارید، حالت اتصال مستقیم را انتخاب و کلید را وارد کنید.',
      'در غیر این صورت حالت «خروجی استاندارد غرفه» را ذخیره کنید.',
    ],
    directFields: [
      {
        key: 'shopUrl',
        label: 'نشانی غرفه باسلام',
        placeholder: 'https://basalam.com/your-shop',
        type: 'url',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'apiKey',
        label: 'کلید API غرفه‌دار (ماسک‌شده)',
        placeholder: 'bsl_api_xxxxxxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
    ],
    copyPackFields: [
      {
        key: 'shopUrl',
        label: 'نشانی غرفه باسلام (اختیاری)',
        placeholder: 'https://basalam.com/your-shop',
        type: 'url',
        required: false,
        dir: 'ltr',
      },
    ],
  },
  digikala: {
    id: 'digikala',
    title: 'دیجی‌کالا (Digikala)',
    subtitle: 'کلید پنل فروشندگان یا بسته آماده کپی عنوان و ویژگی‌های کالا',
    supportsDirect: true,
    supportsCopyPack: true,
    directLabel: 'اتصال با کلید پنل فروشندگان (Seller API Key)',
    copyPackLabel: 'بسته آماده کپی (عنوان، ویژگی‌ها و توضیحات استاندارد)',
    transparentNotice:
      'توجه شفاف: ارسال مستقیم به دیجی‌کالا نیازمند کلید رسمی پنل فروشندگان (Seller API Key) است. بدون این کلید، جئوسئوایکس «بسته آماده کپی» شامل عنوان استاندارد، جدول ویژگی‌ها و نقد و بررسی را آماده می‌کند.',
    setupSteps: [
      'برای اتصال مستقیم، از بخش «تنظیمات API» در پنل فروشندگان دیجی‌کالا کلید Seller API Key بگیرید.',
      'اگر به API دسترسی ندارید، گزینه «بسته آماده کپی» را انتخاب کنید تا خروجی استاندارد برای درج دستی آماده شود.',
    ],
    directFields: [
      {
        key: 'sellerApiKey',
        label: 'کلید پنل فروشندگان دیجی‌کالا (Seller API Key)',
        placeholder: 'dk_seller_xxxxxxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'sellerName',
        label: 'نام فروشگاه در پنل فروشندگان',
        placeholder: 'فروشگاه لپ‌تاپ‌مارکت',
        type: 'text',
        required: false,
        dir: 'rtl',
      },
    ],
    copyPackFields: [
      {
        key: 'sellerName',
        label: 'نام فروشگاه در پنل فروشندگان (اختیاری)',
        placeholder: 'فروشگاه لپ‌تاپ‌مارکت',
        type: 'text',
        required: false,
        dir: 'rtl',
      },
    ],
  },
  divar: {
    id: 'divar',
    title: 'دیوار (Divar)',
    subtitle: 'API رسمی کنار دیوار یا بسته آماده آگهی برای انتشار دستی',
    supportsDirect: true,
    supportsCopyPack: true,
    directLabel: 'انتشار خودکار با API رسمی کنار دیوار',
    copyPackLabel: 'بسته آماده آگهی برای انتشار دستی',
    transparentNotice:
      'توجه شفاف: انتشار خودکار آگهی در دیوار فقط با دسترسی و توکن رسمی API «کنار دیوار» (Kenar Divar) امکان‌پذیر است. در غیر این صورت، حالت «بسته آماده آگهی» متن کوتاه و ساختاریافته آگهی را تولید می‌کند.',
    setupSteps: [
      'برای انتشار خودکار، کلید API و توکن دسترسی را از پنل توسعه‌دهندگان «کنار دیوار» دریافت کنید.',
      'برای استفاده بدون API، گزینه «بسته آماده آگهی» را انتخاب و ذخیره کنید.',
    ],
    directFields: [
      {
        key: 'kenarApiKey',
        label: 'کلید API کنار دیوار',
        placeholder: 'divar_kenar_xxxxxxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
      {
        key: 'businessToken',
        label: 'توکن کسب‌وکار / فروشگاه دیوار',
        placeholder: 'tok_xxxxxxxx',
        type: 'password',
        required: true,
        dir: 'ltr',
      },
    ],
    copyPackFields: [
      {
        key: 'city',
        label: 'شهر پیش‌فرض آگهی (اختیاری)',
        placeholder: 'تهران',
        type: 'text',
        required: false,
        dir: 'rtl',
      },
    ],
  },
};

export function validateChannelConfig(
  channelId: PublishChannelId,
  mode: ChannelDeliveryMode,
  config: Record<string, string>
): { valid: boolean; missingLabels: string[]; status: ChannelStatus } {
  const spec = CHANNEL_SPECS[channelId];
  if (mode === 'copy-pack' && spec.supportsCopyPack) {
    const fields = spec.copyPackFields ?? [];
    const missing = fields
      .filter((f) => f.required && !(config[f.key] ?? '').trim())
      .map((f) => f.label);
    return {
      valid: missing.length === 0,
      missingLabels: missing,
      status: missing.length === 0 ? 'copy-pack' : 'unconfigured',
    };
  }

  if (!spec.supportsDirect) {
    return { valid: true, missingLabels: [], status: 'copy-pack' };
  }

  const missing = spec.directFields
    .filter((f) => f.required && !(config[f.key] ?? '').trim())
    .map((f) => f.label);

  return {
    valid: missing.length === 0,
    missingLabels: missing,
    status: missing.length === 0 ? 'connected' : 'unconfigured',
  };
}

export function resolveChannelStatus(ch: ChannelConnection): ChannelStatus {
  const spec = CHANNEL_SPECS[ch.id];
  const cfg = ch.config ?? {};
  const mode: ChannelDeliveryMode =
    ch.mode ?? (spec.supportsDirect ? 'direct' : 'copy-pack');

  if (ch.status === 'copy-pack' && spec.supportsCopyPack) {
    const check = validateChannelConfig(ch.id, 'copy-pack', cfg);
    return check.valid ? 'copy-pack' : 'unconfigured';
  }

  if (mode === 'copy-pack' && spec.supportsCopyPack) {
    const check = validateChannelConfig(ch.id, 'copy-pack', cfg);
    return ch.status === 'unconfigured' ? 'unconfigured' : check.status;
  }

  // Truthful direct connection check: NEVER report 'connected' unless required fields are genuinely filled!
  const directCheck = validateChannelConfig(ch.id, 'direct', cfg);
  if (directCheck.valid) {
    return 'connected';
  }
  return 'unconfigured';
}

export function getChannelStatusMeta(status: ChannelStatus): {
  label: string;
  badgeClass: string;
  cardClass: string;
} {
  if (status === 'connected') {
    return {
      label: 'متصل',
      badgeClass: 'bg-primary-tint text-on-primary-soft border-primary/35',
      cardClass: 'bg-primary-soft/40 border-primary/40',
    };
  }
  if (status === 'copy-pack') {
    return {
      label: 'بسته آماده کپی',
      badgeClass: 'bg-geo-teal-soft text-on-geo-teal-soft border-geo-teal/35',
      cardClass: 'bg-geo-teal-soft/30 border-geo-teal/35',
    };
  }
  return {
    label: 'تنظیم‌نشده',
    badgeClass: 'bg-surface-subtle text-text-secondary border-border',
    cardClass: 'bg-canvas border-border',
  };
}

export function normalizeChannelConnection(ch: ChannelConnection): ChannelConnection {
  const status = resolveChannelStatus(ch);
  return {
    ...ch,
    status,
    connected: status === 'connected',
    config: ch.config ?? {},
  };
}
