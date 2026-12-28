'use client';

import { useEffect, useState, useCallback } from 'react';
import Header from '@/components/layout/Header';

interface FileEntry {
  path: string;
  type: 'article' | 'prices' | 'tallies';
}

export default function EditorPage() {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [savedContent, setSavedContent] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [showNewFileInput, setShowNewFileInput] = useState(false);

  const isDirty = content !== savedContent;

  const fetchFiles = useCallback(async () => {
    const res = await fetch('/api/files');
    if (res.ok) {
      const data = await res.json();
      setFiles(data);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const openFile = useCallback(async (filePath: string) => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/files/content?path=${encodeURIComponent(filePath)}`);
      if (!res.ok) throw new Error('Failed to load file');
      const { content: text } = await res.json();
      setSelectedFile(filePath);
      setContent(text);
      setSavedContent(text);
      setStatus('idle');
    } catch (e) {
      setErrorMsg('Failed to load file');
      setStatus('error');
    }
  }, []);

  const saveFile = useCallback(async () => {
    if (!selectedFile) return;
    setStatus('saving');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/files/content?path=${encodeURIComponent(selectedFile)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSavedContent(content);
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setErrorMsg('Failed to save file');
      setStatus('error');
    }
  }, [selectedFile, content]);

  const createFile = useCallback(async () => {
    const trimmed = newFileName.trim();
    if (!trimmed) return;
    const filename = trimmed.startsWith('articles/')
      ? trimmed
      : `articles/${trimmed.endsWith('.yaml') ? trimmed : trimmed + '.yaml'}`;

    setErrorMsg('');
    const res = await fetch('/api/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename }),
    });
    if (res.ok) {
      await fetchFiles();
      setNewFileName('');
      setShowNewFileInput(false);
      openFile(filename);
    } else {
      const { error } = await res.json();
      setErrorMsg(error || 'Failed to create file');
    }
  }, [newFileName, fetchFiles, openFile]);

  // Ctrl+S / Cmd+S to save
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        saveFile();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [saveFile]);

  const articleFiles = files.filter((f) => f.type === 'article');
  const pricesFile = files.find((f) => f.type === 'prices');
  const talliesFile = files.find((f) => f.type === 'tallies');

  return (
    <div>
      <Header
        title="Data Editor"
        subtitle="Edit your YAML articles and price ledger directly"
      />

      <div
        className="flex rounded-xl overflow-hidden"
        style={{ border: '1px solid var(--line)', height: 'calc(100vh - 180px)', minHeight: '500px' }}
      >
        {/* File tree */}
        <div
          className="w-56 flex-shrink-0 flex flex-col"
          style={{ background: 'var(--base)', borderRight: '1px solid var(--line)' }}
        >
          {/* Prices file */}
          {pricesFile && (
            <div style={{ borderBottom: '1px solid var(--line)' }}>
              <p className="px-4 pt-3 pb-1 eyebrow" style={{ color: 'var(--muted)' }}>
                Prices
              </p>
              <FileTreeItem
                filePath={pricesFile.path}
                label="prices.ledger"
                isSelected={selectedFile === pricesFile.path}
                onClick={() => openFile(pricesFile.path)}
              />
            </div>
          )}

          {/* Tallies file */}
          {talliesFile && (
            <div style={{ borderBottom: '1px solid var(--line)' }}>
              <p className="px-4 pt-3 pb-1 eyebrow" style={{ color: 'var(--muted)' }}>
                Tallies
              </p>
              <FileTreeItem
                filePath={talliesFile.path}
                label="tallies.yaml"
                isSelected={selectedFile === talliesFile.path}
                onClick={() => openFile(talliesFile.path)}
              />
            </div>
          )}

          {/* Article files */}
          <div className="flex-1 overflow-y-auto">
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <p className="eyebrow" style={{ color: 'var(--muted)' }}>
                Articles
              </p>
              <button
                onClick={() => setShowNewFileInput((v) => !v)}
                className="text-xs px-1.5 py-0.5 rounded transition-colors hover:opacity-80"
                style={{ background: 'var(--active)', color: 'var(--cyan)' }}
                title="New article"
              >
                + New
              </button>
            </div>

            {showNewFileInput && (
              <div className="px-3 pb-2">
                <input
                  autoFocus
                  type="text"
                  placeholder="filename.yaml"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') createFile();
                    if (e.key === 'Escape') { setShowNewFileInput(false); setNewFileName(''); }
                  }}
                  className="w-full rounded px-2 py-1 text-xs outline-none"
                  style={{
                    background: 'var(--panel)',
                    border: '1px solid var(--line)',
                    color: 'var(--text)',
                  }}
                />
                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                  Press Enter to create
                </p>
              </div>
            )}

            {articleFiles.map((f) => (
              <FileTreeItem
                key={f.path}
                filePath={f.path}
                label={f.path.replace('articles/', '')}
                isSelected={selectedFile === f.path}
                onClick={() => openFile(f.path)}
              />
            ))}
          </div>
        </div>

        {/* Editor area */}
        <div className="flex-1 flex flex-col" style={{ background: 'var(--panel)' }}>
          {/* Toolbar */}
          <div
            className="flex items-center justify-between px-4 py-2 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--line)' }}
          >
            <span className="text-sm font-mono" style={{ color: selectedFile ? 'var(--text)' : 'var(--muted)' }}>
              {selectedFile || 'Select a file to edit'}
              {isDirty && selectedFile && (
                <span className="ml-2 text-xs" style={{ color: 'var(--cyan)' }}>● unsaved</span>
              )}
            </span>
            <div className="flex items-center gap-3">
              {errorMsg && (
                <span className="text-xs" style={{ color: 'var(--danger)' }}>{errorMsg}</span>
              )}
              {status === 'saved' && (
                <span className="text-xs" style={{ color: 'var(--green)' }}>Saved</span>
              )}
              <button
                onClick={saveFile}
                disabled={!selectedFile || status === 'saving' || !isDirty}
                className="text-xs px-3 py-1.5 rounded font-medium transition-all disabled:opacity-40"
                style={{ background: 'var(--cyan)', color: 'var(--base)' }}
              >
                {status === 'saving' ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>

          {/* Textarea */}
          {!selectedFile ? (
            <div className="flex-1 flex items-center justify-center">
              <p style={{ color: 'var(--muted)' }} className="text-sm">
                Select a file from the sidebar to start editing
              </p>
            </div>
          ) : status === 'loading' ? (
            <div className="flex-1 flex items-center justify-center">
              <p style={{ color: 'var(--muted)' }} className="text-sm">Loading…</p>
            </div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
              className="flex-1 w-full p-4 font-mono text-sm resize-none outline-none"
              style={{
                background: 'transparent',
                color: 'var(--text)',
                lineHeight: '1.6',
                tabSize: 2,
              }}
            />
          )}
        </div>
      </div>

      <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
        Tip: Changes are written directly to your data directory. Use Cmd+S / Ctrl+S to save.
      </p>
    </div>
  );
}

function FileTreeItem({
  filePath,
  label,
  isSelected,
  onClick,
}: {
  filePath: string;
  label: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-4 py-2 text-xs font-mono transition-colors"
      style={{
        background: isSelected ? 'var(--active)' : 'transparent',
        color: isSelected ? 'var(--cyan)' : 'var(--muted)',
        borderLeft: isSelected ? '2px solid var(--cyan)' : '2px solid transparent',
      }}
    >
      {label}
    </button>
  );
}
