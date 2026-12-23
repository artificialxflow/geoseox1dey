'use client';

import React from 'react';
import { AppProvider } from '@/context/AppContext';
import { PWARegister } from '@/components/pwa/PWARegister';
import { OfflineBanner } from '@/components/pwa/OfflineBanner';
import { ToastContainer } from '@/components/shared/ToastContainer';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <PWARegister />
      {children}
      <OfflineBanner />
      <ToastContainer />
    </AppProvider>
  );
}
