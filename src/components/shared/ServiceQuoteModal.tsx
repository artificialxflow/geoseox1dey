'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ClipboardCheck,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/shared/Modal';
import { JalaliDatePicker } from '@/components/shared/JalaliDatePicker';
import { useApp } from '@/context/AppContext';
import { SERVICE_CATALOG, type ServiceCatalogItem } from '@/data/catalog';
import type { ServiceOrder } from '@/types';
import { formatToman, toLatinDigits } from '@/utils/format';
import { formatJalaliKey, getTodayJalaliTehran } from '@/utils/jalali';

const TIMELINES = ['فوری (۲ هفته)', 'استاندارد (۴ هفته)', 'منعطف (۶ تا ۸ هفته)'];

const IOT_PROJECT_TYPES = ['وب/اپ', 'IoT', 'ادغام داده', 'ترکیبی'];
const IOT_CONNECTION_METHODS = [
  'پورت سریال / ترازو',
  'شبکه (LAN / Wi-Fi)',
  'API / وب‌سرویس',
  'MQTT',
];
const IOT_TARGET_SYSTEMS = ['نرم‌افزار حسابداری', 'وب‌سایت', 'اپلیکیشن', 'ERP'];

interface ServiceQuoteModalProps {
  open: boolean;
  onClose: () => void;
  initialServiceId?: string;
}

