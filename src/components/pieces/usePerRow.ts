'use client';
import { useSyncExternalStore } from 'react';

export const PER_ROW_OPTIONS = [3, 4, 5, 6] as const;
export type PerRow = (typeof PER_ROW_OPTIONS)[number];

const DEFAULT: PerRow = 5;
const KEY = 'johri.perRow';
const EVENT = 'johri:per-row';

// Below lg the grid steps down to 1, 2 and 3. 5 and 6 need the xl width.
const COLUMNS: Record<PerRow, string> = {
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-4 xl:grid-cols-5',
  6: 'lg:grid-cols-4 xl:grid-cols-6',
};

export const gridClass = (n: PerRow) => `grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${COLUMNS[n]}`;

// Matches gridClass and the 1440px cap of the wide page.
export const cardSizes = (n: PerRow) =>
  `(min-width: 1440px) ${Math.round(1440 / n)}px, (min-width: 1280px) ${Math.round(100 / n)}vw, ` +
  `(min-width: 1024px) ${Math.round(100 / Math.min(n, 4))}vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw`;

let chosen: PerRow | null = null; // used when localStorage is not available

function read(): PerRow {
  try {
    const n = Number(window.localStorage.getItem(KEY));
    return PER_ROW_OPTIONS.find((o) => o === n) ?? chosen ?? DEFAULT;
  } catch {
    return chosen ?? DEFAULT;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function usePerRow(): [PerRow, (n: PerRow) => void] {
  const perRow = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const set = (n: PerRow) => {
    chosen = n;
    try {
      window.localStorage.setItem(KEY, String(n));
    } catch {
      // private mode: the choice lasts until reload
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [perRow, set];
}
