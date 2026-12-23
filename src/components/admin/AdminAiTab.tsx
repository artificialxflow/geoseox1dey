'use client';

import { useState } from 'react';
import { Bot, Search, Plus, Trash2, Save, KeyRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { AiProviderConfig, WebSearchEngineId } from '@/types';

export function AdminAiTab() {
  const { state, updateAiSettings, notify } = useApp();
  const [providers, setProviders] = useState<AiProviderConfig[]>(state.aiSettings.providers);
  const [defaultTextProviderId, setDefaultTextProviderId] = useState(
    state.aiSettings.defaultTextProviderId
  );
  const [defaultImageProviderId, setDefaultImageProviderId] = useState(
    state.aiSettings.defaultImageProviderId
  );
  const [defaultSearchEngine, setDefaultSearchEngine] = useState<WebSearchEngineId>(
    state.aiSettings.defaultSearchEngine
  );
  const [perplexityApiKey, setPerplexityApiKey] = useState(state.aiSettings.perplexityApiKey);
  const [perplexityModel, setPerplexityModel] = useState(state.aiSettings.perplexityModel);
  const [googleSearchNote, setGoogleSearchNote] = useState(state.aiSettings.googleSearchNote);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newBaseUrl, setNewBaseUrl] = useState('');
  const [newKey, setNewKey] = useState('');

  const updateProviderField = (
    id: string,
    field: keyof AiProviderConfig,
    value: string
  ) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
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
      if (defaultTextProviderId === id && next[0]) {
        setDefaultTextProviderId(next[0].id);
      }
      if (defaultImageProviderId === id && next[0]) {
        setDefaultImageProviderId(next[0].id);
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
      perplexityApiKey,
      perplexityModel,
      googleSearchNote,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Unified Block 1: Web Research Engine */}
      <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-4">
        <div>
          <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
            <Search className="w-4 h-4 text-geo-teal" />
            <span>موتور تحقیق وب</span>
          </h3>
          <p className="text-[12px] text-text-secondary mt-0.5">
            پیش از ساخت درخت موضوعی و پرامپت‌ها، نتایج زنده وب و سؤالات واقعی کاربران با این موتور
            بررسی می‌شوند.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDefaultSearchEngine('perplexity')}
            className={`p-3.5 rounded-xl border text-right cursor-pointer transition-colors ${
              defaultSearchEngine === 'perplexity'
                ? 'bg-geo-teal-soft border-geo-teal'
                : 'bg-surface border-border hover:border-border-strong'
            }`}
          >
            <p className="font-bold text-[13px] text-text-primary">Perplexity (پیش‌فرض پیشنهادی)</p>
            <p className="text-[11px] text-text-secondary mt-0.5">
              تحلیل زنده وب و کشف سؤالات واقعی کاربران برای سئو و GEO
            </p>
          </button>

          <button
            type="button"
            onClick={() => setDefaultSearchEngine('google_search')}
            className={`p-3.5 rounded-xl border text-right cursor-pointer transition-colors ${
              defaultSearchEngine === 'google_search'
                ? 'bg-primary-soft border-primary'
                : 'bg-surface border-border hover:border-border-strong'
            }`}
          >
            <p className="font-bold text-[13px] text-text-primary">جست‌وجوی گوگل (جایگزین)</p>
            <p className="text-[11px] text-text-secondary mt-0.5">
              بررسی نتایج کلاسیک گوگل و پیشنهادهای مرتبط
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">کلید API پرپلکسیتی</span>
            <input
              type="password"
              dir="ltr"
              value={perplexityApiKey}
              onChange={(e) => setPerplexityApiKey(e.target.value)}
              placeholder="pplx-..."
              className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-geo-teal focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">مدل Perplexity</span>
            <input
              type="text"
              dir="ltr"
              value={perplexityModel}
              onChange={(e) => setPerplexityModel(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-geo-teal focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">یادداشت جست‌وجوی گوگل</span>
            <input
              type="text"
              value={googleSearchNote}
              onChange={(e) => setGoogleSearchNote(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12px] text-text-primary focus:border-primary focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Unified Block 2: Text & Image AI Providers */}
      <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-[15px] text-text-primary flex items-center gap-2">
              <Bot className="w-4 h-4 text-primary" />
              <span>ارائه‌دهنده‌های تولید متن و تصویر</span>
            </h3>
            <p className="text-[12px] text-text-secondary mt-0.5">
              ارائه‌دهنده پیش‌فرض متن و تصویر (GapGPT، AvalAI، OpenAI یا سرویس دلخواه) را مشخص کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomForm((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface hover:border-primary text-[12px] font-bold text-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن ارائه‌دهنده دلخواه</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold text-text-primary">ارائه‌دهنده پیش‌فرض متن</span>
            <select
              value={defaultTextProviderId}
              onChange={(e) => setDefaultTextProviderId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[13px] text-text-primary focus:border-primary focus:outline-none"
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
              ارائه‌دهنده پیش‌فرض تصویر
            </span>
            <select
              value={defaultImageProviderId}
              onChange={(e) => setDefaultImageProviderId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-surface text-[13px] text-text-primary focus:border-primary focus:outline-none"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.model})
                </option>
              ))}
            </select>
          </label>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {providers.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-surface border border-border p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <KeyRound className="w-3.5 h-3.5 text-primary shrink-0" />
                  <h4 className="font-bold text-[13px] text-text-primary truncate">{p.label}</h4>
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
                <span className="text-[11px] text-text-secondary">کلید API</span>
                <input
                  type="password"
                  dir="ltr"
                  value={p.apiKey}
                  onChange={(e) => updateProviderField(p.id, 'apiKey', e.target.value)}
                  placeholder="sk-..."
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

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
          ))}
        </div>
      </div>

      {/* Single Unified Save CTA */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSaveAll}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره تنظیمات هوش مصنوعی و تحقیق وب</span>
        </button>
      </div>
    </div>
  );
}
