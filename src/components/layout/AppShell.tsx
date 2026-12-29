'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  SlidersHorizontal,
  SearchCheck,
  FolderTree,
  FileEdit,
  Send,
  Wrench,
  ShieldCheck,
  Menu,
  X,
  ChevronsUpDown,
  ChevronDown,
  Bell,
  Check,
  Clock,
  RotateCcw,
  LogOut,
  LogIn,
  ShoppingCart,
  BookOpenText,
  CalendarClock,
  Loader2,
  Bot,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { ProjectId, ProjectInfo } from '@/types';
import { toPersianDigits } from '@/utils/format';
import { SafeImage } from '@/components/shared/SafeImage';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { PersistentSixStepStepper } from '@/components/layout/PersistentSixStepStepper';
import { dispatchOpenAssistant } from '@/utils/ragEngine';

interface NavGroup {
  id: 'overview' | 'wizard' | 'management';
  label: string;
  items: Array<{
    href: string;
    label: string;
    stepLabel?: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'نمای کلی',
    items: [
      { href: '/dashboard', label: 'داشبورد و خلاصه وضعیت', icon: LayoutDashboard },
    ],
  },
  {
    id: 'wizard',
    label: 'مسیر تولید و انتشار',
    items: [
      { href: '/setup', label: 'نوع سایت و کتابچه برند', stepLabel: 'گام ۱', icon: SlidersHorizontal },
      { href: '/keywords', label: 'کلیدواژه و سرچ کنسول', stepLabel: 'گام ۲', icon: SearchCheck },
      { href: '/clusters', label: 'درخت موضوعی و پرامپت‌ها', stepLabel: 'گام ۳', icon: FolderTree },
      { href: '/studio', label: 'استودیوی تولید محتوا', stepLabel: 'گام ۴', icon: FileEdit },
      {
        href: '/publishing#channels',
        label: 'اتصال کانال‌ها و llms.txt',
        stepLabel: 'گام ۵',
        icon: Send,
      },
      {
        href: '/publishing#schedule',
        label: 'زمان‌بندی و انتشار',
        stepLabel: 'گام ۶',
        icon: CalendarClock,
      },
    ],
  },
  {
    id: 'management',
    label: 'خدمات، خرید و مدیریت',
    items: [
      { href: '/services', label: 'خدمات اختصاصی و سفارش', icon: Wrench },
      { href: '/cart', label: 'سبد خرید و پیش‌فاکتور', icon: ShoppingCart },
      { href: '/blog', label: 'وبلاگ تخصصی', icon: BookOpenText },
      { href: '/admin', label: 'پنل مدیریت مرکزی', icon: ShieldCheck },
    ],
  },
];

function findGroupForPath(pathname: string): NavGroup['id'] {
  for (const group of NAV_GROUPS) {
    if (
      group.items.some((item) => {
        const baseHref = item.href.split('#')[0];
        return pathname.startsWith(baseHref);
      })
    ) {
      return group.id;
    }
  }
  return 'wizard';
}

function getOpenGroupsForPath(pathname: string): Record<NavGroup['id'], boolean> {
  const activeGroup = findGroupForPath(pathname);
  if (pathname === '/dashboard' || activeGroup === 'overview') {
    // Keep "مسیر تولید و انتشار" open by default right when entering the dashboard
    return { overview: true, wizard: true, management: false };
  }
  if (activeGroup === 'wizard') {
    return { overview: true, wizard: true, management: false };
  }
  return { overview: true, wizard: false, management: true };
}

