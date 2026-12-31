import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAdminFaqStore } from '../../../../../store/useAdminFaqStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import { ADMIN_CARD, ADMIN_CARD_HEADER, ADMIN_CARD_BODY } from '../../shared/adminCard';
import StatusBadge from '../../shared/StatusBadge';
import FaqForm from './FaqForm';
import { publishedLandingCounts } from '../../../../../lib/faqValidation';
import { useFaqLandingOptions } from './useFaqLandingOptions';
import {
  FAQ_CATEGORIES, FAQ_CATEGORY_LABEL, FAQ_LANDING_WARN_LIMIT,
  type Faq, type FaqCategory, type FaqLanding, type FaqStatus,
} from '../../../../../types/faq';

const iconBtn = 'p-2 rounded-lg text-ld-fog hover:text-ld-violet hover:bg-ld-cloud cursor-pointer border-none bg-transparent transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-ld-fog';
const primaryBtn = 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium cursor-pointer border-none transition-colors';
const filterSelect = 'px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx w-full';
const searchInput = 'w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';

type Editing = { id: string | null } | null;

/**
 * Admin > Content > FAQ. One list feeds /faq (grouped by category) and every
 * landing's FAQ section (the landings ticked per FAQ). Order is per category
 * and is the order on /faq and on the landings.
 */
