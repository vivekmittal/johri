'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const tabs = [
  { href: '/', label: 'Dashboard' },
  { href: '/articles', label: 'Articles' },
  { href: '/locations', label: 'Locations' },
  { href: '/tallies', label: 'Tallies' },
  { href: '/value', label: 'Value' },
  { href: '/editor', label: 'Editor' },
];

export default function TopNav() {
  const pathname = usePathname();
  const [menu, setMenu] = useState({ open: false, path: pathname });
  const button = useRef<HTMLButtonElement>(null);
  // Any navigation closes the menu.
  if (menu.path !== pathname) setMenu({ open: false, path: pathname });
  const open = menu.open;
  const setOpen = (next: boolean) => setMenu({ open: next, path: pathname });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenu((m) => ({ ...m, open: false }));
      button.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' || pathname.startsWith('/activity')
    : href === '/locations' ? pathname.startsWith('/locations') || pathname.startsWith('/tally/')
    : pathname.startsWith(href);

  const links = (padding: string) => tabs.map((t) => {
    const active = isActive(t.href);
    return (
      <Link
        key={t.href}
        href={t.href}
        onClick={() => setOpen(false)}
        aria-current={active ? 'page' : undefined}
        className={`shrink-0 rounded-md text-sm font-medium transition-colors ${padding}`}
        style={{
          color: active ? 'var(--cyan)' : 'var(--muted)',
          background: active ? 'var(--raised)' : 'transparent',
        }}
      >
        {t.label}
      </Link>
    );
  });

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
      <nav className="ml-auto hidden items-center gap-1 md:flex">
        {links('px-3 py-1.5')}
      </nav>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="nav-menu"
        aria-label="Menu"
        className="ml-auto flex h-10 w-10 items-center justify-center rounded-md border md:hidden"
        style={{ borderColor: 'var(--line)', color: open ? 'var(--cyan)' : 'var(--text)' }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
          <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
        </svg>
      </button>
      {open && (
        <nav
          id="nav-menu"
          className="absolute inset-x-0 top-full flex flex-col gap-1 p-3 shadow-xl md:hidden"
          style={{ background: '#0c1320', borderBottom: '1px solid var(--line)' }}
        >
          {links('px-3 py-2.5')}
        </nav>
      )}
    </header>
  );
}
