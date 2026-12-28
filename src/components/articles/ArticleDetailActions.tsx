'use client';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArticleWithValue } from '@/types';
import ConfirmDeleteDialog from '@/components/ui/ConfirmDeleteDialog';
import ArticleEditorModal from './ArticleEditorModal';

interface ArticleDetailActionsProps {
  article: ArticleWithValue;
}

export default function ArticleDetailActions({ article }: ArticleDetailActionsProps) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = useCallback((saved: ArticleWithValue) => {
    setEditorOpen(false);
    // If id changed (shouldn't happen on edit, but just in case), redirect
    if (saved.id !== article.id) {
      router.push(`/articles/${saved.id}`);
    } else {
      router.refresh();
    }
  }, [article.id, router]);

  const handleDelete = useCallback(async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/articles/${article.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(String(res.status));
      router.push('/articles');
    } catch {
      setDeleteError('Could not delete. Nothing was removed. Try again.');
    } finally {
      setDeleting(false);
    }
  }, [article.id, router]);

  return (
    <>
      <div className="flex gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={() => setEditorOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
          style={{ background: 'var(--base)', color: 'var(--muted)', border: '1px solid var(--line)' }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          Edit
        </button>
        <button
          type="button"
          onClick={() => { setDeleteError(null); setDeleteConfirm(true); }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
          style={{ background: 'var(--base)', color: 'var(--danger)', border: '1px solid var(--line)' }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Delete
        </button>
      </div>

      {editorOpen && (
        <ArticleEditorModal
          article={article}
          onSave={handleSave}
          onClose={() => setEditorOpen(false)}
        />
      )}

      <ConfirmDeleteDialog
        open={deleteConfirm}
        itemName={article.name}
        onCancel={() => { setDeleteConfirm(false); setDeleteError(null); }}
        onConfirm={handleDelete}
        busy={deleting}
        error={deleteError}
      />
    </>
  );
}
