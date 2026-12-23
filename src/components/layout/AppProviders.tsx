'use client';

import React from 'react';
import { AppProvider } from '@/context/AppContext';
import { PWARegister } from '@/components/pwa/PWARegister';
import { OfflineBanner } from '@/components/pwa/OfflineBanner';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { FloatingRagAssistant } from '@/components/shared/FloatingRagAssistant';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <PWARegister />
      {children}
      <OfflineBanner />
      <FloatingRagAssistant />
      <ToastContainer />
    </AppProvider>
  );
}
