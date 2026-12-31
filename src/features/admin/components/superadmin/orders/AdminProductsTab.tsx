import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import Checkbox from '../../../../../components/common/Checkbox';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { ConflictError } from '../../../../../lib/adminApi';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER, ADMIN_FORM_FOOTER } from '../../shared/adminCard';
import StatusBadge from '../../shared/StatusBadge';
import { fetchAdminProducts, saveProduct } from '../../../../orders/lib/ordersApi';
import { validateProductEdit } from '../../../../../lib/productValidation';
import { formatRupiah } from '../../../../../lib/portfolioReview';
import { productSaleState, type SaleState } from '../../../../../lib/orders';
import type { Product, ProductContent, ProductFaq, ProductStatus } from '../../../../../types/commerce';

// Admin › Penjualan › Produk: the catalog. Every field here is what the public
// product page, pricing cards and new orders read, so changes go live without a
// deploy (paid orders keep the price and terms they were made with). Type and
// fulfillment are set by code.

const FIELD = 'w-full box-border h-10 px-3 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet';
const AREA = 'w-full box-border px-3 py-2 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] leading-relaxed focus:outline-none focus:border-ld-violet';
const LABEL = 'block mb-1 text-xs font-medium text-ld-graphite';
const HINT = 'block mt-1 text-[11px] text-ld-slate';
const GROUP = 'flex flex-col gap-3 rounded-xl border border-ld-frost p-4';
const GROUP_TITLE = 'm-0 text-xs font-semibold uppercase tracking-wider text-ld-steel';

const FULFILLMENT_LABEL: Record<Product['fulfillment'], string> = {
  digital_delivery: 'Produk digital (dikirim lewat email)',
  portfolio_review: 'Review Portfolio (dikelola di menu Review)',
  mentoring_booking: 'Sesi mentoring (booking)',
};

const SALE_TONE: Record<SaleState, { label: string; tone: 'slate' | 'amber' | 'violet' | 'emerald' }> = {
  draft: { label: 'Draft', tone: 'slate' },
  upcoming: { label: 'Belum dibuka', tone: 'amber' },
  preorder: { label: 'Pre-order', tone: 'violet' },
  open: { label: 'Dijual', tone: 'emerald' },
  closed: { label: 'Ditutup', tone: 'slate' },
};

/** Public page per product, when it has one. */
const PRODUCT_PAGES: Record<string, string> = { 'interview-kit': '/kit-interview-qa' };

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** ISO ↔ <input type="datetime-local"> in the admin's own timezone (WIB for the team). */
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

const lines = (v: string[] | undefined) => (v ?? []).join('\n');
const toLines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);

