import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Go Away Tours & Travel',
    short_name: 'Go Away',
    description: 'Tanzania safaris, Kilimanjaro climbs and Zanzibar holidays.',
    start_url: '/',
    display: 'standalone',
    background_color: '#031a1a',
    theme_color: '#031a1a',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
