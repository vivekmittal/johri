'use client';
import { useState, useCallback, useMemo } from 'react';
import { ArticleWithValue } from '@/types';
import ArticleCard from './ArticleCard';
import ArticleEditorModal from './ArticleEditorModal';

interface ArticlesManagerProps {
  initialArticles: ArticleWithValue[];
}

export default function ArticlesManager({ initialArticles }: ArticlesManagerProps) {
  const [articles, setArticles] = useState<ArticleWithValue[]>(initialArticles);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleWithValue | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  const locations = useMemo(() => {
    const locs = articles.map((a) => a.location).filter((l): l is string => !!l);
    return Array.from(new Set(locs)).sort();
  }, [articles]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return articles.filter((a) => {
      if (locationFilter && a.location !== locationFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.type.some((t) => t.toLowerCase().includes(q)) ||
        (a.location ?? '').toLowerCase().includes(q) ||
        (a.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [articles, search, locationFilter]);

  const handleAddClick = useCallback(() => {
    setEditingArticle(null);
    setEditorOpen(true);
  }, []);

  const handleEdit = useCallback((article: ArticleWithValue) => {
    setEditingArticle(article);
    setEditorOpen(true);
  }, []);

  const handleSave = useCallback((saved: ArticleWithValue) => {
    setArticles((prev) => {
      const idx = prev.findIndex((a) => a.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
    setEditorOpen(false);
    setEditingArticle(null);
  }, []);

  const handleCloseEditor = useCallback(() => {
    setEditorOpen(false);
    setEditingArticle(null);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/articles/${deleteConfirm}`, { method: 'DELETE' });
      if (res.ok) {
        setArticles((prev) => prev.filter((a) => a.id !== deleteConfirm));
      }
    } catch {
      // silent fail
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
    }
  }, [deleteConfirm]);

  const deleteTarget = deleteConfirm ? articles.find((a) => a.id === deleteConfirm) : null;

  return (
    <div>
      {/* Action bar */}
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        {/* Search */}
        <div className="flex-1 min-w-[180px] relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
            style={{ color: 'var(--text-secondary)' }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, type, location…"
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm outline-none"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {/* Location filter */}
        {locations.length > 0 && (
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              color: locationFilter ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={handleAddClick}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 whitespace-nowrap"
          style={{ background: 'var(--gold)', color: '#0F1623' }}
        >
          + Add Article
        </button>
      </div>

      {/* Grid */}
      {articles.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            No articles yet. Click &quot;Add Article&quot; to add your first piece.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <p style={{ color: 'var(--text-secondary)' }}>No articles match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onEdit={() => handleEdit(article)}
              onDelete={() => setDeleteConfirm(article.id)}
            />
          ))}
        </div>
      )}

      {/* Editor modal */}
      {editorOpen && (
        <ArticleEditorModal
          article={editingArticle}
          onSave={handleSave}
          onClose={handleCloseEditor}
        />
      )}

      {/* Delete confirm dialog */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
        >
          <div
            className="w-full max-w-sm rounded-xl p-6 space-y-4"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Delete Article
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Are you sure you want to delete{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {deleteTarget?.name ?? deleteConfirm}
              </span>
              ? This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ background: 'var(--red)', color: '#fff' }}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
