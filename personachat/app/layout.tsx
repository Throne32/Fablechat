import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import { AuthGate, AuthProvider } from '../components/AuthProvider';
import '../index.css';

const display = Playfair_Display({ subsets: ['latin'], variable: '--font-display' });
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'FableChat — Character Dialogue Studio',
  description: 'A private character dialogue studio for writers and worldbuilders.',
  icons: { icon: '/favicon.ico' },
};

export const viewport: Viewport = { themeColor: '#0b1326' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${display.variable} ${body.variable} ${mono.variable}`}>
        <AuthProvider><AuthGate>{children}</AuthGate></AuthProvider>
      </body>
    </html>
  );
}
