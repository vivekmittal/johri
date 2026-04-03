'use client';
import { useState, useRef, useCallback } from 'react';
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface PhotoUploaderProps {
  articleName: string;
  currentPhotoUrl?: string;
  onChange: (filename: string | null) => void;
}

function dataURLtoBlob(dataURL: string): Blob {
  const [header, data] = dataURL.split(',');
  const mime = header.match(/:(.*?);/)![1];
  const binary = atob(data);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export default function PhotoUploader({ articleName, currentPhotoUrl, onChange }: PhotoUploaderProps) {
  const [srcImage, setSrcImage]           = useState<string | null>(null);
  const [previewUrl, setPreviewUrl]       = useState<string | null>(null); // after successful upload
  const [crop, setCrop]                   = useState<Crop>({ unit: '%', x: 10, y: 10, width: 80, height: 80 });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [uploading, setUploading]         = useState(false);
  const [uploadError, setUploadError]     = useState<string | null>(null);
  const [showExisting, setShowExisting]   = useState(true);
  const imgRef      = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openFilePicker = useCallback(() => fileInputRef.current?.click(), []);

  const loadFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSrcImage(ev.target?.result as string);
      setShowExisting(false);
      setPreviewUrl(null);
      setCompletedCrop(null);
      setUploadError(null);
    };
    reader.readAsDataURL(file);
  }, []);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  }, [loadFile]);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }, [loadFile]);

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    const cropW = 80;
    const cropH = w > h ? Math.round((cropW * h) / w) : cropW;
    setCrop({ unit: '%', x: (100 - cropW) / 2, y: (100 - cropH) / 2, width: cropW, height: cropH });
  }, []);

  const applyCrop = useCallback(async () => {
    const img = imgRef.current;
    if (!img) { setUploadError('Image not ready, please try again.'); return; }

    setUploading(true);
    setUploadError(null);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');

      if (completedCrop && completedCrop.width > 0 && completedCrop.height > 0) {
        const sx = img.naturalWidth / img.width;
        const sy = img.naturalHeight / img.height;
        canvas.width  = completedCrop.width  * sx;
        canvas.height = completedCrop.height * sy;
        ctx.drawImage(img,
          completedCrop.x * sx, completedCrop.y * sy,
          completedCrop.width * sx, completedCrop.height * sy,
          0, 0, canvas.width, canvas.height
        );
      } else {
        canvas.width  = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
      }

      const dataURL = canvas.toDataURL('image/jpeg', 0.92);
      const blob = dataURLtoBlob(dataURL);

      const slug = articleName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `photo-${Date.now()}`;
      const formData = new FormData();
      formData.append('photo', blob, `${slug}.jpg`);
      formData.append('name', slug);

      const res = await fetch('/api/photos/upload', { method: 'POST', body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Upload failed (${res.status})`);
      }

      const { filename } = await res.json();
      onChange(filename);
      setSrcImage(null);
      // Show a preview of the just-uploaded photo
      setPreviewUrl(`/api/photos/${filename}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [completedCrop, articleName, onChange]);

  const handleRemove = useCallback(() => {
    setSrcImage(null);
    setPreviewUrl(null);
    setShowExisting(false);
    onChange(null);
  }, [onChange]);

  // ── Crop UI ──────────────────────────────────────────────────────────
  if (srcImage) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
          <ReactCrop crop={crop} onChange={(c) => setCrop(c)} onComplete={(c) => setCompletedCrop(c)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={srcImage}
              alt="Crop preview"
              onLoad={onImageLoad}
              style={{ maxHeight: '300px', width: '100%', objectFit: 'contain', display: 'block' }}
            />
          </ReactCrop>
        </div>
        {uploadError && <p className="text-xs" style={{ color: 'var(--red)' }}>{uploadError}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={applyCrop} disabled={uploading}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--gold)', color: '#0F1623' }}>
            {uploading ? 'Uploading…' : 'Apply & Upload'}
          </button>
          <button type="button" disabled={uploading}
            onClick={() => { setSrcImage(null); }}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // ── Uploaded preview (just uploaded this session) ─────────────────
  if (previewUrl) {
    return (
      <div className="space-y-2">
        <div className="relative rounded-lg overflow-hidden h-40" style={{ background: 'var(--bg-secondary)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Uploaded photo" className="w-full h-full object-cover" />
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium"
            style={{ background: 'rgba(0,0,0,0.6)', color: 'var(--green)' }}>
            ✓ Uploaded
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={openFilePicker}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            Replace Photo
          </button>
          <button type="button" onClick={handleRemove}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--red)', border: '1px solid var(--border)' }}>
            Remove Photo
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
      </div>
    );
  }

  // ── Existing photo (edit mode) ────────────────────────────────────
  if (showExisting && currentPhotoUrl) {
    return (
      <div className="space-y-2">
        <div className="relative rounded-lg overflow-hidden h-40" style={{ background: 'var(--bg-secondary)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={currentPhotoUrl} alt="Current photo" className="w-full h-full object-cover" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={openFilePicker}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            Replace Photo
          </button>
          <button type="button" onClick={handleRemove}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--red)', border: '1px solid var(--border)' }}>
            Remove Photo
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
      </div>
    );
  }

  // ── Upload zone ───────────────────────────────────────────────────
  return (
    <div>
      <div
        className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors hover:border-[var(--gold)]"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={openFilePicker}
      >
        <svg className="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Upload photo</span>
        <span className="text-xs" style={{ color: 'var(--text-secondary)', opacity: 0.6 }}>Drag & drop or click to browse</span>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
    </div>
  );
}
