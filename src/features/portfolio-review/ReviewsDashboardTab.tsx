import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Copy, FileText, Upload } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../store/useSnackbarStore';
import { confirmAction } from '../../store/useConfirmStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import { CARD_ACTION_PRIMARY, CARD_ACTION_SECONDARY, CARD_ACTION_DANGER, LIST_ACTION_NEUTRAL } from '../admin/components/shared/DashboardCardHeader';
import { QaPortfolioIcon } from '../../components/illustration/ProductIcons';
import LoadingState from '../../components/common/LoadingState';
import { useLearnerSimulator } from '../qa-simulator/hooks/useLearnerSimulator';
import { isPortfolioReady } from '../qa-simulator/lib/progress';
import { track } from '../../lib/analytics';
import {
  formatRupiah, isReviewSource, MENTEE_CANCELLABLE_STATUSES, MENTEE_NOTE_MAX, PAYMENT_PROOF_MAX_BYTES, PAYMENT_PROOF_TYPES,
  PAYMENT_UPLOAD_STATUSES, paymentDeadline, REVIEW_SLA_WORKING_DAYS,
} from '../../lib/portfolioReview';
import type { MentorQueueItem, PortfolioReview, PortfolioReviewDetail, ReviewBankAccount } from '../../types/portfolioReview';
import {
  cancelReview, createReview, fetchMentorQueue, fetchMyReviews, fetchPaymentProofUrl, fetchReview, fetchReviewOffer, uploadPaymentProof,
  type ReviewOfferResponse,
} from './lib/portfolioReviewApi';
import ReviewStatusChip from './components/ReviewStatusChip';
import ReviewResultView from './components/ReviewResultView';
import MentorReviewWorkspace from './components/MentorReviewWorkspace';

// Dashboard menu "Review portfolio" (PRD tab "Portfolio Review", mockups
// PR-Request / PR-Result). Routes inside /dashboard/reviews:
//   /dashboard/reviews                          list + finished projects to request for
//   /dashboard/reviews/new?project=&source=     pick mentor, note → creates the request
//   /dashboard/reviews/:id                      status, transfer proof upload, cancel, then the result
//   /dashboard/reviews/mentor/:id               the assigned mentor's review screen
// A verified mentor also sees their queue on the list page.

const BASE = '/dashboard/reviews';

function formatDate(iso: string | null, withTime = false): string {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(iso)) + (withTime ? ' WIB' : '');
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

const Avatar: React.FC<{ name: string; src?: string; size?: number }> = ({ name, src, size = 40 }) => {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  return src ? (
    <img src={src} alt="" width={size} height={size} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="rounded-full bg-ld-lilac text-[#1f6fbf] font-semibold text-xs flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      {initials || 'M'}
    </span>
  );
};

// ---- list -------------------------------------------------------------------

