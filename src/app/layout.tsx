import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/layout/Sidebar';

export const metadata: Metadata = {
  title: 'Johri — Jewelry Tracker',
  description: 'Track your jewelry portfolio with git-backed data',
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
      <body style={{ background: 'var(--bg-primary)' }}>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 ml-60 min-h-screen p-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