const FaqTab: React.FC = () => {
  const { faqs, loading, loaded, loadError, load, save, patch, move, remove } = useAdminFaqStore();
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'' | FaqCategory>('');
  const [status, setStatus] = useState<'' | FaqStatus>('');
  const [landing, setLanding] = useState<'' | FaqLanding>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => publishedLandingCounts(faqs, null, null), [faqs]);
  const { options: landingOptions, labelOf } = useFaqLandingOptions();
  const crowded = landingOptions.map((o) => o.value).filter((l) => (counts[l] ?? 0) > FAQ_LANDING_WARN_LIMIT);

  const q = query.trim().toLowerCase();
  const visible = faqs.filter((f) =>
    (!category || f.category === category)
    && (!status || f.status === status)
    && (!landing || f.landings.includes(landing))
    && (!q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q) || f.slug.includes(q)));
  // Reordering only makes sense on the full list of a category.
  const canReorder = !q && !status && !landing;

  const run = async (id: string, fn: () => Promise<{ ok: boolean; reason?: string }>) => {
    setActionError(null);
    setBusyId(id);
    const result = await fn();
    setBusyId(null);
    if (!result.ok) setActionError(result.reason ?? 'Aksi gagal.');
  };

  const handleDelete = async (faq: Faq) => {
    const ok = await confirmAction({
      title: 'Hapus FAQ ini?',
      description: `"${faq.question}" dihapus permanen dari /faq dan semua landing.`,
      confirmLabel: 'Hapus FAQ',
    });
    if (ok) run(faq.id, () => remove(faq.id));
  };

  if (editing) {
    const current = editing.id ? faqs.find((f) => f.id === editing.id) ?? null : null;
    return (
      <FaqForm
        faq={current}
        allFaqs={faqs}
        onClose={() => setEditing(null)}
        onSubmit={(data) => save(editing.id, data)}
      />
    );
  }

  const categoryPeers = (f: Faq) => faqs.filter((x) => x.category === f.category);

  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between`}>
        <div>
          <h2 className="text-sm font-semibold text-ld-onyx m-0">FAQ</h2>
          <p className="text-xs text-ld-fog m-0 mt-1">
            {faqs.length} FAQ · tampil di{' '}
            <a href="/faq" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-ld-violet no-underline hover:underline">
              /faq <ExternalLink size={10} />
            </a>{' '}
            dan landing yang dicentang.
          </p>
        </div>
        <button type="button" onClick={() => setEditing({ id: null })} className={primaryBtn}>
          <Plus size={14} /> Tambah FAQ
        </button>
      </div>

      <div className={ADMIN_CARD_BODY}>
        {loadError && <p className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{loadError}</p>}
        {actionError && <p className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{actionError}</p>}
        {crowded.length > 0 && (
          <p className="mb-4 flex items-start gap-2 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-700">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {crowded.map((l) => `${labelOf(l)}: ${counts[l]} FAQ`).join(' · ')}. Disarankan maksimal {FAQ_LANDING_WARN_LIMIT} FAQ per landing.
            </span>
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_repeat(3,minmax(0,180px))] gap-3 mb-4">
          <div className="relative">
            <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ld-fog" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari pertanyaan atau jawaban" aria-label="Cari FAQ" className={searchInput} />
          </div>
          <Select
            value={category}
            onChange={(v) => setCategory(v as '' | FaqCategory)}
            options={[{ value: '', label: 'Semua kategori' }, ...FAQ_CATEGORIES.map((c) => ({ value: c, label: FAQ_CATEGORY_LABEL[c] }))]}
            aria-label="Filter kategori"
            className={filterSelect}
          />
          <Select
            value={status}
            onChange={(v) => setStatus(v as '' | FaqStatus)}
            options={[{ value: '', label: 'Semua status' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }]}
            aria-label="Filter status"
            className={filterSelect}
          />
          <Select
            value={landing}
            onChange={(v) => setLanding(v as '' | FaqLanding)}
            options={[
              { value: '', label: 'Semua landing' },
              ...landingOptions.map((o) => ({ value: o.value, label: `${o.label} (${counts[o.value] ?? 0})` })),
            ]}
            aria-label="Filter landing"
            className={filterSelect}
          />
        </div>

        {loading && !loaded ? (
          <LoadingState label="Memuat FAQ…" />
        ) : (
          <div className="overflow-x-auto border border-ld-frost rounded-xl">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-ld-cloud text-left">
                  <th className="px-3 py-3 text-xs font-medium text-ld-steel w-[76px]">Urutan</th>
                  <th className="px-4 py-3 text-xs font-medium text-ld-steel">Pertanyaan</th>
                  <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Kategori</th>
                  <th className="px-4 py-3 text-xs font-medium text-ld-steel">Landing</th>
                  <th className="px-4 py-3 text-xs font-medium text-ld-steel">Status</th>
                  <th className="px-4 py-3 text-xs font-medium text-ld-steel text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((f) => {
                  const peers = categoryPeers(f);
                  const index = peers.findIndex((p) => p.id === f.id);
                  const busy = busyId === f.id;
                  return (
                    <tr key={f.id} className="border-t border-ld-frost bg-white hover:bg-ld-cloud/50 transition-colors align-top">
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <button type="button" className={iconBtn} disabled={!canReorder || busy || index <= 0} onClick={() => run(f.id, () => move(f, -1))} aria-label={`Naikkan: ${f.question}`}>
                          <ArrowUp size={14} />
                        </button>
                        <button type="button" className={iconBtn} disabled={!canReorder || busy || index >= peers.length - 1} onClick={() => run(f.id, () => move(f, 1))} aria-label={`Turunkan: ${f.question}`}>
                          <ArrowDown size={14} />
                        </button>
                      </td>
                      <td className="px-4 py-3 min-w-[260px]">
                        <button
                          type="button"
                          onClick={() => setEditing({ id: f.id })}
                          className="text-sm font-medium text-ld-onyx hover:text-ld-violet hover:underline cursor-pointer border-none bg-transparent p-0 text-left"
                        >
                          {f.question}
                        </button>
                        <code className="block mt-1 text-[11px] text-ld-fog">#{f.slug}</code>
                      </td>
                      <td className="px-4 py-3 text-xs text-ld-slate whitespace-nowrap">{FAQ_CATEGORY_LABEL[f.category]}</td>
                      <td className="px-4 py-3">
                        {f.landings.length ? (
                          <div className="flex flex-wrap gap-1">
                            {f.landings.map((l) => (
                              <span key={l} className="px-2 py-0.5 rounded-md bg-ld-lilac text-ld-violet text-[11px] font-medium whitespace-nowrap">
                                {labelOf(l)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-ld-fog">Hanya /faq</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={f.status === 'published' ? 'emerald' : 'slate'}>{f.status === 'published' ? 'Published' : 'Draft'}</StatusBadge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            className={iconBtn}
                            disabled={busy}
                            onClick={() => run(f.id, () => patch(f, { status: f.status === 'published' ? 'draft' : 'published' }))}
                            aria-label={f.status === 'published' ? `Jadikan draft: ${f.question}` : `Publish: ${f.question}`}
                            title={f.status === 'published' ? 'Jadikan draft' : 'Publish'}
                          >
                            {f.status === 'published' ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                          <button type="button" className={iconBtn} onClick={() => setEditing({ id: f.id })} aria-label={`Edit: ${f.question}`} title="Edit">
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className={`${iconBtn} hover:!text-red-500 hover:!bg-red-50`}
                            disabled={busy}
                            onClick={() => handleDelete(f)}
                            aria-label={`Hapus: ${f.question}`}
                            title="Hapus"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-ld-fog">
                      {faqs.length ? 'Tidak ada FAQ yang cocok dengan filter.' : 'Belum ada FAQ. Klik Tambah FAQ, atau jalankan npm run seed:faq untuk memindahkan FAQ lama.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!canReorder && visible.length > 0 && (
          <p className="m-0 mt-3 text-xs text-ld-fog">Kosongkan pencarian, filter status, dan filter landing untuk mengubah urutan.</p>
        )}
      </div>
    </div>
  );
};

export default FaqTab;
