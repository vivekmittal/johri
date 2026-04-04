'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Article, ArticleWithValue, MetalComponent, MetalType } from '@/types';
import PhotoUploader from './PhotoUploader';

interface ArticleEditorModalProps {
  article?: ArticleWithValue | null;
  onSave: (saved: ArticleWithValue) => void;
  onClose: () => void;
}

const TYPE_OPTIONS = [
  'pendant', 'chain', 'earrings', 'ring', 'coin',
  'bracelet', 'bangle', 'necklace', 'anklet', 'nose-pin',
];

const METAL_OPTIONS: MetalType[] = ['GOLD', 'SILVER', 'PLATINUM', 'DIAMOND'];
const KARAT_OPTIONS = [24, 22, 18, 14];

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-secondary)',
  borderColor: 'var(--border)',
  color: 'var(--text-primary)',
};

const inputClass = 'w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-(--gold) transition-colors';

function emptyMetal(): MetalComponent & { _id: number } {
  return { _id: Date.now() + Math.random(), metal: 'GOLD', karat: 22, weight_grams: 0 };
}

type MetalRow = MetalComponent & { _id: number };

export default function ArticleEditorModal({ article, onSave, onClose }: ArticleEditorModalProps) {
  const isEdit = Boolean(article);

  // Form state
  const [name, setName] = useState(article?.name ?? '');
  const [types, setTypes] = useState<string[]>(article?.type ?? []);
  const [purchaseDate, setPurchaseDate] = useState(article?.purchase_date ?? '');
  const [location, setLocation] = useState(article?.location ?? '');
  const [notes, setNotes] = useState(article?.notes ?? '');
  const [metals, setMetals] = useState<MetalRow[]>(() => {
    if (article?.metals?.length) {
      return article.metals.map((m, i) => ({ ...m, _id: i }));
    }
    return [emptyMetal()];
  });
  const [photoFilename, setPhotoFilename] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  // invoice: undefined = not tagged, null = no bill, string = uploaded filename
  const [invoiceFilename, setInvoiceFilename] = useState<string | null | undefined>(article?.invoice);
  const [invoiceUploading, setInvoiceUploading] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const invoiceInputRef = useRef<HTMLInputElement>(null);

  // Locations master list
  const [locations, setLocations] = useState<string[]>([]);
  const [locationMode, setLocationMode] = useState<'select' | 'new'>('select');
  const [newLocationInput, setNewLocationInput] = useState('');
  const [addingLocation, setAddingLocation] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch locations master list
  useEffect(() => {
    fetch('/api/locations')
      .then((r) => r.json())
      .then((data) => setLocations(data.locations ?? []))
      .catch(() => {});
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const toggleType = useCallback((t: string) => {
    setTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  }, []);

  const addMetal = useCallback(() => {
    setMetals((prev) => [...prev, emptyMetal()]);
  }, []);

  const removeMetal = useCallback((id: number) => {
    setMetals((prev) => prev.filter((m) => m._id !== id));
  }, []);

  const updateMetal = useCallback((id: number, updates: Partial<MetalComponent>) => {
    setMetals((prev) =>
      prev.map((m) => (m._id === id ? { ...m, ...updates } : m))
    );
  }, []);

  const handlePhotoChange = useCallback((filename: string | null) => {
    if (filename === null) {
      setPhotoFilename(null);
      setPhotoRemoved(true);
    } else {
      setPhotoFilename(filename);
      setPhotoRemoved(false);
    }
  }, []);

  const handleAddLocation = useCallback(async () => {
    const trimmed = newLocationInput.trim();
    if (!trimmed) return;
    setAddingLocation(true);
    try {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: trimmed }),
      });
      const data = await res.json();
      setLocations(data.locations ?? []);
      setLocation(trimmed);
      setLocationMode('select');
      setNewLocationInput('');
    } catch {
      // ignore
    } finally {
      setAddingLocation(false);
    }
  }, [newLocationInput]);

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (types.length === 0) {
      setError('Select at least one type.');
      return;
    }
    if (!location.trim()) {
      setError('Location is required.');
      return;
    }

    setSaving(true);
    setError(null);

    // Build metals array (strip _id)
    const cleanMetals: MetalComponent[] = metals.map(({ _id, ...rest }) => {
      void _id;
      return rest;
    });

    // Resolve the photo field:
    //   - photoFilename: a new photo was uploaded this session
    //   - photoRemoved: user explicitly removed the photo
    //   - otherwise: keep existing photo reference
    const resolvedPhoto = photoFilename ?? (photoRemoved ? undefined : article?.photo);

    const payload = {
      article: {
        id: article?.id ?? '',
        name: name.trim(),
        type: types,
        purchase_date: purchaseDate,
        purchase_price: cleanMetals.reduce((s, m) => s + (m.purchase_price ?? 0), 0),
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        metals: cleanMetals,
        photo: resolvedPhoto,
        invoice: invoiceFilename,
      },
    };

    try {
      let res: Response;
      if (isEdit && article?.id) {
        res = await fetch(`/api/articles/${article.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Save failed');
      }

      const saved: ArticleWithValue = await res.json();
      onSave(saved);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSaving(false);
    }
  }, [name, types, purchaseDate, location, notes, metals, photoFilename, photoRemoved, invoiceFilename, article, isEdit, onSave]);

  const handleInvoiceUpload = useCallback(async (file: File) => {
    setInvoiceUploading(true);
    setInvoiceError(null);
    try {
      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `invoice-${Date.now()}`;
      const formData = new FormData();
      formData.append('invoice', file, file.name);
      formData.append('name', slug);
      const res = await fetch('/api/invoices/upload', { method: 'POST', body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Upload failed');
      }
      const { filename } = await res.json();
      setInvoiceFilename(filename);
    } catch (err) {
      setInvoiceError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setInvoiceUploading(false);
    }
  }, [name]);

  const currentPhotoUrl = !photoRemoved && !photoFilename && article?.photo ? `/api/photos/${article.photo}` : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-2xl rounded-xl flex flex-col"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isEdit ? 'Edit Article' : 'Add Article'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg transition-opacity hover:opacity-70"
            style={{ color: 'var(--text-secondary)' }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Name <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Gold Necklace"
              className={inputClass}
              style={inputStyle}
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              Type <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {TYPE_OPTIONS.map((t) => (
                <label key={t} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={types.includes(t)}
                    onChange={() => toggleType(t)}
                    className="accent-(--gold)"
                  />
                  <span className="text-sm capitalize" style={{ color: 'var(--text-primary)' }}>{t}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Purchase Date */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Purchase Date
            </label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Location <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            {locationMode === 'select' ? (
              <select
                value={location}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setLocationMode('new');
                    setLocation('');
                  } else {
                    setLocation(e.target.value);
                  }
                }}
                className={inputClass}
                style={inputStyle}
              >
                <option value="">Select a location…</option>
                {locations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
                <option value="__new__">+ Add new location…</option>
              </select>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocationInput}
                  onChange={(e) => setNewLocationInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddLocation(); }}
                  placeholder="New location name"
                  autoFocus
                  className={`flex-1 ${inputClass}`}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={handleAddLocation}
                  disabled={addingLocation || !newLocationInput.trim()}
                  className="px-3 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ background: 'var(--gold)', color: '#0F1623' }}
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => { setLocationMode('select'); setNewLocationInput(''); }}
                  className="px-3 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Metal Composition */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Metal Composition
              </label>
              <button
                type="button"
                onClick={addMetal}
                className="text-xs px-3 py-1 rounded-lg font-medium transition-opacity hover:opacity-80"
                style={{ background: 'var(--bg-secondary)', color: 'var(--gold)', border: '1px solid var(--border)' }}
              >
                + Add Metal
              </button>
            </div>

            <div className="space-y-3">
              {metals.map((metal) => (
                <div
                  key={metal._id}
                  className="rounded-lg p-3 space-y-2"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={metal.metal}
                      onChange={(e) => updateMetal(metal._id, { metal: e.target.value as MetalType })}
                      className={`flex-1 ${inputClass}`}
                      style={inputStyle}
                    >
                      {METAL_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeMetal(metal._id)}
                      className="p-1.5 rounded-lg transition-opacity hover:opacity-70"
                      style={{ color: 'var(--red)' }}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  {metal.metal === 'GOLD' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Karat</label>
                        <select
                          value={metal.karat ?? 22}
                          onChange={(e) => updateMetal(metal._id, { karat: parseInt(e.target.value) })}
                          className={inputClass}
                          style={inputStyle}
                        >
                          {KARAT_OPTIONS.map((k) => (
                            <option key={k} value={k}>{k}K</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Weight (grams)</label>
                        <input
                          type="number"
                          value={metal.weight_grams ?? ''}
                          onChange={(e) => updateMetal(metal._id, { weight_grams: parseFloat(e.target.value) || 0 })}
                          placeholder="0"
                          min="0"
                          step="0.001"
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  )}

                  {metal.metal === 'SILVER' && (
                    <div>
                      <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Weight (grams)</label>
                      <input
                        type="number"
                        value={metal.weight_grams ?? ''}
                        onChange={(e) => updateMetal(metal._id, { weight_grams: parseFloat(e.target.value) || 0 })}
                        placeholder="0"
                        min="0"
                        step="0.001"
                        className={inputClass}
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {metal.metal === 'PLATINUM' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Purity (%)</label>
                        <input
                          type="number"
                          value={metal.purity ?? ''}
                          onChange={(e) => updateMetal(metal._id, { purity: parseFloat(e.target.value) || 0 })}
                          placeholder="95"
                          min="0"
                          max="100"
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Weight (grams)</label>
                        <input
                          type="number"
                          value={metal.weight_grams ?? ''}
                          onChange={(e) => updateMetal(metal._id, { weight_grams: parseFloat(e.target.value) || 0 })}
                          placeholder="0"
                          min="0"
                          step="0.001"
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  )}

                  {metal.metal === 'DIAMOND' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Clarity</label>
                        <input
                          type="text"
                          value={metal.clarity ?? ''}
                          onChange={(e) => updateMetal(metal._id, { clarity: e.target.value })}
                          placeholder="e.g. VVS, VS, SI"
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Weight (carats)</label>
                        <input
                          type="number"
                          value={metal.weight_carats ?? ''}
                          onChange={(e) => updateMetal(metal._id, { weight_carats: parseFloat(e.target.value) || 0 })}
                          placeholder="0"
                          min="0"
                          step="0.01"
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  )}

                  {/* Purchase price for this metal */}
                  <div>
                    <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Amount Paid (INR)
                    </label>
                    <input
                      type="number"
                      value={metal.purchase_price ?? ''}
                      onChange={(e) => updateMetal(metal._id, { purchase_price: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      min="0"
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Derived total */}
            {metals.length > 0 && (
              <div className="flex justify-end mt-2">
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Total paid:&nbsp;
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    ₹{metals.reduce((s, m) => s + (m.purchase_price ?? 0), 0).toLocaleString('en-IN')}
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Photo */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Photo
            </label>
            <PhotoUploader articleName={name} currentPhotoUrl={currentPhotoUrl} onChange={handlePhotoChange} />
          </div>

          {/* Invoice */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Invoice / Bill
            </label>

            {/* Has uploaded invoice */}
            {typeof invoiceFilename === 'string' && (
              <div className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  style={{ color: 'var(--green)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="flex-1 text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                  {invoiceFilename}
                </span>
                <a href={`/api/invoices/${invoiceFilename}`} target="_blank" rel="noopener noreferrer"
                  className="text-xs px-2 py-1 rounded transition-opacity hover:opacity-80"
                  style={{ color: 'var(--gold)' }}>
                  View
                </a>
                <button type="button" onClick={() => setInvoiceFilename(undefined)}
                  className="text-xs px-2 py-1 rounded transition-opacity hover:opacity-80"
                  style={{ color: 'var(--red)' }}>
                  Remove
                </button>
              </div>
            )}

            {/* Explicitly marked no bill */}
            {invoiceFilename === null && (
              <div className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  style={{ color: 'var(--red)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                <span className="flex-1 text-sm" style={{ color: 'var(--text-primary)' }}>No Bill</span>
                <button type="button" onClick={() => setInvoiceFilename(undefined)}
                  className="text-xs px-2 py-1 rounded transition-opacity hover:opacity-80"
                  style={{ color: 'var(--text-secondary)' }}>
                  Undo
                </button>
              </div>
            )}

            {/* Not tagged — show action buttons */}
            {invoiceFilename === undefined && (
              <div className="flex gap-2">
                <button type="button" disabled={invoiceUploading}
                  onClick={() => invoiceInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  {invoiceUploading ? 'Uploading…' : 'Upload Invoice'}
                </button>
                <button type="button"
                  onClick={() => setInvoiceFilename(null)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                  No Bill
                </button>
              </div>
            )}

            {invoiceError && (
              <p className="mt-1 text-xs" style={{ color: 'var(--red)' }}>{invoiceError}</p>
            )}

            <input
              ref={invoiceInputRef}
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleInvoiceUpload(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional details..."
              rows={3}
              className={`${inputClass} resize-none`}
              style={inputStyle}
            />
          </div>

          {error && (
            <div
              className="rounded-lg px-4 py-3 text-sm"
              style={{ background: 'rgba(224,82,82,0.1)', color: 'var(--red)', border: '1px solid rgba(224,82,82,0.3)' }}
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-3 px-6 py-4 flex-shrink-0"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--gold)', color: '#0F1623' }}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
