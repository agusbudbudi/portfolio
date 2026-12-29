import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import RatingStar from '../../../../components/illustration/RatingStar';
import LoadingState from '../../../../components/common/LoadingState';
import {
  apiDeleteTestimonial, apiListTestimonials, apiPatchTestimonial, ConflictError, UnauthorizedError,
} from '../../../../lib/adminApi';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { confirmAction } from '../../../../store/useConfirmStore';
import { useSnackbarStore } from '../../../../store/useSnackbarStore';
import type { Testimonial, TestimonialPatch, TestimonialStatus } from '../../../../types/testimonial';
import { usePagination } from '../../../../hooks/usePagination';
import PersonAvatar from '../../../portfolio-review/components/PersonAvatar';
import { ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../shared/adminCard';
import Pagination from '../shared/Pagination';
import StatusBadge from '../shared/StatusBadge';

// Admin > Marketing > Testimoni: what people sent from /testimoni. Only
// approved ones (which need the sender's consent) can be switched on for the
// landing page; GET /api/testimonials returns exactly those.

type Filter = TestimonialStatus | 'all';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'pending', label: 'Perlu ditinjau' },
  { id: 'approved', label: 'Disetujui' },
  { id: 'hidden', label: 'Disembunyikan' },
  { id: 'all', label: 'Semua' },
];

const SAVED: Record<TestimonialStatus, string> = {
  pending: 'Testimoni dikembalikan ke Perlu ditinjau.',
  approved: 'Testimoni disetujui.',
  hidden: 'Testimoni disembunyikan.',
};

const STATUS: Record<TestimonialStatus, { label: string; tone: 'amber' | 'emerald' | 'slate' }> = {
  pending: { label: 'Perlu ditinjau', tone: 'amber' },
  approved: { label: 'Disetujui', tone: 'emerald' },
  hidden: { label: 'Disembunyikan', tone: 'slate' },
};

const TH = 'px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap';
const TD = 'px-4 py-3 align-top';
const ROW_BUTTON = 'h-8 px-3 rounded-lg border bg-white text-xs font-medium cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const ROW_ICON = 'w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border bg-white cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

/** Long texts start at three lines; the whole text is one click away. */
const TestimonialText: React.FC<{ text: string }> = ({ text }) => {
  const [open, setOpen] = useState(false);
  const long = text.length > 150 || text.split('\n').length > 3;
  return (
    <>
      <p className={`m-0 text-sm leading-relaxed text-ld-onyx whitespace-pre-wrap break-words ${long && !open ? 'line-clamp-3' : ''}`}>{text}</p>
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 p-0 border-none bg-transparent text-xs font-medium text-ld-violet cursor-pointer hover:underline">
          {open ? 'Ringkas' : 'Baca semua'}
        </button>
      )}
    </>
  );
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

const TestimonialsTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const logout = useAdminAuthStore((s) => s.logout);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [items, setItems] = useState<Testimonial[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = useMemo(() => (items ?? []).filter((t) => filter === 'all' || t.status === filter), [items, filter]);
  const { page, setPage, totalPages, pageItems, pageSize } = usePagination(visible);

  const load = useCallback(() => {
    if (!token) return;
    apiListTestimonials(token).then(
      ({ testimonials }) => { setItems(testimonials); setLoadError(null); },
      (err) => {
        if (err instanceof UnauthorizedError) logout();
        else setLoadError('Gagal memuat testimoni.');
      },
    );
  }, [token, logout]);
  useEffect(load, [load]);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      if (err instanceof UnauthorizedError) logout();
      else if (err instanceof ConflictError) {
        showSnackbar('Testimoni ini baru saja berubah. Baca versi terbarunya dulu.', 'error');
        load();
      } else showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const patch = (item: Testimonial, change: TestimonialPatch, message: string) => run(item.id, async () => {
    const saved = await apiPatchTestimonial(item, change, token!);
    setItems((list) => list?.map((t) => (t.id === saved.id ? saved : t)) ?? null);
    showSnackbar(message, 'success');
  });
  const setStatus = (item: Testimonial, status: TestimonialStatus) => patch(item, { status }, SAVED[status]);
  const setLanding = (item: Testimonial, on: boolean) =>
    patch(item, { showOnLanding: on }, on ? 'Testimoni akan tampil di landing.' : 'Testimoni tidak lagi tampil di landing.');

  const remove = async (item: Testimonial) => {
    if (!(await confirmAction({
      title: 'Hapus testimoni ini?', description: `Testimoni dari ${item.name} akan dihapus permanen.`, confirmLabel: 'Hapus',
    }))) return;
    await run(item.id, async () => {
      await apiDeleteTestimonial(item, token!);
      setItems((list) => list?.filter((t) => t.id !== item.id) ?? null);
      showSnackbar('Testimoni dihapus.', 'success');
    });
  };

  if (loadError && !items) {
    return (
      <div className={`${ADMIN_CARD} p-6 text-sm text-ld-graphite`}>
        <p className="m-0 mb-3">{loadError}</p>
        <button type="button" onClick={load} className={ADMIN_BTN_SECONDARY}>Coba lagi</button>
      </div>
    );
  }
  if (!items) return <LoadingState />;

  const count = (id: Filter) => (id === 'all' ? items.length : items.filter((t) => t.status === id).length);
  const average = items.length ? (items.reduce((sum, t) => sum + t.rating, 0) / items.length).toFixed(1) : null;

  return (
    <section className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} flex-wrap justify-between`}>
        <div>
          <h2 className="m-0 text-sm font-semibold text-ld-onyx">Testimoni</h2>
          <p className="m-0 mt-0.5 text-xs text-ld-slate">
            {average ? `${items.length} testimoni, rata-rata ${average} dari 5, ${items.filter((t) => t.showOnLanding).length} tampil di landing` : 'Bagikan link /testimoni untuk mulai mengumpulkan.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                filter === f.id ? 'border-ld-violet bg-ld-lilac text-ld-onyx' : 'border-ld-frost bg-white text-ld-graphite'
              }`}
            >
              {f.label} ({count(f.id)})
            </button>
          ))}
        </div>
      </div>

      <div className={ADMIN_CARD_BODY}>
        {visible.length === 0 ? <p className="m-0 py-10 text-center text-sm text-ld-slate">Tidak ada testimoni di sini.</p> : (
          <>
            <div className="overflow-x-auto border border-ld-frost rounded-xl">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-ld-cloud text-left">
                    <th className={TH}>Pengirim</th>
                    <th className={TH}>Testimoni</th>
                    <th className={TH}>Status</th>
                    <th className={TH}>Dikirim</th>
                    <th className={TH}><span className="sr-only">Aksi</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((t) => (
                    <tr key={t.id} className="border-t border-ld-frost bg-white hover:bg-ld-cloud/50 transition-colors">
                      <td className={TD}>
                        <div className="flex items-start gap-3 min-w-[180px]">
                          <PersonAvatar name={t.name} src={t.avatarUrl ?? undefined} size={36} />
                          <div className="min-w-0">
                            <p className="m-0 font-medium text-ld-onyx break-words">{t.name}</p>
                            <p className="m-0 mt-0.5 text-xs text-ld-slate break-all">{t.userId ? t.email : 'Tamu'}</p>
                            {t.role && <p className="m-0 mt-0.5 text-xs text-ld-slate break-words">{t.role}</p>}
                          </div>
                        </div>
                      </td>
                      <td className={`${TD} min-w-[260px] max-w-[440px]`}>
                        <span role="img" aria-label={`${t.rating} dari 5 bintang`} className="flex gap-0.5 mb-1.5">
                          {[1, 2, 3, 4, 5].map((n) => <RatingStar key={n} size={16} on={n <= t.rating} />)}
                        </span>
                        <TestimonialText text={t.text} />
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        <StatusBadge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusBadge>
                        {t.status === 'approved' && (
                          <button
                            type="button" role="switch" aria-checked={t.showOnLanding} disabled={busyId === t.id} onClick={() => setLanding(t, !t.showOnLanding)}
                            aria-label={`Tampilkan testimoni ${t.name} di landing`}
                            className="mt-2 flex items-center gap-2 p-0 border-none bg-transparent text-xs text-ld-graphite cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ld-violet disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <span aria-hidden="true" className={`relative w-8 h-[18px] shrink-0 rounded-full transition-colors ${t.showOnLanding ? 'bg-ld-violet' : 'bg-ld-fog'}`}>
                              <span className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white transition-transform motion-reduce:transition-none ${t.showOnLanding ? 'translate-x-3.5' : ''}`} />
                            </span>
                            Tampil di landing
                          </button>
                        )}
                        {!t.consent && <p className="m-0 mt-1 text-xs text-red-600">Tidak diizinkan tampil</p>}
                      </td>
                      <td className={`${TD} text-xs text-ld-slate whitespace-nowrap`}>
                        {formatDate(t.createdAt)}
                        {t.source && <p className="m-0 mt-0.5">dari {t.source}</p>}
                      </td>
                      <td className={TD}>
                        <div className="flex justify-end gap-2">
                          {t.status !== 'approved' && t.consent && (
                            <button type="button" disabled={busyId === t.id} onClick={() => setStatus(t, 'approved')} className={`${ROW_BUTTON} border-ld-violet text-[#1f6fbf] hover:bg-ld-lilac`}>Setujui</button>
                          )}
                          {t.status === 'hidden' && (
                            <button type="button" disabled={busyId === t.id} onClick={() => setStatus(t, 'pending')} title="Batal sembunyikan" aria-label={`Batal sembunyikan testimoni ${t.name}`} className={`${ROW_ICON} border-ld-frost text-ld-graphite hover:bg-ld-cloud`}><Eye size={15} aria-hidden="true" /></button>
                          )}
                          {t.status !== 'hidden' && (
                            <button type="button" disabled={busyId === t.id} onClick={() => setStatus(t, 'hidden')} title="Sembunyikan" aria-label={`Sembunyikan testimoni ${t.name}`} className={`${ROW_ICON} border-ld-frost text-ld-graphite hover:bg-ld-cloud`}><EyeOff size={15} aria-hidden="true" /></button>
                          )}
                          <button type="button" disabled={busyId === t.id} onClick={() => remove(t)} title="Hapus" aria-label={`Hapus testimoni ${t.name}`} className={`${ROW_ICON} border-red-200 text-red-600 hover:bg-red-50`}><Trash2 size={15} aria-hidden="true" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} totalItems={visible.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </div>
    </section>
  );
};

export default TestimonialsTab;
