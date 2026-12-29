import type { Metadata } from 'next';
import './globals.css';
import TopNav from '@/components/layout/TopNav';

export const metadata: Metadata = {
  title: 'Johri — Jewellery register',
  description: 'A register of jewellery pieces, where they are kept and what changed',
  icons: {
    icon: '/johri-icon.jpg',
    apple: '/johri-icon.jpg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <TopNav />
        <main className="mx-auto w-full max-w-[1200px] has-[[data-wide]]:max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
