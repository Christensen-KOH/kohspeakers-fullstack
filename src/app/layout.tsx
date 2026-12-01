import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import '../styles.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const DESCRIPTION =
  'KOH Speakers — online and in-person English coaching for kids, teens and adults. Book a trial lesson, play free English games and download teaching resources.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'KOH Speakers — English Coaching, Games & Resources', template: '%s | KOH Speakers' },
  description: DESCRIPTION,
  authors: [{ name: 'Christensen KOH' }],
  icons: { icon: '/favicon.png', apple: '/favicon.png' },
  openGraph: {
    title: 'KOH Speakers — English Coaching, Games & Resources',
    description: 'Online and in-person English coaching for kids, teens and adults. Book a trial lesson, play free English games and download teaching resources.',
    type: 'website',
    images: ['/images/me-in-action.webp'],
  },
};

export const viewport: Viewport = {
  themeColor: '#2563EB',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
