import type { Metadata } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Digital Heroes — Custom Web-to-Print Platform',
  description:
    'Six print divisions under one roof: labels & stickers, race numbers, MTB boards, stamps, trophies, and precision laser-cut work.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-ink)]"
      >
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-8 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-[var(--color-ink-muted)] font-mono">
            <span>DIGITAL HEROES · WEB-TO-PRINT PLATFORM · 6 DIVISIONS</span>
            <span>BOUTIQUE-INDUSTRIAL · SERVER-SIDE PRINT ENGINE</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
