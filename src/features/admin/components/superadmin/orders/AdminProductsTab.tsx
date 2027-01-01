import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import Checkbox from '../../../../../components/common/Checkbox';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { ConflictError } from '../../../../../lib/adminApi';
import {
  ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER, ADMIN_FIELD_HINT, ADMIN_FORM_FOOTER, ADMIN_INPUT,
} from '../../shared/adminCard';
import FormField from '../../shared/FormField';
import StatusBadge from '../../shared/StatusBadge';
import ProductFaqPicker from './ProductFaqPicker';
import ProductImagesField from './ProductImagesField';
import ProductPreviewsField from './ProductPreviewsField';
import { productFaqLanding } from '../../../../../types/faq';
import { FULFILLMENT_LABEL, PRODUCT_TYPES, type CreatableProductType } from '../../../../../lib/productTemplates';
import { productSlugify } from '../../../../../lib/productValidation';
import TabToggle from '../../../../../components/common/TabToggle';
import { createProduct as apiCreateProduct } from '../../../../orders/lib/ordersApi';
import { fetchAdminProducts, saveProduct } from '../../../../orders/lib/ordersApi';
import { validateProductEdit } from '../../../../../lib/productValidation';
import { formatRupiah } from '../../../../../lib/portfolioReview';
import { productSaleState, type SaleState } from '../../../../../lib/orders';
import type { Product, ProductContent, ProductStatus } from '../../../../../types/commerce';
import type { KitSummary } from '../../../../../types/kit';
import { fetchAdminKits } from '../../../../kits/lib/kitsApi';

// Admin › Penjualan › Produk: the catalog. Every field here is what the public
// product page, pricing cards and new orders read, so changes go live without a
// deploy (paid orders keep the price and terms they were made with). Type and
// fulfillment are set by code.

const FIELD = ADMIN_INPUT;
const AREA = `${ADMIN_INPUT} leading-relaxed`;
const hint = (text: string) => <span className={ADMIN_FIELD_HINT}>{text}</span>;
const GROUP = 'flex flex-col gap-3 rounded-xl border border-ld-frost p-4';
const GROUP_TITLE = 'm-0 text-xs font-semibold uppercase tracking-wider text-ld-steel';


