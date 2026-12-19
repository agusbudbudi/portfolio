import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useAdminMentorStore } from '../../../../../store/useAdminMentorStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import LoadingState from '../../../../../components/common/LoadingState';
import Checkbox from '../../../../../components/common/Checkbox';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import { ConflictError } from '../../../../../lib/adminApi';
import { fetchSimulatorIndex } from '../../../../qa-simulator/lib/simulatorApi';
import ReviewStatusChip from '../../../../portfolio-review/components/ReviewStatusChip';
import {
  cancelReview, confirmReviewPayment, downloadPaymentProof, fetchAdminReviews, fetchPaymentProof, fetchReviewSettings, reassignReview,
  rejectReviewPayment, saveReviewSettings,
} from '../../../../portfolio-review/lib/portfolioReviewApi';
import { DEFAULT_MENTOR_QUOTA, formatRupiah, mentorFeeRecap } from '../../../../../lib/portfolioReview';
import { track } from '../../../../../lib/analytics';
import type { AdminPortfolioReview, PortfolioReviewSettings } from '../../../../../types/portfolioReview';
import type { PaymentProofFile } from '../../../../portfolio-review/lib/portfolioReviewApi';

// Superadmin menu "Review Portfolio" (mockup PR-Admin): settings (price per
// project, bank account, mentors who take reviews), the queue, and the
// payment check. Stage 1 of the PRD; the mentor review screen comes next.

type Filter = 'action' | 'active' | 'done' | 'all';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'action', label: 'Perlu tindakan' },
  { id: 'active', label: 'Aktif' },
  { id: 'done', label: 'Selesai & batal' },
  { id: 'all', label: 'Semua' },
];

/** Work sitting with a mentor past its deadline: the first review or the revision check. */
const WITH_MENTOR = ['submitted', 'in_review', 'revision_submitted'];
const isOverdue = (r: AdminPortfolioReview, now: number) =>
  WITH_MENTOR.includes(r.status) && !!r.slaDueAt && Date.parse(r.slaDueAt) < now;

