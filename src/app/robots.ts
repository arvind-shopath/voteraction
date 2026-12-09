import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://voteraction.thefreelance.in';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/apps',
          '/pricing',
          '/demo',
          '/contact',
          '/evm',
          '/deck',
          '/deck/*',
          '/blog',
          '/blog/*',
          '/privacy',
          '/terms-conditions',
          '/llms.txt',
          '/llms-full.txt',
          '/brand-logo.png',
          '/brand-icon.png',
          '/og-campaign-v3.png',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/dashboard',
          '/dashboard/*',
          '/api/*',
          '/voters/*',
          '/booths/*',
          '/workers/*',
          '/poll-day/*',
          '/social/*',
          '/social-sena/*',
          '/expenses/*',
          '/surveys/*',
          '/tasks/*',
          '/events/*',
          '/jansampark/*',
          '/households/*',
          '/village-ward/*',
          '/offline',
          '/pending',
          '/pending-assembly',
        ],
      },
      {
        userAgent: [
          'Google-Extended',
          'Googlebot',
          'Googlebot-Image',
          'Bingbot',
          'GPTBot',
          'PerplexityBot',
          'ClaudeBot',
          'Applebot'
        ],
        allow: [
          '/',
          '/apps',
          '/pricing',
          '/demo',
          '/contact',
          '/evm',
          '/blog',
          '/blog/*',
          '/llms.txt',
          '/llms-full.txt',
        ],
        disallow: [
          '/admin/*',
          '/dashboard/*',
          '/api/*',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
