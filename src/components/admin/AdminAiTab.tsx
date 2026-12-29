'use client';

import { useState } from 'react';
import {
  Bot,
  Search,
  Plus,
  Trash2,
  Save,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { AiProviderConfig, WebSearchEngineId } from '@/types';

export function AdminAiTab() {
  const { state, updateAiSettings, notify } = useApp();
  const [providers, setProviders] = useState<AiProviderConfig[]>(state.aiSettings.providers);
  const [defaultTextProviderId, setDefaultTextProviderId] = useState(
    state.aiSettings.defaultTextProviderId || 'gapgpt'
  );
  const [defaultImageProviderId, setDefaultImageProviderId] = useState(
    state.aiSettings.defaultImageProviderId || 'gapgpt'
  );
  const [defaultSearchEngine, setDefaultSearchEngine] = useState<WebSearchEngineId>(
    state.aiSettings.defaultSearchEngine || 'perplexity'
  );
  const [perplexityModel, setPerplexityModel] = useState(
    state.aiSettings.perplexityModel || 'perplexity/sonar-pro'
  );
  const [imageModel, setImageModel] = useState(
    state.aiSettings.imageModel || 'gpt-image-1'
  );
  const [googleSearchNote, setGoogleSearchNote] = useState(state.aiSettings.googleSearchNote);

  const [showGapKey, setShowGapKey] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newBaseUrl, setNewBaseUrl] = useState('');
  const [newKey, setNewKey] = useState('');

  const gapProvider = providers.find((p) => p.id === 'gapgpt') ?? {
    id: 'gapgpt',
    name: 'GapGPT',
    label: 'گپ‌جی‌پی‌تی (GapGPT)',
    apiKey: '',
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.gapgpt.app/v1',
  };

  const optionalProviders = providers.filter((p) => p.id !== 'gapgpt');

  const updateProviderField = (
    id: string,
    field: keyof AiProviderConfig,
    value: string
  ) => {
    setProviders((prev) => {
      const exists = prev.some((p) => p.id === id);
      if (!exists && id === 'gapgpt') {
        return [{ ...gapProvider, [field]: value }, ...prev];
      }
      return prev.map((p) => (p.id === id ? { ...p, [field]: value } : p));
    });
  };

  const handleAddCustomProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const id = `custom-${Date.now().toString().slice(-5)}`;
    const next: AiProviderConfig = {
      id,
      name: newName.trim(),
      label: newName.trim(),
      apiKey: newKey.trim(),
      model: newModel.trim() || 'custom-model-v1',
      baseUrl: newBaseUrl.trim() || undefined,
      isCustom: true,
    };
    setProviders((prev) => [...prev, next]);
    setNewName('');
    setNewModel('');
    setNewBaseUrl('');
    setNewKey('');
    setShowCustomForm(false);
    notify(`ارائه‌دهنده «${next.label}» اضافه شد؛ برای ثبت نهایی دکمه ذخیره را بزنید.`, 'info');
  };

  const handleRemoveProvider = (id: string) => {
    setProviders((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (defaultTextProviderId === id) {
        setDefaultTextProviderId('gapgpt');
      }
      if (defaultImageProviderId === id) {
        setDefaultImageProviderId('gapgpt');
      }
      return next;
    });
  };

  const handleSaveAll = () => {
    updateAiSettings({
      providers,
      defaultTextProviderId,
      defaultImageProviderId,
      defaultSearchEngine,
      // Unified GapGPT key serves Perplexity research too; no separate Perplexity API key needed
      perplexityApiKey: '',
      perplexityModel: perplexityModel.trim() || 'perplexity/sonar-pro',
      imageModel: imageModel.trim() || 'gpt-image-1',
      googleSearchNote,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Primary Unified Card: GapGPT for Text + Image + Perplexity Web Research */}
      <div className="rounded-2xl bg-surface border-2 border-primary/35 p-4 sm:p-6 card-elevated flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-[15.5px] text-text-primary">
                  پیکربندی واحد هوش مصنوعی — گپ‌جی‌پی‌تی (GapGPT)
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-primary-tint text-on-primary-soft text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  پیش‌فرض یکپارچه
                </span>
              </div>
              <p className="text-[12.5px] text-text-secondary mt-1 leading-relaxed">
                تنها با یک کلید API واحد از <strong>GapGPT</strong>، هر سه بخش{' '}
                <strong className="text-text-primary">تولید متن</strong>،{' '}
                <strong className="text-text-primary">ساخت تصویر</strong> و{' '}
                <strong className="text-text-primary">تحقیق وب با مدل Perplexity</strong> اجرا
                می‌شوند؛ نیازی به کلید جداگانه برای Perplexity نیست.
              </p>
            </div>
          </div>
        </div>

        {/* Single Masked GapGPT API Key + Exact Clear Explanation (Base URL moved to Advanced) */}
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-bold text-text-primary flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              کلید API واحد GapGPT
            </span>
            <div className="relative max-w-xl">
              <input
                type={showGapKey ? 'text' : 'password'}
                dir="ltr"
                value={gapProvider.apiKey}
                onChange={(e) => updateProviderField('gapgpt', 'apiKey', e.target.value)}
                placeholder="sk-gapgpt-..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowGapKey((prev) => !prev)}
                aria-label={showGapKey ? 'مخفی کردن کلید API' : 'نمایش کلید API'}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {showGapKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>
          <p className="text-[12px] text-text-secondary leading-relaxed">
            این کلید فقط برای اتصال GapGPT استفاده می‌شود؛ درخواست‌های Perplexity و تولید محتوا نیز
            از همین درگاه ارسال می‌شوند، مگر اینکه در گزینه‌های پیشرفته ارائه‌دهندهٔ جایگزین انتخاب
            کنید.
          </p>
          <p className="text-[11px] text-text-muted leading-relaxed">
            پیش‌نمایش محلی: کلیدهای رابط برنامه‌نویسی (API) به‌صورت ماسک‌شده فقط در مرورگر شما ذخیره
            می‌شوند و در نسخهٔ نهایی به سرور امن منتقل خواهند شد.
          </p>
        </div>

        {/* Scannable Capability-to-Model Table */}
        <div className="rounded-xl border border-border overflow-hidden bg-canvas">
          <div className="px-3.5 py-2.5 bg-surface-subtle/70 border-b border-border flex items-center justify-between gap-2 text-[12px]">
            <span className="font-bold text-text-primary">جدول نگاشت قابلیت‌ها به مدل‌های GapGPT</span>
            <span className="text-[11px] text-text-secondary">قابل ویرایش مستقیم</span>
          </div>
          <div className="divide-y divide-border">
            <div className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-4 flex items-center gap-2 text-[12.5px] font-bold text-text-primary">
                <Bot className="w-4 h-4 text-primary shrink-0" />
                <span>تولید متن</span>
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  dir="ltr"
                  value={gapProvider.model}
                  onChange={(e) => updateProviderField('gapgpt', 'model', e.target.value)}
                  placeholder="gpt-4o-mini"
                  aria-label="مدل تولید متن"
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 text-[11px] text-text-secondary sm:text-left">
                از طریق GapGPT
              </div>
            </div>

            <div className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-4 flex items-center gap-2 text-[12.5px] font-bold text-text-primary">
                <ImageIcon className="w-4 h-4 text-primary shrink-0" />
                <span>تولید تصویر</span>
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  dir="ltr"
                  value={imageModel}
                  onChange={(e) => setImageModel(e.target.value)}
                  placeholder="gpt-image-1"
                  aria-label="مدل تولید تصویر"
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 text-[11px] text-text-secondary sm:text-left">
                مدل تصویر GapGPT
              </div>
            </div>

            <div className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-4 flex items-center gap-2 text-[12.5px] font-bold text-text-primary">
                <Search className="w-4 h-4 text-geo-teal shrink-0" />
                <span>تحقیق موضوعی</span>
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  dir="ltr"
                  value={perplexityModel}
                  onChange={(e) => setPerplexityModel(e.target.value)}
                  placeholder="perplexity/sonar-pro"
                  aria-label="مدل تحقیق موضوعی"
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 text-[11px] text-geo-teal font-bold sm:text-left">
                از طریق GapGPT
              </div>
            </div>
          </div>
        </div>

        {/* Web Research Source Selector */}
        <div className="pt-3 border-t border-border flex flex-col gap-2.5">
          <span className="text-[12px] font-bold text-text-primary">منبع پیش‌فرض تحقیق موضوعی</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDefaultSearchEngine('perplexity')}
              className={`p-3.5 rounded-xl border text-right cursor-pointer transition-colors ${
                defaultSearchEngine === 'perplexity'
                  ? 'bg-primary-soft border-primary'
                  : 'bg-canvas border-border hover:border-border-strong'
              }`}
            >
              <p className="font-bold text-[13px] text-text-primary">
                Perplexity روی GapGPT (پیش‌فرض پیشنهادی)
              </p>
              <p className="text-[11.5px] text-text-secondary mt-0.5">
                تحلیل زنده وب و کشف سؤالات کاربران با همان کلید واحد GapGPT
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDefaultSearchEngine('google_search')}
              className={`p-3.5 rounded-xl border text-right cursor-pointer transition-colors ${
                defaultSearchEngine === 'google_search'
                  ? 'bg-primary-soft border-primary'
                  : 'bg-canvas border-border hover:border-border-strong'
              }`}
            >
              <p className="font-bold text-[13px] text-text-primary">
                داده‌های سرچ کنسول گوگل (جایگزین)
              </p>
              <p className="text-[11.5px] text-text-secondary mt-0.5">
                تکیه بر فایل CSV سرچ کنسول و کلیدواژه‌های دستی پروژه
              </p>
            </button>
          </div>

          {defaultSearchEngine === 'google_search' && (
            <label className="flex flex-col gap-1 mt-1">
              <span className="text-[11.5px] font-bold text-text-secondary">
                یادداشت منبع جست‌وجوی گوگل
              </span>
              <input
                type="text"
                value={googleSearchNote}
                onChange={(e) => setGoogleSearchNote(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>
          )}
        </div>
      </div>

      {/* Collapsible Advanced / Optional Providers Section */}
      <div className="rounded-2xl bg-canvas border border-border overflow-hidden">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-surface-subtle/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-text-secondary shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-[13.5px] text-text-primary">
                گزینه‌های پیشرفته و ارائه‌دهندگان اختیاری (AvalAI، OpenAI یا سرویس دلخواه)
              </p>
              <p className="text-[11.5px] text-text-secondary">
                تنها در صورت نیاز به استفاده از ارائه‌دهنده جایگزین این بخش را باز کنید.
              </p>
            </div>
          </div>
          {advancedOpen ? (
            <ChevronUp className="w-4 h-4 text-text-secondary shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-text-secondary shrink-0" />
          )}
        </button>

        {advancedOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-border flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold text-text-primary">
                آدرس درگاه پیش‌فرض GapGPT (Base URL)
              </span>
              <input
                type="url"
                dir="ltr"
                value={gapProvider.baseUrl || 'https://api.gapgpt.app/v1'}
                onChange={(e) => updateProviderField('gapgpt', 'baseUrl', e.target.value)}
                placeholder="https://api.gapgpt.app/v1"
                className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  ارائه‌دهنده پیش‌فرض تولید متن
                </span>
                <select
                  value={defaultTextProviderId}
                  onChange={(e) => setDefaultTextProviderId(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.model})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">
                  ارائه‌دهنده پیش‌فرض ساخت تصویر
                </span>
                <select
                  value={defaultImageProviderId}
                  onChange={(e) => setDefaultImageProviderId(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.model})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-text-secondary">
                ارائه‌دهندگان جایگزین (اختیاری)
              </span>
              <button
                type="button"
                onClick={() => setShowCustomForm((prev) => !prev)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface hover:border-primary text-[12px] font-bold text-primary cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن ارائه‌دهنده دلخواه</span>
              </button>
            </div>

            {showCustomForm && (
              <form
                onSubmit={handleAddCustomProvider}
                className="rounded-xl border border-dashed border-primary/50 bg-surface p-3.5 flex flex-col gap-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="نام ارائه‌دهنده"
                    className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    placeholder="نام مدل (مثلاً gpt-4.1)"
                    className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newBaseUrl}
                    onChange={(e) => setNewBaseUrl(e.target.value)}
                    placeholder="https://api.example.ir/v1"
                    className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="API Key"
                    className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="px-3 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-secondary cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-bold cursor-pointer"
                  >
                    افزودن به فهرست
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {optionalProviders.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl bg-surface border border-border p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <KeyRound className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                      <h4 className="font-bold text-[13px] text-text-primary leading-snug">
                        {p.label}
                      </h4>
                    </div>
                    {p.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveProvider(p.id)}
                        className="p-1 rounded-lg border border-border text-error hover:bg-error-soft cursor-pointer"
                        aria-label={`حذف ${p.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-text-secondary">کلید API (اختیاری)</span>
                    <input
                      type="password"
                      dir="ltr"
                      value={p.apiKey}
                      onChange={(e) => updateProviderField(p.id, 'apiKey', e.target.value)}
                      placeholder="sk-..."
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-text-secondary">مدل</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={p.model}
                        onChange={(e) => updateProviderField(p.id, 'model', e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-text-secondary">Base URL</span>
                      <input
                        type="url"
                        dir="ltr"
                        value={p.baseUrl || ''}
                        onChange={(e) => updateProviderField(p.id, 'baseUrl', e.target.value)}
                        placeholder="https://api..."
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Single Unified Save CTA */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSaveAll}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره تنظیمات هوش مصنوعی (GapGPT)</span>
        </button>
      </div>
    </div>
  );
}