export function ServiceQuoteModal({
  open,
  onClose,
  initialServiceId,
}: ServiceQuoteModalProps) {
  const { state, addOrder } = useApp();
  const activeProject = state.projects[state.activeProjectId];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedId, setSelectedId] = useState<string>(
    initialServiceId || SERVICE_CATALOG[0].id
  );
  const [selectedReqs, setSelectedReqs] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<string>(SERVICE_CATALOG[0].timeline);
  const [dueDateJalali, setDueDateJalali] = useState<string>(() =>
    formatJalaliKey(getTodayJalaliTehran())
  );
  const [notes, setNotes] = useState('');
  const [siteUrl, setSiteUrl] = useState(`https://${activeProject.domain}`);
  const [fileName, setFileName] = useState('');
  const [brandName, setBrandName] = useState(activeProject.name);
  const [phone, setPhone] = useState('09123456789');
  const [email, setEmail] = useState(state.authUser?.email || 'ali@laptopmarket.ir');
  const [iotProjectType, setIotProjectType] = useState<string>('IoT');
  const [iotDeviceType, setIotDeviceType] = useState<string>('ترازو دیجیتال / باسکول فروشگاهی');
  const [iotConnectionMethod, setIotConnectionMethod] = useState<string>('پورت سریال / ترازو');
  const [iotTargetSystem, setIotTargetSystem] = useState<string>('نرم‌افزار حسابداری');
  const [submittedOrder, setSubmittedOrder] = useState<ServiceOrder | null>(null);

  const selectedService: ServiceCatalogItem =
    SERVICE_CATALOG.find((s) => s.id === selectedId) ?? SERVICE_CATALOG[0];
  const isIotService = selectedService.id === 'svc-iot';

  useEffect(() => {
    if (!open) return;
    const svc =
      SERVICE_CATALOG.find((s) => s.id === initialServiceId) ?? SERVICE_CATALOG[0];
    setStep(1);
    setSelectedId(svc.id);
    setSelectedReqs(svc.requirements.slice(0, 2));
    setTimeline(svc.timeline);
    setBrandName(activeProject.name);
    setSiteUrl(`https://${activeProject.domain}`);
    setEmail(state.authUser?.email || 'ali@laptopmarket.ir');
    setSubmittedOrder(null);
  }, [open, initialServiceId, activeProject.name, activeProject.domain, state.authUser?.email]);

  const toggleRequirement = (req: string) => {
    setSelectedReqs((prev) =>
      prev.includes(req) ? prev.filter((item) => item !== req) : [...prev, req]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addOrder({
      serviceName: selectedService.name,
      orderKind: 'service',
      basePriceToman: selectedService.basePriceToman,
      budgetMinToman: selectedService.basePriceToman,
      budgetMaxToman: selectedService.maxPriceToman,
      selectedRequirements: selectedReqs,
      timeline,
      dueDateJalali,
      brandName: brandName.trim() || activeProject.name,
      siteUrl: siteUrl.trim(),
      phone: toLatinDigits(phone).trim(),
      email: email.trim(),
      notes: notes.trim() || `درخواست بررسی و قیمت‌گذاری برای «${selectedService.name}»`,
      fileName: fileName || undefined,
      iotDetails: isIotService
        ? {
            projectType: iotProjectType,
            deviceType: iotDeviceType.trim() || 'تجهیزات فروشگاهی / صنعتی',
            connectionMethod: iotConnectionMethod,
            targetSystem: iotTargetSystem,
          }
        : undefined,
    });
    setSubmittedOrder(created);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="دریافت مظنه و ثبت سفارش خدمات اختصاصی"
    >
      {submittedOrder ? (
        <div className="flex flex-col gap-4 py-2">
          <div className="rounded-2xl bg-geo-teal-soft/60 border border-geo-teal/30 p-5 flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-on-geo-teal-soft shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h3 className="font-bold text-[15px] text-on-geo-teal-soft">
                درخواست استعلام قیمت شما ثبت شد
              </h3>
              <p className="text-[13px] text-text-primary leading-relaxed">
                کد پیگیری: <strong className="tabular-nums">{submittedOrder.code}</strong> ·
                وضعیت: <strong>در انتظار بررسی و قیمت‌گذاری</strong>
              </p>
              <p className="text-[12px] text-text-secondary leading-relaxed mt-1">
                تیم فنی و فروش جئوسئوایکس درخواست «{submittedOrder.serviceName}» را بررسی کرده و
                قیمت نهایی پیشنهادی را از بخش سفارش‌های پنل مدیریت برای شما ارسال می‌کند.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-border">
            <Link
              href="/admin"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-medium text-text-primary"
            >
              پیگیری در پنل مدیریت
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Compact 3-Step Indicator */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border text-[12px]">
            {[
              { id: 1 as const, label: '۱. خدمت و نیازها' },
              { id: 2 as const, label: '۲. جزئیات پروژه' },
              { id: 3 as const, label: '۳. تماس و ثبت' },
            ].map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => s.id < step && setStep(s.id)}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-bold transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-primary text-on-primary'
                      : done
                        ? 'bg-geo-teal-soft text-on-geo-teal-soft cursor-pointer'
                        : 'bg-canvas text-text-muted'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          {/* Step 1: Service & Key Requirements */}
          {step === 1 && (
            <div className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold text-text-primary">خدمت مورد نظر</span>
                <select
                  value={selectedId}
                  onChange={(e) => {
                    const nextSvc =
                      SERVICE_CATALOG.find((s) => s.id === e.target.value) ??
                      SERVICE_CATALOG[0];
                    setSelectedId(nextSvc.id);
                    setSelectedReqs(nextSvc.requirements.slice(0, 2));
                    setTimeline(nextSvc.timeline);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] font-medium text-text-primary focus:border-primary focus:outline-none"
                >
                  {SERVICE_CATALOG.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="rounded-xl bg-primary-soft/45 border border-primary/20 p-3.5 text-[12px] flex flex-wrap items-center justify-between gap-2">
                <span className="text-text-secondary">
                  زمان اجرای تخمینی:{' '}
                  <strong className="text-text-primary">{selectedService.timeline}</strong>
                </span>
                <span className="font-bold text-primary tabular-nums">
                  بازه قیمتی: {formatToman(selectedService.basePriceToman)} تا{' '}
                  {formatToman(selectedService.maxPriceToman)}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-bold text-text-primary">
                  نیازهای کلیدی پروژه را انتخاب کنید
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {selectedService.requirements.map((req) => {
                    const checked = selectedReqs.includes(req);
                    return (
                      <label
                        key={req}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-[12px] cursor-pointer transition-colors ${
                          checked
                            ? 'bg-geo-teal-soft/45 border-geo-teal/40 text-text-primary font-medium'
                            : 'bg-canvas border-border text-text-secondary hover:border-border-strong'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRequirement(req)}
                          className="accent-geo-teal w-4 h-4 shrink-0"
                        />
                        <span>{req}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Project Description, IoT Specs (if svc-iot), Site URL, Timeline */}
          {step === 2 && (
            <div className="flex flex-col gap-3.5">
              {isIotService && (
                <div className="rounded-2xl bg-geo-teal-soft/40 border border-geo-teal/25 p-4 flex flex-col gap-3">
                  <p className="text-[12.5px] font-bold text-on-geo-teal-soft">
                    مشخصات اتصال سخت‌افزار و اینترنت اشیا (IoT)
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-bold text-text-primary">۱. نوع پروژه</span>
                    <div className="flex flex-wrap gap-1.5">
                      {IOT_PROJECT_TYPES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setIotProjectType(item)}
                          className={`px-3 py-1.5 rounded-xl text-[12px] border cursor-pointer transition-colors ${
                            iotProjectType === item
                              ? 'bg-geo-teal text-on-geo-teal border-geo-teal font-bold'
                              : 'bg-surface border-border text-text-secondary hover:border-border-strong'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-bold text-text-primary">۲. نوع دستگاه</span>
                    <input
                      type="text"
                      value={iotDeviceType}
                      onChange={(e) => setIotDeviceType(e.target.value)}
                      placeholder="مثلاً: ترازو دیجیتال، باسکول، بارکدخوان یا سنسور صنعتی"
                      className="px-3.5 py-2 rounded-xl border border-border bg-surface text-[12.5px] text-text-primary focus:border-primary focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-bold text-text-primary">۳. نحوه اتصال</span>
                    <div className="flex flex-wrap gap-1.5">
                      {IOT_CONNECTION_METHODS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setIotConnectionMethod(item)}
                          className={`px-3 py-1.5 rounded-xl text-[12px] border cursor-pointer transition-colors ${
                            iotConnectionMethod === item
                              ? 'bg-primary-soft text-on-primary-soft border-primary font-bold'
                              : 'bg-surface border-border text-text-secondary hover:border-border-strong'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-bold text-text-primary">۴. سیستم مقصد</span>
                    <div className="flex flex-wrap gap-1.5">
                      {IOT_TARGET_SYSTEMS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setIotTargetSystem(item)}
                          className={`px-3 py-1.5 rounded-xl text-[12px] border cursor-pointer transition-colors ${
                            iotTargetSystem === item
                              ? 'bg-primary-soft text-on-primary-soft border-primary font-bold'
                              : 'bg-surface border-border text-text-secondary hover:border-border-strong'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold text-text-primary">
                  نشانی سایت یا فروشگاه فعلی (اختیاری)
                </span>
                <input
                  type="url"
                  dir="ltr"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  placeholder="https://example.ir"
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold text-text-primary">زمان‌بندی مدنظر</span>
                <div className="flex flex-wrap gap-2">
                  {TIMELINES.map((tl) => (
                    <button
                      key={tl}
                      type="button"
                      onClick={() => setTimeline(tl)}
                      className={`px-3 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer border ${
                        timeline === tl
                          ? 'bg-primary-soft border-primary text-on-primary-soft font-bold'
                          : 'bg-canvas border-border text-text-secondary'
                      }`}
                    >
                      {tl}
                    </button>
                  ))}
                </div>
              </div>

              <JalaliDatePicker
                label="تاریخ شروع یا تحویل مدنظر (شمسی)"
                value={dueDateJalali}
                onChange={setDueDateJalali}
              />

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold text-text-primary">
                  توضیحات پروژه و هدف شما
                </span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثلاً: نیاز به بازطراحی صفحه فروشگاه، اتصال به ترب و آماده‌سازی ساختار سئو و هوش مصنوعی داریم."
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] leading-relaxed text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <div className="p-3 rounded-xl border border-dashed border-border-strong bg-canvas flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-text-secondary truncate">
                  <Upload className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">
                    {fileName || 'پیوست فایل معرفی یا بریف پروژه (اختیاری)'}
                  </span>
                </span>
                <label className="px-3 py-1 rounded-lg bg-surface border border-border text-[11px] font-bold cursor-pointer shrink-0">
                  انتخاب فایل
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  />
                </label>
              </div>
            </div>
          )}

          {/* Step 3: Contact Info & Submit Quote Request */}
          {step === 3 && (
            <div className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">
                    نام برند یا کسب‌وکار
                  </span>
                  <input
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-text-primary">شماره تماس</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(toLatinDigits(e.target.value))}
                    className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] tabular-nums text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text-primary">ایمیل کاری</span>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-canvas text-[13px] text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <div className="rounded-xl bg-canvas border border-border p-3.5 text-[12px] flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">خدمت:</span>
                  <span className="font-bold text-text-primary">{selectedService.name}</span>
                </div>
                {isIotService && (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-secondary">پروژه و دستگاه:</span>
                      <span className="font-medium text-text-primary">
                        {iotProjectType} · {iotDeviceType || 'تجهیزات صنعتی'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-secondary">اتصال و مقصد:</span>
                      <span className="font-medium text-text-primary">
                        {iotConnectionMethod} ← {iotTargetSystem}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">بازه تخمینی:</span>
                  <span className="font-bold text-primary tabular-nums">
                    {formatToman(selectedService.basePriceToman)} تا{' '}
                    {formatToman(selectedService.maxPriceToman)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">وضعیت پس از ثبت:</span>
                  <span className="font-bold text-on-warning-soft">
                    در انتظار بررسی و قیمت‌گذاری
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-canvas hover:bg-surface-subtle text-[13px] font-medium text-text-primary cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>مرحله قبل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-border bg-canvas text-[13px] text-text-secondary cursor-pointer"
              >
                انصراف
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[13px] font-bold cursor-pointer"
              >
                <span>ادامه</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-geo-teal hover:opacity-95 text-on-geo-teal text-[13px] font-bold cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>ثبت درخواست استعلام قیمت</span>
              </button>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}
