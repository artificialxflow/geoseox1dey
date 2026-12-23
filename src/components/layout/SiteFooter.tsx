import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Award,
  Clock,
  Instagram,
  Send,
  Globe,
  MessageCircle,
} from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Column 1: Brand & GEO Mission */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2.5 w-fit">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-geo-teal flex items-center justify-center shrink-0">
                <span className="font-bold text-[15px] text-white">X</span>
              </span>
              <span className="font-bold text-[18px] text-white">GeoSEOx</span>
            </Link>
            <p className="text-[13px] leading-relaxed text-slate-300">
              پلتفرم هوشمند سئو و دیده‌شدن در هوش مصنوعی (GEO)؛ برای اینکه فروشگاه یا مجله شما
              هم در گوگل رتبه بگیرد و هم توسط دستیارهای هوش مصنوعی پیشنهاد شود.
            </p>
            <p className="text-[12px] text-teal-300 font-medium">
              «محتوای ساختارمند، اعتماد پایدار و فروش قابل‌پیش‌بینی»
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div className="flex flex-col gap-3">
            <h3 className="font-bold text-[15px] text-white">لینک‌های سریع</h3>
            <ul className="flex flex-col gap-2.5 text-[13px]">
              <li>
                <Link href="/#features" className="hover:text-white transition-colors">
                  امکانات پلتفرم
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors">
                  وبلاگ تخصصی سئو و GEO
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-white transition-colors">
                  تعرفه‌ها و پلن رایگان
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  خدمات اختصاصی و ثبت سفارش
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition-colors">
                  سبد خرید و پیش‌فاکتور
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact Info */}
          <div className="flex flex-col gap-3">
            <h3 className="font-bold text-[15px] text-white">تماس و پشتیبانی</h3>
            <ul className="flex flex-col gap-3 text-[13px]">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal-300 shrink-0" />
                <span dir="ltr" className="tabular-nums text-slate-200">
                  021-8890-4520
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-indigo-300 shrink-0" />
                <span dir="ltr" className="text-slate-200">
                  hello@geoseox.ir
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                <span>تهران، محدوده پارک فناوری، برج نوآوری، طبقه ۶</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>شنبه تا چهارشنبه · ۰۹:۰۰ تا ۱۸:۰۰ به وقت تهران</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Trust & Social */}
          <div className="flex flex-col gap-4">
            <h3 className="font-bold text-[15px] text-white">اعتماد و شبکه‌های اجتماعی</h3>
            <div className="flex flex-col gap-2.5 text-[12px]">
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10">
                <ShieldCheck className="w-5 h-5 text-teal-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">حفظ حریم خصوصی و مالکیت محتوا</p>
                  <p className="text-slate-400">تمام متن‌ها متعلق به برند شماست</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10">
                <Award className="w-5 h-5 text-indigo-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">سازگار با استانداردهای روز جست‌وجو</p>
                  <p className="text-slate-400">پشتیبانی از فایل استاندارد llms.txt</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {[
                { label: 'اینستاگرام', icon: Instagram, href: '/publishing' },
                { label: 'کانال بله', icon: Send, href: '/publishing' },
                { label: 'کانال ایتا', icon: MessageCircle, href: '/publishing' },
                { label: 'وبلاگ', icon: Globe, href: '/blog' },
              ].map((soc) => {
                const Icon = soc.icon;
                return (
                  <Link
                    key={soc.label}
                    href={soc.href}
                    aria-label={soc.label}
                    title={soc.label}
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-primary text-white flex items-center justify-center transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-slate-400">
          <span>© ۱۴۰۵ جئوسئوایکس (GeoSEOx). تمامی حقوق مادی و معنوی محفوظ است.</span>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-white transition-colors">
              داشبورد دمو
            </Link>
            <span>·</span>
            <Link href="/login" className="hover:text-white transition-colors">
              ورود کاربران
            </Link>
            <span>·</span>
            <Link href="/register" className="hover:text-white transition-colors">
              شروع رایگان
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
