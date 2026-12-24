'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  ASSISTANT_OPEN_EVENT,
  answerRagQuery,
  getProjectMemorySources,
  type OpenAssistantDetail,
} from '@/utils/ragEngine';
import { toPersianDigits } from '@/utils/format';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  sources?: string[];
  quickActions?: Array<{ label: string; href: string }>;
}

const SUGGESTION_CHIPS = [
  'گزارش وضعیت پروژه',
  'پیشنهاد قدم بعدی',
  'پیلارها و کلاسترهای ناتمام',
  'آپلود CSV سرچ کنسول',
  'نحوه اتصال وردپرس',
  'تفاوت پیلار و کلاستر چیست؟',
];

export function FloatingRagAssistant() {
  const { state } = useApp();
  const activeProject = state.projects[state.activeProjectId];
  const memory = useMemo(() => getProjectMemorySources(state), [state]);

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'memory'>('chat');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: `سلام! من دستیار هوشمند و راهنمای «جئوسئوایکس» هستم و به حافظه زنده پروژه «${activeProject.name}» متصلم. هر سؤالی درباره کار با سیستم (آپلود سرچ کنسول، اتصال وردپرس، GapGPT) یا گزارش لحظه‌ای پروژه دارید بپرسید.`,
      sources: ['حافظه هوشمند پروژه (RAG)', 'راهنمای کامل جئوسئوایکس'],
    },
  ]);

  const containerRef = useRef<HTMLDivElement | null>(null);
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

  // Listen for global open requests (e.g., from Dashboard RAG section)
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

  // Escape key + outside-click dismissal (works across mouse & touch)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 md:bottom-6 left-4 z-40 flex flex-col items-start"
    >
      {/* Chat & RAG Memory Panel (Bottom Sheet on mobile, crisp popover on desktop) */}
      {open && (
        <div
          role="dialog"
          aria-label="دستیار هوشمند و حافظه پروژه جئوسئوایکس"
          className="fixed inset-x-3 bottom-36 max-h-[70vh] sm:static sm:inset-auto sm:mb-3 sm:w-[400px] sm:max-h-[75dvh] rounded-2xl bg-surface border border-border card-elevated-lg flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-emerald-400/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white/10 ring-1 ring-emerald-400/35 flex items-center justify-center shrink-0">
                <Bot className="w-4.5 h-4.5 text-white" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[13.5px] truncate">دستیار هوشمند جئوسئوایکس</p>
                <p className="text-[11px] text-emerald-200 truncate">
                  حافظه زنده: {activeProject.name} ({toPersianDigits(memory.overallReadiness)}٪)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن پنجره دستیار"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2 Tabs: Chat vs Project RAG Memory */}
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
              <span>دستیار و راهنما</span>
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
              <span>حافظه پروژه (RAG)</span>
            </button>
          </div>

          {/* TAB 1: Chat */}
          {activeTab === 'chat' && (
            <>
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas/60 min-h-[260px]"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-1.5 ${
                      msg.role === 'user' ? 'items-start' : 'items-end'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-primary text-on-primary rounded-tr-sm'
                          : 'bg-surface border border-border text-text-primary rounded-tl-sm'
                      }`}
                    >
                      {msg.text}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-border/70 flex flex-wrap gap-1">
                          {msg.sources.map((src) => (
                            <span
                              key={src}
                              className="px-2 py-0.5 rounded-md bg-primary-soft text-on-primary-soft text-[10px] font-bold"
                            >
                              منبع: {src}
                            </span>
                          ))}
                        </div>
                      )}

                      {msg.quickActions && msg.quickActions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.quickActions.map((act) => (
                            <Link
                              key={act.href + act.label}
                              href={act.href}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:bg-primary-hover transition-colors"
                            >
                              <span>{act.label}</span>
                              <ArrowLeft className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Suggestion Chips */}
              <div className="px-3 py-2 bg-surface border-t border-border flex items-center gap-1.5 overflow-x-auto shrink-0">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendPrompt(chip)}
                    className="px-2.5 py-1 rounded-lg bg-primary-soft hover:bg-primary-tint text-on-primary-soft text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input Form */}
              <form
                onSubmit={handleSubmit}
                className="p-2.5 bg-surface border-t border-border flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="سؤال درباره سیستم یا وضعیت پروژه..."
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

          {/* TAB 2: Live Project RAG Memory Sources */}
          {activeTab === 'memory' && (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas/60">
              <div className="rounded-xl bg-primary-soft/75 border border-primary/25 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-bold text-text-primary">
                    حافظه هوشمند پروژه (RAG)
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    دستیار هوشمند پاسخ‌ها را مستقیماً از این ۵ منبع زنده تولید می‌کند.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-primary text-on-primary text-[12px] font-bold tabular-nums shrink-0">
                  {toPersianDigits(memory.overallReadiness)}٪
                </span>
              </div>

              <div className="space-y-2">
                {memory.sources.map((src) => (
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
                    <p className="text-[11px] text-text-secondary mt-1 line-clamp-1">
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

              <button
                type="button"
                onClick={() => sendPrompt('گزارش وضعیت پروژه و پیشنهاد قدم بعدی')}
                className="w-full py-2.5 px-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>دریافت گزارش تحلیلی از حافظه پروژه</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Deep Slate Navy Trigger Button (Harmonious on Emerald theme) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'بستن دستیار هوشمند' : 'باز کردن دستیار هوشمند و راهنما'}
        aria-expanded={open}
        className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-[13px] shadow-lg transition-all cursor-pointer ${
          open ? 'ring-4 ring-emerald-200/70' : 'ring-1 ring-emerald-400/40'
        }`}
      >
        {open ? <X className="w-4.5 h-4.5" /> : <Bot className="w-4.5 h-4.5" />}
        <span className="hidden sm:inline">{open ? 'بستن دستیار' : 'دستیار هوشمند'}</span>
      </button>
    </div>
  );
}
