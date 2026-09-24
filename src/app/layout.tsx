import './globals.css';
import { Inter, Noto_Sans_Devanagari } from 'next/font/google';
import { Providers } from '@/components/Providers';
import { auth } from '@/auth';
import { getDeveloperMode } from '@/app/actions/system';
import MaintenanceNoticeBanner from '@/components/MaintenanceNoticeBanner';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import NavigationProgressBar from '@/components/NavigationProgressBar';
import { Suspense } from 'react';

import type { Metadata, Viewport } from 'next';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const noto = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-noto' });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover'
};

export const metadata: Metadata = {
  metadataBase: new URL('https://voteraction.thefreelance.in'),
  title: 'VoterAction | अब कागज़ से नहीं, तकनीक से जीतिए चुनाव',
  description: 'विधानसभा के पूरे वोटर डेटा, बूथ, कार्यकर्ता व जाति समीकरण पर सटीक पकड़। अभी लाइव डेमो देखें!',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico?v=20260901',
    apple: '/icon.png?v=20260901',
  },
  openGraph: {
    type: 'website',
    url: 'https://voteraction.thefreelance.in',
    title: 'VoterAction | अब कागज़ से नहीं, तकनीक से जीतिए चुनाव',
    description: 'विधानसभा के पूरे वोटर डेटा, बूथ, कार्यकर्ता व जाति समीकरण पर सटीक पकड़। अभी लाइव डेमो देखें!',
    siteName: 'VoterAction',
    images: [
      {
        url: 'https://voteraction.thefreelance.in/og-campaign-v3.png',
        width: 1200,
        height: 630,
        alt: 'VoterAction - आधुनिक इलेक्शन मैनेजमेंट सिस्टम',
        type: 'image/png',
      },
    ],
    locale: 'hi_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VoterAction | अब कागज़ से नहीं, तकनीक से जीतिए चुनाव',
    description: 'विधानसभा के पूरे वोटर डेटा, बूथ, कार्यकर्ता व जाति समीकरण पर सटीक पकड़। अभी लाइव डेमो देखें!',
    images: ['https://voteraction.thefreelance.in/og-campaign-v3.png'],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMaintenanceMode = await getDeveloperMode();
  const session = await auth();

  return (
    <html lang="hi">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.getRegistrations().then(function(regs) {
                for (var i = 0; i < regs.length; i++) { regs[i].unregister(); }
              });
            }
            if ('caches' in window) {
              caches.keys().then(function(keys) {
                keys.forEach(function(k) { caches.delete(k); });
              });
            }
          }
        `}} />
      </head>
      <body className={`${inter.variable} ${noto.variable}`}>
        <Suspense fallback={null}>
          <NavigationProgressBar />
        </Suspense>
        <Providers session={session}>
          <ServiceWorkerRegister />
          <MaintenanceNoticeBanner isMaintenanceMode={isMaintenanceMode} />
          {children}
        </Providers>
      </body>
    </html>
  );
}
