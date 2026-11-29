import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { MAKER_URL } from './src/lib/maker';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Hides the round Next.js badge in the corner during local development (it is never shown on the live site).
  devIndicators: false,
  // Photo uploads from the staff area (4 MB each, checked again on the server).
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [45, 60, 75],
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
  },
  // The maker's page moved to their own site for good; old links still arrive there.
  async redirects() {
    return [{ source: '/nino/:path*', destination: MAKER_URL, permanent: true }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Staff pages are never cached or indexed.
      {
        source: '/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