const ReviewList: React.FC<{ token: string }> = ({ token }) => {
  const navigate = useNavigate();
  const [items, setItems] = useState<PortfolioReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { rows } = useLearnerSimulator(token);

  useEffect(() => {
    fetchMyReviews(token).then(setItems).catch((err) => setError(errorText(err, 'Gagal memuat review.')));
  }, [token]);

  const [queue, setQueue] = useState<MentorQueueItem[] | null>(null);
  useEffect(() => {
    fetchMentorQueue(token).then(setQueue).catch(() => setQueue(null));
  }, [token]);

  const finished = useMemo(() => (rows ?? []).filter((r) => isPortfolioReady(r.project, r.progress)), [rows]);
  const activeProjects = new Set((items ?? []).filter((r) => !['closed', 'expired', 'cancelled'].includes(r.status)).map((r) => r.projectId));
  const requestable = finished.filter((r) => !activeProjects.has(r.project.id));

  return (
    <div className="space-y-5">
      {queue && (
        <DashboardCard eyebrow="Mentor" title="Antrian review kamu" actions={<span className="text-sm text-ld-slate">{queue.filter((q) => q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted').length} perlu dikerjakan</span>}>
          {queue.length === 0 ? (
            <p className="m-0 text-sm text-ld-fog">Belum ada review yang ditugaskan ke kamu.</p>
          ) : (
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {queue.map((q) => (
                <li key={q.id}>
                  <Link to={`${BASE}/mentor/${q.id}`} className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-white p-4 no-underline hover:border-ld-violet transition-colors">
                    <span className="flex-1 min-w-[200px]">
                      <span className="block text-sm font-semibold text-ld-onyx">{q.menteeName} · {q.product}</span>
                      <span className="block text-xs text-ld-slate">
                        {(q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted') && q.slaDueAt ? `Tenggat ${formatDate(q.slaDueAt, true)}` : `Dikirim ${formatDate(q.reviewedAt)}`}
                      </span>
                    </span>
                    <ReviewStatusChip status={q.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      )}

      <DashboardCard icon={<QaPortfolioIcon size={44} />} eyebrow="Review portfolio" title="Review dari mentor">
        <p className="m-0 mb-4 text-sm text-ld-slate leading-relaxed">
          Mentor membaca hasil project QA Simulator kamu, memberi catatan per assignment dan daftar perbaikan. Tanpa jadwal sesi, termasuk 1x revisi.
        </p>
        {error && <p className="m-0 text-sm text-red-600">{error}</p>}
        {!items && !error && <LoadingState label="Memuat review" />}
        {items && items.length === 0 && <p className="m-0 text-sm text-ld-fog">Belum ada pengajuan review.</p>}
        {items && items.length > 0 && (
          <ul className="m-0 p-0 list-none flex flex-col gap-3">
            {items.map((r) => (
              <li key={r.id}>
                <Link to={`${BASE}/${r.id}`} className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-white p-4 no-underline hover:border-ld-violet transition-colors">
                  <span className="flex-1 min-w-[200px]">
                    <span className="block text-sm font-semibold text-ld-onyx">{r.product}</span>
                    <span className="block text-xs text-ld-slate">Mentor {r.mentorName} · diajukan {formatDate(r.createdAt)}</span>
                  </span>
                  <ReviewStatusChip status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>

      {requestable.length > 0 && (
        <DashboardCard title="Siap direview">
          <ul className="m-0 p-0 list-none flex flex-col gap-3">
            {requestable.map(({ project }) => (
              <li key={project.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost p-4">
                <span className="flex-1 min-w-[200px]">
                  <span className="block text-sm font-semibold text-ld-onyx">{project.product}</span>
                  <span className="block text-xs text-ld-slate">{project.phases.length} fase selesai</span>
                </span>
                <button
                  type="button"
                  className={LIST_ACTION_NEUTRAL}
                  onClick={() => {
                    track('portfolio_review_cta_clicked', { placement: 'dashboard', project_id: project.id });
                    navigate(`${BASE}/new?project=${project.id}&source=simulator`);
                  }}
                >
                  Minta review
                </button>
              </li>
            ))}
          </ul>
        </DashboardCard>
      )}
    </div>
  );
};

// ---- request wizard ----------------------------------------------------------

const RequestWizard: React.FC<{ token: string }> = ({ token }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [params] = useSearchParams();
  const projectId = params.get('project') ?? '';
  const rawSource = params.get('source') ?? 'simulator';
  const source = isReviewSource(rawSource) ? rawSource : 'simulator';

  const [offer, setOffer] = useState<ReviewOfferResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [mentorId, setMentorId] = useState<string>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchReviewOffer(projectId, token).then((o) => {
      if (o.activeReviewId) { navigate(`${BASE}/${o.activeReviewId}`, { replace: true }); return; }
      setOffer(o);
    }).catch((err) => setError(errorText(err, 'Gagal memuat penawaran review.')));
  }, [projectId, token, navigate]);

  const shownError = projectId ? error : 'Project tidak dipilih.';
  if (shownError) return <DashboardCard title="Minta review mentor" onBack={() => navigate(BASE)}><p className="m-0 text-sm text-red-600">{shownError}</p></DashboardCard>;
  if (!offer) return <LoadingState label="Memuat penawaran review" />;

  const back = () => (step === 2 ? setStep(1) : navigate(BASE));
  if (!offer.eligible || !offer.open || offer.price === null) {
    return (
      <DashboardCard title="Minta review mentor" onBack={back}>
        <p className="m-0 text-sm text-ld-slate">
          {!offer.eligible ? `Selesaikan semua fase ${offer.product} dulu, lalu ajukan review.` : 'Review portfolio untuk project ini belum dibuka. Coba lagi nanti.'}
        </p>
      </DashboardCard>
    );
  }

  const mentor = offer.mentors.find((m) => m.id === mentorId);
  const submit = async () => {
    if (!mentor) return;
    setBusy(true);
    try {
      const review = await createReview({ projectId, mentorId, note, source }, token);
      track('portfolio_review_requested', { project_id: projectId, mentor_id: mentorId, price: review.price, source });
      navigate(`${BASE}/${review.id}`);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuat pengajuan.'), 'error');
      setBusy(false);
    }
  };

  return (
    <DashboardCard
      eyebrow={`Langkah ${step} dari 3`}
      title={step === 1 ? 'Pilih mentor' : 'Catatan untuk mentor'}
      onBack={back}
    >
      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-[999_1_420px] min-w-0">
          {step === 1 && (
            <fieldset className="m-0 p-0 border-none">
              <legend className="m-0 mb-3 text-sm text-ld-slate">Mentor yang menerima review {offer.product}.</legend>
              {offer.mentors.length === 0 && <p className="m-0 text-sm text-ld-fog">Belum ada mentor yang menerima review.</p>}
              <div className="flex flex-col gap-3">
                {offer.mentors.map((m) => (
                  <label key={m.id} className={`flex gap-3 items-start rounded-xl border p-4 cursor-pointer transition-colors ${mentorId === m.id ? 'border-ld-violet bg-[#f5faff]' : 'border-ld-frost bg-white hover:border-ld-ash'} ${m.available ? '' : 'opacity-60 cursor-not-allowed'}`}>
                    <input type="radio" name="mentor" value={m.id} checked={mentorId === m.id} disabled={!m.available} onChange={() => setMentorId(m.id)} className="mt-3 accent-ld-violet" />
                    <Avatar name={m.name} src={m.avatar} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ld-onyx">{m.name}{!m.available && <span className="ml-2 text-xs font-medium text-ld-slate">Kuota penuh</span>}</span>
                      <span className="block text-[13px] text-ld-slate leading-relaxed line-clamp-2">{m.bio}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {step === 2 && (
            <label className="block">
              <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Apa yang ingin kamu fokuskan? (opsional)</span>
              <textarea
                value={note}
                maxLength={MENTEE_NOTE_MAX}
                rows={5}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: tolong fokus ke bug report, saya sedang melamar QA fintech."
                className="w-full box-border px-3.5 py-2.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] resize-y focus:outline-2 focus:outline-ld-violet"
              />
              <span className="block mt-1 text-xs text-ld-slate text-right">{note.length}/{MENTEE_NOTE_MAX}</span>
            </label>
          )}
          <div className="flex justify-between gap-3 mt-5">
            <button type="button" className={CARD_ACTION_SECONDARY} onClick={back}>Kembali</button>
            {step === 1 ? (
              <button type="button" className={CARD_ACTION_PRIMARY} disabled={!mentor} onClick={() => setStep(2)}>Lanjut</button>
            ) : (
              <button type="button" className={CARD_ACTION_PRIMARY} disabled={busy} onClick={submit}>{busy ? 'Menyimpan…' : 'Lanjut ke pembayaran'}</button>
            )}
          </div>
        </div>
        <aside aria-label="Ringkasan" className="flex-[1_1_260px] rounded-xl bg-ld-cloud p-4 text-sm">
          <p className="m-0 font-semibold text-ld-onyx">{offer.product}</p>
          <p className="m-0 mt-0.5 text-xs text-ld-slate">{offer.projectTitle}</p>
          <p className="m-0 mt-3 text-ld-slate">Mentor: <span className="text-ld-onyx">{mentor?.name ?? 'belum dipilih'}</span></p>
          <div className="mt-3 pt-3 border-t border-ld-frost flex justify-between font-semibold text-ld-onyx"><span>Total</span><span>{formatRupiah(offer.price)}</span></div>
          <p className="m-0 mt-1 text-xs text-emerald-700">Termasuk 1x revisi</p>
          <p className="m-0 mt-3 text-xs text-ld-slate leading-relaxed">Hasil project dibekukan saat kamu lanjut ke pembayaran. Mentor membaca versi itu.</p>
        </aside>
      </div>
    </DashboardCard>
  );
};

// ---- detail ------------------------------------------------------------------

const BankBox: React.FC<{ bank: ReviewBankAccount; price: number }> = ({ bank, price }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-ld-cloud px-4 py-3">
        <p className="m-0 text-xs text-ld-slate">Nominal transfer</p>
        <p className="m-0 mt-1 text-xl font-bold text-ld-onyx">{formatRupiah(price)}</p>
      </div>
      <div className="rounded-xl bg-ld-cloud px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-xs text-ld-slate">{bank.bankName} a.n. {bank.accountName}</p>
          <p className="m-0 mt-1 text-base font-semibold text-ld-onyx tracking-wide">{bank.accountNumber}</p>
        </div>
        <button
          type="button"
          className={LIST_ACTION_NEUTRAL}
          onClick={() => { navigator.clipboard?.writeText(bank.accountNumber.replace(/[\s-]/g, '')).then(() => setCopied(true)).catch(() => {}); }}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? 'Tersalin' : 'Salin'}
        </button>
      </div>
    </div>
  );
};

const PaymentForm: React.FC<{ review: PortfolioReviewDetail; token: string; onDone: (r: PortfolioReview) => void }> = ({ review, token, onDone }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const user = useAdminAuthStore((s) => s.user);
  const [bank, setBank] = useState<ReviewBankAccount | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sender, setSender] = useState(user?.name ?? '');
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchReviewOffer(review.projectId, token).then((o) => setBank(o.bank)).catch(() => setBank(null));
  }, [review.projectId, token]);

  const pick = (f: File | undefined) => {
    setFileError(null);
    if (!f) return;
    if (!PAYMENT_PROOF_TYPES.includes(f.type)) { setFileError('File harus JPG, PNG, WebP atau PDF.'); return; }
    if (f.size > PAYMENT_PROOF_MAX_BYTES) { setFileError('Ukuran file maksimal 2 MB.'); return; }
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setFileError('Pilih file bukti transfer.'); return; }
    setBusy(true);
    try {
      const updated = await uploadPaymentProof(review.id, file, sender, token);
      track('portfolio_review_payment_uploaded', { project_id: review.projectId, attempt: review.status === 'payment_rejected' ? 2 : 1 });
      showSnackbar('Bukti transfer terkirim. Admin akan mengecek dalam 12 jam.', 'success');
      onDone(updated);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal mengunggah bukti.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const deadlineFrom = review.status === 'payment_rejected' ? review.updatedAt : review.createdAt;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {review.status === 'payment_rejected' && (
        <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Bukti sebelumnya ditolak: {review.paymentRejectReason}. Upload ulang bukti yang benar.
        </p>
      )}
      <p className="m-0 text-sm text-ld-slate">
        Transfer lalu upload bukti sebelum {formatDate(paymentDeadline(deadlineFrom), true)}. Admin cek dalam 12 jam, lalu tenggat mentor ({REVIEW_SLA_WORKING_DAYS} hari kerja) mulai berjalan.
      </p>
      {bank ? <BankBox bank={bank} price={review.price} /> : <p className="m-0 text-sm text-ld-fog">Memuat rekening tujuan…</p>}
      <div>
        <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Bukti transfer <span className="text-red-600">*</span></span>
        <label className="flex items-center gap-3 rounded-xl border border-dashed border-ld-ash bg-white px-4 py-3 cursor-pointer hover:border-ld-violet focus-within:outline-2 focus-within:outline-ld-violet">
          <span className="w-10 h-10 rounded-lg bg-ld-lilac text-[#1f6fbf] flex items-center justify-center shrink-0">
            {file ? <FileText size={18} aria-hidden="true" /> : <Upload size={18} aria-hidden="true" />}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-ld-onyx truncate">{file ? file.name : 'Pilih file'}</span>
            <span className="block text-xs text-ld-slate">{file ? `${Math.round(file.size / 1024)} KB` : 'JPG, PNG, WebP atau PDF, maks 2 MB'}</span>
          </span>
          <input type="file" accept={PAYMENT_PROOF_TYPES.join(',')} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {fileError && <p className="m-0 mt-1.5 text-xs text-red-600">{fileError}</p>}
        <p className="m-0 mt-1.5 text-xs text-ld-slate">Hanya kamu dan admin yang bisa melihat file ini.</p>
      </div>
      <label className="block">
        <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Nama pengirim di rekening <span className="text-red-600">*</span></span>
        <input
          value={sender}
          required
          minLength={2}
          maxLength={80}
          onChange={(e) => setSender(e.target.value)}
          className="w-full box-border px-3.5 py-2.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-2 focus:outline-ld-violet"
        />
      </label>
      <div className="flex justify-end">
        <button type="submit" className={CARD_ACTION_PRIMARY} disabled={busy || !bank}>{busy ? 'Mengirim…' : 'Kirim bukti transfer'}</button>
      </div>
    </form>
  );
};

const STATUS_COPY: Partial<Record<PortfolioReview['status'], string>> = {
  payment_submitted: 'Bukti transfer sudah terkirim. Admin sedang mengecek pembayaran, biasanya dalam 12 jam.',
  submitted: 'Pembayaran dikonfirmasi. Review kamu sudah di antrian mentor.',
  in_review: 'Mentor sedang membaca hasil project kamu.',
  reviewed: 'Review selesai. Hasilnya segera tampil di halaman ini.',
  revision_submitted: 'Revisi kamu sedang dicek mentor.',
  closed: 'Review ditutup.',
  expired: 'Pengajuan kedaluwarsa karena bukti transfer tidak diunggah dalam 48 jam. Ajukan lagi kapan saja.',
  cancelled: 'Pengajuan dibatalkan.',
};

const ReviewDetail: React.FC<{ id: string; token: string }> = ({ id, token }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [review, setReview] = useState<PortfolioReviewDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchReview(id, token).then(setReview).catch((err) => setError(errorText(err, 'Review tidak ditemukan.')));
  }, [id, token]);
  useEffect(load, [load]);

  if (error) return <DashboardCard title="Review portfolio" onBack={() => navigate(BASE)}><p className="m-0 text-sm text-red-600">{error}</p></DashboardCard>;
  if (!review) return <LoadingState label="Memuat review" />;

  const cancellable = MENTEE_CANCELLABLE_STATUSES.includes(review.status);
  const cancel = async () => {
    if (!(await confirmAction({ title: 'Batalkan pengajuan?', description: 'Kalau kamu sudah transfer, hubungi admin untuk pengembalian dana.', confirmLabel: 'Batalkan' }))) return;
    try {
      await cancelReview(review.id, token);
      showSnackbar('Pengajuan dibatalkan.', 'info');
      load();
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membatalkan.'), 'error');
    }
  };
  const viewProof = async () => {
    try {
      const url = await fetchPaymentProofUrl(review.id, token);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuka bukti.'), 'error');
    }
  };
  const assignments = review.snapshot.phases.reduce((n, p) => n + p.assignments.length, 0);

  return (
    <DashboardCard
      eyebrow="Review portfolio"
      title={`Review ${review.product}`}
      badge={<ReviewStatusChip status={review.status} />}
      onBack={() => navigate(BASE)}
    >
      {review.review ? <ReviewResultView review={review} token={token} onChanged={load} /> : (
      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-[999_1_420px] min-w-0 flex flex-col gap-4">
          {PAYMENT_UPLOAD_STATUSES.includes(review.status) ? (
            <PaymentForm review={review} token={token} onDone={() => load()} />
          ) : (
            <p className="m-0 text-sm text-ld-graphite leading-relaxed">{STATUS_COPY[review.status]}</p>
          )}
          {(review.status === 'submitted' || review.status === 'in_review') && review.slaDueAt && (
            <p className="m-0 text-sm text-ld-slate">Tenggat mentor: <span className="font-semibold text-ld-onyx">{formatDate(review.slaDueAt, true)}</span></p>
          )}
          <div className="flex flex-wrap gap-2">
            {review.hasPaymentProof && <button type="button" className={CARD_ACTION_SECONDARY} onClick={viewProof}>Lihat bukti transfer</button>}
            {cancellable && <button type="button" className={CARD_ACTION_DANGER} onClick={cancel}>Batalkan pengajuan</button>}
            {(review.status === 'expired' || review.status === 'cancelled') && (
              <Link to={`${BASE}/new?project=${review.projectId}&source=simulator`} className={CARD_ACTION_PRIMARY}>Ajukan lagi</Link>
            )}
          </div>
        </div>
        <aside aria-label="Ringkasan pengajuan" className="flex-[1_1_280px] rounded-xl border border-ld-frost p-4 text-sm flex flex-col gap-3">
          <div>
            <p className="m-0 font-semibold text-ld-onyx">{review.product}</p>
            <p className="m-0 text-xs text-ld-slate">{review.snapshot.phases.length} fase · {assignments} assignment · dibekukan {formatDate(review.snapshot.takenAt)}</p>
          </div>
          <div className="flex items-center gap-3">
            <Avatar name={review.mentorName} src={review.mentorAvatar} size={36} />
            <p className="m-0 font-semibold text-ld-onyx">{review.mentorName}</p>
          </div>
          {review.menteeNote && <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite leading-relaxed">"{review.menteeNote}"</p>}
          <div className="pt-3 border-t border-ld-frost flex justify-between font-semibold text-ld-onyx"><span>Total</span><span>{formatRupiah(review.price)}</span></div>
        </aside>
      </div>
      )}
    </DashboardCard>
  );
};

const ReviewsDashboardTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const [sub, subId] = location.pathname.replace(/^\/dashboard\/reviews\/?/, '').split('/');
  if (!token) return null;
  if (sub === 'new') return <RequestWizard token={token} />;
  if (sub === 'mentor' && subId) return <MentorReviewWorkspace key={subId} id={subId} token={token} />;
  if (sub) return <ReviewDetail key={sub} id={sub} token={token} />;
  return <ReviewList token={token} />;
};

export default ReviewsDashboardTab;
