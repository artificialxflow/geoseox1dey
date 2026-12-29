'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Check, ListChecks } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Drawer } from '@/components/shared/Drawer';
import { toPersianDigits } from '@/utils/format';

export interface WorkspaceStepDef {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  fullLabel: string;
  tabletLabel: string;
  href: string;
  basePath: string;
  hash?: string;
}

export const WORKSPACE_SIX_STEPS: WorkspaceStepDef[] = [
  {
    id: 1,
    fullLabel: 'نوع سایت و کتابچه برند',
    tabletLabel: 'برند',
    href: '/setup',
    basePath: '/setup',
  },
  {
    id: 2,
    fullLabel: 'کلیدواژه و سرچ کنسول',
    tabletLabel: 'کلیدواژه',
    href: '/keywords',
    basePath: '/keywords',
  },
  {
    id: 3,
    fullLabel: 'درخت موضوعی و پرامپت‌ها',
    tabletLabel: 'درخت',
    href: '/clusters',
    basePath: '/clusters',
  },
  {
    id: 4,
    fullLabel: 'استودیوی تولید محتوا',
    tabletLabel: 'استودیو',
    href: '/studio',
    basePath: '/studio',
  },
  {
    id: 5,
    fullLabel: 'اتصال کانال‌ها و llms.txt',
    tabletLabel: 'اتصال',
    href: '/publishing#channels',
    basePath: '/publishing',
    hash: '#channels',
  },
  {
    id: 6,
    fullLabel: 'زمان‌بندی و انتشار',
    tabletLabel: 'انتشار',
    href: '/publishing#schedule',
    basePath: '/publishing',
    hash: '#schedule',
  },
];

export const STEPPER_WORKSPACE_ROUTES = [
  '/dashboard',
  '/setup',
  '/keywords',
  '/clusters',
  '/studio',
  '/publishing',
] as const;

