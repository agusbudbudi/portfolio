import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import Combobox from '../../../../../components/common/Combobox';
import LoadingState from '../../../../../components/common/LoadingState';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { apiListFaqsAdmin, apiPatchFaq, ConflictError } from '../../../../../lib/adminApi';
import StatusBadge from '../../shared/StatusBadge';
import { iconBtn } from '../feedback/feedbackStyles';
import { FAQ_CATEGORY_LABEL, type Faq, type FaqLanding } from '../../../../../types/faq';

// FAQ of a product page, picked from the global FAQ (Admin › Content › FAQ).
// Adding or removing here edits that FAQ's `landings` right away, so the FAQ
// screen and this picker always show the same thing (two-way). Drafts can be
// attached but only published FAQs show on the public page.

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

const ProductFaqPicker: React.FC<{ landing: FaqLanding; productName: string }> = ({ landing, productName }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    apiListFaqsAdmin(token).then((r) => setFaqs(r.faqs)).catch((err) => setError(errorText(err, 'Gagal memuat FAQ.')));
  }, [token]);
  useEffect(load, [load]);

  const selected = useMemo(() => (faqs ?? []).filter((f) => f.landings.includes(landing)), [faqs, landing]);
  const options = useMemo(() => (faqs ?? []).map((f) => ({
    value: f.id,
    label: f.question,
    description: `${FAQ_CATEGORY_LABEL[f.category]} · ${f.status === 'published' ? 'Published' : 'Draft'}`,
    keywords: `${f.slug} ${f.answer}`,
  })), [faqs]);

  /** Adds or removes this landing on one FAQ (CAS on its updatedAt). */
  const toggle = async (faq: Faq, on: boolean): Promise<Faq> => {
    const landings = on ? [...faq.landings, landing] : faq.landings.filter((l) => l !== landing);
    return apiPatchFaq(faq.id, { landings }, faq.updatedAt, token!);
  };

  const apply = async (changes: { faq: Faq; on: boolean }[]) => {
    if (!token || changes.length === 0) return;
    setBusy(true);
    try {
      const saved = await Promise.all(changes.map((c) => toggle(c.faq, c.on)));
      setFaqs((list) => (list ?? []).map((f) => saved.find((s) => s.id === f.id) ?? f));
      showSnackbar(changes.every((c) => c.on) ? 'FAQ ditambahkan ke halaman produk.' : changes.every((c) => !c.on) ? 'FAQ dilepas dari halaman produk.' : 'FAQ halaman produk diperbarui.', 'success');
    } catch (err) {
      showSnackbar(err instanceof ConflictError ? 'FAQ ini baru saja diubah di tempat lain. Daftar dimuat ulang, coba lagi.' : errorText(err, 'Gagal menyimpan FAQ.'), 'error');
      load();
    } finally {
      setBusy(false);
    }
  };

  const onChange = (ids: string[]) => {
    const byId = new Map((faqs ?? []).map((f) => [f.id, f]));
    const current = new Set(selected.map((f) => f.id));
    const next = new Set(ids);
    const changes = [
      ...ids.filter((id) => !current.has(id)).map((id) => ({ faq: byId.get(id)!, on: true })),
      ...[...current].filter((id) => !next.has(id)).map((id) => ({ faq: byId.get(id)!, on: false })),
    ].filter((c) => c.faq);
    void apply(changes);
  };

  if (error) return <p className="m-0 text-sm text-red-600">{error}</p>;
  if (!faqs) return <LoadingState label="Memuat FAQ…" />;

  return (
    <div className="flex flex-col gap-3">
      <Combobox
        multiple
        options={options}
        value={selected.map((f) => f.id)}
        onChange={onChange}
        disabled={busy}
        placeholder="Tambah FAQ ke halaman ini"
        searchPlaceholder="Cari pertanyaan, isi jawaban, atau slug…"
        emptyLabel="FAQ tidak ditemukan. Buat dulu di Content › FAQ."
        aria-label="FAQ di halaman produk"
      />
      <p className="m-0 text-[11px] text-ld-fog">
        Tersimpan langsung, dan ikut tercentang di landing "Produk: {productName}" pada{' '}
        <Link to="/dashboard/faq" className="text-ld-violet">Content › FAQ</Link>. Urutan mengikuti urutan di menu FAQ; hanya FAQ published yang tampil di halaman.
      </p>
      {selected.length === 0 ? (
        <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-slate">Belum ada FAQ. Bagian Pertanyaan umum disembunyikan di halaman produk.</p>
      ) : (
        <ol className="m-0 p-0 list-none flex flex-col gap-2">
          {selected.map((f, i) => (
            <li key={f.id} className="flex items-start gap-3 rounded-lg border border-ld-frost bg-white px-3 py-2.5">
              <span className="mt-0.5 w-5 shrink-0 text-xs tabular-nums text-ld-fog">{i + 1}.</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium text-ld-onyx">{f.question}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ld-slate">
                  <StatusBadge tone={f.status === 'published' ? 'emerald' : 'slate'}>{f.status === 'published' ? 'Published' : 'Draft, belum tampil'}</StatusBadge>
                  {FAQ_CATEGORY_LABEL[f.category]}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Lepas "${f.question}" dari halaman produk`}
                className={`${iconBtn} hover:text-red-600`}
                disabled={busy}
                onClick={() => void apply([{ faq: f, on: false }])}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default ProductFaqPicker;