const ProductForm: React.FC<{ product: Product; onSaved: (p: Product) => void; onCancel: () => void }> = ({ product, onSaved, onCancel }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [draft, setDraft] = useState<Product>(product);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const c = draft.content;
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setContent = (patch: Partial<ProductContent>) => setDraft((d) => ({ ...d, content: { ...d.content, ...patch } }));
  const faqs: ProductFaq[] = c.faqs ?? [];

  const save = async () => {
    const check = validateProductEdit(draft);
    if (!check.ok) { setErrors(check.errors); return; }
    setErrors([]);
    if (!token) return;
    setBusy(true);
    try {
      const saved = await saveProduct(draft, token);
      showSnackbar('Produk disimpan. Halaman dan harga langsung memakai isi baru.', 'success');
      onSaved(saved);
    } catch (err) {
      if (err instanceof ConflictError) {
        showSnackbar('Produk ini baru saja diubah orang lain. Muat ulang lalu ulangi perubahanmu.', 'error');
      } else {
        showSnackbar(errorText(err, 'Gagal menyimpan produk.'), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const page = PRODUCT_PAGES[product.id];
  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} flex-wrap`}>
        <div className="flex-1 min-w-[200px]">
          <h2 className="m-0 text-base font-semibold text-ld-onyx">{product.name}</h2>
          <p className="m-0 text-xs text-ld-slate">{product.id} · {FULFILLMENT_LABEL[product.fulfillment]}</p>
        </div>
        {page && (
          <a href={page} target="_blank" rel="noopener noreferrer" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5 no-underline`}>
            <ExternalLink size={14} aria-hidden="true" />Lihat halaman{draft.status === 'draft' ? ' (pratinjau)' : ''}
          </a>
        )}
      </div>
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-4`}>
        {errors.length > 0 && (
          <ul role="alert" className="m-0 pl-5 rounded-lg border border-red-200 bg-red-50 py-2 pr-3 text-sm text-red-800">
            {errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}

        <div className={GROUP}>
          <p className={GROUP_TITLE}>Produk dan harga</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className={LABEL}>Nama</span><input className={FIELD} value={draft.name} onChange={(e) => set('name', e.target.value)} /></label>
            <div>
              <span className={LABEL}>Status</span>
              <Select value={draft.status} onChange={(v) => set('status', v as ProductStatus)} options={[{ value: 'draft', label: 'Draft (tersembunyi)' }, { value: 'active', label: 'Aktif' }, { value: 'archived', label: 'Diarsipkan' }]} />
            </div>
            <label><span className={LABEL}>Harga (Rp)</span><input className={FIELD} type="number" min={0} step={1000} value={draft.price} onChange={(e) => set('price', Number(e.target.value))} /></label>
            <label><span className={LABEL}>Harga coret (Rp, opsional)</span><input className={FIELD} type="number" min={0} step={1000} value={draft.compareAtPrice ?? ''} onChange={(e) => set('compareAtPrice', e.target.value === '' ? null : Number(e.target.value))} /></label>
            <label><span className={LABEL}>Satuan</span><input className={FIELD} value={draft.unit ?? ''} placeholder="/ sesi, sekali bayar" onChange={(e) => set('unit', e.target.value || null)} /></label>
            <label><span className={LABEL}>Urutan tampil</span><input className={FIELD} type="number" value={draft.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} /></label>
          </div>
          <Checkbox checked={draft.maxPerUser === 1} onChange={(v) => set('maxPerUser', v ? 1 : null)} description="Satu pesanan aktif atau lunas per akun (cocok untuk kit).">
            Batasi 1 per akun
          </Checkbox>
          {draft.variants.length > 0 && (
            <p className="m-0 text-xs text-ld-slate">Varian: {draft.variants.map((v) => `${v.label} ${formatRupiah(v.price)}`).join(', ')}</p>
          )}
        </div>

        {draft.fulfillment === 'digital_delivery' && (
          <div className={GROUP}>
            <p className={GROUP_TITLE}>Jadwal dan pengiriman</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={LABEL}>Penjualan dibuka</span><input className={FIELD} type="datetime-local" value={toLocalInput(draft.saleStartsAt)} onChange={(e) => set('saleStartsAt', fromLocalInput(e.target.value))} /><span className={HINT}>Kosong = langsung saat status Aktif.</span></label>
              <label><span className={LABEL}>Penjualan ditutup</span><input className={FIELD} type="datetime-local" value={toLocalInput(draft.saleEndsAt)} onChange={(e) => set('saleEndsAt', fromLocalInput(e.target.value))} /><span className={HINT}>Kosong = tidak ditutup.</span></label>
              <label><span className={LABEL}>Pre-order sampai</span><input className={FIELD} type="datetime-local" value={toLocalInput(draft.preorderUntil)} onChange={(e) => set('preorderUntil', fromLocalInput(e.target.value))} /><span className={HINT}>Sebelum tanggal ini pesanan tercatat sebagai pre-order.</span></label>
              <label><span className={LABEL}>Tanggal kirim pre-order</span><input className={FIELD} type="date" value={draft.deliveryDate ?? ''} onChange={(e) => set('deliveryDate', e.target.value || null)} /></label>
            </div>
            <label>
              <span className={LABEL}>Link pengiriman (rahasia)</span>
              <input className={FIELD} value={draft.deliveryUrl ?? ''} placeholder="https://…" onChange={(e) => set('deliveryUrl', e.target.value || null)} />
              <span className={HINT}>Dikirim ke email pembeli saat kamu menekan Kirim di menu Pesanan. Tidak pernah tampil di halaman publik.</span>
            </label>
          </div>
        )}

        <div className={GROUP}>
          <p className={GROUP_TITLE}>Isi halaman</p>
          <label><span className={LABEL}>Judul halaman</span><input className={FIELD} value={c.headline ?? ''} onChange={(e) => setContent({ headline: e.target.value })} /></label>
          <label><span className={LABEL}>Deskripsi singkat</span><textarea className={AREA} rows={2} value={c.subheadline ?? ''} onChange={(e) => setContent({ subheadline: e.target.value })} /></label>
          {draft.fulfillment === 'digital_delivery' ? (
            <>
              <label><span className={LABEL}>Yang kamu dapat (satu per baris)</span><textarea className={AREA} rows={4} value={lines(c.includes)} onChange={(e) => setContent({ includes: e.target.value.split('\n') })} onBlur={(e) => setContent({ includes: toLines(e.target.value) })} /></label>
              <label><span className={LABEL}>Catatan di bawah harga (satu per baris)</span><textarea className={AREA} rows={2} value={lines(c.notes)} onChange={(e) => setContent({ notes: e.target.value.split('\n') })} onBlur={(e) => setContent({ notes: toLines(e.target.value) })} /></label>
              <label><span className={LABEL}>Label tombol</span><input className={FIELD} value={c.ctaLabel ?? ''} placeholder="Pre-order kit" onChange={(e) => setContent({ ctaLabel: e.target.value })} /></label>
              <Checkbox checked={!!c.askInterviewWindow} onChange={(v) => setContent({ askInterviewWindow: v || undefined })} description="Pembeli bisa memilih kapan interview-nya (opsional).">
                Tanya jadwal interview
              </Checkbox>
            </>
          ) : (
            <>
              <label><span className={LABEL}>Fitur di kartu harga (satu per baris)</span><textarea className={AREA} rows={4} value={lines(c.features)} onChange={(e) => setContent({ features: e.target.value.split('\n') })} onBlur={(e) => setContent({ features: toLines(e.target.value) })} /></label>
              <label><span className={LABEL}>Label tombol</span><input className={FIELD} value={c.ctaLabel ?? ''} onChange={(e) => setContent({ ctaLabel: e.target.value })} /></label>
              <Checkbox checked={!!c.highlighted} onChange={(v) => setContent({ highlighted: v || undefined })}>Tandai sebagai pilihan direkomendasikan</Checkbox>
            </>
          )}
        </div>

        {draft.fulfillment === 'digital_delivery' && (
          <div className={GROUP}>
            <p className={GROUP_TITLE}>Contoh isi</p>
            <label><span className={LABEL}>Judul kecil</span><input className={FIELD} value={c.sample?.title ?? ''} placeholder="Contoh isi kit" onChange={(e) => setContent({ sample: { title: e.target.value, question: c.sample?.question ?? '', answer: c.sample?.answer ?? [] } })} /></label>
            <label><span className={LABEL}>Pertanyaan</span><input className={FIELD} value={c.sample?.question ?? ''} onChange={(e) => setContent({ sample: { title: c.sample?.title ?? '', question: e.target.value, answer: c.sample?.answer ?? [] } })} /></label>
            <label>
              <span className={LABEL}>Jawaban (paragraf dipisah baris kosong)</span>
              <textarea
                className={AREA}
                rows={8}
                value={(c.sample?.answer ?? []).join('\n\n')}
                onChange={(e) => setContent({ sample: { title: c.sample?.title ?? '', question: c.sample?.question ?? '', answer: e.target.value.split(/\n\s*\n/) } })}
              />
            </label>
          </div>
        )}

        {draft.fulfillment === 'digital_delivery' && (
          <div className={GROUP}>
            <p className={GROUP_TITLE}>Pertanyaan umum</p>
            {faqs.map((f, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-lg border border-ld-frost p-3">
                <input className={FIELD} value={f.question} placeholder="Pertanyaan" onChange={(e) => setContent({ faqs: faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)) })} />
                <textarea className={AREA} rows={3} value={f.answer} placeholder="Jawaban" onChange={(e) => setContent({ faqs: faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) })} />
                <button type="button" className={`${ADMIN_BTN_SECONDARY} self-start inline-flex items-center gap-1.5 text-red-600`} onClick={() => setContent({ faqs: faqs.filter((_, j) => j !== i) })}>
                  <Trash2 size={14} aria-hidden="true" />Hapus
                </button>
              </div>
            ))}
            <button type="button" className={`${ADMIN_BTN_SECONDARY} self-start inline-flex items-center gap-1.5`} onClick={() => setContent({ faqs: [...faqs, { question: '', answer: '' }] })}>
              <Plus size={14} aria-hidden="true" />Tambah pertanyaan
            </button>
          </div>
        )}

        <div className={ADMIN_FORM_FOOTER}>
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onCancel}>Batal</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan produk'}</button>
        </div>
      </div>
    </div>
  );
};

const AdminProductsTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [now] = useState(() => Date.now());

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminProducts(token).then(setProducts).catch((err) => setError(errorText(err, 'Gagal memuat produk.')));
  }, [token]);
  useEffect(load, [load]);

  if (editing) {
    return <ProductForm key={editing.id + editing.updatedAt} product={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  }
  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}>
        <div>
          <h2 className="m-0 text-base font-semibold text-ld-onyx">Produk</h2>
          <p className="m-0 text-xs text-ld-slate">Katalog semua yang dijual. Harga dan isi halaman berubah tanpa deploy.</p>
        </div>
      </div>
      <div className={ADMIN_CARD_BODY}>
        {!products && !error && <LoadingState label="Memuat produk…" />}
        {error && <p className="m-0 text-sm text-red-600">{error}</p>}
        {products && (
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {products.map((p) => {
              const state = SALE_TONE[productSaleState(p, now)];
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => setEditing(p)} className="w-full text-left flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-white p-3.5 cursor-pointer hover:border-ld-ash">
                    <span className="flex-1 min-w-[180px]">
                      <span className="block text-sm font-semibold text-ld-onyx">{p.name}</span>
                      <span className="block text-xs text-ld-slate">{FULFILLMENT_LABEL[p.fulfillment]}</span>
                    </span>
                    <span className="text-sm tabular-nums text-ld-onyx">{p.variants.length ? `Mulai ${formatRupiah(Math.min(...p.variants.map((v) => v.price)))}` : formatRupiah(p.price)}</span>
                    <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminProductsTab;
