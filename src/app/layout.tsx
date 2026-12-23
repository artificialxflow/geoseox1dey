import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProviders } from '@/components/layout/AppProviders';

export const viewport: Viewport = {
  themeColor: '#4F46E5',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'جئوسئوایکس (GeoSEOx) — بهینه‌سازی سایت برای گوگل و جست‌وجوی هوش مصنوعی',
  description:
    'پلتفرم هوشمند سئو و دیده‌شدن در هوش مصنوعی با درخت موضوعی، کتابچه برند، انتشار خودکار و اتصال به کانال‌های فروشگاهی و پیام‌رسان ایرانی.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'جئوسئوایکس',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-canvas text-text-primary antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