export function isStepperWorkspaceRoute(pathname: string): boolean {
  return STEPPER_WORKSPACE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export function PersistentSixStepStepper() {
  const pathname = usePathname() || '/dashboard';
  const router = useRouter();
  const { state } = useApp();

  const [currentHash, setCurrentHash] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      if (typeof window !== 'undefined') {
        setCurrentHash(window.location.hash || '');
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, [pathname]);

  const brandBook = state.brandBooks[state.activeProjectId];
  const workflow = state.workflowProgress;

  const completionMap = useMemo<Record<number, boolean>>(() => {
    const step1 =
      Boolean(workflow?.brandBookCompleted) || Boolean(brandBook?.siteDescription?.trim());
    const step2 =
      Boolean(workflow?.keywordsCompleted) ||
      state.keywords.length > 0 ||
      state.gscOpportunities.length > 0;
    const step3 = Boolean(workflow?.clustersCompleted) || state.folders.length > 0;
    const step4 = Boolean(state.studioDoc.markdownBody?.trim());
    const step5 =
      state.publishSettings.channels.some(
        (c) => c.connected || c.status === 'connected' || c.status === 'copy-pack'
      ) || Boolean(state.studioDoc.hasLlmsTxt);
    const step6 = state.queue.some(
      (q) => q.status === 'published' || q.status === 'ready' || q.status === 'sending'
    );
    return {
      1: step1,
      2: step2,
      3: step3,
      4: step4,
      5: step5,
      6: step6,
    };
  }, [
    workflow?.brandBookCompleted,
    workflow?.keywordsCompleted,
    workflow?.clustersCompleted,
    brandBook?.siteDescription,
    state.keywords.length,
    state.gscOpportunities.length,
    state.folders.length,
    state.studioDoc.markdownBody,
    state.studioDoc.hasLlmsTxt,
    state.publishSettings.channels,
    state.queue,
  ]);

  const firstIncompleteStep = useMemo<WorkspaceStepDef>(() => {
    return (
      WORKSPACE_SIX_STEPS.find((step) => !completionMap[step.id]) ?? WORKSPACE_SIX_STEPS[3]
    );
  }, [completionMap]);

  const activeStepId = useMemo<WorkspaceStepDef['id']>(() => {
    if (pathname.startsWith('/setup')) return 1;
    if (pathname.startsWith('/keywords')) return 2;
    if (pathname.startsWith('/clusters')) return 3;
    if (pathname.startsWith('/studio')) return 4;
    if (pathname.startsWith('/publishing')) {
      return currentHash === '#schedule' ? 6 : 5;
    }
    return firstIncompleteStep.id;
  }, [pathname, currentHash, firstIncompleteStep.id]);

  const activeStep = useMemo(
    () => WORKSPACE_SIX_STEPS.find((s) => s.id === activeStepId) ?? WORKSPACE_SIX_STEPS[0],
    [activeStepId]
  );

  const nextStep = useMemo<WorkspaceStepDef>(() => {
    if (pathname === '/dashboard') return firstIncompleteStep;
    const nextId = activeStepId < 6 ? activeStepId + 1 : 6;
    return WORKSPACE_SIX_STEPS.find((s) => s.id === nextId) ?? WORKSPACE_SIX_STEPS[5];
  }, [pathname, activeStepId, firstIncompleteStep]);

  const completedCount = useMemo(
    () => Object.values(completionMap).filter(Boolean).length,
    [completionMap]
  );

  if (!isStepperWorkspaceRoute(pathname)) {
    return null;
  }

  const handleNavigate = (
    step: WorkspaceStepDef,
    e?: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>
  ) => {
    setDrawerOpen(false);
    if (pathname === step.basePath && step.hash) {
      e?.preventDefault();
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', step.href);
        setCurrentHash(step.hash);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        const targetId = step.hash.replace('#', '');
        window.requestAnimationFrame(() => {
          const el = document.getElementById(targetId);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      return;
    }
    if (!e) {
      router.push(step.href);
    }
  };

  return (
    <section
      aria-label="مسیر ۶ مرحله‌ای جئوسئوایکس"
      className="bg-surface border border-border rounded-2xl p-3 sm:p-4 card-elevated flex flex-col gap-3 min-w-0"
    >
      {/* Desktop (>= 1280px): Single 6-step horizontal row without truncation */}
      <div className="hidden xl:flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[12px] text-text-secondary">
            <span className="font-bold text-text-primary">مسیر ۶ گامه پروژه</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {toPersianDigits(completedCount)} از ۶ تکمیل‌شده
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-primary font-bold">
              قدم بعدی: {nextStep.fullLabel}
            </span>
          </div>
          <Link
            href={nextStep.href}
            onClick={(e) => handleNavigate(nextStep, e)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <span>ادامه</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        <ol className="grid grid-cols-6 gap-2">
          {WORKSPACE_SIX_STEPS.map((step) => {
            const isCurrent = step.id === activeStepId;
            const isDone = completionMap[step.id];
            return (
              <li key={step.id} className="min-w-0">
                <Link
                  href={step.href}
                  onClick={(e) => handleNavigate(step, e)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`h-full flex items-start gap-2 p-2.5 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'bg-primary-soft border-primary text-text-primary shadow-xs'
                      : isDone
                        ? 'bg-canvas border-primary/25 text-text-primary hover:border-primary/60'
                        : 'bg-canvas/70 border-border text-text-secondary hover:border-border-strong hover:text-text-primary'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5 ${
                      isCurrent
                        ? 'bg-primary text-on-primary'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      toPersianDigits(step.id)
                    )}
                  </span>
                  <span className="text-[11.5px] leading-snug font-bold">
                    {step.fullLabel}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Tablet (768px - 1279px): Clean 3x2 grid with concise labels */}
      <div className="hidden md:flex xl:hidden flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] text-text-secondary">
            <span className="font-bold text-text-primary tabular-nums">
              گام {toPersianDigits(activeStep.id)} از ۶
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-primary">{activeStep.fullLabel}</span>
          </div>
          <Link
            href={nextStep.href}
            onClick={(e) => handleNavigate(nextStep, e)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <span>ادامه</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        <ol className="grid grid-cols-3 gap-2">
          {WORKSPACE_SIX_STEPS.map((step) => {
            const isCurrent = step.id === activeStepId;
            const isDone = completionMap[step.id];
            return (
              <li key={step.id} className="min-w-0">
                <Link
                  href={step.href}
                  onClick={(e) => handleNavigate(step, e)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors ${
                    isCurrent
                      ? 'bg-primary-soft border-primary text-primary'
                      : isDone
                        ? 'bg-canvas border-primary/25 text-text-primary hover:border-primary/50'
                        : 'bg-canvas/70 border-border text-text-secondary hover:border-border-strong'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      isCurrent
                        ? 'bg-primary text-on-primary'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      toPersianDigits(step.id)
                    )}
                  </span>
                  <span>{step.tabletLabel}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile (< 768px, incl. 360px): 2-row compact stepper + "همهٔ مراحل" Drawer */}
      <div className="flex md:hidden flex-col gap-2.5">
        {/* Row 1: Step X of 6 + full current step title + Continue button */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[11px] font-bold text-primary tabular-nums">
              گام {toPersianDigits(activeStep.id)} از ۶
            </span>
            <p className="text-[13px] font-bold text-text-primary leading-snug">
              {activeStep.fullLabel}
            </p>
          </div>
          <Link
            href={nextStep.href}
            onClick={(e) => handleNavigate(nextStep, e)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold whitespace-nowrap shrink-0"
          >
            <span>ادامه</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        {/* Row 2: 6 connected numbered dots + "همهٔ مراحل" button */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/70">
          <div className="flex items-center flex-1 min-w-0">
            {WORKSPACE_SIX_STEPS.map((step, idx) => {
              const isCurrent = step.id === activeStepId;
              const isDone = completionMap[step.id];
              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(step)}
                    aria-label={`رفتن به گام ${toPersianDigits(step.id)}: ${step.fullLabel}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`w-6 h-6 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-primary text-on-primary ring-2 ring-primary/25'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-canvas border border-border text-text-secondary'
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      toPersianDigits(step.id)
                    )}
                  </button>
                  {idx < WORKSPACE_SIX_STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`flex-1 h-0.5 mx-0.5 rounded-full ${
                        isDone ? 'bg-emerald-500/60' : 'bg-border'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-canvas hover:border-primary text-[11px] font-bold text-text-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>همهٔ مراحل</span>
          </button>
        </div>
      </div>

      {/* All 6 Steps Mobile Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="همهٔ ۶ مرحله مسیر پروژه"
        subtitle={`${toPersianDigits(completedCount)} از ۶ گام تکمیل‌شده · جابه‌جایی آزاد بین مراحل`}
      >
        <ol className="flex flex-col gap-2.5">
          {WORKSPACE_SIX_STEPS.map((step) => {
            const isCurrent = step.id === activeStepId;
            const isDone = completionMap[step.id];
            return (
              <li key={step.id}>
                <Link
                  href={step.href}
                  onClick={(e) => handleNavigate(step, e)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-colors ${
                    isCurrent
                      ? 'bg-primary-soft border-primary text-text-primary'
                      : isDone
                        ? 'bg-canvas border-primary/25 text-text-primary hover:border-primary/60'
                        : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full text-[12px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isCurrent
                          ? 'bg-primary text-on-primary'
                          : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-surface border border-border text-text-secondary'
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        toPersianDigits(step.id)
                      )}
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-bold text-text-primary leading-snug">
                        {step.fullLabel}
                      </span>
                      <span className="text-[11px] text-text-secondary">
                        {isCurrent
                          ? 'گام فعلی'
                          : isDone
                            ? 'تکمیل‌شده'
                            : 'آمادهٔ شروع'}
                      </span>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-primary shrink-0" />
                </Link>
              </li>
            );
          })}
        </ol>
      </Drawer>
    </section>
  );
}
