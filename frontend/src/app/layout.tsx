import type { Metadata } from 'next';
import './globals.css';
import { MarketplaceProvider } from '@/components/providers/MarketplaceProvider';
import { AppChrome } from '@/components/layout/AppChrome';

export const metadata: Metadata = {
  title: 'AliBangla — Verified Bangladesh-to-USA B2B Wholesale Sourcing',
  description:
    'Connect US brands directly with 3-tier verified Bangladeshi leather, jute, ceramic, and knitwear factories with USD volume tiers and 60-second workshop walkthroughs.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <MarketplaceProvider>
          <AppChrome>{children}</AppChrome>
        </MarketplaceProvider>
      </body>
    </html>
  );
}
