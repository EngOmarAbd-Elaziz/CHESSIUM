import type { Metadata } from 'next';
import { OverlayProvider } from '@/components/ui/OverlayProvider';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { GlobalAudioProvider } from '@/components/studio/GlobalAudioProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'CHESSIUM — Chess Learning, Authoring & Analysis Platform',
  description:
    'A premium chess learning ecosystem combining A4 chess books, interactive analysis, bots, and study progress.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: {
      url: '/assets/brand/chessium/app-icons/chessium-favicon.png',
      type: 'image/png',
      sizes: '64x64',
    },
    shortcut: '/assets/brand/chessium/app-icons/chessium-favicon.png',
    apple: {
      url: '/assets/brand/chessium/app-icons/chessium-app-icon-192.png',
      type: 'image/png',
      sizes: '192x192',
    },
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F4F1EA] text-[#1C221E]">
        <AuthProvider>
          <OverlayProvider>
            <GlobalAudioProvider>{children}</GlobalAudioProvider>
          </OverlayProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
