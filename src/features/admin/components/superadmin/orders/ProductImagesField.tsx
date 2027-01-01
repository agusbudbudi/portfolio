import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ImagePlus, Trash2, X } from 'lucide-react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { useFocusTrap } from '../../../../../hooks/useFocusTrap';
import { apiUploadImage } from '../../../../../lib/adminApi';
import { cropImage, cropRect, PRODUCT_IMAGE_RATIO, PRODUCT_IMAGE_TYPES, type CropState } from '../../../../../lib/imageCrop';
import { PRODUCT_LIMITS } from '../../../../../lib/productValidation';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_FIELD_HINT, ADMIN_INPUT_SM } from '../../shared/adminCard';
import type { ProductImage } from '../../../../../types/commerce';

// Admin › Produk: the product page gallery. Every picked JPG/PNG goes through
// a 16:9 crop dialog (drag to move, slider to zoom), is resized to 1600×900
// WebP in the browser, then uploaded (/api/upload feature "product").

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const ICON_BTN = 'p-1.5 rounded-md text-ld-fog hover:text-ld-graphite hover:bg-white cursor-pointer border-none bg-transparent disabled:opacity-30 disabled:cursor-not-allowed';

interface Pending { file: File; src: string; img: HTMLImageElement }

function loadImage(file: File): Promise<Pending> {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ file, src, img });
    img.onerror = () => { URL.revokeObjectURL(src); reject(new Error(`${file.name} tidak bisa dibuka.`)); };
    img.src = src;
  });
}

