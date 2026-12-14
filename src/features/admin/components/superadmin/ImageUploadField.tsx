import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { apiUploadImage, ApiError, type UploadFeature } from '../../../../lib/adminApi';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { optimizeImage } from '../../../../lib/imageOptimize';

import { useSnackbarStore } from '../../../../store/useSnackbarStore';

// Reusable file-upload-to-URL field for the four portfolio image spots
// (profile photo, tool logo, project thumbnail, endorsement photo). Uploads
// through /api/upload (Vercel Blob) and writes the returned URL back via
// onChange — the rest of the form only ever deals with a URL string, same as
// mentor.avatar / topic.image today.
// Raw-file cap is generous (source photos can be large) — the real size
// limit is enforced after optimizeImage resizes/re-encodes to WebP, since
// that's the number that actually hits Blob storage.
const MAX_RAW_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

interface ImageUploadFieldProps {
  label: string;
  value: string | undefined;
  onChange: (url: string | undefined) => void;
  /** Blob storage folder to group this upload under — see FOLDER_BY_FEATURE in api/upload.ts. */
  feature: UploadFeature;
  /** Target width (px) to downscale to before upload — match the largest on-page display size (~2-3x for retina). */
  maxWidth: number;
  /** Recommended aspect ratio/size shown above the upload buttons, e.g. "Rasio 1:1, mis. 480×480px". */
  ratioHint: string;
  shape?: 'square' | 'circle' | 'rounded-md';
  fallbackSrc?: string;
  /** 'contain' for logos/marks that shouldn't be cropped (default 'cover'). */
  objectFit?: 'cover' | 'contain';
  /** 'natural': wider preview at the image's own aspect ratio (thumbnails, covers), stacked above the buttons. Default: 80px square crop. */
  preview?: 'square' | 'natural';
}

const ImageUploadField: React.FC<ImageUploadFieldProps> = ({ label, value, onChange, feature, maxWidth, ratioHint, shape = 'square', fallbackSrc, objectFit = 'cover', preview = 'square' }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file || !token) return;
    setError(null);
    if (!ALLOWED_TYPES.has(file.type)) {
      const msg = 'Format harus PNG, JPEG, WEBP, atau GIF.';
      setError(msg);
      showSnackbar(msg, 'error');
      return;
    }
    if (file.size > MAX_RAW_BYTES) {
      const msg = `Ukuran file asli maksimal ${MAX_RAW_BYTES / (1024 * 1024)}MB.`;
      setError(msg);
      showSnackbar(msg, 'error');
      return;
    }
    setUploading(true);
    try {
      const optimized = await optimizeImage(file, maxWidth);
      const approxBytes = Math.ceil((optimized.dataBase64.length * 3) / 4);
      if (approxBytes > MAX_UPLOAD_BYTES) {
        const msg = `Gambar masih terlalu besar setelah dioptimasi (maks ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB). Coba gambar lain.`;
        setError(msg);
        showSnackbar(msg, 'error');
        return;
      }
      const { url } = await apiUploadImage(
        { filename: optimized.filename, contentType: optimized.contentType, dataBase64: optimized.dataBase64, feature },
        token
      );
      setBroken(false);
      onChange(url);
      showSnackbar('Gambar berhasil diunggah!', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal upload gambar.';
      setError(msg);
      showSnackbar(msg, 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-lg';
  const fitClass = objectFit === 'contain' ? 'object-contain p-1.5' : 'object-cover';
  const natural = preview === 'natural';
  const shown = value && !broken ? value : fallbackSrc;
  const pick = () => { if (!uploading) inputRef.current?.click(); };

  // One bordered box: preview, then the actions and the size hint. The whole
  // box accepts a dropped file; an empty preview opens the file picker.
  const previewEl = (
    <button
      type="button"
      onClick={pick}
      aria-label={value ? `Ganti ${label.toLowerCase()}` : `Unggah ${label.toLowerCase()}`}
      className={`group relative shrink-0 overflow-hidden border bg-ld-cloud cursor-pointer p-0 ${radius} ${
        shown ? 'border-ld-frost' : 'border-dashed border-ld-ash hover:border-ld-violet'
      } ${natural ? 'w-full aspect-video' : 'w-[72px] h-[72px]'}`}
    >
      {shown ? (
        <img src={shown} alt="" onError={() => setBroken(true)} className={`w-full h-full ${natural ? 'object-cover' : fitClass}`} />
      ) : (
        <span className="w-full h-full flex flex-col items-center justify-center gap-1 text-ld-fog group-hover:text-ld-violet transition-colors">
          <ImagePlus size={natural ? 24 : 20} />
          {natural && <span className="text-xs font-medium">Klik atau tarik gambar ke sini</span>}
        </span>
      )}
      {uploading && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/70">
          <Loader2 size={20} className="animate-spin text-ld-violet" />
        </span>
      )}
    </button>
  );

  const actions = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={pick}
        disabled={uploading}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        <Upload size={13} />
        {uploading ? 'Mengunggah…' : value ? 'Ganti' : 'Unggah'}
      </button>
      {value && (
        <button
          type="button"
          onClick={() => { onChange(undefined); setBroken(false); showSnackbar('Gambar berhasil dihapus.', 'info'); }}
          aria-label={`Hapus ${label.toLowerCase()}`}
          title="Hapus gambar"
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-ld-frost bg-white text-ld-fog hover:text-red-500 hover:border-red-200 cursor-pointer transition-colors"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );

  const hint = <span className="text-[11px] leading-snug text-ld-fog">{ratioHint}. PNG, JPG, atau WEBP.</span>;

  return (
    <div className="block">
      <span className="block text-xs font-medium text-ld-graphite mb-1.5">{label}</span>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`rounded-xl border bg-white p-2.5 transition-colors ${dragOver ? 'border-ld-violet bg-ld-lilac/30' : 'border-ld-frost'} ${
          natural ? 'flex flex-col gap-2.5' : 'flex items-center gap-3'
        }`}
      >
        {previewEl}
        {natural ? (
          <div className="flex items-center justify-between gap-3 px-0.5">
            {hint}
            {actions}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 min-w-0">
            {actions}
            {hint}
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={[...ALLOWED_TYPES].join(',')}
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>
      {error && <p className="text-xs text-red-500 mt-1.5" role="alert">{error}</p>}
    </div>
  );
};

export default ImageUploadField;