function matches(filter: Filter, r: AdminPortfolioReview, now: number): boolean {
  switch (filter) {
    case 'action': return r.status === 'payment_submitted' || isOverdue(r, now);
    case 'active': return ['submitted', 'in_review', 'reviewed', 'revision_submitted', 'awaiting_payment', 'payment_rejected', 'payment_submitted'].includes(r.status);
    case 'done': return ['closed', 'expired', 'cancelled'].includes(r.status);
    default: return true;
  }
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-';

const INPUT = 'w-full box-border px-3 py-2 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-2 focus:outline-ld-violet';

// ---- settings ----------------------------------------------------------------

const SettingsCard: React.FC<{ token: string }> = ({ token }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const mentors = useAdminMentorStore((s) => s.mentors).filter((m) => m.verificationStatus === 'verified');
  const [draft, setDraft] = useState<PortfolioReviewSettings | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchReviewSettings(token).then((r) => { setDraft(r.settings); setUpdatedAt(r.updatedAt); }).catch(() => setDraft(null));
    fetchSimulatorIndex().then((i) => setProjects(i.projects.filter((p) => p.status === 'available').map((p) => ({ id: p.id, title: p.title })))).catch(() => {});
  }, [token]);

  if (!draft) return null;
  const slot = (id: string) => draft.mentors.find((m) => m.mentorId === id);
  const setBank = (key: keyof PortfolioReviewSettings['bank'], value: string) => setDraft({ ...draft, bank: { ...draft.bank, [key]: value } });

  const save = async () => {
    setSaving(true);
    try {
      const r = await saveReviewSettings(draft, updatedAt, token);
      setDraft(r.settings);
      setUpdatedAt(r.updatedAt);
      showSnackbar('Pengaturan review tersimpan.', 'success');
    } catch (err) {
      if (err instanceof ConflictError) {
        showSnackbar('Pengaturan diubah admin lain. Data terbaru dimuat, ulangi perubahanmu.', 'error');
        const current = err.current as { settings: PortfolioReviewSettings; updatedAt: string | null };
        setDraft(current.settings);
        setUpdatedAt(current.updatedAt);
      } else {
        showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const openForRequests = draft.mentors.length > 0 && !!draft.bank.bankName && !!draft.bank.accountNumber && !!draft.bank.accountName;
  return (
    <section className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
        <div>
          <h2 className="m-0 text-sm font-semibold text-ld-onyx">Pengaturan</h2>
          <p className="m-0 text-xs text-ld-slate">
            {openForRequests ? `Dibuka · ${draft.mentors.length} mentor menerima review` : 'Belum dibuka: isi rekening dan pilih minimal 1 mentor.'}
          </p>
        </div>
        <button type="button" className={ADMIN_BTN_SECONDARY} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Tutup' : 'Ubah pengaturan'}</button>
      </div>
      {open && (
        <div className={`${ADMIN_CARD_BODY} grid gap-6 lg:grid-cols-3`}>
          <fieldset className="m-0 p-0 border-none flex flex-col gap-3">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ld-slate">Harga per project</legend>
            {projects.map((p) => (
              <label key={p.id} className="block">
                <span className="block mb-1 text-xs text-ld-graphite">{p.title}</span>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  inputMode="numeric"
                  className={INPUT}
                  value={draft.prices[p.id] ?? ''}
                  placeholder="Belum dijual"
                  onChange={(e) => {
                    const prices = { ...draft.prices };
                    if (e.target.value === '') delete prices[p.id]; else prices[p.id] = Number(e.target.value);
                    setDraft({ ...draft, prices });
                  }}
                />
              </label>
            ))}
          </fieldset>
          <fieldset className="m-0 p-0 border-none flex flex-col gap-3">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ld-slate">Rekening tujuan</legend>
            <label className="block"><span className="block mb-1 text-xs text-ld-graphite">Nama bank</span><input className={INPUT} value={draft.bank.bankName} onChange={(e) => setBank('bankName', e.target.value)} /></label>
            <label className="block"><span className="block mb-1 text-xs text-ld-graphite">Nomor rekening</span><input className={INPUT} inputMode="numeric" value={draft.bank.accountNumber} onChange={(e) => setBank('accountNumber', e.target.value)} /></label>
            <label className="block"><span className="block mb-1 text-xs text-ld-graphite">Atas nama</span><input className={INPUT} value={draft.bank.accountName} onChange={(e) => setBank('accountName', e.target.value)} /></label>
          </fieldset>
          <fieldset className="m-0 p-0 border-none flex flex-col gap-2">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ld-slate">Mentor yang menerima review</legend>
            {mentors.length === 0 && <p className="m-0 text-sm text-ld-fog">Belum ada mentor terverifikasi.</p>}
            {mentors.map((m) => {
              const s = slot(m.id);
              return (
                <div key={m.id} className="flex items-center gap-3">
                  <Checkbox
                    className="flex-1"
                    disabled={!m.userId && !s}
                    description={m.userId ? undefined : 'Belum terhubung ke akun login, tidak bisa membuka antrian.'}
                    checked={!!s}
                    onChange={(on) => setDraft({
                      ...draft,
                      mentors: on ? [...draft.mentors, { mentorId: m.id, quota: DEFAULT_MENTOR_QUOTA }] : draft.mentors.filter((x) => x.mentorId !== m.id),
                    })}
                  >
                    {m.name}
                  </Checkbox>
                  {s && (
                    <label className="flex items-center gap-1.5 text-xs text-ld-slate">
                      Kuota
                      <input
                        type="number"
                        min={1}
                        max={50}
                        className="w-16 px-2 py-1 rounded-md border border-ld-frost text-sm"
                        value={s.quota}
                        onChange={(e) => setDraft({ ...draft, mentors: draft.mentors.map((x) => (x.mentorId === m.id ? { ...x, quota: Number(e.target.value) } : x)) })}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </fieldset>
          <div className="lg:col-span-3 flex justify-end">
            <button type="button" className={ADMIN_BTN_PRIMARY} disabled={saving} onClick={save}>{saving ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
          </div>
        </div>
      )}
    </section>
  );
};

// ---- selected review panel -----------------------------------------------------

const ReviewPanel: React.FC<{ review: AdminPortfolioReview; token: string; onChanged: () => void }> = ({ review, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const mentors = useAdminMentorStore((s) => s.mentors).filter((m) => m.verificationStatus === 'verified' && m.id !== review.mentorId);
  const [proof, setProof] = useState<PaymentProofFile | null>(null);
  const [proofError, setProofError] = useState(false);
  const [reason, setReason] = useState('');
  const [newMentor, setNewMentor] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!review.hasPaymentProof) return;
    let cancelled = false;
    fetchPaymentProof(review.id, token)
      .then((file) => { if (!cancelled) setProof(file); })
      .catch(() => { if (!cancelled) setProofError(true); });
    return () => { cancelled = true; };
  }, [review.id, review.hasPaymentProof, review.paymentSubmittedAt, token]);

  const run = async (fn: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await fn();
      showSnackbar(success, 'success');
      onChanged();
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const hours = review.paymentSubmittedAt ? Math.round((Date.now() - Date.parse(review.paymentSubmittedAt)) / 3_600_000) : null;
  return (
    <aside aria-label="Detail review" className={`${ADMIN_CARD} flex-[1_1_340px] max-w-[440px] self-start`}>
      <div className={ADMIN_CARD_HEADER}>
        <div className="min-w-0">
          <h2 className="m-0 text-sm font-semibold text-ld-onyx truncate">{review.menteeName} · {review.product}</h2>
          <p className="m-0 text-xs text-ld-slate truncate">{review.menteeEmail} · mentor {review.mentorName}</p>
        </div>
      </div>
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-4 text-sm`}>
        <div className="flex items-center gap-2 flex-wrap"><ReviewStatusChip status={review.status} /><span className="text-xs text-ld-slate">{formatRupiah(review.price)}</span></div>
        {review.menteeNote && <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite">"{review.menteeNote}"</p>}
        {review.rating !== null && (
          <p className="m-0 text-[13px] text-ld-graphite">Rating mentee: <span className="font-semibold text-ld-honey-deep">{review.rating}/5</span>{review.ratingComment ? ` · "${review.ratingComment}"` : ''}</p>
        )}
        {['reviewed', 'revision_submitted', 'closed'].includes(review.status) && (
          <a href={`/dashboard/reviews/${review.id}`} target="_blank" rel="noopener" className="text-[13px] text-ld-violet">Lihat hasil review</a>
        )}

        {review.hasPaymentProof && (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-slate">Bukti transfer</p>
            {proofError && <p className="m-0 text-xs text-red-600">Gagal memuat bukti.</p>}
            {proof?.previewUrl && (
              <img src={proof.previewUrl} alt={`Bukti transfer dari ${review.paymentSender ?? 'mentee'}`} className="block w-full max-h-80 object-contain rounded-lg border border-ld-frost bg-ld-cloud" />
            )}
            {proof && !proof.isImage && <p className="m-0 text-xs text-ld-slate">Bukti berupa PDF. Unduh untuk membukanya.</p>}
            {proof && (
              <button type="button" onClick={() => downloadPaymentProof(proof)} className="self-start p-0 border-none bg-transparent text-xs text-ld-violet underline cursor-pointer">
                Unduh file asli
              </button>
            )}
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
              <dt className="text-ld-slate">Pengirim</dt><dd className="m-0 text-ld-onyx">{review.paymentSender}</dd>
              <dt className="text-ld-slate">Diunggah</dt><dd className="m-0 text-ld-onyx">{formatDate(review.paymentSubmittedAt)}{hours !== null && review.status === 'payment_submitted' ? ` (${hours} jam lalu)` : ''}</dd>
            </dl>
          </div>
        )}

        {review.status === 'payment_submitted' && (
          <div className="flex flex-col gap-2 pt-3 border-t border-ld-frost">
            <p className="m-0 text-xs text-ld-slate">Cocokkan nominal dan nama pengirim dengan mutasi rekening. Setelah dikonfirmasi, tenggat mentor 3 hari kerja mulai jalan.</p>
            <label className="block">
              <span className="block mb-1 text-xs text-ld-graphite">Alasan penolakan (wajib jika ditolak)</span>
              <input className={INPUT} value={reason} maxLength={300} placeholder="Misal: nominal tidak sesuai" onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy || reason.trim().length < 3}
                className="flex-1 px-4 py-2 rounded-lg border border-red-200 bg-white text-sm text-red-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => run(async () => {
                  await rejectReviewPayment(review.id, reason, token);
                  track('portfolio_review_payment_rejected', { project_id: review.projectId, hours_to_confirm: hours ?? 0 });
                }, 'Bukti ditolak. Mentee diminta upload ulang.')}
              >
                Tolak
              </button>
              <button
                type="button"
                disabled={busy}
                className={`${ADMIN_BTN_PRIMARY} flex-[2]`}
                onClick={() => run(async () => {
                  await confirmReviewPayment(review.id, token);
                  track('portfolio_review_payment_confirmed', { project_id: review.projectId, hours_to_confirm: hours ?? 0 });
                }, 'Pembayaran dikonfirmasi. Review masuk antrian mentor.')}
              >
                Konfirmasi pembayaran
              </button>
            </div>
          </div>
        )}

        {(review.status === 'submitted' || review.status === 'in_review') && (
          <div className="flex flex-col gap-2 pt-3 border-t border-ld-frost">
            <p className="m-0 text-xs text-ld-slate">Tenggat mentor: <span className="font-semibold text-ld-onyx">{formatDate(review.slaDueAt)}</span></p>
            <label className="block">
              <span className="block mb-1 text-xs text-ld-graphite">Alihkan ke mentor</span>
              <select className={INPUT} value={newMentor} onChange={(e) => setNewMentor(e.target.value)}>
                <option value="">Pilih mentor</option>
                {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
            <button
              type="button"
              disabled={busy || !newMentor}
              className={ADMIN_BTN_SECONDARY}
              onClick={() => run(() => reassignReview(review.id, newMentor, token), 'Review dialihkan. Tenggat baru dimulai.')}
            >
              Alihkan
            </button>
          </div>
        )}

        {['awaiting_payment', 'payment_submitted', 'payment_rejected', 'submitted', 'in_review'].includes(review.status) && (
          <button
            type="button"
            disabled={busy}
            className="self-start px-0 py-1 border-none bg-transparent text-xs text-red-600 underline cursor-pointer"
            onClick={async () => {
              if (!(await confirmAction({ title: 'Batalkan review ini?', description: 'Pengembalian dana dilakukan manual di luar aplikasi.', confirmLabel: 'Batalkan review' }))) return;
              await run(() => cancelReview(review.id, token, true), 'Review dibatalkan.');
            }}
          >
            Batalkan review
          </button>
        )}
      </div>
    </aside>
  );
};

// ---- mentor fee recap ----------------------------------------------------------

const monthLabel = (month: string) =>
  new Date(`${month}-15T00:00:00.000Z`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Sent reviews per mentor per month, gross (before the mentor's share), for paying mentors by hand. */
const FeeRecapCard: React.FC<{ items: AdminPortfolioReview[] }> = ({ items }) => {
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => mentorFeeRecap(items), [items]);
  return (
    <section className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
        <div>
          <h2 className="m-0 text-sm font-semibold text-ld-onyx">Rekap fee mentor</h2>
          <p className="m-0 text-xs text-ld-slate">Review terkirim per mentor per bulan (WIB). Nilai kotor, sebelum bagi hasil.</p>
        </div>
        <button type="button" className={ADMIN_BTN_SECONDARY} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Tutup' : 'Lihat rekap'}</button>
      </div>
      {open && (
        rows.length === 0 ? <p className="m-0 p-4 text-sm text-ld-fog">Belum ada review terkirim.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-ld-slate">
                  <th className="px-4 py-2.5 font-semibold">Bulan</th>
                  <th className="px-4 py-2.5 font-semibold">Mentor</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Review</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Nilai kotor</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.month}-${r.mentorId}`} className="border-t border-ld-frost/60">
                    <td className="px-4 py-2.5 text-ld-graphite">{monthLabel(r.month)}</td>
                    <td className="px-4 py-2.5 font-medium text-ld-onyx">{r.mentorName}</td>
                    <td className="px-4 py-2.5 text-right text-ld-graphite">{r.reviews}</td>
                    <td className="px-4 py-2.5 text-right text-ld-onyx">{formatRupiah(r.gross)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </section>
  );
};

// ---- tab -----------------------------------------------------------------------

const PortfolioReviewsTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const [items, setItems] = useState<AdminPortfolioReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('action');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Overdue is judged against the time the list was loaded.
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminReviews(token).then((list) => { setItems(list); setNow(Date.now()); }).catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat review.'));
  }, [token]);
  useEffect(load, [load]);

  const counts = useMemo(() => {
    const list = items ?? [];
    return {
      payment: list.filter((r) => r.status === 'payment_submitted').length,
      overdue: list.filter((r) => isOverdue(r, now)).length,
      queue: list.filter((r) => r.status === 'submitted').length,
      working: list.filter((r) => r.status === 'in_review').length,
    };
  }, [items, now]);

  if (!token) return null;
  const visible = (items ?? []).filter((r) => matches(filter, r, now));
  const selected = (items ?? []).find((r) => r.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <SettingsCard token={token} />
      {items && <FeeRecapCard items={items} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3"><p className="m-0 text-xs text-amber-900">Perlu konfirmasi bayar</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.payment}</p></div>
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3"><p className="m-0 text-xs text-red-800">Lewat tenggat</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.overdue}</p></div>
        <div className="rounded-xl border border-ld-frost bg-white px-4 py-3"><p className="m-0 text-xs text-ld-slate">Antri mentor</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.queue}</p></div>
        <div className="rounded-xl border border-ld-frost bg-white px-4 py-3"><p className="m-0 text-xs text-ld-slate">Dikerjakan</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.working}</p></div>
      </div>

      <div className="flex flex-wrap gap-4 items-start">
        <section aria-label="Daftar review" className={`${ADMIN_CARD} flex-[999_1_560px] min-w-0`}>
          <div role="tablist" aria-label="Filter status" className="flex flex-wrap gap-1 px-3 py-2.5 border-b border-ld-frost/60">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 rounded-lg border-none text-[13px] cursor-pointer ${filter === f.id ? 'bg-ld-lilac text-[#1f6fbf] font-semibold' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {error && <p className="m-0 p-4 text-sm text-red-600">{error}</p>}
          {!items && !error && <LoadingState label="Memuat review" />}
          {items && visible.length === 0 && <p className="m-0 p-6 text-sm text-ld-fog">Tidak ada review di filter ini.</p>}
          {visible.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-ld-slate">
                    <th className="px-4 py-2.5 font-semibold">Mentee</th>
                    <th className="px-4 py-2.5 font-semibold">Project</th>
                    <th className="px-4 py-2.5 font-semibold">Mentor</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Tenggat</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id} className={`border-t border-ld-frost/60 ${selectedId === r.id ? 'bg-[#f5faff]' : ''}`}>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setSelectedId(r.id)} className="p-0 border-none bg-transparent text-left font-semibold text-ld-onyx cursor-pointer hover:text-ld-violet">
                          {r.menteeName}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-ld-graphite">{r.product}</td>
                      <td className="px-4 py-3 text-ld-graphite">{r.mentorName}</td>
                      <td className="px-4 py-3"><ReviewStatusChip status={r.status} /></td>
                      <td className={`px-4 py-3 whitespace-nowrap ${isOverdue(r, now) ? 'text-red-700 font-semibold' : 'text-ld-slate'}`}>
                        {r.slaDueAt && WITH_MENTOR.includes(r.status) ? formatDate(r.slaDueAt) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selected && <ReviewPanel key={selected.id} review={selected} token={token} onChanged={load} />}
      </div>
    </div>
  );
};

export default PortfolioReviewsTab;
