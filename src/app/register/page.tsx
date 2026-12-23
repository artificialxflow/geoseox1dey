'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, UserPlus } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function RegisterPage() {
  const router = useRouter();
  const { register, loginDemo } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    register(fullName.trim(), email.trim());
    router.push('/setup');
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
          <h1 className="font-bold text-[22px] text-text-primary">ثبت‌نام و شروع رایگان</h1>
          <p className="text-[13px] text-text-secondary mt-1">
            بدون نیاز به کارت بانکی یا دیتابیس — تمام داده‌ها روی مرورگر شما ذخیره می‌شوند.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-text-primary">نام و نام خانوادگی</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثلاً: سارا محمدی"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-text-primary">ایمیل کاری</span>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@store.ir"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-text-primary">رمز عبور (نمایشی)</span>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="حداقل ۶ کاراکتر"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-medium shadow-sm transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>ایجاد حساب و رفتن به تنظیمات سایت</span>
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            loginDemo();
            router.push('/dashboard');
          }}
          className="w-full py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-medium text-text-primary cursor-pointer"
        >
          ورود سریع با حساب دمو مدیر کل (لپ‌تاپ‌مارکت)
        </button>

        <p className="text-center text-[13px] text-text-secondary">
          قبلاً ثبت‌نام کرده‌اید؟{' '}
          <Link href="/login" className="text-primary font-medium hover:underline">
            ورود به حساب
          </Link>
        </p>
      </div>
    </div>
  );
}
