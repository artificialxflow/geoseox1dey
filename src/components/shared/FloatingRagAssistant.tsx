'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bot,
  X,
  Send,
  Database,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock3,
  ArrowLeft,
  MessageSquareText,
  Search,
  RotateCcw,
  Play,
  History,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  ASSISTANT_OPEN_EVENT,
  QUICK_START_PROMPTS,
  answerRagQuery,
  getProjectMemorySources,
  type AssistantQuickAction,
  type OpenAssistantDetail,
} from '@/utils/ragEngine';
import { normalizePersianText, toPersianDigits } from '@/utils/format';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  sources?: string[];
  quickActions?: AssistantQuickAction[];
}

const APP_SHELL_PREFIXES = [
  '/dashboard',
  '/setup',
  '/keywords',
  '/clusters',
  '/studio',
  '/publishing',
  '/admin',
];

export function FloatingRagAssistant() {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const { state, executeAssistantScenario } = useApp();
  const activeProject = state.projects[state.activeProjectId];
  const memory = useMemo(() => getProjectMemorySources(state), [state]);

  const hasMobileBottomNav = APP_SHELL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const [open, setOpen] = useState(false);
  const [mobileMinimized, setMobileMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'memory'>('chat');
  const [input, setInput] = useState('');
  const [memorySearch, setMemorySearch] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const sendPrompt = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const reply = answerRagQuery(trimmed, state);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.answer,
        sources: reply.sources,
        quickActions: reply.quickActions,
      },
    ]);
    setInput('');
    setActiveTab('chat');
  };

  const handleQuickAction = (act: AssistantQuickAction) => {
    if (act.kind === 'scenario_quick_win') {
      const res = executeAssistantScenario('quick_win_refresh', act.customTopic);
      setOpen(false);
      router.push(res.href);
      return;
    }
    if (act.kind === 'scenario_topic_authority') {
      const res = executeAssistantScenario('topic_authority_3level', act.customTopic);
      setOpen(false);
      router.push(res.href);
      return;
    }
    if (act.kind === 'scenario_multichannel') {
      const res = executeAssistantScenario('multichannel_feedback_publish', act.customTopic);
      setOpen(false);
      router.push(res.href);
      return;
    }
    setOpen(false);
    router.push(act.href);
  };

  // Listen for global open requests (e.g., from Dashboard smart memory section)
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<OpenAssistantDetail>).detail ?? {};
      setOpen(true);
      if (detail.tab) {
        setActiveTab(detail.tab);
      }
      if (detail.prompt) {
        const reply = answerRagQuery(detail.prompt, state);
        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: 'user', text: detail.prompt! },
          {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            text: reply.answer,
            sources: reply.sources,
            quickActions: reply.quickActions,
          },
        ]);
        setActiveTab('chat');
      }
    };
    window.addEventListener(ASSISTANT_OPEN_EVENT, handler);
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, handler);
  }, [state]);

  // Escape key + outside-click dismissal + Focus Trap & Focus Restoration
  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;

    const raf = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusables[0]?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      const prev = prevFocusRef.current;
      if (prev && typeof prev.focus === 'function') {
        window.requestAnimationFrame(() => prev.focus());
      }
    };
  }, [open]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (!open || activeTab !== 'chat') return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, open, activeTab]);

  const filteredMemorySources = useMemo(() => {
    const q = normalizePersianText(memorySearch);
    if (!q) return memory.sources;
    return memory.sources.filter(
      (s) =>
        normalizePersianText(s.title).includes(q) ||
        normalizePersianText(s.summary).includes(q) ||
        normalizePersianText(s.metricLabel).includes(q)
    );
  }, [memory.sources, memorySearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div
      ref={containerRef}
      className={`fixed z-40 flex flex-col items-start ${
        hasMobileBottomNav
          ? 'bottom-[76px] md:bottom-6 left-3 md:left-4'
          : 'bottom-3 md:bottom-6 left-3 md:left-4'
      }`}
    >
      {/* Mobile Bottom-Sheet Backdrop */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-[#0F172A]/35 backdrop-blur-[1px] md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Smart Project Assistant Panel (Bottom Sheet on Mobile, Floating Panel on Desktop) */}
      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="دستیار هوشمند پروژه جئوسئوایکس"
          className={`fixed inset-x-3 z-40 max-h-[68dvh] md:static md:inset-auto md:z-auto md:mb-3 md:w-[420px] md:max-h-[78dvh] rounded-2xl bg-surface border border-border card-elevated-lg flex flex-col overflow-hidden ${
            hasMobileBottomNav ? 'bottom-[76px]' : 'bottom-16'
          }`}
        >
          {/* Header */}
          <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-emerald-400/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white/10 ring-1 ring-emerald-400/35 flex items-center justify-center shrink-0">
                <Bot className="w-4.5 h-4.5 text-white" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[13.5px] truncate">دستیار هوشمند پروژه</p>
                <p className="text-[11px] text-emerald-200 truncate tabular-nums">
                  متصل به «{activeProject.name}» · آمادگی {toPersianDigits(memory.overallReadiness)}٪
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && activeTab === 'chat' && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="شروع گفت‌وگوی جدید"
                  aria-label="شروع گفت‌وگوی جدید"
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن پنجره دستیار"
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Compact Connected Memory Sources Strip */}
          <div className="px-3.5 py-2 bg-primary-soft/65 border-b border-border flex flex-col gap-0.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-primary">
                منابع متصل به حافظهٔ دستیار
              </span>
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'memory' ? 'chat' : 'memory')}
                className="text-[10.5px] font-bold text-text-secondary hover:text-primary cursor-pointer whitespace-nowrap"
              >
                {activeTab === 'memory' ? 'بازگشت به گفت‌وگو' : 'مشاهده جزئیات ←'}
              </button>
            </div>
            <p className="text-[11px] text-text-secondary truncate tabular-nums">
              {memory.connectedStripItems.join(' · ')}
            </p>
          </div>

          {/* 2 Tabs: Chat vs Project Memory */}
          <div className="grid grid-cols-2 gap-1 p-1.5 bg-canvas border-b border-border shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-surface text-primary border border-border shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>مشاور و سناریوها</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('memory')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer ${
                activeTab === 'memory'
                  ? 'bg-surface text-primary border border-border shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>حافظهٔ هوشمند پروژه</span>
            </button>
          </div>

          {/* TAB 1: Chat */}
          {activeTab === 'chat' && (
            <>
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas/60 min-h-[250px]"
              >
                {messages.length === 0 ? (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-2xl bg-surface border border-border p-3.5 text-[12.5px] leading-relaxed text-text-primary">
                      سلام! من مشاور هوشمند پروژهٔ <strong>«{activeProject.name}»</strong> هستم.
                      داده‌های کتابچه برند، سرچ کنسول، درخت موضوعی، لاگ بهینه‌سازی و بازخوردها را
                      به‌صورت زنده بررسی می‌کنم و می‌توانم سناریوهای عملی تولید محتوا را برایتان اجرا
                      کنم.
                    </div>

                    {/* Quick Start Buttons (max 3 on mobile <768px, all 4 on desktop) */}
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[11px] font-bold text-text-secondary px-1">
                        شروع سریع با یک کلیک:
                      </p>
                      {QUICK_START_PROMPTS.map((prompt, idx) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendPrompt(prompt)}
                          className={`w-full text-right px-3.5 py-2.5 rounded-xl bg-surface border border-border hover:border-primary hover:bg-primary-soft/50 text-[12px] font-bold text-text-primary items-center justify-between gap-2 transition-colors cursor-pointer ${
                            idx >= 3 ? 'hidden md:flex' : 'flex'
                          }`}
                        >
                          <span className="leading-snug">{prompt}</span>
                          <ArrowLeft className="w-3.5 h-3.5 text-primary shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1.5 ${
                        msg.role === 'user' ? 'items-start' : 'items-end'
                      }`}
                    >
                      <div
                        className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line break-words ${
                          msg.role === 'user'
                            ? 'bg-primary text-on-primary rounded-tr-sm'
                            : 'bg-surface border border-border text-text-primary rounded-tl-sm'
                        }`}
                      >
                        {msg.text}

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-border/70 text-[10.5px] text-text-secondary">
                            منابع تحلیل: {msg.sources.join(' · ')}
                          </div>
                        )}

                        {msg.quickActions && msg.quickActions.length > 0 && (
                          <div className="mt-2.5 flex flex-col gap-1.5">
                            {msg.quickActions.map((act, idx) => {
                              const isScenario = act.kind && act.kind !== 'navigate';
                              const isPrimary = act.accent !== 'secondary';
                              return (
                                <button
                                  key={act.href + act.label}
                                  type="button"
                                  onClick={() => handleQuickAction(act)}
                                  className={`w-full items-center justify-between gap-2 px-3 py-2 rounded-xl text-[11.5px] font-bold transition-colors cursor-pointer text-right ${
                                    idx >= 3 ? 'hidden md:inline-flex' : 'inline-flex'
                                  } ${
                                    isPrimary
                                      ? 'bg-primary text-on-primary hover:bg-primary-hover'
                                      : 'bg-primary-soft text-primary border border-primary/25 hover:bg-primary-tint'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0">
                                    {isScenario && <Play className="w-3 h-3 shrink-0" />}
                                    <span className="leading-snug">{act.label}</span>
                                  </span>
                                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Compact Quick Switch Bar when already chatting (max 3 on mobile) */}
              {messages.length > 0 && (
                <div className="px-3 py-2 bg-surface border-t border-border flex items-center gap-1.5 overflow-x-auto shrink-0">
                  {QUICK_START_PROMPTS.map((chip, idx) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendPrompt(chip)}
                      className={`px-2.5 py-1 rounded-lg bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[10.5px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        idx >= 3 ? 'hidden md:inline-flex' : 'inline-flex'
                      }`}
                    >
                      {chip.length > 34 ? `${chip.slice(0, 34)}…` : chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Form */}
              <form
                onSubmit={handleSubmit}
                className="p-2.5 bg-surface border-t border-border flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="سؤال درباره پروژه، سرچ کنسول، GA4 یا سناریو..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="ارسال پیام"
                  className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          {/* TAB 2: Live Project Memory Sources & Optimization Log */}
          {activeTab === 'memory' && (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas/60">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-text-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={memorySearch}
                  onChange={(e) => setMemorySearch(e.target.value)}
                  placeholder="جست‌وجو در حافظهٔ پروژه (اعداد فارسی/لاتین)..."
                  className="w-full pr-8.5 pl-3 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                {filteredMemorySources.map((src) => (
                  <Link
                    key={src.id}
                    href={src.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl bg-surface border border-border hover:border-primary p-3 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[12.5px] text-text-primary">
                        {src.status === 'complete' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                        ) : src.status === 'attention' ? (
                          <AlertCircle className="w-3.5 h-3.5 text-warning shrink-0" />
                        ) : (
                          <Clock3 className="w-3.5 h-3.5 text-geo-teal shrink-0" />
                        )}
                        {src.title}
                      </span>
                      <span className="text-[11px] font-bold text-primary tabular-nums shrink-0">
                        {toPersianDigits(src.readinessPct)}٪
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-1 line-clamp-2">
                      {src.summary}
                    </p>
                    <div className="mt-2 w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(8, src.readinessPct)}%` }}
                      />
                    </div>
                  </Link>
                ))}
              </div>

              {/* Recent Optimization Log inside Memory */}
              <div className="rounded-xl bg-surface border border-border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-text-primary">
                    <History className="w-3.5 h-3.5 text-primary" />
                    <span>آخرین ثبت‌های لاگ بهینه‌سازی</span>
                  </span>
                  <span className="text-[10.5px] text-text-secondary tabular-nums">
                    {toPersianDigits(state.optimizationLogs.length)} رکورد
                  </span>
                </div>
                {state.optimizationLogs.length === 0 ? (
                  <p className="text-[11px] text-text-secondary">
                    هنوز اصلاح خودکاری در استودیو ثبت نشده است.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {state.optimizationLogs.slice(0, 3).map((log) => (
                      <div
                        key={log.id}
                        className="text-[11px] pb-1.5 border-b border-border/70 last:border-b-0 last:pb-0"
                      >
                        <p className="font-bold text-text-primary truncate">{log.title}</p>
                        <p className="text-text-secondary tabular-nums mt-0.5">
                          امتیاز {toPersianDigits(log.scoreBefore)} ←{' '}
                          <strong className="text-primary">{toPersianDigits(log.scoreAfter)}</strong> ·{' '}
                          {log.timestampText}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => sendPrompt(QUICK_START_PROMPTS[3])}
                className="w-full py-2.5 px-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>پیشنهاد سناریوی محتوا از روی حافظهٔ پروژه</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Deep Slate Navy Trigger Button */}
      {/* On AppShell mobile routes (< 768px), the trigger is docked cleanly inside the mobile bottom navigation bar to eliminate any overlap */}
      {!hasMobileBottomNav && !open && mobileMinimized ? (
        <button
          type="button"
          onClick={() => setMobileMinimized(false)}
          aria-label="نمایش دکمه دستیار هوشمند"
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0F172A]/90 text-white ring-1 ring-emerald-400/40 shadow-md cursor-pointer"
        >
          <Bot className="w-4 h-4" />
        </button>
      ) : (
        <div
          className={`items-center gap-1.5 ${
            hasMobileBottomNav ? 'hidden md:inline-flex' : 'inline-flex'
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'بستن دستیار هوشمند' : 'باز کردن دستیار هوشمند پروژه'}
            aria-expanded={open}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-[12.5px] sm:text-[13px] shadow-lg transition-all cursor-pointer ${
              open ? 'ring-4 ring-emerald-200/70' : 'ring-1 ring-emerald-400/40'
            }`}
          >
            {open ? <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" /> : <Bot className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
            <span className="hidden sm:inline">{open ? 'بستن دستیار' : 'دستیار هوشمند'}</span>
          </button>
          {!hasMobileBottomNav && !open && (
            <button
              type="button"
              onClick={() => setMobileMinimized(true)}
              aria-label="جمع‌کردن دکمه دستیار در موبایل"
              title="جمع‌کردن"
              className="md:hidden w-7 h-7 rounded-full bg-surface border border-border text-text-secondary flex items-center justify-center shadow-sm cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