const SALE_TONE: Record<SaleState, { label: string; tone: 'slate' | 'amber' | 'violet' | 'emerald' }> = {
  draft: { label: 'Draft', tone: 'slate' },
  upcoming: { label: 'Belum dibuka', tone: 'amber' },
  preorder: { label: 'Pre-order', tone: 'violet' },
  open: { label: 'Dijual', tone: 'emerald' },
  closed: { label: 'Ditutup', tone: 'slate' },
};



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
  const [kits, setKits] = useState<KitSummary[] | null>(null);
  useEffect(() => {
    if (!token || product.fulfillment !== 'digital_delivery') return;
    let cancelled = false;
    fetchAdminKits(token).then((k) => { if (!cancelled) setKits(k); }).catch(() => { if (!cancelled) setKits([]); });
    return () => { cancelled = true; };
  }, [token, product.fulfillment]);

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

  const page = `/produk/${product.slug}`;
  const slugLocked = !!product.publishedAt;
  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} flex-wrap`}>
        <div className="flex-1 min-w-[200px]">
          <h2 className="m-0 text-base font-semibold text-ld-onyx">{product.name}</h2>
          <p className="m-0 text-xs text-ld-slate">{page} · {FULFILLMENT_LABEL[product.fulfillment]}</p>
        </div>
        {(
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
            <FormField label="Nama"><input className={FIELD} value={draft.name} onChange={(e) => set('name', e.target.value)} /></FormField>
            <FormField label="Slug (alamat halaman)" hint={hint(slugLocked ? 'Terkunci: produk sudah pernah aktif, link yang sudah dibagikan tetap jalan.' : `Halaman: /produk/${draft.slug || '…'}. Terkunci setelah produk pertama kali aktif.`)}>
              <input className={FIELD} value={draft.slug} disabled={slugLocked} onChange={(e) => set('slug', productSlugify(e.target.value))} />
            </FormField>
            <div>
              <span className="block mb-1.5 text-xs font-medium text-ld-graphite">Status</span>
              <Select className={FIELD} aria-label="Status produk" value={draft.status} onChange={(v) => set('status', v as ProductStatus)} options={[{ value: 'draft', label: 'Draft (tersembunyi)' }, { value: 'active', label: 'Aktif' }, { value: 'archived', label: 'Diarsipkan' }]} />
            </div>
            <FormField label="Harga (Rp)"><input className={FIELD} type="number" min={0} step={1000} value={draft.price} onChange={(e) => set('price', Number(e.target.value))} /></FormField>
            <FormField label="Harga coret (Rp, opsional)"><input className={FIELD} type="number" min={0} step={1000} value={draft.compareAtPrice ?? ''} onChange={(e) => set('compareAtPrice', e.target.value === '' ? null : Number(e.target.value))} /></FormField>
            <FormField label="Satuan"><input className={FIELD} value={draft.unit ?? ''} placeholder="/ sesi, sekali bayar" onChange={(e) => set('unit', e.target.value || null)} /></FormField>
            <FormField label="Urutan tampil"><input className={FIELD} type="number" value={draft.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} /></FormField>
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
              <FormField label="Penjualan dibuka" hint={hint('Kosong = langsung saat status Aktif.')}><input className={FIELD} type="datetime-local" value={toLocalInput(draft.saleStartsAt)} onChange={(e) => set('saleStartsAt', fromLocalInput(e.target.value))} /></FormField>
              <FormField label="Penjualan ditutup" hint={hint('Kosong = tidak ditutup.')}><input className={FIELD} type="datetime-local" value={toLocalInput(draft.saleEndsAt)} onChange={(e) => set('saleEndsAt', fromLocalInput(e.target.value))} /></FormField>
              <FormField label="Pre-order sampai" hint={hint('Sebelum tanggal ini pesanan tercatat sebagai pre-order.')}><input className={FIELD} type="datetime-local" value={toLocalInput(draft.preorderUntil)} onChange={(e) => set('preorderUntil', fromLocalInput(e.target.value))} /></FormField>
              <FormField label="Tanggal kirim pre-order"><input className={FIELD} type="date" value={draft.deliveryDate ?? ''} onChange={(e) => set('deliveryDate', e.target.value || null)} /></FormField>
            </div>
            <FormField label="Kit" hint={hint('Isi yang dibuka pembeli di Kit Saya, dikelola di Produk › Kit. Dengan kit, tombol Kirim mengirim link halaman kit, bukan link di bawah.')}>
              <Select
                value={draft.kitId ?? ''}
                onChange={(v) => set('kitId', v || null)}
                options={[{ value: '', label: 'Tanpa kit (pakai link pengiriman)' }, ...(kits ?? []).map((k) => ({ value: k.id, label: `${k.title} (${k.status === 'active' ? 'aktif' : k.status})` }))]}
                className={FIELD}
                aria-label="Kit"
              />
            </FormField>
            {/* With a kit, delivery is the kit page; the link only applies to products without one. */}
            {!draft.kitId && (
              <FormField label="Link pengiriman (rahasia)" hint={hint('Dikirim ke email pembeli saat kamu menekan Kirim di menu Pesanan. Tidak pernah tampil di halaman publik.')}>
                <input className={FIELD} value={draft.deliveryUrl ?? ''} placeholder="https://…" onChange={(e) => set('deliveryUrl', e.target.value || null)} />
              </FormField>
            )}
          </div>
        )}

        <div className={GROUP}>
          <p className={GROUP_TITLE}>Gambar produk</p>
          <ProductImagesField images={c.images ?? []} productName={draft.name} onChange={(images) => setContent({ images })} />
        </div>

        <div className={GROUP}>
          <p className={GROUP_TITLE}>Isi halaman</p>
          <FormField label="Judul halaman"><input className={FIELD} value={c.headline ?? ''} onChange={(e) => setContent({ headline: e.target.value })} /></FormField>
          <FormField label="Deskripsi singkat"><textarea className={AREA} rows={2} value={c.subheadline ?? ''} onChange={(e) => setContent({ subheadline: e.target.value })} /></FormField>
          {draft.fulfillment === 'digital_delivery' ? (
            <>
              <FormField label="Yang kamu dapat (satu per baris)"><textarea className={AREA} rows={4} value={lines(c.includes)} onChange={(e) => setContent({ includes: e.target.value.split('\n') })} onBlur={(e) => setContent({ includes: toLines(e.target.value) })} /></FormField>
              <FormField label="Catatan di bawah harga (satu per baris)"><textarea className={AREA} rows={2} value={lines(c.notes)} onChange={(e) => setContent({ notes: e.target.value.split('\n') })} onBlur={(e) => setContent({ notes: toLines(e.target.value) })} /></FormField>
              <FormField label="Label tombol"><input className={FIELD} value={c.ctaLabel ?? ''} placeholder="Pre-order kit" onChange={(e) => setContent({ ctaLabel: e.target.value })} /></FormField>
              <Checkbox checked={!!c.askInterviewWindow} onChange={(v) => setContent({ askInterviewWindow: v || undefined })} description="Pembeli bisa memilih kapan interview-nya (opsional).">
                Tanya jadwal interview
              </Checkbox>
            </>
          ) : (
            <>
              <FormField label="Fitur di kartu harga (satu per baris)"><textarea className={AREA} rows={4} value={lines(c.features)} onChange={(e) => setContent({ features: e.target.value.split('\n') })} onBlur={(e) => setContent({ features: toLines(e.target.value) })} /></FormField>
              <FormField label="Label tombol"><input className={FIELD} value={c.ctaLabel ?? ''} onChange={(e) => setContent({ ctaLabel: e.target.value })} /></FormField>
              <Checkbox checked={!!c.highlighted} onChange={(v) => setContent({ highlighted: v || undefined })}>Tandai sebagai pilihan direkomendasikan</Checkbox>
            </>
          )}
        </div>

        {draft.fulfillment === 'digital_delivery' && (
          <div className={GROUP}>
            <p className={GROUP_TITLE}>Contoh isi</p>
            <FormField label="Judul kecil"><input className={FIELD} value={c.sample?.title ?? ''} placeholder="Contoh isi kit" onChange={(e) => setContent({ sample: { title: e.target.value, question: c.sample?.question ?? '', answer: c.sample?.answer ?? [] } })} /></FormField>
            <FormField label="Pertanyaan"><input className={FIELD} value={c.sample?.question ?? ''} onChange={(e) => setContent({ sample: { title: c.sample?.title ?? '', question: e.target.value, answer: c.sample?.answer ?? [] } })} /></FormField>
            <FormField label="Jawaban (paragraf dipisah baris kosong)">
              <textarea
                className={AREA}
                rows={8}
                value={(c.sample?.answer ?? []).join('\n\n')}
                onChange={(e) => setContent({ sample: { title: c.sample?.title ?? '', question: c.sample?.question ?? '', answer: e.target.value.split(/\n\s*\n/) } })}
              />
            </FormField>
          </div>
        )}

        {draft.fulfillment === 'digital_delivery' && (
          <div className={GROUP}>
            <p className={GROUP_TITLE}>Preview ebook</p>
            <ProductPreviewsField previews={c.previews ?? []} title={c.previewsTitle ?? ''} onChange={setContent} />
          </div>
        )}

        <div className={GROUP}>
          <p className={GROUP_TITLE}>SEO dan preview link</p>
          <FormField label="Judul SEO" hint={hint('Kosong = nama produk. Maksimal 70 karakter.')}><input className={FIELD} maxLength={70} value={draft.seoTitle ?? ''} onChange={(e) => set('seoTitle', e.target.value || null)} /></FormField>
          <FormField label="Deskripsi SEO" hint={hint('Kosong = deskripsi singkat. Maksimal 170 karakter.')}><textarea className={AREA} rows={2} maxLength={170} value={draft.seoDescription ?? ''} onChange={(e) => set('seoDescription', e.target.value || null)} /></FormField>
          <FormField label="Gambar preview (URL https)" hint={hint('Tampil saat link dibagikan di WhatsApp/LinkedIn. Kosong = gambar default Mentor.QA.')}><input className={FIELD} value={draft.ogImageUrl ?? ''} placeholder="https://…" onChange={(e) => set('ogImageUrl', e.target.value || null)} /></FormField>
        </div>

        <div className={GROUP}>
          <p className={GROUP_TITLE}>Pertanyaan umum</p>
          <ProductFaqPicker landing={productFaqLanding(product.id)} productName={draft.name} />
        </div>

        <div className={ADMIN_FORM_FOOTER}>
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onCancel}>Batal</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan produk'}</button>
        </div>
      </div>
    </div>
  );
};

/** Admin › Produk › Tambah produk: type, name, slug, price → a draft, then the full editor. */
const NewProductForm: React.FC<{ onCreated: (p: Product) => void; onCancel: () => void }> = ({ onCreated, onCancel }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [type, setType] = useState<CreatableProductType>('digital');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [price, setPrice] = useState(0);
  const [busy, setBusy] = useState(false);
  const shownSlug = slugTouched ? slug : productSlugify(name);

  const create = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const created = await apiCreateProduct({ type, name: name.trim(), slug: shownSlug, price }, token);
      showSnackbar('Produk dibuat sebagai draft. Lengkapi isinya, lalu ubah status ke Aktif.', 'success');
      onCreated(created);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuat produk.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}>
        <div>
          <h2 className="m-0 text-base font-semibold text-ld-onyx">Tambah produk</h2>
          <p className="m-0 text-xs text-ld-slate">Dibuat sebagai draft. Halaman /produk/{shownSlug || '…'} tampil setelah status Aktif.</p>
        </div>
      </div>
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-4`}>
        <div>
          <span className="block mb-1.5 text-xs font-medium text-ld-graphite">Tipe produk</span>
          <TabToggle
            label="Tipe produk"
            value={type}
            onChange={(v) => setType(v as CreatableProductType)}
            options={(Object.keys(PRODUCT_TYPES) as CreatableProductType[]).map((t) => ({ value: t, label: PRODUCT_TYPES[t].label }))}
          />
          <span className={ADMIN_FIELD_HINT}>{PRODUCT_TYPES[type].description} Review Portfolio dikelola di menu Review Portfolio.</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Nama"><input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Ebook Test Case" /></FormField>
          <FormField label="Slug (alamat halaman)" hint={hint(`/produk/${shownSlug || '…'} · tidak bisa diubah setelah aktif`)}>
            <input className={FIELD} value={shownSlug} onChange={(e) => { setSlugTouched(true); setSlug(productSlugify(e.target.value)); }} />
          </FormField>
          <FormField label="Harga (Rp)"><input className={FIELD} type="number" min={0} step={1000} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></FormField>
        </div>
        <div className={ADMIN_FORM_FOOTER}>
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onCancel}>Batal</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy || name.trim().length < 2 || shownSlug.length < 2} onClick={create}>{busy ? 'Membuat…' : 'Buat draft'}</button>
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
  const [creating, setCreating] = useState(false);
  const [now] = useState(() => Date.now());

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminProducts(token).then(setProducts).catch((err) => setError(errorText(err, 'Gagal memuat produk.')));
  }, [token]);
  useEffect(load, [load]);

  if (creating) {
    return <NewProductForm onCancel={() => setCreating(false)} onCreated={(p) => { setCreating(false); setEditing(p); load(); }} />;
  }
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
        <button type="button" className={`${ADMIN_BTN_PRIMARY} ml-auto`} onClick={() => setCreating(true)}>Tambah produk</button>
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
                      <span className="block text-xs text-ld-slate">/produk/{p.slug} · {FULFILLMENT_LABEL[p.fulfillment]}</span>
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
