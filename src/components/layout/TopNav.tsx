'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/', label: 'Register' },
  { href: '/articles', label: 'Articles' },
  { href: '/locations', label: 'Locations' },
  { href: '/value', label: 'Value' },
  { href: '/editor', label: 'Editor' },
];

export default function TopNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' || pathname.startsWith('/activity')
    : href === '/locations' ? pathname.startsWith('/locations') || pathname.startsWith('/tally')
    : pathname.startsWith(href);

  return (
    <header
      className="sticky top-0 z-40 flex h-16 items-center gap-4 px-4 sm:px-6"
      style={{ background: '#0c1320', borderBottom: '1px solid var(--line)' }}
    >
      <Link href="/" className="flex shrink-0 items-center gap-3">
        <Image src="/johri-icon.jpg" alt="Johri" width={32} height={32} className="rounded-[7px]" />
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Johri</div>
          <div className="hidden text-[11px] sm:block" style={{ color: 'var(--muted)' }}>
            Jewellery register
          </div>
        </div>
      </Link>
      <nav className="nav-tabs ml-auto flex min-w-0 items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const active = isActive(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              style={{
                color: active ? 'var(--cyan)' : 'var(--muted)',
                background: active ? 'var(--raised)' : 'transparent',
              }}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
