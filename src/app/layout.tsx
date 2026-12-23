import type { Metadata } from 'next';
import { AppSessionProvider } from '@/components/AppSessionProvider';
import { NavigationProgress } from '@/components/NavigationProgress';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'Kurotiles',
    template: '%s | Kurotiles',
  },
  description:
    'An open-source visual grid link-in-bio workspace with smart brand detection, drag-and-drop layouts, and inline editing.',
  openGraph: {
    siteName: 'Kurotiles',
    title: 'Kurotiles — Visual Grid Link-in-Bio',
    description:
      'An open-source visual grid link-in-bio workspace with smart brand detection, drag-and-drop layouts, and inline editing.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-zinc-900 antialiased selection:bg-zinc-900 selection:text-white">
        <NavigationProgress />
        <AppSessionProvider>{children}</AppSessionProvider>
      </body>
    </html>
  );
}
