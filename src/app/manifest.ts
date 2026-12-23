import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'جئوسئوایکس — پلتفرم هوشمند سئو و دیده‌شدن در هوش مصنوعی',
    short_name: 'جئوسئوایکس',
    description:
      'پلتفرم هوشمند سئو و دیده‌شدن در هوش مصنوعی با درخت موضوعی، کتابچه برند، انتشار خودکار و اتصال به کانال‌های ایرانی.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    dir: 'rtl',
    lang: 'fa',
    background_color: '#EEF2F9',
    theme_color: '#4F46E5',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
