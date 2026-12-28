import { LocationKind } from '@/types';

// Small inline icons (24px grid, drawn with strokes so they follow the text colour).
function Svg({ size = 16, children }: { size?: number; children: React.ReactNode }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"
    >
      {children}
    </svg>
  );
}

export function VaultIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="3" y="4" width="18" height="15" rx="2" />
      <circle cx="12" cy="11.5" r="3.5" />
      <path d="M12 9.5v4M10 11.5h4M7 19v2M17 19v2" />
    </Svg>
  );
}

export function HomeIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6" />
    </Svg>
  );
}

export function RingIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="15" r="5.5" />
      <path d="M9.5 6.5L12 3l2.5 3.5L12 9z" />
    </Svg>
  );
}

export function PinIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </Svg>
  );
}

export function LocationIcon({ kind, size }: { kind: LocationKind; size?: number }) {
  if (kind === 'bank') return <VaultIcon size={size} />;
  if (kind === 'home') return <HomeIcon size={size} />;
  if (kind === 'worn') return <RingIcon size={size} />;
  return <PinIcon size={size} />;
}

export function ArrowIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4 12h16M14 6l6 6-6 6" />
    </Svg>
  );
}

export function SearchIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.2-4.2" />
    </Svg>
  );
}

export function PencilIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M15.2 5.2l3.6 3.6M16.7 3.7a2.5 2.5 0 113.6 3.6L6.5 21H3v-3.5z" />
    </Svg>
  );
}

export function TrashIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M19 7l-.9 12.1A2 2 0 0116.1 21H7.9a2 2 0 01-2-1.9L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </Svg>
  );
}

export function CheckIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

const ACTION_PATHS: Record<string, React.ReactNode> = {
  add: <path d="M12 5v14M5 12h14" />,
  delete: <path d="M19 7l-.9 12.1A2 2 0 0116.1 21H7.9a2 2 0 01-2-1.9L5 7M4 7h16M9 7V4h6v3" />,
  bill: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  photo: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  update: <path d="M15.2 5.2l3.6 3.6M16.7 3.7a2.5 2.5 0 113.6 3.6L6.5 21H3v-3.5z" />,
  prices: <path d="M4 18l5-6 4 3 7-9M15 6h5v5" />,
  locations: <><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  edit: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
};

export function ActionIcon({ action, size }: { action: string; size?: number }) {
  if (action === 'tally') return <VaultIcon size={size} />;
  return <Svg size={size}>{ACTION_PATHS[action] ?? ACTION_PATHS.edit}</Svg>;
}