/** 16:9 crop of one image: drag to move the frame, slider to zoom. */
const CropDialog: React.FC<{ pending: Pending; index: number; total: number; busy: boolean; onCancel: () => void; onSave: (crop: CropState) => void }> = ({ pending, index, total, busy, onCancel, onSave }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const frameRef = useRef<HTMLDivElement>(null);
  const [crop, setCrop] = useState<CropState>({ zoom: 1, x: 0.5, y: 0.5 });
  const [frameW, setFrameW] = useState(640);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const { naturalWidth: w, naturalHeight: h } = pending.img;
  const r = cropRect(w, h, PRODUCT_IMAGE_RATIO, crop);
  const scale = frameW / r.sw;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFrameW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: crop.x, y: crop.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const spanX = (w - r.sw) * scale;
    const spanY = (h - r.sh) * scale;
    setCrop((c) => ({
      ...c,
      x: spanX > 0 ? Math.min(1, Math.max(0, d.x - (e.clientX - d.px) / spanX)) : c.x,
      y: spanY > 0 ? Math.min(1, Math.max(0, d.y - (e.clientY - d.py) / spanY)) : c.y,
    }));
  };
  const tooSmall = w < 960 || h < 540;

  return createPortal(
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-ld-onyx/50 p-4">
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Atur gambar 16:9" className="w-full max-w-3xl rounded-xl bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.3)]">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <p className="m-0 text-base font-semibold text-ld-onyx">Atur gambar 16:9{total > 1 ? ` (${index + 1} dari ${total})` : ''}</p>
            <p className="m-0 mt-0.5 text-xs text-ld-slate truncate">{pending.file.name} · {w} × {h} px. Geser gambar untuk memilih bagian yang tampil.</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Batal" className={ICON_BTN}><X size={18} /></button>
        </div>
        <div
          ref={frameRef}
          className="relative mt-4 aspect-video w-full touch-none select-none overflow-hidden rounded-lg bg-ld-cloud cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <img
            src={pending.src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-0 top-0 max-w-none"
            style={{ width: w * scale, height: h * scale, transform: `translate(${-r.sx * scale}px, ${-r.sy * scale}px)` }}
          />
        </div>
        <label className="mt-4 flex items-center gap-3 text-xs text-ld-slate">
          Zoom
          <input type="range" min={1} max={3} step={0.01} value={crop.zoom} onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))} className="flex-1 accent-[#3b9eff]" aria-label="Zoom" />
        </label>
        {tooSmall && <p className="m-0 mt-2 text-xs text-amber-700">Resolusi gambar kecil, hasilnya bisa terlihat buram. Disarankan minimal 1600 × 900 px.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onCancel} disabled={busy}>Lewati</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} onClick={() => onSave(crop)} disabled={busy}>{busy ? 'Mengunggah…' : 'Simpan gambar'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

const ProductImagesField: React.FC<{ images: ProductImage[]; productName: string; onChange: (images: ProductImage[]) => void }> = ({ images, productName, onChange }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const input = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<Pending[]>([]);
  const [queueTotal, setQueueTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const latest = useRef(images);
  latest.current = images;
  const room = PRODUCT_LIMITS.images - images.length;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const allowed = files.filter((f) => (PRODUCT_IMAGE_TYPES as readonly string[]).includes(f.type) && f.size <= MAX_SOURCE_BYTES);
    if (allowed.length < files.length) showSnackbar('Hanya JPG atau PNG, maksimal 15 MB per file.', 'error');
    const take = allowed.slice(0, room);
    if (allowed.length > room) showSnackbar(`Maksimal ${PRODUCT_LIMITS.images} gambar. ${allowed.length - room} file dilewati.`, 'error');
    const loaded = (await Promise.allSettled(take.map(loadImage))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    setQueue(loaded);
    setQueueTotal(loaded.length);
  };

  const next = () => setQueue((q) => { if (q[0]) URL.revokeObjectURL(q[0].src); return q.slice(1); });

  const save = async (crop: CropState) => {
    const current = queue[0];
    if (!current || !token) return;
    setBusy(true);
    try {
      const out = await cropImage(current.img, crop, current.file.name);
      const { url } = await apiUploadImage({ filename: out.filename, contentType: out.contentType, dataBase64: out.dataBase64, feature: 'product' }, token);
      onChange([...latest.current, { url, alt: productName }]);
      next();
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Upload gagal.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const nextList = [...images];
    const [it] = nextList.splice(from, 1);
    nextList.splice(to, 0, it);
    onChange(nextList);
  };

  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept="image/jpeg,image/png" multiple className="hidden" onChange={pick} />
      {images.length > 0 && (
        <ol className="m-0 p-0 list-none flex flex-col gap-2">
          {images.map((im, i) => (
            <li key={im.url} className="flex items-center gap-3 rounded-lg border border-ld-frost bg-ld-cloud/50 p-2">
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-white sm:w-36">
                <img src={im.url} alt={im.alt} className="h-full w-full object-cover" loading="lazy" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-ld-onyx/80 px-1.5 py-0.5 text-[10px] font-medium text-white">Cover</span>}
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <input
                  className={`${ADMIN_INPUT_SM} flex-1`}
                  value={im.alt}
                  maxLength={PRODUCT_LIMITS.imageAlt}
                  placeholder="Deskripsi gambar (alt)"
                  aria-label={`Deskripsi gambar ${i + 1}`}
                  onChange={(e) => onChange(images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                />
                <button type="button" className={ICON_BTN} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Geser ke depan"><ArrowUp size={15} /></button>
                <button type="button" className={ICON_BTN} disabled={i === images.length - 1} onClick={() => move(i, i + 1)} aria-label="Geser ke belakang"><ArrowDown size={15} /></button>
                <button type="button" className={`${ICON_BTN} hover:text-red-600`} onClick={() => onChange(images.filter((_, j) => j !== i))} aria-label="Hapus gambar"><Trash2 size={15} /></button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        disabled={room <= 0 || busy}
        onClick={() => input.current?.click()}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-ld-violet bg-transparent px-4 py-3 text-sm font-medium text-ld-violet cursor-pointer hover:bg-ld-lilac/30 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ImagePlus size={16} /> {room > 0 ? `Tambah gambar (${images.length}/${PRODUCT_LIMITS.images})` : `Maksimal ${PRODUCT_LIMITS.images} gambar`}
      </button>
      <span className={ADMIN_FIELD_HINT}>
        JPG atau PNG, dipotong ke 16:9 dan disimpan 1600 × 900 px. Disarankan 3 sampai 5 gambar; gambar pertama jadi cover dan gambar preview link bila Gambar preview kosong. Tampilkan preview isi, bukan jawaban lengkap.
      </span>
      {queue[0] && (
        <CropDialog
          key={queue[0].src}
          pending={queue[0]}
          index={queueTotal - queue.length}
          total={queueTotal}
          busy={busy}
          onCancel={next}
          onSave={save}
        />
      )}
    </div>
  );
};

export default ProductImagesField;
