import type { Metadata, Viewport } from 'next';
import { fontVariables } from '@/lib/fonts';
import '../globals.css';

// The maker's page stands on its own (English only), outside the localized website and the staff app.
export const metadata: Metadata = {
  title: 'Nino · Systems scientist & developer',
  description: 'The websites and business systems designed and built by Nino.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#05070f', colorScheme: 'dark' };

export default function NinoLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body style={{ background: '#05070f' }}>{children}</body>
    </html>
  );
}
