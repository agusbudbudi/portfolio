import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Trash2, Upload } from 'lucide-react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { apiUploadImage } from '../../../../../lib/adminApi';
import { optimizeImage } from '../../../../../lib/imageOptimize';
import { PRODUCT_LIMITS } from '../../../../../lib/productValidation';
import { ADMIN_BTN_SECONDARY, ADMIN_FIELD_HINT, ADMIN_INPUT_SM } from '../../shared/adminCard';
import type { ProductPreview } from '../../../../../types/commerce';

// Admin › Produk: ebook previews shown two per row under "Contoh isi" on the
// product page. Each is a cover image (kept at its own ratio, no crop), a
// title and a short description. Images are resized to 800px wide WebP in the
// browser and uploaded with /api/upload feature "product" (public Blob).

const ICON_BTN = 'p-1.5 rounded-md text-ld-fog hover:text-ld-graphite hover:bg-white cursor-pointer border-none bg-transparent disabled:opacity-30 disabled:cursor-not-allowed';
const TYPES = 'image/png,image/jpeg,image/webp';

const ProductPreviewsField: React.FC<{
  previews: ProductPreview[];
  title: string;
  onChange: (next: { previews?: ProductPreview[]; previewsTitle?: string }) => void;
}> = ({ previews, title, onChange }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<number | null>(null); // index to replace, null = add
  const [busy, setBusy] = useState<number | 'new' | null>(null);

  const setList = (next: ProductPreview[]) => onChange({ previews: next.length ? next : undefined });
  const update = (i: number, patch: Partial<ProductPreview>) => setList(previews.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const move = (i: number, to: number) => {
    if (to < 0 || to >= previews.length) return;
    const next = [...previews];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    setList(next);
  };
  const pick = (i: number | null) => { target.current = i; input.current?.click(); };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    const at = target.current;
    setBusy(at ?? 'new');
    try {
      const out = await optimizeImage(file, 800);
      const { url } = await apiUploadImage({ filename: out.filename, contentType: out.contentType, dataBase64: out.dataBase64, feature: 'product' }, token);
      if (at === null) setList([...previews, { url, title: file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ') }]);
      else update(at, { url });
      showSnackbar('Gambar diunggah. Simpan produk untuk memakainya.', 'success');
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Upload gagal.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept={TYPES} className="hidden" onChange={onFile} />
      <label className="flex flex-col gap-1 text-xs font-medium text-ld-graphite">
        Judul section
        <input
          className={ADMIN_INPUT_SM}
          value={title}
          maxLength={PRODUCT_LIMITS.previewsTitle}
          placeholder="Preview ebook di dalam kit"
          onChange={(e) => onChange({ previewsTitle: e.target.value || undefined })}
        />
      </label>
      {previews.map((p, i) => (
        <div key={`${p.url}-${i}`} className="flex gap-3 rounded-lg border border-ld-frost bg-ld-cloud/60 p-3">
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <img src={p.url} alt="" className="block w-[72px] h-auto shadow-[0_0_0_1px_rgba(26,27,37,0.1)]" />
            <button type="button" className="inline-flex items-center gap-1 p-0 text-[11px] font-medium text-ld-violet cursor-pointer border-none bg-transparent" disabled={busy !== null} onClick={() => pick(i)}>
              <Upload size={11} /> {busy === i ? 'Mengunggah…' : 'Ganti'}
            </button>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-start gap-2">
              <input
                className={`${ADMIN_INPUT_SM} flex-1`}
                value={p.title}
                maxLength={PRODUCT_LIMITS.previewTitle}
                placeholder="Judul, mis. Cheat sheet interview QA"
                aria-label={`Judul preview ${i + 1}`}
                onChange={(e) => update(i, { title: e.target.value })}
              />
              <span className="flex shrink-0 items-center gap-0.5">
                <button type="button" className={ICON_BTN} aria-label="Pindah ke atas" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={14} /></button>
                <button type="button" className={ICON_BTN} aria-label="Pindah ke bawah" disabled={i === previews.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={14} /></button>
                <button type="button" className={`${ICON_BTN} hover:text-red-600`} aria-label={`Hapus preview ${i + 1}`} onClick={() => setList(previews.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
              </span>
            </div>
            <textarea
              className={`${ADMIN_INPUT_SM} leading-relaxed`}
              rows={3}
              value={p.description ?? ''}
              maxLength={PRODUCT_LIMITS.previewDescription}
              placeholder="Deskripsi singkat isi ebook (opsional)"
              aria-label={`Deskripsi preview ${i + 1}`}
              onChange={(e) => update(i, { description: e.target.value || undefined })}
            />
          </div>
        </div>
      ))}
      {previews.length < PRODUCT_LIMITS.previews && (
        <button type="button" className={`${ADMIN_BTN_SECONDARY} self-start inline-flex items-center gap-1.5`} disabled={busy !== null} onClick={() => pick(null)}>
          <ImagePlus size={14} /> {busy === 'new' ? 'Mengunggah…' : 'Tambah preview ebook'}
        </button>
      )}
      <p className={ADMIN_FIELD_HINT}>
        Tampil dua per baris di bawah Contoh isi. Pakai cover ebook (halaman pertama PDF), JPG/PNG/WebP; gambar tidak dipotong. Maksimal {PRODUCT_LIMITS.previews}.
      </p>
    </div>
  );
};

export default ProductPreviewsField;
