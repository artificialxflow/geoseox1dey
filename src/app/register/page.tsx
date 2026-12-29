'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Rocket, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function RegisterPage() {
  const router = useRouter();
  const { state, register, updateBrandBook, loginDemo } = useApp();
  const [brandOrName, setBrandOrName] = useState('');

  const handleStartFree = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = brandOrName.trim() || 'برند جدید من';
    register(displayName, 'starter@geoseox.ir');
    if (brandOrName.trim()) {
      const currentBrandBook = state.brandBooks[state.activeProjectId];
      updateBrandBook({ ...currentBrandBook, siteName: brandOrName.trim() });
    }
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
          <h1 className="font-bold text-[21px] text-text-primary">شروع پروژهٔ رایگان</h1>
          <p className="text-[13px] text-text-secondary mt-1 leading-relaxed">
            بدون نیاز به ایمیل، رمز عبور یا کارت بانکی — فقط نام خود یا برندتان را بنویسید و
            مستقیم وارد گام ۱ شوید.
          </p>
        </div>

        <form onSubmit={handleStartFree} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary">نام یا نام برند</span>
            <input
              type="text"
              autoFocus
              value={brandOrName}
              onChange={(e) => setBrandOrName(e.target.value)}
              placeholder="مثلاً: کلینیک زیبایی آوا یا فروشگاه لپ‌تاپ‌مارکت"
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

        <button
          type="button"
          onClick={() => {
            loginDemo();
            router.push('/admin');
          }}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-bold text-text-primary cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-geo-teal" />
          <span>ورود دمؤ مدیر کل</span>
        </button>

        <p className="text-center text-[13px] text-text-secondary">
          مستقیم می‌خواهید وضعیت پروژهٔ آماده را ببینید؟{' '}
          <Link href="/dashboard" className="text-primary font-bold hover:underline">
            رفتن به داشبورد
          </Link>
        </p>
      </div>
    </div>
  );
}
