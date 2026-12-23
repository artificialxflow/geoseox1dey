'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogIn, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function LoginPage() {
  const router = useRouter();
  const { login, loginDemo } = useApp();
  const [email, setEmail] = useState('ali@laptopmarket.ir');
  const [password, setPassword] = useState('12345678');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    login(email.trim());
    router.push('/dashboard');
  };

  const handleDemo = () => {
    loginDemo();
    router.push('/dashboard');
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
          <h1 className="font-bold text-[22px] text-text-primary">ورود به حساب کاربری</h1>
          <p className="text-[13px] text-text-secondary mt-1">
            در نسخه پروتوتایپ می‌توانید با حساب دمو وارد شوید یا مستقیم به داشبورد بروید.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-text-primary">ایمیل کاری</span>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.ir"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-text-primary">رمز عبور</span>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[14px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[14px] font-medium shadow-sm transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>ورود به فضای کاری</span>
          </button>
        </form>

        <div className="relative text-center">
          <div className="border-t border-border" />
          <span className="bg-surface px-3 text-[12px] text-text-muted relative -top-2.5">یا</span>
        </div>

        <button
          type="button"
          onClick={handleDemo}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-geo-teal/40 bg-geo-teal-soft hover:bg-geo-teal hover:text-on-geo-teal text-on-geo-teal-soft text-[13px] font-bold transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>ورود سریع با حساب دمو مدیر کل (لپ‌تاپ‌مارکت)</span>
        </button>

        <p className="text-center text-[13px] text-text-secondary">
          حساب کاربری ندارید؟{' '}
          <Link href="/register" className="text-primary font-medium hover:underline">
            ثبت‌نام رایگان
          </Link>
        </p>
      </div>
    </div>
  );
}
