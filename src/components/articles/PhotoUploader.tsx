'use client';
import { useState, useRef, useCallback } from 'react';
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface PhotoUploaderProps {
  currentPhotoUrl?: string;
  onChange: (base64: string | null) => void;
}

export default function PhotoUploader({ currentPhotoUrl, onChange }: PhotoUploaderProps) {
  const [srcImage, setSrcImage] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    x: 10,
    y: 10,
    width: 80,
    height: 80,
  });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [showExisting, setShowExisting] = useState(true);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSrcImage(ev.target?.result as string);
      setShowExisting(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSrcImage(ev.target?.result as string);
      setShowExisting(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    // Default to centered 80% selection
    const cropWidth = 80;
    const cropHeight = (cropWidth * naturalWidth) / naturalHeight > 80
      ? Math.round(cropWidth * naturalHeight / naturalWidth)
      : 80;
    setCrop({
      unit: '%',
      x: (100 - cropWidth) / 2,
      y: (100 - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    });
  }, []);

  const applyCrop = useCallback(() => {
    const img = imgRef.current;
    if (!img || !completedCrop) return;

    const canvas = document.createElement('canvas');
    const scaleX = img.naturalWidth / img.width;
    const scaleY = img.naturalHeight / img.height;

    canvas.width = completedCrop.width * scaleX;
    canvas.height = completedCrop.height * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      img,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    onChange(dataUrl);
    setSrcImage(null);
  }, [completedCrop, onChange]);

  const handleRemove = useCallback(() => {
    setSrcImage(null);
    setShowExisting(false);
    onChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [onChange]);

  const handleReplace = useCallback(() => {
    setShowExisting(false);
    fileInputRef.current?.click();
  }, []);

  // Show crop UI
  if (srcImage) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            onComplete={(c) => setCompletedCrop(c)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={srcImage}
              alt="Crop preview"
              onLoad={onImageLoad}
              style={{ maxHeight: '300px', width: '100%', objectFit: 'contain' }}
            />
          </ReactCrop>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={applyCrop}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
            style={{ background: 'var(--gold)', color: '#0F1623' }}
          >
            Apply Crop
          </button>
          <button
            type="button"
            onClick={() => { setSrcImage(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Show existing photo
  if (showExisting && currentPhotoUrl) {
    return (
      <div className="space-y-2">
        <div className="relative rounded-lg overflow-hidden h-40" style={{ background: 'var(--bg-secondary)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={currentPhotoUrl} alt="Current photo" className="w-full h-full object-cover" />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReplace}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
          >
            Replace Photo
          </button>
          <button
            type="button"
            onClick={handleRemove}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-80"
            style={{ background: 'var(--bg-secondary)', color: 'var(--red)', border: '1px solid var(--border)' }}
          >
            Remove Photo
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
      </div>
    );
  }

  // Upload zone
  return (
    <div>
      <div
        className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors hover:border-[var(--gold)]"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileInputRef.current?.click()}
      >
        <svg className="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Upload photo
        </span>
        <span className="text-xs" style={{ color: 'var(--text-secondary)', opacity: 0.6 }}>
          Drag & drop or click to browse
        </span>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
    </div>
  );
}
