'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { toPersianDigits } from '@/utils/format';

export function PublicHeader() {
  const { state } = useApp();
  const cartCount = state.cart.plan ? 1 : 0;

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <Link
          href="/"
          className="flex items-center gap-2 whitespace-nowrap shrink-0 min-w-0"
        >
          <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <span className="font-bold text-[14px] text-on-primary">X</span>
          </span>
          <span className="font-bold text-[16px] text-text-primary whitespace-nowrap">
            جئوسئوایکس
          </span>
        </Link>

        <nav
          className="hidden md:flex items-center gap-7 text-[14px] font-medium text-text-secondary"
          aria-label="ناوبری صفحه اصلی"
        >
          <Link href="/#features" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
            امکانات
          </Link>
          <Link href="/services" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
            خدمات اختصاصی
          </Link>
          <Link href="/blog" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
            وبلاگ
          </Link>
          <Link href="/#pricing" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
            تعرفه‌ها
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cart"
            aria-label="سبد خرید اشتراک"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold flex items-center justify-center tabular-nums">
                {toPersianDigits(cartCount)}
              </span>
            )}
          </Link>
          <Link
            href="/login"
            className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-[13px] font-medium text-text-primary transition-colors whitespace-nowrap shrink-0"
          >
            ورود
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            شروع رایگان
          </Link>
        </div>
      </div>
    </header>
  );
}
