import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'VoterAction | अब कागज़ से नहीं, तकनीक से जीतिए चुनाव',
        short_name: 'VoterAction',
        description: 'विधानसभा के पूरे वोटर डेटा, बूथ, कार्यकर्ता व जाति समीकरण पर सटीक पकड़। अभी लाइव डेमो देखें!',
        start_url: '/',
        display: 'standalone',
        background_color: '#0F172A',
        theme_color: '#2563EB',
        icons: [
            {
                src: '/og-campaign-v3.png',
                sizes: '1200x630',
                type: 'image/png',
            },
            {
                src: '/icon.png',
                sizes: '512x512',
                type: 'image/png',
            },
            {
                src: '/favicon.ico',
                sizes: 'any',
                type: 'image/x-icon',
            },
        ],
    };
}
