'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Globe,
  Building2,
  Cpu,
  Clapperboard,
  Palette,
  Webhook,
  Radio,
  ClipboardList,
  ArrowLeft,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ServiceQuoteModal } from '@/components/shared/ServiceQuoteModal';
import { SERVICE_CATALOG } from '@/data/catalog';
import { useApp } from '@/context/AppContext';
import { formatToman } from '@/utils/format';

const ICON_MAP = {
  globe: Globe,
  crm: Building2,
  automation: Cpu,
  design: Palette,
  video: Clapperboard,
  api: Webhook,
  iot: Radio,
};

export default function ServicesPage() {
  const { state } = useApp();
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [initialServiceId, setInitialServiceId] = useState<string>(SERVICE_CATALOG[0].id);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requested = new URLSearchParams(window.location.search).get('service');
    if (requested && SERVICE_CATALOG.some((s) => s.id === requested)) {
      setInitialServiceId(requested);
      setQuoteOpen(true);
    }
  }, []);

  const recentQuotes = state.orders.filter((o) => o.orderKind !== 'plan').slice(0, 4);

  const openQuoteFor = (serviceId: string) => {
    setInitialServiceId(serviceId);
    setQuoteOpen(true);
  };

  return (
    <AppShell
      title="خدمات اختصاصی"
      mobileTitle="خدمات اختصاصی"
      subtitle="انتخاب خدمت و دریافت مظنه در ویزارد ۳ مرحله‌ای"
    >
      {/* Calm Overview Strip */}
      <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 card-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[13px] text-text-secondary leading-relaxed">
          تمامی جزئیات فنی، زمان‌بندی اجرا و برآورد هزینه هر خدمت داخل ویزارد ۳ مرحله‌ای مظنه نمایش
          داده می‌شود. سبد خرید صرفاً برای پلن‌های اشتراک است.
        </p>
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-primary hover:underline whitespace-nowrap shrink-0"
        >
          <span>مشاهده سبد اشتراک‌ها</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Decluttered Service Cards: Icon, Name, Expected Outcome, Get Quote CTA */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SERVICE_CATALOG.map((svc) => {
          const Icon = ICON_MAP[svc.iconKey];
          return (
            <article
              key={svc.id}
              className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <span className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <h2 className="font-bold text-[15.5px] text-text-primary leading-snug">
                  {svc.name}
                </h2>
                <p className="text-[13px] text-text-secondary leading-relaxed">
                  {svc.expectedOutcome}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openQuoteFor(svc.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold transition-colors cursor-pointer"
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>دریافت مظنه</span>
              </button>
            </article>
          );
        })}
      </section>

      {/* Recent Submitted Quotes */}
      {recentQuotes.length > 0 && (
        <section className="bg-surface border border-border rounded-2xl p-5 card-elevated flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
            <h2 className="font-bold text-[15px] text-text-primary">
              آخرین استعلام‌های ثبت‌شده
            </h2>
            <Link href="/admin" className="text-[12px] font-bold text-primary hover:underline">
              پیگیری در پنل مدیریت
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentQuotes.map((ord) => (
              <div
                key={ord.id}
                className="p-3.5 rounded-xl bg-canvas border border-border flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-text-secondary">
                  <span className="tabular-nums font-bold text-text-primary">{ord.code}</span>
                  <span>{ord.deliveryLabel}</span>
                </div>
                <p className="font-bold text-[13px] text-text-primary truncate">
                  {ord.serviceName}
                </p>
                <p className="text-[12px] text-text-secondary tabular-nums">
                  {ord.brandName} ·{' '}
                  {ord.proposedPriceToman
                    ? `قیمت نهایی: ${formatToman(ord.proposedPriceToman)}`
                    : `بازه: ${formatToman(ord.budgetMinToman)} تا ${formatToman(ord.budgetMaxToman)}`}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <ServiceQuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        initialServiceId={initialServiceId}
      />
    </AppShell>
  );
}