interface AppShellProps {
  title: string;
  mobileTitle?: string;
  subtitle?: string;
  stepText?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  title,
  mobileTitle,
  subtitle,
  stepText,
  headerAction,
  children,
}: AppShellProps) {
  const pathname = usePathname() || '/dashboard';
  const router = useRouter();
  const { state, backgroundGenJob, switchProject, resetDemoData, logout } = useApp();
  const activeProject = state.projects[state.activeProjectId];

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<NavGroup['id'], boolean>>(() =>
    getOpenGroupsForPath(pathname)
  );
  const [activePopover, setActivePopover] = useState<'project' | 'notif' | 'user' | null>(null);
  const [currentHash, setCurrentHash] = useState('');

  const sidebarRef = useRef<HTMLElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const projectRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpenGroups((prev) => {
      const target = getOpenGroupsForPath(pathname);
      return {
        overview: prev.overview || target.overview,
        wizard: target.wizard ? true : prev.wizard,
        management: target.management ? true : prev.management,
      };
    });
    setSidebarOpen(false);
    setActivePopover(null);
    setCurrentHash(typeof window !== 'undefined' ? window.location.hash : '');
  }, [pathname]);

  useEffect(() => {
    const syncHash = () => setCurrentHash(window.location.hash || '');
    syncHash();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setActivePopover(null);
      }
    };
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        activePopover === 'project' &&
        projectRef.current &&
        !projectRef.current.contains(target)
      ) {
        setActivePopover(null);
      }
      if (
        activePopover === 'notif' &&
        notifRef.current &&
        !notifRef.current.contains(target)
      ) {
        setActivePopover(null);
      }
      if (
        activePopover === 'user' &&
        userRef.current &&
        !userRef.current.contains(target)
      ) {
        setActivePopover(null);
      }
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [activePopover]);

  // Focus Trap & Focus Restoration for Mobile Sidebar Drawer
  useEffect(() => {
    if (!sidebarOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;

    const raf = window.requestAnimationFrame(() => {
      const container = sidebarRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusables[0]?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const container = sidebarRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      const prev = prevFocusRef.current;
      if (prev && typeof prev.focus === 'function') {
        window.requestAnimationFrame(() => prev.focus());
      }
    };
  }, [sidebarOpen]);

  const userInitials = useMemo(() => {
    const name = state.authUser?.fullName?.trim();
    if (!name) return 'م';
    const parts = name.split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? `${parts[0][0]}‌${parts[1][0]}` : name.slice(0, 2);
  }, [state.authUser]);

  return (
    <div className="flex min-h-dvh w-full bg-canvas text-text-primary overflow-x-clip">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-text-primary/35 backdrop-blur-[2px] lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Single-Open Accordion RTL Sidebar */}
      <aside
        ref={sidebarRef}
        className={`fixed inset-y-0 right-0 z-50 w-[264px] shrink-0 bg-surface border-l border-border flex flex-col justify-between p-4 transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:translate-x-0 lg:visible lg:pointer-events-auto ${
          sidebarOpen
            ? 'translate-x-0 visible pointer-events-auto overflow-y-auto'
            : 'translate-x-full invisible pointer-events-none'
        }`}
        aria-label="سایدبار جئوسئوایکس"
      >
        <div className="flex flex-col gap-4">
          {/* Logo */}
          <div className="flex items-center justify-between px-1 pt-1">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-right whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm shrink-0">
                <span className="font-bold text-[15px] text-on-primary">X</span>
              </span>
              <span className="font-bold text-[16px] text-text-primary">جئوسئوایکس</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="بستن منو"
              className="lg:hidden p-1.5 rounded-lg text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Project Switcher */}
          <div ref={projectRef} className="relative">
            <button
              type="button"
              onClick={() =>
                setActivePopover((prev) => (prev === 'project' ? null : 'project'))
              }
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-canvas border border-border hover:border-border-strong transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 text-right">
                <span className="w-8 h-8 rounded-lg bg-geo-teal-soft text-on-geo-teal-soft flex items-center justify-center text-[12px] font-bold shrink-0">
                  {activeProject.shortCode}
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-medium text-[12px] text-text-primary truncate">
                    {activeProject.name}
                  </span>
                  <span className="text-[11px] text-text-secondary truncate" dir="ltr">
                    {activeProject.domain}
                  </span>
                </div>
              </div>
              <ChevronsUpDown className="w-4 h-4 text-text-secondary shrink-0" />
            </button>

            {activePopover === 'project' && (
              <div className="fixed inset-x-3 top-16 z-50 md:absolute md:inset-x-0 md:top-full md:mt-1.5 bg-surface border border-border rounded-xl p-1.5 card-elevated-lg flex flex-col gap-1">
                {(Object.values(state.projects) as ProjectInfo[]).map((proj) => {
                  const isActive = proj.id === state.activeProjectId;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        switchProject(proj.id as ProjectId);
                        setActivePopover(null);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-right text-[13px] transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary-soft text-on-primary-soft font-medium'
                          : 'hover:bg-surface-subtle text-text-primary'
                      }`}
                    >
                      <span className="truncate">{proj.name}</span>
                      {isActive && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Accordion Groups (Wizard Open by Default on Dashboard) */}
          <nav className="flex flex-col gap-2" aria-label="ناوبری پنل">
            {NAV_GROUPS.map((group) => {
              const isExpanded = openGroups[group.id];
              return (
                <div key={group.id} className="rounded-xl border border-border/80 bg-canvas/60">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups((prev) => ({
                        ...prev,
                        [group.id]: !prev[group.id],
                      }))
                    }
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between px-3 py-2 text-[12px] font-bold text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isExpanded ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="px-1.5 pb-1.5 flex flex-col gap-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const [baseHref, hashPart] = item.href.split('#');
                        const itemHash = hashPart ? `#${hashPart}` : '';
                        const active = itemHash
                          ? pathname === baseHref &&
                            (currentHash === itemHash ||
                              (itemHash === '#channels' &&
                                currentHash !== '#schedule'))
                          : pathname === baseHref ||
                            (baseHref !== '/' && pathname.startsWith(`${baseHref}/`));
                        const showStudioBgBadge =
                          baseHref === '/studio' && backgroundGenJob.running;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={(e) => {
                              setSidebarOpen(false);
                              if (pathname === baseHref) {
                                e.preventDefault();
                                if (itemHash) {
                                  window.history.replaceState(null, '', item.href);
                                  setCurrentHash(itemHash);
                                  window.dispatchEvent(new HashChangeEvent('hashchange'));
                                  window.requestAnimationFrame(() => {
                                    const el = document.getElementById(hashPart);
                                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  });
                                } else {
                                  window.history.replaceState(null, '', baseHref);
                                  setCurrentHash('');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }
                              }
                            }}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-primary text-on-primary font-medium shadow-sm'
                                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {showStudioBgBadge ? (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : 'bg-primary-soft text-primary'
                                }`}
                                title={`در حال تولید: ${toPersianDigits(backgroundGenJob.completed)} از ${toPersianDigits(backgroundGenJob.total)}`}
                              >
                                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                                <span>
                                  {toPersianDigits(backgroundGenJob.completed)}/
                                  {toPersianDigits(backgroundGenJob.total)}
                                </span>
                              </span>
                            ) : item.stepLabel ? (
                              <span
                                className={`text-[10px] shrink-0 ${
                                  active ? 'text-white/85' : 'text-text-muted'
                                }`}
                              >
                                {item.stepLabel}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="flex flex-col gap-2 pt-4 mt-4 border-t border-border">
          <PWAInstallButton />
          <div className="flex items-center justify-between gap-2 text-[11px] text-text-secondary px-1">
            <span className="tabular-nums">
              مصرف ماهانه: {toPersianDigits(activeProject.quotaUsed)} از{' '}
              {toPersianDigits(activeProject.quotaTotal)}
            </span>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[12px] font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>بازنشانی داده‌های دمو</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 min-h-16 py-2 bg-surface/95 backdrop-blur-md border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden p-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-text-primary cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-bold text-[13.5px] sm:text-[17px] leading-snug text-text-primary">
                  <span className="sm:hidden">{mobileTitle || title}</span>
                  <span className="hidden sm:inline">{title}</span>
                </h1>
                {stepText && (
                  <span className="hidden sm:inline text-[12px] text-text-muted whitespace-nowrap shrink-0">
                    · {stepText}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="hidden md:block text-[12px] text-text-secondary truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {backgroundGenJob.running && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-primary-soft border border-primary/30 text-primary text-[11.5px] font-bold tabular-nums whitespace-nowrap hover:bg-primary-tint transition-colors"
                title={`در حال تولید: ${backgroundGenJob.currentTitle}`}
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span className="hidden xs:inline">در حال تولید:</span>
                <span>
                  {toPersianDigits(backgroundGenJob.completed)} از{' '}
                  {toPersianDigits(backgroundGenJob.total)}
                </span>
              </Link>
            )}

            {headerAction && <div className="hidden sm:flex items-center">{headerAction}</div>}

            <Link
              href="/cart"
              aria-label="سبد خرید"
              title="سبد خرید"
              className="relative w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle flex items-center justify-center text-text-secondary hover:text-primary shrink-0"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              {(state.cart.plan ? 1 : 0) + state.cart.services.length > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {toPersianDigits((state.cart.plan ? 1 : 0) + state.cart.services.length)}
                </span>
              )}
            </Link>

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() =>
                  setActivePopover((prev) => (prev === 'notif' ? null : 'notif'))
                }
                aria-label="اعلان‌ها"
                className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle flex items-center justify-center text-text-secondary cursor-pointer shrink-0"
              >
                <Bell className="w-[18px] h-[18px]" />
              </button>
              {activePopover === 'notif' && (
                <div className="fixed inset-x-3 top-16 z-50 md:absolute md:inset-x-auto md:left-0 md:top-full md:mt-2 md:w-80 bg-surface border border-border rounded-2xl p-3.5 card-elevated-lg flex flex-col gap-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="font-bold text-[13px] text-text-primary">آخرین فعالیت‌ها</span>
                    <button
                      type="button"
                      onClick={() => setActivePopover(null)}
                      className="text-[12px] text-primary hover:underline cursor-pointer"
                    >
                      بستن
                    </button>
                  </div>
                  {state.activities.slice(0, 4).map((act) => (
                    <div
                      key={act.id}
                      className="p-2.5 rounded-xl bg-canvas text-[12px] flex flex-col gap-1"
                    >
                      <span className="text-text-primary leading-relaxed">{act.text}</span>
                      <span className="text-text-muted flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{act.timeAgo}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User Menu Popover */}
            <div ref={userRef} className="relative">
              <button
                type="button"
                onClick={() =>
                  setActivePopover((prev) => (prev === 'user' ? null : 'user'))
                }
                aria-label="حساب کاربری"
                className="flex items-center gap-2 rounded-xl p-1 hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              >
                {state.authUser ? (
                  <SafeImage
                    src="/images/avatar-ali.jpg"
                    alt={state.authUser.fullName}
                    width={36}
                    height={36}
                    fallbackText={userInitials}
                    className="w-8 h-8 rounded-full object-cover border border-border"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-primary-soft text-on-primary-soft flex items-center justify-center text-[12px] font-bold">
                    <LogIn className="w-4 h-4" />
                  </span>
                )}
              </button>

              {activePopover === 'user' && (
                <div className="fixed inset-x-3 top-16 z-50 md:absolute md:inset-x-auto md:left-0 md:top-full md:mt-2 md:w-64 bg-surface border border-border rounded-2xl p-3 card-elevated-lg flex flex-col gap-2">
                  {state.authUser ? (
                    <>
                      <div className="pb-2 border-b border-border">
                        <p className="font-bold text-[13px] text-text-primary truncate">
                          {state.authUser.fullName}
                        </p>
                        <p className="text-[12px] text-text-secondary truncate" dir="ltr">
                          {state.authUser.email}
                        </p>
                      </div>
                      <Link
                        href="/setup"
                        onClick={() => setActivePopover(null)}
                        className="px-3 py-2 rounded-lg text-[13px] hover:bg-canvas text-text-primary"
                      >
                        تنظیمات پروژه و کتابچه برند
                      </Link>
                      <Link
                        href="/admin"
                        onClick={() => setActivePopover(null)}
                        className="px-3 py-2 rounded-lg text-[13px] hover:bg-canvas text-text-primary"
                      >
                        پنل مدیریت مرکزی
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setActivePopover(null);
                          router.push('/login');
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] text-error hover:bg-error-soft cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>خروج از حساب</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[12px] text-text-secondary">
                        در حال مشاهده با دسترسی مستقیم پروتوتایپ هستید.
                      </p>
                      <Link
                        href="/login"
                        onClick={() => setActivePopover(null)}
                        className="w-full text-center px-3 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-medium"
                      >
                        ورود به حساب
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setActivePopover(null)}
                        className="w-full text-center px-3 py-2 rounded-xl border border-border bg-canvas text-text-primary text-[13px] font-medium"
                      >
                        ثبت‌نام
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Scrollable Content (no h-screen / overflow-hidden) */}
        <motion.main
          key={pathname}
          initial={{ opacity: 0.92, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10 flex flex-col gap-5 min-w-0"
        >
          {headerAction && (
            <div className="sm:hidden flex flex-wrap items-center gap-2">{headerAction}</div>
          )}
          <PersistentSixStepStepper />
          {children}
        </motion.main>
      </div>

      {/* Mobile Bottom Navigation — strictly md:hidden, with Smart Assistant docked cleanly */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border md:hidden"
        aria-label="ناوبری پایین موبایل"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { href: '/dashboard', label: 'داشبورد', icon: LayoutDashboard },
            { href: '/studio', label: 'استودیو', icon: FileEdit },
            { href: '/publishing', label: 'انتشار', icon: Send },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-primary' : 'text-text-secondary'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => dispatchOpenAssistant({ tab: 'chat' })}
            aria-label="باز کردن دستیار هوشمند پروژه"
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#0F172A] cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-[#0F172A] text-white ring-1 ring-emerald-400/50 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </span>
            <span>دستیار</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-text-secondary cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            <span>منو</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
