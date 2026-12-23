'use client';

import { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { Modal } from '@/components/shared/Modal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setShowIOSGuide(true);
  };

  if (!deferredPrompt && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-canvas hover:bg-surface-subtle text-[12px] font-medium text-text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-primary/25 bg-primary-soft hover:bg-primary hover:text-on-primary text-on-primary-soft text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap'
        }
      >
        {isIOS && !deferredPrompt ? (
          <Smartphone className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{compact ? 'نصب اپلیکیشن' : 'نصب نسخه وب‌اپ (PWA)'}</span>
      </button>

      <Modal
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="نصب جئوسئوایکس روی آیفون و آیپد"
        maxWidthClass="max-w-sm"
      >
        <ol className="flex flex-col gap-2.5 text-[13px] text-text-secondary leading-relaxed list-decimal list-inside">
          <li>دکمه اشتراک‌گذاری (Share) را در نوار پایین مرورگر Safari لمس کنید.</li>
          <li>گزینه «Add to Home Screen» (افزودن به صفحه اصلی) را انتخاب کنید.</li>
          <li>روی دکمه «Add» بزنید تا برنامه مانند اپلیکیشن بومی اجرا شود.</li>
        </ol>
        <div className="flex justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-medium cursor-pointer"
          >
            متوجه شدم
          </button>
        </div>
      </Modal>
    </>
  );
}
