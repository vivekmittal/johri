'use client';
import { useState, useCallback } from 'react';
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
      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={handleAddClick}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {articles.map((article) => (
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
