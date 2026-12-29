'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Sparkles,
  FileText,
  Image as ImageIcon,
  Search,
  Send,
} from 'lucide-react';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { SafeImage } from '@/components/shared/SafeImage';
import { useApp } from '@/context/AppContext';
import { BLOG_CATEGORIES } from '@/data/blog';
import type { BlogPost, BlogStatus } from '@/types';
import { formatNumber, parseNumericInput, toPersianDigits } from '@/utils/format';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';
import { generateEditorialCoverDataUrl } from '@/utils/aiCover';

const COVER_PRESETS = [
  { label: 'کاور استودیوی محتوا', src: '/images/studio-cover-rag.jpg' },
  { label: 'کاور لپ‌تاپ و راهنما', src: '/images/laptop-guide-cover.jpg' },
];

type BlogModalTab = 'content' | 'media' | 'seo' | 'publish';

export function AdminBlogTab() {
  const { state, addBlogPost, updateBlogPost, deleteBlogPost, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<BlogModalTab>('content');
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    category: 'هوش مصنوعی و GEO',
    readTimeMinutes: '6',
    excerpt: '',
    directAnswer: '',
    coverImage: '/images/studio-cover-rag.jpg',
    inlineImage: '',
    inlineImageCaption: '',
    metaTitle: '',
    metaDescription: '',
    bodyText: '',
    status: 'published' as BlogStatus,
  });

  const openAdd = () => {
    setEditingSlug(null);
    setModalTab('content');
    setForm({
      title: '',
      slug: '',
      category: 'هوش مصنوعی و GEO',
      readTimeMinutes: '6',
      excerpt: '',
      directAnswer: '',
      coverImage: '/images/studio-cover-rag.jpg',
      inlineImage: '',
      inlineImageCaption: '',
      metaTitle: '',
      metaDescription: '',
      bodyText: '',
      status: 'published',
    });
    setModalOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    setEditingSlug(post.slug);
    setModalTab('content');
    const body = post.sections
      .map((s) => `${s.heading}\n${s.paragraphs.join('\n')}`)
      .join('\n\n');
    setForm({
      title: post.title,
      slug: post.slug,
      category: post.category,
      readTimeMinutes: String(post.readTimeMinutes),
      excerpt: post.excerpt,
      directAnswer: post.directAnswer,
      coverImage: post.coverImage,
      inlineImage: post.inlineImage || '',
      inlineImageCaption: post.inlineImageCaption || '',
      metaTitle: post.metaTitle || post.title,
      metaDescription: post.metaDescription || post.excerpt,
      bodyText: body,
      status: post.status ?? 'published',
    });
    setModalOpen(true);
  };

  const handleGenerateCover = () => {
    const cover = generateEditorialCoverDataUrl(
      form.title || 'مقاله تخصصی جئوسئوایکس',
      form.category,
      1
    );
    setForm((prev) => ({ ...prev, coverImage: cover }));
    notify('تصویر کاور مقاله با هوش مصنوعی ساخته شد.', 'info');
  };

  const handleGenerateInlineImage = () => {
    const img = generateEditorialCoverDataUrl(
      form.inlineImageCaption || form.title || 'تصویر راهنمای داخل مقاله',
      'اینفوگرافیک داخل مقاله',
      2
    );
    setForm((prev) => ({
      ...prev,
      inlineImage: img,
      inlineImageCaption:
        prev.inlineImageCaption || `تصویر راهنمای عملی برای «${prev.title || 'مقاله'}»`,
    }));
    notify('تصویر داخل متن ساخته شد.', 'info');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setModalTab('content');
      notify('لطفاً عنوان مقاله را وارد کنید.', 'warning');
      return;
    }

    const rawBlocks = form.bodyText
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    const sections =
      rawBlocks.length > 0
        ? rawBlocks.map((block, idx) => {
            const lines = block
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean);
            return {
              id: `sec-${idx + 1}`,
              heading: lines.length > 1 ? lines[0] : `بخش ${toPersianDigits(idx + 1)}`,
              paragraphs: lines.length > 1 ? lines.slice(1) : [lines[0]],
            };
          })
        : [
            {
              id: 'sec-1',
              heading: 'بررسی اصلی',
              paragraphs: [form.excerpt.trim() || form.directAnswer.trim() || form.title.trim()],
            },
          ];

    const cleanSlug =
      form.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-') || `post-${Date.now().toString().slice(-5)}`;

    const payload: BlogPost = {
      slug: cleanSlug,
      title: form.title.trim(),
      category: form.category,
      publishedJalali: formatJalaliKey(getTodayJalaliTehran()),
      readTimeMinutes: Math.max(1, Math.round(parseNumericInput(form.readTimeMinutes))),
      excerpt: form.excerpt.trim() || form.directAnswer.trim() || form.title.trim(),
      coverImage: form.coverImage,
      inlineImage: form.inlineImage.trim() || undefined,
      inlineImageCaption: form.inlineImageCaption.trim() || undefined,
      metaTitle: form.metaTitle.trim() || form.title.trim(),
      metaDescription: form.metaDescription.trim() || form.excerpt.trim() || undefined,
      directAnswer: form.directAnswer.trim() || form.excerpt.trim() || form.title.trim(),
      authorName: state.authUser?.fullName || 'تحریریه جئوسئوایکس',
      authorRole: 'تیم محتوا و GEO',
      status: form.status,
      sections,
    };

    if (editingSlug) {
      updateBlogPost(editingSlug, payload);
    } else {
      addBlogPost(payload);
    }
    setModalOpen(false);
  };

  const modalTabs: Array<{ id: BlogModalTab; label: string; icon: typeof FileText }> = [
    { id: 'content', label: 'محتوا', icon: FileText },
    { id: 'media', label: 'رسانه', icon: ImageIcon },
    { id: 'seo', label: 'سئو', icon: Search },
    { id: 'publish', label: 'انتشار', icon: Send },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-text-secondary">
          هر تغییر در این جدول بلافاصله در{' '}
          <Link href="/blog" className="text-primary font-bold hover:underline">
            صفحه وبلاگ
          </Link>{' '}
          اعمال می‌شود.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>مقاله جدید</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead className="bg-canvas border-b border-border text-[12px] text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-bold">مقاله</th>
              <th className="px-4 py-3 font-bold">دسته‌بندی</th>
              <th className="px-4 py-3 font-bold">زمان مطالعه</th>
              <th className="px-4 py-3 font-bold">وضعیت</th>
              <th className="px-4 py-3 font-bold text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface text-[13px]">
            {state.blogPosts.map((post) => {
              const isPublished = (post.status ?? 'published') === 'published';
              return (
                <tr key={post.slug} className="hover:bg-canvas/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={post.coverImage}
                        alt={post.title}
                        width={96}
                        height={64}
                        className="w-14 h-10 rounded-lg object-cover border border-border shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-text-primary line-clamp-1">{post.title}</p>
                        <p className="text-[11px] text-text-muted truncate" dir="ltr">
                          /blog/{post.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{post.category}</td>
                  <td className="px-4 py-3 tabular-nums text-text-secondary">
                    {formatNumber(post.readTimeMinutes)} دقیقه
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateBlogPost(post.slug, {
                          status: isPublished ? 'draft' : 'published',
                        })
                      }
                      className={`text-[12px] font-bold cursor-pointer hover:underline ${
                        isPublished ? 'text-geo-teal' : 'text-on-warning-soft'
                      }`}
                    >
                      {isPublished ? 'منتشرشده' : 'پیش‌نویس'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-medium text-primary hover:border-primary"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>مشاهده</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(post)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-medium text-text-primary hover:border-primary cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingPost(post)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-medium text-error hover:bg-error-soft cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 4-Tab Blog Editor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSlug ? 'ویرایش مقاله وبلاگ' : 'افزودن مقاله جدید به وبلاگ'}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {/* 4 Clean Sub-tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto max-w-full sm:grid sm:grid-cols-4 p-1 rounded-xl bg-canvas border border-border"
            role="tablist"
            aria-label="بخش‌های ویرایشگر مقاله"
          >
            {modalTabs.map((t) => {
              const Icon = t.icon;
              const active = modalTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setModalTab(t.id)}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-3 sm:px-2 rounded-lg text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Content */}
          {modalTab === 'content' && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">عنوان مقاله</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">دسته‌بندی</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  >
                    {BLOG_CATEGORIES.filter((c) => c !== 'همه مقالات').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">
                    زمان مطالعه (دقیقه)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={form.readTimeMinutes}
                    onChange={(e) => setForm({ ...form, readTimeMinutes: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  پاسخ کوتاه برای هوش مصنوعی
                </span>
                <textarea
                  rows={2}
                  value={form.directAnswer}
                  onChange={(e) => setForm({ ...form, directAnswer: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">خلاصه کارت مقاله</span>
                <input
                  type="text"
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  متن اصلی مقاله (بخش‌ها را با یک خط خالی جدا کنید)
                </span>
                <textarea
                  rows={5}
                  value={form.bodyText}
                  onChange={(e) => setForm({ ...form, bodyText: e.target.value })}
                  placeholder={
                    'عنوان بخش اول\nمتن پاراگراف اول...\n\nعنوان بخش دوم\nمتن پاراگراف دوم...'
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* Tab 2: Media */}
          {modalTab === 'media' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-text-primary">تصویر کاور مقاله</span>
                  <button
                    type="button"
                    onClick={handleGenerateCover}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-geo-teal text-on-geo-teal text-[11px] font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ساخت کاور هوشمند</span>
                  </button>
                </div>
                <select
                  value={form.coverImage}
                  onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                >
                  {COVER_PRESETS.map((p) => (
                    <option key={p.src} value={p.src}>
                      {p.label}
                    </option>
                  ))}
                  {form.coverImage.startsWith('data:') && (
                    <option value={form.coverImage}>تصویر اختصاصی ساخته‌شده با هوش مصنوعی</option>
                  )}
                </select>
                <div className="rounded-xl overflow-hidden border border-border bg-canvas">
                  <SafeImage
                    src={form.coverImage}
                    alt={form.title || 'کاور مقاله'}
                    width={640}
                    height={320}
                    className="w-full h-36 object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-text-primary">
                    تصویر داخل متن مقاله (اختیاری)
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateInlineImage}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-soft text-primary text-[11px] font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ساخت تصویر داخل متن</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={form.inlineImageCaption}
                  onChange={(e) => setForm({ ...form, inlineImageCaption: e.target.value })}
                  placeholder="توضیح کوتاه زیر تصویر داخل مقاله..."
                  className="px-3 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
                {form.inlineImage && (
                  <div className="rounded-xl overflow-hidden border border-border bg-canvas">
                    <SafeImage
                      src={form.inlineImage}
                      alt={form.inlineImageCaption || 'تصویر داخل مقاله'}
                      width={640}
                      height={320}
                      className="w-full h-32 object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: SEO */}
          {modalTab === 'seo' && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  نشانی صفحه (Slug)
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="new-geo-guide"
                  className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-text-primary">
                    عنوان سئو (Meta Title)
                  </span>
                  <span className="text-[11px] text-text-muted tabular-nums">
                    {formatNumber((form.metaTitle || form.title).length)} کاراکتر
                  </span>
                </div>
                <input
                  type="text"
                  value={form.metaTitle}
                  onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                  placeholder={form.title || 'عنوان نمایشی در نتایج گوگل'}
                  className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-text-primary">
                    توضیحات متا (Meta Description)
                  </span>
                  <span className="text-[11px] text-text-muted tabular-nums">
                    {formatNumber((form.metaDescription || form.excerpt).length)} کاراکتر
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={form.metaDescription}
                  onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                  placeholder="توضیح کوتاه و جذاب برای نمایش در نتایج جست‌وجوی گوگل..."
                  className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[12px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* Tab 4: Publish */}
          {modalTab === 'publish' && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">وضعیت انتشار</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as BlogStatus })}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                >
                  <option value="published">منتشرشده (قابل مشاهده در وبلاگ)</option>
                  <option value="draft">پیش‌نویس (مخفی از کاربران عمومی)</option>
                </select>
              </label>

              <div className="rounded-xl bg-canvas border border-border p-3.5 text-[12px] text-text-secondary flex flex-col gap-1.5">
                <p>
                  نویسنده:{' '}
                  <strong className="text-text-primary">
                    {state.authUser?.fullName || 'تحریریه جئوسئوایکس'}
                  </strong>
                </p>
                <p>
                  نشانی نهایی:{' '}
                  <strong dir="ltr" className="text-primary">
                    /blog/{form.slug || 'auto-slug'}
                  </strong>
                </p>
                <p>
                  دسته‌بندی: <strong className="text-text-primary">{form.category}</strong>
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              ذخیره مقاله
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deletingPost)}
        onClose={() => setDeletingPost(null)}
        onConfirm={() => deletingPost && deleteBlogPost(deletingPost.slug)}
        title="تأیید حذف مقاله وبلاگ"
        itemLabel={deletingPost?.title ?? ''}
      />
    </div>
  );
}
