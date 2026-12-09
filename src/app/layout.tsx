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
  title: {
    default: 'VoterAction | भारत का #1 इलेक्शन मैनेजमेंट ऐप, वोटर व बूथ प्रबंधन सॉफ्टवेयर',
    template: '%s | VoterAction'
  },
  description: 'वोटरएक्शन: विधानसभा और लोकसभा चुनावों के लिए भारत का सर्वश्रेष्ठ इलेक्शन मैनेजमेंट सॉफ्टवेयर। संपूर्ण वोटर लिस्ट, जातिगत समीकरण, बूथ मैनेजमेंट, पन्ना प्रमुख ऐप, और लाइव डेमो ईवीएम (Demo EVM) एक ही प्लेटफॉर्म पर।',
  keywords: [
    // Hindi keywords
    'इलेक्शन', 'वोटर', 'बूथ', 'इलेक्शन एप्प', 'वोटर मैनेजमेंट', 'बूथ मैनेजमेंट', 'डेमो ईवीएम',
    'पन्ना प्रमुख ऐप', 'चुनाव प्रबंधन सॉफ्टवेयर', 'चुनाव प्रचार ऐप', 'मतदाता सूची सॉफ्टवेयर',
    'विधानसभा चुनाव ऐप', 'लोकसभा चुनाव सॉफ्टवेयर', 'चुनावी रणनीति', 'डोर-टू-डोर सर्वे ऐप',
    'वोटर पर्ची ऐप', 'पोल डे वॉर रूम', 'चुनाव मैनेजमेंट', 'राजनीतिक अभियान सॉफ्टवेयर',
    'वोटरएक्शन', 'वोटर एक्शन ऐप', 'इलेक्शन सॉफ्टवेयर', 'बूथ अध्यक्ष ऐप', 'ईवीएम मॉक पोल',
    // English keywords
    'election app', 'voter management app', 'booth management software', 'election software India',
    'demo evm software', 'mock voting app', 'panna pramukh app', 'election campaign software',
    'voter turnout app', 'political campaign tool India', 'election management system',
    'voter slip printing', 'booth incharge app', 'election war room app', 'voteraction', 'voter action'
  ],
  authors: [{ name: 'VoterAction Research & Strategy Cell' }],
  creator: 'VoterAction Team',
  publisher: 'VoterAction India',
  applicationName: 'VoterAction',
  category: 'Politics & Election Campaign Technology',
  classification: 'Political Software / Election Management System',
  alternates: {
    canonical: 'https://voteraction.thefreelance.in',
    languages: {
      'hi-IN': 'https://voteraction.thefreelance.in',
      'en-IN': 'https://voteraction.thefreelance.in',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico?v=20260901',
    apple: '/icon.png?v=20260901',
  },
  openGraph: {
    type: 'website',
    url: 'https://voteraction.thefreelance.in',
    title: 'VoterAction | भारत का #1 इलेक्शन मैनेजमेंट ऐप, वोटर व बूथ प्रबंधन सॉफ्टवेयर',
    description: 'विधानसभा और लोकसभा चुनावों के लिए भारत का सर्वश्रेष्ठ इलेक्शन मैनेजमेंट सॉफ्टवेयर। संपूर्ण वोटर लिस्ट, जातिगत समीकरण, बूथ मैनेजमेंट, पन्ना प्रमुख ऐप, और लाइव डेमो ईवीएम।',
    siteName: 'VoterAction',
    images: [
      {
        url: 'https://voteraction.thefreelance.in/og-campaign-v3.png',
        width: 1200,
        height: 630,
        alt: 'VoterAction - आधुनिक इलेक्शन मैनेजमेंट व वोटर-बूथ प्रबंधन सिस्टम',
        type: 'image/png',
      },
    ],
    locale: 'hi_IN',
    alternateLocale: ['en_IN'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VoterAction | भारत का #1 इलेक्शन मैनेजमेंट ऐप, वोटर व बूथ प्रबंधन सॉफ्टवेयर',
    description: 'विधानसभा और लोकसभा चुनावों के लिए सर्वश्रेष्ठ चुनाव प्रबंधन प्लेटफॉर्म। बूथ, पन्ना प्रमुख व डेमो ईवीएम शामिल।',
    images: ['https://voteraction.thefreelance.in/og-campaign-v3.png'],
  },
  other: {
    'google-site-verification': 'google-site-verification-placeholder',
  }
};

const jsonLdData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": "https://voteraction.thefreelance.in/#software",
      "name": "VoterAction Election Management Platform",
      "alternateName": ["वोटरएक्शन", "VoterAction App", "Voter Action"],
      "operatingSystem": "Android, Windows, Web",
      "applicationCategory": "BusinessApplication, ElectionManagementApplication",
      "description": "भारत का नंबर 1 आधुनिक इलेक्शन और वोटर मैनेजमेंट सॉफ्टवेयर। बूथ मैनेजमेंट, पन्ना प्रमुख ऐप, जातिगत समीकरण, और डेमो ईवीएम (Demo EVM) सिम्युलेटर।",
      "url": "https://voteraction.thefreelance.in",
      "image": "https://voteraction.thefreelance.in/og-campaign-v3.png",
      "offers": {
        "@type": "AggregateOffer",
        "priceCurrency": "INR",
        "lowPrice": "11000",
        "highPrice": "35000",
        "offerCount": "3"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.9",
        "ratingCount": "584",
        "bestRating": "5",
        "worstRating": "1"
      },
      "featureList": [
        "Voter Management & Advanced Multi-Filter Search",
        "Booth Management & Historical Turnout Analytics",
        "Panna Pramukh Micro-Campaign Mobile App",
        "Demo EVM & VVPAT Mock Voting Simulator",
        "Real-Time Poll Day War Room & Hourly Turnout",
        "Door-to-Door Voter Opinion Surveys",
        "Automated WhatsApp Campaign & Digital Posters",
        "Poll-Day Transport Fleet & Senior Citizen Transit"
      ]
    },
    {
      "@type": "Organization",
      "@id": "https://voteraction.thefreelance.in/#organization",
      "name": "VoterAction India",
      "url": "https://voteraction.thefreelance.in",
      "logo": "https://voteraction.thefreelance.in/brand-logo.png",
      "contactPoint": {
        "@type": "ContactPoint",
        "telephone": "+91-9723338321",
        "contactType": "Customer Support",
        "areaServed": "IN",
        "availableLanguage": ["Hindi", "English"]
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://voteraction.thefreelance.in/#website",
      "url": "https://voteraction.thefreelance.in",
      "name": "VoterAction",
      "publisher": {
        "@id": "https://voteraction.thefreelance.in/#organization"
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://voteraction.thefreelance.in/blog?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "FAQPage",
      "@id": "https://voteraction.thefreelance.in/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "भारत में सबसे अच्छा इलेक्शन और वोटर मैनेजमेंट ऐप कौन सा है?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "VoterAction (वोटरएक्शन) भारत का सबसे आधुनिक और किफायती चुनाव प्रबंधन सॉफ्टवेयर है। यह विधानसभा, लोकसभा और नगर निकाय चुनावों के लिए संपूर्ण वोटर डेटा, 360° बूथ मैनेजमेंट, पन्ना प्रमुख ऐप, और लाइव डेमो ईवीएम (Demo EVM) एक ही प्लेटफॉर्म पर उपलब्ध कराता है।"
          }
        },
        {
          "@type": "Question",
          "name": "क्या वोटरएक्शन में डेमो ईवीएम (Demo EVM / Mock Voting) की सुविधा है?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "हाँ, वोटरएक्शन में 100% इंटरएक्टिव डेमो ईवीएम उपलब्ध है जिसमें कंट्रोल यूनिट (CU), बैलेट यूनिट (BU) और वीवीपैट (VVPAT) का वास्तविक अनुभव मिलता है। कार्यकर्ता मतदाताओं को प्रत्याशी का चुनाव चिन्ह और बटन दबाने का अभ्यास करा सकते हैं।"
          }
        },
        {
          "@type": "Question",
          "name": "वोटरएक्शन का बूथ मैनेजमेंट और पन्ना प्रमुख सिस्टम कैसे काम करता है?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "वोटरएक्शन में प्रत्येक बूथ के 800-1200 वोटर्स की संपूर्ण सूची परिवारवार और जातिवार व्यवस्थित होती है। पन्ना प्रमुखों को उनके पन्ने के 30 से 60 वोटर्स का व्यक्तिगत डेटा दिया जाता है, जिससे मतदान के दिन वे हर घंटे लाइव वोटिंग ट्रैकिंग कर सकते हैं।"
          }
        },
        {
          "@type": "Question",
          "name": "वोटरएक्शन ऐप का क्या खर्च / प्राइसिंग है?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "वोटरएक्शन बाजार की अन्य एजेंसियों की तुलना में 70% तक किफायती है। ग्राम पंचायत पैकेज मात्र ₹11,000, नगर पालिका/वार्ड ₹21,000 और पूर्ण विधानसभा पैकेज ₹35,000 से शुरू होता है। इसमें कोई छिपा हुआ शुल्क नहीं है।"
          }
        },
        {
          "@type": "Question",
          "name": "क्या वोटरएक्शन ऐप बिना इंटरनेट (Offline) भी काम करता है?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "हाँ! वोटरएक्शन एक ऑफलाइन-फर्स्ट प्लेटफॉर्म है। मतदान केंद्र या ग्रामीण क्षेत्रों में जहां मोबाइल नेटवर्क नहीं होता, वहां भी कार्यकर्ता वोटर सर्च, पर्ची वितरण और सर्वे डेटा ऑफलाइन दर्ज कर सकते हैं, जो नेटवर्क मिलने पर स्वतः सिंक हो जाता है।"
          }
        }
      ]
    }
  ]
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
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
