'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-warning-soft border border-warning/40 text-on-warning-soft px-3.5 py-2 text-[12px] font-medium shadow-md"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین فعال است — داده‌های ذخیره‌شده نمایش داده می‌شوند.</span>
    </div>
  );
}
