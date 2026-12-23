'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClipboardList } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ServiceQuoteModal } from '@/components/shared/ServiceQuoteModal';
import type { PlanCatalogItem, ServiceCatalogItem } from '@/data/catalog';

export function AddPlanButton({ plan }: { plan: PlanCatalogItem }) {
  const router = useRouter();
  const { setCartPlan } = useApp();

  return (
    <button
      type="button"
      onClick={() => {
        setCartPlan({
          plan: plan.plan,
          title: plan.title,
          monthlyPriceToman: plan.monthlyPriceToman,
          quotaTotal: plan.quotaTotal,
          description: plan.description,
        });
        router.push('/cart');
      }}
      className={`w-full text-center px-4 py-2.5 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
        plan.featured
          ? 'bg-primary hover:bg-primary-hover text-on-primary shadow-sm'
          : 'border border-border bg-canvas hover:bg-surface-subtle text-text-primary'
      }`}
    >
      {plan.plan === 'رایگان' ? 'شروع با پلن رایگان' : `انتخاب پلن ${plan.title}`}
    </button>
  );
}

export function RequestQuoteButton({ service }: { service: ServiceCatalogItem }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-1.5 w-full mt-auto px-3 py-2.5 rounded-xl bg-primary-soft hover:bg-primary text-on-primary-soft hover:text-on-primary text-[12px] font-bold transition-colors cursor-pointer"
      >
        <ClipboardList className="w-3.5 h-3.5" />
        <span>دریافت مظنه</span>
      </button>
      <ServiceQuoteModal
        open={open}
        onClose={() => setOpen(false)}
        initialServiceId={service.id}
      />
    </>
  );
}
