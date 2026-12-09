import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output: bundles everything needed to run locally (for Electron desktop app)
  output: process.env.BUILD_STANDALONE === '1' ? 'standalone' : undefined,
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      {
        // Allow Service Worker to control all paths
        source: '/(.*)',
        headers: [
          { key: 'Service-Worker-Allowed', value: '/' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        // Cache static assets aggressively for offline use
        source: '/_next/static/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/voters/import',
        destination: '/voters/data-import',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/deck',
        destination: '/deck/index.html',
      },
      {
        source: '/deck/',
        destination: '/deck/index.html',
      },
    ];
  },
};

export default nextConfig;
