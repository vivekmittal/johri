'use client';
import { useState, useEffect, useCallback } from 'react';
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

const inputClass = 'w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[var(--gold)] transition-colors';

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
  const [purchasePrice, setPurchasePrice] = useState<string>(
    article?.purchase_price != null ? String(article.purchase_price) : ''
  );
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

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (types.length === 0) {
      setError('Select at least one type.');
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
        purchase_price: parseFloat(purchasePrice) || 0,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        metals: cleanMetals,
        photo: resolvedPhoto,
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
  }, [name, types, purchaseDate, purchasePrice, location, notes, metals, photoFilename, photoRemoved, article, isEdit, onSave]);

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
                    className="accent-[var(--gold)]"
                  />
                  <span className="text-sm capitalize" style={{ color: 'var(--text-primary)' }}>{t}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Purchase Date + Price */}
          <div className="grid grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Purchase Price (INR)
              </label>
              <input
                type="number"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0"
                min="0"
                className={inputClass}
                style={inputStyle}
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Wearing, Locker A"
              className={inputClass}
              style={inputStyle}
            />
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
                </div>
              ))}
            </div>
          </div>

          {/* Photo */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Photo
            </label>
            <PhotoUploader articleName={name} currentPhotoUrl={currentPhotoUrl} onChange={handlePhotoChange} />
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
