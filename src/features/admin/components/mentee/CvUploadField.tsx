import React, { useRef, useState } from 'react';
import { ExternalLink, Loader2, Trash2, Upload } from 'lucide-react';
import { GlassCvIcon } from '../../../../components/illustration/GlassProgramIcons';
import { apiUploadImage, ApiError } from '../../../../lib/adminApi';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { fileNameFromUrl } from '../../../../lib/fileNameFromUrl';

// CV upload field (portfolio profile, Profile page) — same /api/upload flow as
// ImageUploadField, but restricted to PDF only. The CV is one file per
// account: the portfolio and the Profile page show the same one.
const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPE = 'application/pdf';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

interface CvUploadFieldProps {
  label: string;
  value: string | undefined;
  onChange: (url: string | undefined) => void;
  /** Line under the field (e.g. where else this CV shows). */
  hint?: string;
  /** Parent still saving the new value: keeps the buttons busy. */
  saving?: boolean;
}

const CvUploadField: React.FC<CvUploadFieldProps> = ({ label, value, onChange, hint, saving = false }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file || !token) return;
    setError(null);
    if (file.type !== ALLOWED_TYPE) {
      setError('Format harus PDF.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`Ukuran maksimal ${MAX_BYTES / (1024 * 1024)}MB.`);
      return;
    }
    setUploading(true);
    try {
      const dataBase64 = await readFileAsBase64(file);
      const { url } = await apiUploadImage({ filename: file.name, contentType: file.type, dataBase64, feature: 'cv' }, token);
      onChange(url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal upload CV.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const [dragOver, setDragOver] = useState(false);
  const busy = uploading || saving;
  const pick = () => { if (!busy) inputRef.current?.click(); };

  return (
    <div className="block">
      <span className="block text-xs font-medium text-ld-graphite mb-1.5">{label}</span>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`flex items-center gap-3 rounded-xl border bg-white p-2.5 transition-colors ${dragOver ? 'border-ld-violet bg-ld-lilac/30' : 'border-ld-frost'}`}
      >
        <button
          type="button"
          onClick={pick}
          aria-label={value ? 'Ganti CV' : 'Unggah CV'}
          className={`relative w-[72px] h-[72px] shrink-0 rounded-lg border flex items-center justify-center cursor-pointer p-0 transition-colors ${
            value ? 'border-ld-frost bg-ld-lilac/50 text-ld-violet' : 'border-dashed border-ld-ash bg-ld-cloud text-ld-fog hover:border-ld-violet hover:text-ld-violet'
          }`}
        >
          {busy ? <Loader2 size={20} className="animate-spin text-ld-violet" /> : <GlassCvIcon size={value ? 44 : 38} className={value ? '-mt-2' : 'opacity-50 grayscale'} />}
          {value && !busy && <span className="absolute bottom-1.5 px-1 rounded bg-ld-violet text-[9px] font-bold leading-[14px] text-white">PDF</span>}
        </button>
        <div className="flex flex-col gap-1.5 min-w-0">
          {value ? (
            <a href={value} target="_blank" rel="noopener noreferrer" title={fileNameFromUrl(value)} className="inline-flex items-center gap-1 max-w-full text-xs font-medium text-ld-violet hover:underline">
              <span className="truncate">{fileNameFromUrl(value)}</span> <ExternalLink size={11} className="shrink-0" />
            </a>
          ) : null}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={pick}
              disabled={busy}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              <Upload size={13} />
              {uploading ? 'Mengunggah…' : saving ? 'Menyimpan…' : value ? 'Ganti' : 'Unggah CV'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                disabled={busy}
                aria-label="Hapus CV"
                title="Hapus CV"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-ld-frost bg-white text-ld-fog hover:text-red-500 hover:border-red-200 cursor-pointer transition-colors"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
          <span className="text-[11px] leading-snug text-ld-fog">PDF, maksimal {MAX_BYTES / (1024 * 1024)}MB.{hint ? ` ${hint}` : ''}</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>
      {error && <p className="text-xs text-red-500 mt-1.5" role="alert">{error}</p>}
    </div>
  );
};

export default CvUploadField;
