import React, { useEffect, useId, useRef, useState } from 'react';
import { Lock, RefreshCw, X } from 'lucide-react';
import { GlassDocIcon, GlassUploadIcon } from '../../../components/illustration/GlassProgramIcons';
import { PAYMENT_PROOF_TYPES } from '../../../lib/portfolioReview';

// Transfer proof picker: a drop area (click or drag a file in) with the glass
// upload icon; once a file is chosen, a file card with a preview (images as a
// data: URL, which the CSP allows, PDFs as a document icon), its name and size,
// and Ganti / Hapus. Validation stays with the caller (`onPick`).

interface Props {
  file: File | null;
  error: string | null;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const ProofDropzone: React.FC<Props> = ({ file, error, onPick, onClear }) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) return;
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => { if (!cancelled) setPreview({ file, url: String(reader.result ?? '') }); };
    reader.readAsDataURL(file);
    return () => { cancelled = true; reader.abort(); };
  }, [file]);

  const previewUrl = preview && preview.file === file ? preview.url : null;
  const openPicker = () => inputRef.current?.click();

  return (
    <div>
      <label htmlFor={inputId} className="block mb-1.5 text-sm font-medium text-ld-graphite">
        Bukti transfer <span className="text-red-600" aria-hidden="true">*</span>
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={PAYMENT_PROOF_TYPES.join(',')}
        className="sr-only"
        aria-describedby={`${inputId}-hint`}
        aria-invalid={error ? true : undefined}
        onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ''; }}
      />

      {file ? (
        <div className="flex items-center gap-3.5 rounded-xl border border-[#9fd0ff] bg-[#f5faff] p-3">
          <span className="w-16 h-16 rounded-lg border border-ld-frost bg-white overflow-hidden flex items-center justify-center shrink-0">
            {previewUrl
              ? <img src={previewUrl} alt="Pratinjau bukti transfer" className="w-full h-full object-cover" />
              : <GlassDocIcon size={34} />}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-ld-onyx truncate">{file.name}</span>
            <span className="block mt-0.5 text-xs text-ld-slate">{formatSize(file.size)} · siap dikirim</span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={openPicker} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-ld-frost bg-white text-[13px] font-medium text-ld-graphite cursor-pointer hover:bg-ld-cloud">
              <RefreshCw size={14} aria-hidden="true" />Ganti
            </button>
            <button type="button" onClick={onClear} aria-label="Hapus file" className="w-9 h-9 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-white hover:text-red-600">
              <X size={16} aria-hidden="true" />
            </button>
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); onPick(e.dataTransfer.files?.[0]); }}
          className={`w-full flex flex-col items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed px-4 py-6 text-center cursor-pointer transition-colors font-[inherit] ${
            error ? 'border-red-300 bg-red-50/40' : dragging ? 'border-ld-violet bg-[#f5faff]' : 'border-ld-ash bg-white hover:border-ld-violet hover:bg-[#fafcff]'
          }`}
        >
          <span className="w-14 h-14 rounded-2xl bg-ld-cloud flex items-center justify-center"><GlassUploadIcon size={36} /></span>
          <span className="text-sm text-ld-onyx">
            <span className="font-semibold text-ld-violet">Pilih file</span> atau tarik ke sini
          </span>
          <span className="text-xs text-ld-slate">JPG, PNG, WebP atau PDF, maksimal 2 MB</span>
        </button>
      )}

      {error && <p role="alert" className="m-0 mt-1.5 text-xs text-red-600">{error}</p>}
      <p id={`${inputId}-hint`} className="m-0 mt-2 flex items-center gap-1.5 text-xs text-ld-slate">
        <Lock size={12} aria-hidden="true" />Hanya kamu dan admin yang bisa melihat file ini.
      </p>
    </div>
  );
};

export default ProofDropzone;
