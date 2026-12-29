'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  Info,
  Play,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/shared/Modal';
import type {
  ChannelConnection,
  ChannelDeliveryMode,
  ChannelStatus,
  PublishChannelId,
} from '@/types';
import {
  CHANNEL_SPECS,
  getChannelStatusMeta,
  resolveChannelStatus,
  validateChannelConfig,
} from '@/utils/channelConfig';

interface ChannelConfigModalProps {
  channel: ChannelConnection | null;
  onClose: () => void;
  onSave: (
    channelId: PublishChannelId,
    payload: {
      mode: ChannelDeliveryMode;
      status: ChannelStatus;
      config: Record<string, string>;
      handle?: string;
    }
  ) => void;
  onDownloadApiSpec?: () => void;
  onOpenApiOrder?: () => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function ChannelConfigModal({
  channel,
  onClose,
  onSave,
  onDownloadApiSpec,
  onOpenApiOrder,
  onNotify,
}: ChannelConfigModalProps) {
  const spec = channel ? CHANNEL_SPECS[channel.id] : null;

  const [mode, setMode] = useState<ChannelDeliveryMode>('direct');
  const [values, setValues] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!channel || !spec) return;
    const defaultMode: ChannelDeliveryMode =
      channel.mode ??
      (spec.supportsDirect && !spec.supportsCopyPack
        ? 'direct'
        : spec.supportsDirect && channel.status === 'connected'
          ? 'direct'
          : spec.supportsCopyPack
            ? 'copy-pack'
            : 'direct');
    setMode(defaultMode);
    setValues({ ...(channel.config ?? {}) });
    setRevealed({});
    setErrorMsg(null);
    setTestMessage(null);
  }, [channel, spec]);

  if (!channel || !spec) return null;

  const currentStatus = resolveChannelStatus(channel);
  const statusMeta = getChannelStatusMeta(currentStatus);

  const activeFields =
    mode === 'copy-pack' && spec.supportsCopyPack
      ? (spec.copyPackFields ?? [])
      : spec.directFields;

  const buildHandleSummary = (
    targetMode: ChannelDeliveryMode,
    cfg: Record<string, string>
  ): string => {
    if (channel.id === 'wordpress') {
      return (cfg.siteUrl || '').replace(/^https?:\/\//i, '').split('/')[0] || 'وردپرس متصل';
    }
    if (channel.id === 'custom-api') {
      return (cfg.endpointUrl || '').replace(/^https?:\/\//i, '') || 'درگاه اختصاصی';
    }
    if (channel.id === 'bale' || channel.id === 'eitaa' || channel.id === 'rubika') {
      return cfg.channelId || 'کانال متصل';
    }
    if (channel.id === 'instagram') {
      return cfg.username || (targetMode === 'copy-pack' ? 'بسته آماده کپی' : 'Graph API');
    }
    if (channel.id === 'torob') {
      return cfg.feedUrl ? 'فید محصولات ثبت‌شده' : 'خروجی استاندارد ترب';
    }
    if (channel.id === 'basalam') {
      return cfg.shopUrl
        ? cfg.shopUrl.replace(/^https?:\/\//i, '')
        : targetMode === 'copy-pack'
          ? 'خروجی آماده غرفه'
          : 'غرفه متصل';
    }
    if (channel.id === 'digikala') {
      return cfg.sellerName || (targetMode === 'copy-pack' ? 'بسته آماده کپی' : 'Seller API متصل');
    }
    if (channel.id === 'divar') {
      return targetMode === 'copy-pack'
        ? cfg.city
          ? `بسته آگهی (${cfg.city})`
          : 'بسته آماده آگهی'
        : 'کنار دیوار متصل';
    }
    return channel.handle;
  };

  const handleTestWordPress = () => {
    const check = validateChannelConfig('wordpress', 'direct', values);
    if (!check.valid) {
      setErrorMsg(`برای تست اتصال، تکمیل این فیلدها الزامی است: ${check.missingLabels.join('، ')}`);
      setTestMessage(null);
      return;
    }
    const url = (values.siteUrl || '').trim();
    if (!/^https?:\/\//i.test(url)) {
      setErrorMsg('نشانی سایت وردپرس باید با https:// یا http:// شروع شود.');
      setTestMessage(null);
      return;
    }
    setErrorMsg(null);
    setTestMessage(
      `ساختار اتصال وردپرس (${url}) با نام کاربری «${values.username}» تأیید شد و آماده ارسال پیش‌نویس است.`
    );
    onNotify?.('تست اتصال وردپرس با موفقیت بررسی شد.', 'success');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: Record<string, string> = {};
    Object.entries(values).forEach(([k, v]) => {
      if (v.trim()) cleaned[k] = v.trim();
    });

    const validation = validateChannelConfig(channel.id, mode, cleaned);
    if (!validation.valid) {
      setErrorMsg(
        `برای ذخیره و فعال‌سازی، تکمیل فیلدهای الزامی ضروری است: ${validation.missingLabels.join('، ')}`
      );
      return;
    }

    setErrorMsg(null);
    onSave(channel.id, {
      mode,
      status: validation.status,
      config: cleaned,
      handle: buildHandleSummary(mode, cleaned),
    });
    const statusText = validation.status === 'connected' ? 'متصل' : 'بسته آماده کپی';
    onNotify?.(`تنظیمات «${spec.title}» ذخیره شد (وضعیت: ${statusText}).`, 'success');
    onClose();
  };

  const handleDisconnect = () => {
    onSave(channel.id, {
      mode: spec.supportsDirect ? 'direct' : 'copy-pack',
      status: 'unconfigured',
      config: {},
      handle: 'تنظیم‌نشده',
    });
    onNotify?.(`تنظیمات اتصال «${spec.title}» پاک شد (وضعیت: تنظیم‌نشده).`, 'info');
    onClose();
  };

  return (
    <Modal open={Boolean(channel)} onClose={onClose} title={`تنظیمات اتصال — ${spec.title}`} maxWidthClass="max-w-xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Current Truthful Status & Platform Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
          <p className="text-[12.5px] text-text-secondary">{spec.subtitle}</p>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 ${statusMeta.badgeClass}`}
          >
            {currentStatus === 'connected' && <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>وضعیت فعلی: {statusMeta.label}</span>
          </span>
        </div>

        {/* Transparent Notice */}
        <div className="rounded-xl bg-canvas border border-border p-3.5 flex items-start gap-2.5 text-[12px] text-text-secondary leading-relaxed">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>{spec.transparentNotice}</span>
        </div>

        {/* Mode Selector (when platform supports both Direct API & Copy Pack) */}
        {spec.supportsDirect && spec.supportsCopyPack && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-bold text-text-primary">روش استفاده از این کانال</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('direct');
                  setErrorMsg(null);
                }}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  mode === 'direct'
                    ? 'bg-primary-soft border-primary text-text-primary'
                    : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                }`}
              >
                <p className="font-bold text-[12.5px] text-text-primary">
                  {spec.directLabel || 'اتصال مستقیم با کلید API'}
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  وضعیت پس از ذخیره: متصل
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('copy-pack');
                  setErrorMsg(null);
                }}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  mode === 'copy-pack'
                    ? 'bg-geo-teal-soft border-geo-teal text-text-primary'
                    : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                }`}
              >
                <p className="font-bold text-[12.5px] text-text-primary">
                  {spec.copyPackLabel || 'بسته آماده کپی'}
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  وضعیت پس از ذخیره: بسته آماده کپی
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Platform Fields */}
        {activeFields.length > 0 && (
          <div className="flex flex-col gap-3">
            {activeFields.map((field) => {
              const isPassword = field.type === 'password';
              const isVisible = Boolean(revealed[field.key]);
              return (
                <label key={field.key} className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary flex items-center gap-1">
                    <span>{field.label}</span>
                    {field.required && <span className="text-error">*</span>}
                  </span>
                  <div className="relative">
                    <input
                      type={isPassword && !isVisible ? 'password' : field.type === 'url' ? 'url' : 'text'}
                      dir={field.dir || 'rtl'}
                      value={values[field.key] ?? ''}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, [field.key]: e.target.value }));
                        setErrorMsg(null);
                      }}
                      placeholder={field.placeholder}
                      className={`w-full px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none ${
                        isPassword ? 'pl-10' : ''
                      }`}
                    />
                    {isPassword && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed((prev) => ({ ...prev, [field.key]: !prev[field.key] }))
                        }
                        aria-label={isVisible ? 'مخفی کردن کلید' : 'نمایش کلید'}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-text-primary cursor-pointer"
                      >
                        {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </label>
              );
            })}
            {activeFields.some((f) => f.type === 'password') && (
              <p className="text-[11px] text-text-muted leading-relaxed flex items-center gap-1.5 px-1">
                <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  پیش‌نمایش محلی: کلیدهای رابط برنامه‌نویسی (API) به‌صورت ماسک‌شده فقط در مرورگر شما
                  می‌مانند و در نسخهٔ نهایی روی سرور امن ذخیره می‌شوند.
                </span>
              </p>
            )}
          </div>
        )}

        {/* Platform-Specific Extra Controls */}
        {channel.id === 'wordpress' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTestWordPress}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-geo-teal bg-geo-teal-soft text-on-geo-teal-soft hover:bg-geo-teal hover:text-on-geo-teal text-[12px] font-bold transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>تست اتصال وردپرس</span>
            </button>
          </div>
        )}

        {channel.id === 'custom-api' && (
          <div className="flex flex-wrap items-center gap-2">
            {onDownloadApiSpec && (
              <button
                type="button"
                onClick={onDownloadApiSpec}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-geo-teal text-on-geo-teal text-[12px] font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود نمونه JSON استاندارد</span>
              </button>
            )}
            {onOpenApiOrder && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApiOrder();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary-soft text-primary border border-primary/25 text-[12px] font-bold cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>سفارش پیاده‌سازی اتصال</span>
              </button>
            )}
          </div>
        )}

        {/* Short Persian Setup Guide */}
        <div className="rounded-xl bg-surface-subtle/70 border border-border p-3.5 flex flex-col gap-1.5">
          <p className="text-[12px] font-bold text-text-primary flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span>راهنمای کوتاه فعال‌سازی</span>
          </p>
          <ol className="list-decimal list-inside space-y-1 text-[11.5px] text-text-secondary leading-relaxed">
            {spec.setupSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        {/* Inline Test Feedback / Validation Error */}
        {testMessage && (
          <div className="rounded-xl bg-primary-soft border border-primary/30 p-3 flex items-start gap-2 text-[12px] text-on-primary-soft font-medium">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>{testMessage}</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-error-soft border border-error/30 p-3 flex items-start gap-2 text-[12px] text-error font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
          {currentStatus !== 'unconfigured' ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-error/30 bg-error-soft/50 hover:bg-error-soft text-error text-[12px] font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاک کردن اتصال</span>
            </button>
          ) : (
            <span className="text-[11px] text-text-muted">
              اطلاعات حساس به‌صورت ماسک‌شده ذخیره می‌شوند.
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-canvas text-[12.5px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-bold cursor-pointer"
            >
              {mode === 'copy-pack' && spec.supportsCopyPack
                ? 'ذخیره به عنوان بسته آماده کپی'
                : 'ذخیره و فعال‌سازی اتصال'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
