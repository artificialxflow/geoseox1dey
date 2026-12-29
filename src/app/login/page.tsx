'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Rocket, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function LoginPage() {
  const router = useRouter();
  const { register, loginDemo } = useApp();
  const [brandOrName, setBrandOrName] = useState('');

  const handleInstantEnter = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = brandOrName.trim() || 'کاربر مهمان جئوسئوایکس';
    register(displayName, 'guest@geoseox.ir');
    router.push('/dashboard');
  };

  const handleAdminDemo = () => {
    loginDemo();
    router.push('/admin');
  };

  return (
    <div className="min-h-dvh hero-mist flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6 sm:p-8 card-elevated-lg flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <span className="font-bold text-[15px] text-on-primary">X</span>
            </span>
            <span className="font-bold text-[17px] text-text-primary">جئوسئوایکس</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[12px] text-text-secondary hover:text-primary"
          >
            <ArrowRight className="w-4 h-4" />
            <span>صفحه اصلی</span>
          </Link>
        </div>

        <div>
          <h1 className="font-bold text-[21px] text-text-primary">ورود سریع بدون رمز عبور</h1>
          <p className="text-[13px] text-text-secondary mt-1 leading-relaxed">
            در نسخهٔ آزمایشی (پروتوتایپ) نیازی به ایمیل یا رمز عبور نیست؛ همین حالا وارد فضای کاری
            شوید و همه‌چیز روی مرورگر خودتان ذخیره می‌شود.
          </p>
        </div>

        <form onSubmit={handleInstantEnter} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">
              نام یا نام برند شما (اختیاری)
            </span>
            <input
              type="text"
              value={brandOrName}
              onChange={(e) => setBrandOrName(e.target.value)}
              placeholder="مثلاً: فروشگاه لپ‌تاپ‌مارکت"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Rocket className="w-4 h-4" />
            <span>شروع رایگان — بدون ورود</span>
          </button>
        </form>

        <div className="relative text-center">
          <div className="border-t border-border" />
          <span className="bg-surface px-3 text-[12px] text-text-muted relative -top-2.5">
            بررسی پنل مدیریت
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdminDemo}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-geo-teal/40 bg-geo-teal-soft hover:bg-geo-teal hover:text-on-geo-teal text-on-geo-teal-soft text-[13px] font-bold transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>ورود دمؤ مدیر کل</span>
        </button>

        <p className="text-center text-[13px] text-text-secondary">
          می‌خواهید پروژهٔ جدید بسازید؟{' '}
          <Link href="/register" className="text-primary font-bold hover:underline">
            ساخت پروژهٔ رایگان
          </Link>
        </p>
      </div>
    </div>
  );
}
