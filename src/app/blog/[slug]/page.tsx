'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, ArrowLeft, Rocket, CheckCircle2, BookOpenText } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SafeImage } from '@/components/shared/SafeImage';
import { useApp } from '@/context/AppContext';
import { toPersianDigits } from '@/utils/format';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';

export default function BlogDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug ?? '';
  const { state } = useApp();
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, []);

  const publishedPosts = useMemo(
    () => state.blogPosts.filter((p) => (p.status ?? 'published') === 'published'),
    [state.blogPosts]
  );

  const post = useMemo(
    () => state.blogPosts.find((p) => p.slug === slug) ?? null,
    [state.blogPosts, slug]
  );

  const related = useMemo(
    () => publishedPosts.filter((p) => p.slug !== slug).slice(0, 3),
    [publishedPosts, slug]
  );

  const inlineVisualSrc = useMemo(() => {
    if (!post) return '';
    if (post.inlineImage) return post.inlineImage;
    return generateEditorialCoverDataUrl(
      post.sections[1]?.heading || post.title,
      `نمودار راهنما · ${post.category}`,
      2
    );
  }, [post]);

  if (!post) {
    return (
      <div className="bg-canvas text-text-primary min-h-dvh flex flex-col">
        <PublicHeader />
        <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-20 text-center flex flex-col items-center gap-4">
          <BookOpenText className="w-10 h-10 text-text-secondary" />
          <h1 className="font-bold text-[22px] text-text-primary">مقاله مورد نظر یافت نشد</h1>
          <p className="text-[14px] text-text-secondary">
            ممکن است این مقاله حذف شده باشد یا نشانی آن تغییر کرده باشد.
          </p>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به وبلاگ</span>
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="bg-canvas text-text-primary min-h-dvh flex flex-col">
      <PublicHeader />

      {/* Sticky Reading Progress Bar */}
      <div
        className="sticky top-16 z-20 w-full h-1 bg-border/60"
        role="progressbar"
        aria-label="پیشرفت مطالعه مقاله"
        aria-valuenow={readProgress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full bg-primary transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-primary mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به آرشیو وبلاگ</span>
        </Link>

        {post.status === 'draft' && (
          <div className="mb-6 rounded-xl bg-warning-soft border border-warning/30 p-3.5 text-[13px] font-bold text-on-warning-soft">
            این مقاله در وضعیت «پیش‌نویس» است و در فهرست عمومی وبلاگ نمایش داده نمی‌شود.
          </div>
        )}

        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
            <header className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
                <span className="font-bold text-geo-teal">{post.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{post.publishedJalali}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {toPersianDigits(post.readTimeMinutes)} دقیقه مطالعه
                </span>
              </div>
              <h1 className="font-bold text-[24px] sm:text-[32px] leading-snug text-text-primary text-balance">
                {post.title}
              </h1>
              <p className="text-[13px] text-text-secondary">
                نویسنده: <strong className="text-text-primary">{post.authorName}</strong> ·{' '}
                {post.authorRole}
              </p>
            </header>

            <div className="rounded-2xl overflow-hidden border border-border card-elevated">
              <SafeImage
                src={post.coverImage}
                alt={post.title}
                width={960}
                height={540}
                className="w-full h-56 sm:h-80 object-cover"
              />
            </div>

            {/* Direct Answer Box for AI & Quick Scan */}
            <section className="rounded-2xl bg-geo-teal-soft/50 border border-geo-teal/25 p-5 flex flex-col gap-2">
              <span className="text-[12px] font-bold text-on-geo-teal-soft">
                پاسخ کوتاه برای هوش مصنوعی و مطالعه سریع
              </span>
              <p className="text-[14px] sm:text-[15px] leading-8 text-text-primary font-medium">
                {post.directAnswer}
              </p>
            </section>

            {/* Article Body with Inline Image */}
            <div className="bg-surface border border-border rounded-2xl p-5 sm:p-8 card-elevated flex flex-col gap-8">
              {post.sections.map((sec, idx) => (
                <section key={sec.id} id={sec.id} className="scroll-mt-24 flex flex-col gap-3.5">
                  <h2 className="font-bold text-[19px] sm:text-[21px] text-text-primary">
                    {sec.heading}
                  </h2>
                  {sec.paragraphs.map((p, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-[15px] leading-8 text-text-secondary max-w-prose"
                    >
                      {p}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="flex flex-col gap-2 pt-1 text-[14px] text-text-primary">
                      {sec.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-geo-teal shrink-0 mt-1" />
                          <span className="leading-7">{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sec.callout && (
                    <div className="mt-1 p-4 rounded-xl bg-primary-soft/65 border border-primary/20 text-[13px] leading-7 text-on-primary-soft font-medium">
                      {sec.callout}
                    </div>
                  )}

                  {/* Inline Image after the first section */}
                  {idx === 0 && inlineVisualSrc && (
                    <figure className="mt-3 rounded-2xl overflow-hidden border border-border bg-canvas">
                      <SafeImage
                        src={inlineVisualSrc}
                        alt={post.inlineImageCaption || `تصویر راهنمای ${post.title}`}
                        width={800}
                        height={450}
                        className="w-full h-52 sm:h-64 object-cover"
                      />
                      <figcaption className="px-4 py-2.5 text-[12px] text-text-secondary border-t border-border">
                        {post.inlineImageCaption || `نمای خلاصهٔ ساختار اجرایی برای «${post.title}»`}
                      </figcaption>
                    </figure>
                  )}
                </section>
              ))}
            </div>

            {/* Closing Article CTA */}
            <section className="rounded-2xl bg-surface border border-primary/25 p-6 card-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-bold text-[17px] text-text-primary">
                  آمادهٔ پیاده‌سازی همین ساختار روی سایت خودتان هستید؟
                </h2>
                <p className="text-[13px] text-text-secondary leading-relaxed">
                  در چند دقیقه کتابچه برند، درخت موضوعی و پیش‌نمایش زندهٔ llms.txt را رایگان بسازید.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                <Rocket className="w-4 h-4" />
                <span>شروع رایگان</span>
              </Link>
            </section>
          </div>

          {/* Sticky Table of Contents Sidebar */}
          <aside className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-24 min-w-0">
            <nav
              aria-label="فهرست تیترهای مقاله"
              className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <h2 className="font-bold text-[15px] text-text-primary">فهرست تیترها</h2>
                <span className="text-[11px] font-bold text-primary tabular-nums">
                  {toPersianDigits(readProgress)}٪ مطالعه
                </span>
              </div>
              <ul className="flex flex-col gap-2 text-[13px]">
                {post.sections.map((sec, idx) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="flex items-start gap-2 text-text-secondary hover:text-primary transition-colors leading-snug"
                    >
                      <span className="font-bold text-primary tabular-nums shrink-0">
                        {toPersianDigits(idx + 1)}.
                      </span>
                      <span>{sec.heading}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="rounded-2xl deep-indigo-band text-white p-5 flex flex-col gap-3">
              <h3 className="font-bold text-[16px] text-white">
                تست رایگان مسیر ۶ گامه جئوسئوایکس
              </h3>
              <p className="text-[13px] text-slate-300 leading-relaxed">
                ساختار پیلار-کلاستر، تولید محتوای GEO و انتشار خودکار را در داشبورد دمو امتحان کنید.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#172033] hover:bg-slate-100 text-[13px] font-bold transition-colors"
              >
                <span>مشاهده دمو</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </article>

        {related.length > 0 && (
          <section className="mt-12 pt-8 border-t border-border">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-bold text-[18px] text-text-primary">مقالات مرتبط</h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline"
              >
                <span>همه مقالات</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  className="bg-surface border border-border rounded-2xl overflow-hidden card-elevated hover:border-primary/50 transition-colors flex flex-col"
                >
                  <SafeImage
                    src={item.coverImage}
                    alt={item.title}
                    width={480}
                    height={270}
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-4 flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-geo-teal">{item.category}</span>
                    <h3 className="font-bold text-[14px] text-text-primary leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
