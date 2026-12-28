'use client';
import { useEffect, useRef, useState } from 'react';

interface ConfirmDeleteDialogProps {
  open: boolean;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  busy: boolean;
  error?: string | null;
}

const LOCK_SECONDS = 1.5;

export default function ConfirmDeleteDialog({ open, itemName, onCancel, onConfirm, busy, error }: ConfirmDeleteDialogProps) {
  const [left, setLeft] = useState(0); // seconds left before Delete unlocks
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Lock Delete for the first 1.5 s after opening, and focus Cancel.
  useEffect(() => {
    if (!open) return;
    const end = Date.now() + LOCK_SECONDS * 1000;
    setLeft(Math.ceil(LOCK_SECONDS));
    const t = setInterval(() => {
      const rem = end - Date.now();
      if (rem <= 0) { setLeft(0); clearInterval(t); } else setLeft(Math.ceil(rem / 1000));
    }, 100);
    cancelRef.current?.focus();
    return () => clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  const locked = left > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}
    >
      <div
        role="alertdialog" aria-modal="true"
        aria-labelledby="confirm-delete-title" aria-describedby="confirm-delete-desc"
        className="w-full max-w-sm space-y-4 rounded-xl border p-6"
        style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
      >
        <h3 id="confirm-delete-title" className="text-base font-semibold" style={{ color: 'var(--text)' }}>Delete article?</h3>
        <p id="confirm-delete-desc" className="text-sm" style={{ color: 'var(--muted)' }}>
          <b style={{ color: 'var(--text)' }}>{itemName}</b> will be removed from the register. You can only get it back from the johri.data git history.
        </p>
        {error && <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
        <div className="flex justify-between gap-6 pt-2">
          <button
            ref={cancelRef} type="button" onClick={onCancel} disabled={busy}
            className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50"
            style={{ background: 'var(--base)', color: 'var(--text)', borderColor: 'var(--line)' }}
          >
            Cancel
          </button>
          <button
            type="button" onClick={() => { if (!locked && !busy) void onConfirm(); }} disabled={locked || busy}
            className="rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
            style={{ background: 'var(--danger)', color: 'var(--base)' }}
          >
            {busy ? 'Deleting…' : locked ? `Delete (${left})` : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
