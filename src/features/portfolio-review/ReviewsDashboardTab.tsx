import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, Copy, Download, Info, ListChecks, Send } from 'lucide-react';
import Stepper from '../../components/common/Stepper';
import {
  GlassCalendarIcon, GlassChartIcon, GlassChecklistIcon, GlassClockIcon, GlassDocIcon, GlassFintechIcon, GlassTrophyIcon,
  type DuoHue, type GlassIconProps,
} from '../../components/illustration/GlassProgramIcons';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../store/useSnackbarStore';
import { confirmAction } from '../../store/useConfirmStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import { CARD_ACTION_PRIMARY, CARD_ACTION_SECONDARY, CARD_ACTION_DANGER, LIST_ACTION_NEUTRAL } from '../admin/components/shared/DashboardCardHeader';
import DashboardBanner from '../admin/components/shared/DashboardBanner';
import { LearningListSkeleton } from '../admin/components/shared/DashboardSkeletons';
import { useLearnerSimulator } from '../qa-simulator/hooks/useLearnerSimulator';
import { isPortfolioReady } from '../qa-simulator/lib/progress';
import { track } from '../../lib/analytics';
import {
  formatRupiah, isReviewSource, MENTEE_CANCELLABLE_STATUSES, MENTEE_NOTE_MAX, PAYMENT_PROOF_MAX_BYTES, PAYMENT_PROOF_TYPES,
  PAYMENT_UPLOAD_STATUSES, paymentDeadline, REVIEW_SLA_WORKING_DAYS,
} from '../../lib/portfolioReview';
import type { MentorQueueItem, PortfolioReview, PortfolioReviewDetail, ReviewBankAccount } from '../../types/portfolioReview';
import {
  cancelReview, createReview, downloadPaymentProof, fetchMentorQueue, fetchMyReviews, fetchPaymentProof, fetchReview, fetchReviewOffer, uploadPaymentProof,
  type ReviewOfferResponse,
} from './lib/portfolioReviewApi';
import ReviewStatusChip from './components/ReviewStatusChip';
import ReviewResultView from './components/ReviewResultView';
import MentorReviewWorkspace from './components/MentorReviewWorkspace';
import ReviewProgress from './components/ReviewProgress';
import ReviewRow from './components/ReviewRow';
import ProofDropzone from './components/ProofDropzone';
import PersonAvatar from './components/PersonAvatar';
import ProjectPhoneThumb from '../qa-simulator/components/ProjectPhoneThumb';
import { dueLabel, formatReviewDate, nextStep, type NextStepTone } from './lib/reviewProgress';

// Dashboard menu "Review portfolio" (PRD tab "Portfolio Review", mockups
// PR-Request / PR-Result). Routes inside /dashboard/reviews:
//   /dashboard/reviews                          list + finished projects to request for
//   /dashboard/reviews/new?project=&source=     pick mentor, note → creates the request
//   /dashboard/reviews/:id                      status, transfer proof upload, cancel, then the result
//   /dashboard/reviews/mentor/:id               the assigned mentor's review screen
// A verified mentor also sees their queue on the list page.

const BASE = '/dashboard/reviews';

const formatDate = formatReviewDate;

const HOW_IT_WORKS = [
  { icon: Send, title: 'Ajukan project', text: 'Pilih mentor dan tulis apa yang ingin kamu fokuskan.' },
  { icon: ListChecks, title: 'Mentor mereview', text: 'Catatan per assignment, skor rubric, dan daftar perbaikan dalam 3 hari kerja.' },
  { icon: CheckCircle2, title: 'Revisi 1x', text: 'Kerjakan perbaikannya, mentor mengecek lagi. Badge "Direview mentor" tampil di portfolio.' },
];

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

const Avatar = PersonAvatar;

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

  const loading = !items && !error;
  const banner = (
    <DashboardBanner
      dismissKey="review-mentor"
      title="Review hasil project dari mentor"
      description="Mentor membaca hasil QA Simulator kamu, memberi catatan per assignment dan daftar perbaikan. Tanpa jadwal sesi, termasuk 1x revisi."
    />
  );

  return (
    <div className="space-y-5">
      {banner}

      {queue && (
        <DashboardCard
          eyebrow="Mentor"
          title="Antrian review kamu"
          actions={<span className="text-sm text-ld-slate">{queue.filter((q) => q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted').length} perlu dikerjakan</span>}
        >
          {queue.length === 0 ? (
            <p className="m-0 text-sm text-ld-fog">Belum ada review yang ditugaskan ke kamu.</p>
          ) : (
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {queue.map((q) => (
                <li key={q.id}>
                  <ReviewRow
                    review={q}
                    to={`${BASE}/mentor/${q.id}`}
                    person={{ role: 'Mentee', name: q.menteeName }}
                    date={(q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted') && q.slaDueAt
                      ? { label: 'Tenggat', iso: q.slaDueAt, withTime: true }
                      : { label: 'Dikirim', iso: q.reviewedAt }}
                  />
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      )}

      {loading && <LearningListSkeleton label="Memuat review" count={1} />}
      {error && <p className="m-0 text-sm text-red-600">{error}</p>}

      {items && items.length > 0 && (
        <DashboardCard title="Pengajuan kamu" actions={<span className="text-sm text-ld-slate">{items.length} review</span>}>
          <ul className="m-0 p-0 list-none flex flex-col gap-3">
            {items.map((r) => (
              <li key={r.id}>
                <ReviewRow review={r} to={`${BASE}/${r.id}`} person={{ role: 'Mentor', name: r.mentorName, avatar: r.mentorAvatar }} date={{ label: 'Diajukan', iso: r.createdAt }} />
              </li>
            ))}
          </ul>
        </DashboardCard>
      )}

      {items && (
        <DashboardCard title={requestable.length > 0 ? 'Siap direview' : 'Belum ada project yang siap direview'}>
          {requestable.length > 0 ? (
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {requestable.map(({ project }) => (
                <li key={project.id} className="group flex items-stretch rounded-xl border border-ld-frost overflow-hidden">
                  <ProjectPhoneThumb projectId={project.id} className="w-[96px] sm:w-[108px] self-stretch min-h-[104px]" scaleClassName="scale-[0.45] sm:scale-[0.5]" />
                  <span className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-3 p-3.5 md:p-4">
                  <span className="min-w-[160px]">
                    <span className="block text-[15px] font-semibold text-ld-onyx">{project.product}</span>
                    <span className="block mt-0.5 text-xs text-ld-slate">{project.phases.length} fase selesai · siap direview mentor</span>
                  </span>
                  <button
                    type="button"
                    className={CARD_ACTION_PRIMARY}
                    onClick={() => {
                      track('portfolio_review_cta_clicked', { placement: 'dashboard', project_id: project.id });
                      navigate(`${BASE}/new?project=${project.id}&source=simulator`);
                    }}
                  >
                    Minta review
                  </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 text-sm text-ld-slate max-w-xl">Selesaikan semua fase satu project QA Simulator, lalu minta mentor mereview hasilnya di sini.</p>
              <Link to="/dashboard/simulator" className={CARD_ACTION_SECONDARY}>Buka QA Simulator</Link>
            </div>
          )}
          {items.length === 0 && (
            <ol className="m-0 mt-5 p-0 list-none grid gap-3 md:grid-cols-3">
              {HOW_IT_WORKS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="rounded-xl bg-ld-cloud p-4">
                  <span className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-white text-ld-violet flex items-center justify-center"><Icon size={16} aria-hidden="true" /></span>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Langkah {i + 1}</span>
                  </span>
                  <p className="m-0 mt-2.5 text-sm font-semibold text-ld-onyx">{title}</p>
                  <p className="m-0 mt-1 text-[13px] text-ld-slate leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          )}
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
  if (!offer) return <LearningListSkeleton label="Memuat penawaran review" count={1} />;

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
      eyebrow={`Minta review · ${offer.product}`}
      title={step === 1 ? 'Pilih mentor' : 'Catatan untuk mentor'}
      onBack={back}
    >
      <div className="-mx-4 md:-mx-6 -mt-4 md:-mt-6 mb-6 px-4 md:px-6 h-12 flex items-center border-b border-ld-frost bg-ld-cloud/40">
        <Stepper
          steps={[{ label: 'Pilih mentor', short: 'Mentor' }, { label: 'Catatan untuk mentor', short: 'Catatan' }, { label: 'Pembayaran', short: 'Bayar' }]}
          current={step}
          reachable={(n) => n === 1 && step === 2}
          onGo={() => setStep(1)}
          ariaLabel="Langkah pengajuan review"
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <div className="min-w-0">
          {step === 1 && (
            <fieldset className="m-0 p-0 border-none">
              <legend className="m-0 mb-3 text-sm text-ld-slate">Mentor yang menerima review {offer.product}.</legend>
              {offer.mentors.length === 0 && <p className="m-0 text-sm text-ld-fog">Belum ada mentor yang menerima review.</p>}
              <div className="flex flex-col gap-3">
                {offer.mentors.map((m) => (
                  <label key={m.id} className={`flex gap-3.5 items-center rounded-xl border p-4 transition-colors focus-within:outline-2 focus-within:outline-ld-violet ${mentorId === m.id ? 'border-ld-violet bg-[#f5faff] shadow-[0_0_0_3px_#e3f2ff]' : 'border-ld-frost bg-white hover:border-ld-ash'} ${m.available ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
                    <input type="radio" name="mentor" value={m.id} checked={mentorId === m.id} disabled={!m.available} onChange={() => setMentorId(m.id)} className="sr-only" />
                    <Avatar name={m.name} src={m.avatar} size={48} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-semibold text-ld-onyx">{m.name}{!m.available && <span className="ml-2 text-xs font-medium text-ld-slate">Kuota penuh</span>}</span>
                      <span className="block mt-0.5 text-[13px] text-ld-slate leading-relaxed line-clamp-2">{m.bio}</span>
                    </span>
                    <span aria-hidden="true" className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center ${mentorId === m.id ? 'bg-ld-violet text-white' : 'border-2 border-ld-ash bg-white'}`}>
                      {mentorId === m.id && <Check size={14} strokeWidth={3} />}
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
        <aside aria-label="Ringkasan" className="rounded-xl border border-ld-frost overflow-hidden text-sm lg:sticky lg:top-20">
          <ProjectPhoneThumb projectId={projectId} className="h-36 border-b border-ld-frost" scaleClassName="scale-[0.62]" topClassName="top-4" lift={false} />
          <div className="p-4 flex flex-col gap-3">
          <div className="min-w-0">
            <p className="m-0 text-[15px] font-semibold text-ld-onyx">{offer.product}</p>
            <p className="m-0 mt-0.5 text-xs text-ld-slate">{offer.projectTitle}</p>
          </div>
          <p className="m-0 flex items-center gap-2 text-[13px] text-ld-slate">
            Mentor: {mentor ? <><Avatar name={mentor.name} src={mentor.avatar} size={22} /><span className="text-ld-onyx font-medium">{mentor.name}</span></> : <span className="text-ld-fog">belum dipilih</span>}
          </p>
          <div className="pt-3 border-t border-ld-frost flex justify-between font-semibold text-ld-onyx"><span>Total</span><span>{formatRupiah(offer.price)}</span></div>
          <p className="m-0 -mt-1.5 text-xs text-emerald-700">Termasuk 1x revisi</p>
          <p className="m-0 flex gap-2 rounded-lg bg-ld-cloud px-3 py-2.5 text-xs text-ld-slate leading-relaxed">
            <Info size={15} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
            <span>Mentor membaca hasil project versi saat kamu lanjut ke pembayaran. Perubahan setelahnya tidak ikut direview.</span>
          </p>
          </div>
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

const PaymentForm: React.FC<{ review: PortfolioReviewDetail; token: string; onDone: (r: PortfolioReview) => void; onCancel: () => void }> = ({ review, token, onDone, onCancel }) => {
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
      <ProofDropzone file={file} error={fileError} onPick={pick} onClear={() => { setFile(null); setFileError(null); }} />
      <label className="block">
        <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Nama pengirim <span className="text-red-600" aria-hidden="true">*</span></span>
        <input
          value={sender}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          onChange={(e) => setSender(e.target.value)}
          className="w-full box-border h-11 px-3.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15"
        />
        <span className="block mt-1.5 text-xs text-ld-slate">Sesuai nama di rekening atau e-wallet yang kamu pakai, supaya admin mudah mencocokkan transfer.</span>
      </label>
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-4 border-t border-ld-frost">
        <button type="button" className={`${CARD_ACTION_DANGER} justify-center`} onClick={onCancel}>Batalkan pengajuan</button>
        <button type="submit" className={`${CARD_ACTION_PRIMARY} justify-center`} disabled={busy || !bank}>{busy ? 'Mengirim…' : 'Kirim bukti transfer'}</button>
      </div>
    </form>
  );
};

const WHAT_YOU_GET: { icon: React.FC<GlassIconProps>; title: string; text: string }[] = [
  { icon: GlassDocIcon, title: 'Catatan per assignment', text: 'Bagian yang sudah bagus dan yang perlu diperbaiki, sampai per baris test case.' },
  { icon: GlassChartIcon, title: 'Skor rubric', text: 'Penilaian mentor dibandingkan penilaian kamu sendiri.' },
  { icon: GlassChecklistIcon, title: 'Action item + 1x revisi', text: 'Daftar perbaikan, lalu mentor mengecek hasil revisimu.' },
];

const RED_HUE: DuoHue = { from: '#fca5a5', to: '#dc2626', light: '#f87171' };
const GREEN_HUE: DuoHue = { from: '#6ee7b7', to: '#059669', light: '#34d399' };
const GREY_HUE: DuoHue = { from: '#dfe3e8', to: '#9aa1ad', light: '#cdd2d9' };

/** Very pale blue tile with a hairline ring: light enough for the duotone icon's own blue to stand out. */
const SOFT_TILE = 'bg-[#f6fbff] ring-1 ring-[#e4f0fd]';

const PANEL_TONE: Record<NextStepTone, { tile: string; icon: React.FC<GlassIconProps>; hue?: DuoHue }> = {
  action: { tile: SOFT_TILE, icon: GlassCalendarIcon },
  waiting: { tile: SOFT_TILE, icon: GlassClockIcon },
  done: { tile: 'bg-emerald-50/50 ring-1 ring-emerald-100', icon: GlassTrophyIcon, hue: GREEN_HUE },
  ended: { tile: 'bg-ld-cloud/60 ring-1 ring-ld-frost', icon: GlassDocIcon, hue: GREY_HUE },
  problem: { tile: 'bg-red-50/50 ring-1 ring-red-100', icon: GlassFintechIcon, hue: RED_HUE },
};

/** "What happens now" for a review without a result yet, with a countdown chip while a mentor deadline runs. */
const StatusPanel: React.FC<{ review: PortfolioReview; action?: React.ReactNode }> = ({ review, action }) => {
  const step = nextStep(review);
  const { tile, icon: Icon, hue } = PANEL_TONE[step.tone];
  // Read once per mount: a countdown in days doesn't need to tick.
  const [now] = useState(() => Date.now());
  const counting = !!review.slaDueAt && ['submitted', 'in_review', 'revision_submitted'].includes(review.status);
  const due = counting ? dueLabel(review.slaDueAt!, now) : null;
  return (
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 rounded-xl border border-ld-frost bg-white p-4 md:p-5">
      <span className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${tile}`}><Icon size={36} hue={hue} /></span>
      <div className="flex-1 min-w-0">
        <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">{step.title}</p>
        <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">{step.detail}</p>
      </div>
      {due && (
        <span className={`hidden sm:inline-flex shrink-0 items-center px-3 py-1.5 rounded-full text-xs font-semibold ${due === 'Lewat tenggat' ? 'bg-red-50 text-red-700' : 'bg-ld-lilac text-[#1f6fbf]'}`}>
          {due}
        </span>
      )}
      {action && <div className="w-full sm:w-auto shrink-0 flex sm:block justify-end">{action}</div>}
    </div>
  );
};

/** While waiting for the mentor: the three things the review brings. */
const WhatYouGet: React.FC<{ review: PortfolioReview }> = ({ review }) => (
  <section aria-labelledby="what-you-get" className="rounded-xl bg-ld-cloud p-4 md:p-5">
    <h2 id="what-you-get" className="m-0 text-sm font-semibold text-ld-onyx">Yang akan kamu terima</h2>
    <ul className="m-0 mt-3 p-0 list-none grid gap-3 sm:grid-cols-3">
      {WHAT_YOU_GET.map(({ icon: Icon, title, text }) => (
        <li key={title} className="rounded-xl border border-ld-frost bg-white p-4 flex sm:flex-col gap-3">
          <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${SOFT_TILE}`}><Icon size={28} /></span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-ld-onyx">{title}</span>
            <span className="block mt-1 text-xs text-ld-slate leading-relaxed">{text}</span>
          </span>
        </li>
      ))}
    </ul>
    <p className="m-0 mt-4 flex items-start gap-2 text-xs text-ld-slate leading-relaxed">
      <Info size={14} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
      <span>Kami kirim email saat hasilnya siap. Sambil menunggu, <Link to={`/qa-simulator/${review.projectId}/portfolio`} className="text-ld-violet">lihat lagi portfolio {review.product}</Link>.</span>
    </p>
  </section>
);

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
  if (!review) return <LearningListSkeleton label="Memuat review" count={1} />;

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
      downloadPaymentProof(await fetchPaymentProof(review.id, token));
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuka bukti.'), 'error');
    }
  };
  const assignments = review.snapshot.phases.reduce((n, p) => n + p.assignments.length, 0);

  return (
    <DashboardCard
      eyebrow="Review Mentor"
      title={`Review ${review.product}`}
      badge={<ReviewStatusChip status={review.status} />}
      onBack={() => navigate(BASE)}
    >
      <div className="flex flex-col gap-6">
        {!['expired', 'cancelled'].includes(review.status) && (
          <div className="pb-5 border-b border-ld-frost"><ReviewProgress review={review} /></div>
        )}
        {review.review ? <ReviewResultView review={review} token={token} onChanged={load} /> : (
          <div className="flex flex-wrap gap-6 items-start">
            <div className="flex-[999_1_420px] min-w-0 flex flex-col gap-4">
              {PAYMENT_UPLOAD_STATUSES.includes(review.status)
                ? <PaymentForm review={review} token={token} onDone={() => load()} onCancel={cancel} />
                : (
                  <StatusPanel
                    review={review}
                    action={(review.status === 'expired' || review.status === 'cancelled') && (
                      <Link to={`${BASE}/new?project=${review.projectId}&source=simulator`} className={CARD_ACTION_PRIMARY}>Ajukan lagi</Link>
                    )}
                  />
                )}
              {['payment_submitted', 'submitted', 'in_review'].includes(review.status) && <WhatYouGet review={review} />}
              {/* The payment form has its own cancel button, next to "Kirim bukti transfer". */}
              {cancellable && !PAYMENT_UPLOAD_STATUSES.includes(review.status) && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={CARD_ACTION_DANGER} onClick={cancel}>Batalkan pengajuan</button>
                </div>
              )}
            </div>
            <aside aria-label="Ringkasan pengajuan" className="flex-[1_1_320px] max-w-full lg:max-w-[360px] rounded-xl border border-ld-frost overflow-hidden text-sm">
              <ProjectPhoneThumb projectId={review.projectId} className="h-32 border-b border-ld-frost" scaleClassName="scale-[0.58]" topClassName="top-4" lift={false} />
              <div className="p-4 flex flex-col gap-4">
              <div className="min-w-0">
                <p className="m-0 text-[15px] font-semibold text-ld-onyx">{review.product}</p>
                <p className="m-0 text-xs text-ld-slate">{review.snapshot.phases.length} fase · {assignments} assignment</p>
              </div>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
                <dt className="text-ld-slate">Mentor</dt>
                <dd className="m-0 flex items-center gap-2 min-w-0 text-ld-onyx font-medium"><Avatar name={review.mentorName} src={review.mentorAvatar} size={22} /><span className="truncate">{review.mentorName}</span></dd>
                <dt className="text-ld-slate">Diajukan</dt>
                <dd className="m-0 text-ld-onyx">{formatDate(review.snapshot.takenAt)}</dd>
                <dt className="text-ld-slate">Total</dt>
                <dd className="m-0 text-ld-onyx font-semibold">{formatRupiah(review.price)} <span className="font-normal text-xs text-emerald-700">· termasuk 1x revisi</span></dd>
              </dl>
              {review.menteeNote && (
                <div>
                  <p className="m-0 mb-1 text-xs text-ld-slate">Catatan kamu untuk mentor</p>
                  <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite leading-relaxed">{review.menteeNote}</p>
                </div>
              )}
              <p className="m-0 flex gap-2 rounded-lg bg-ld-cloud px-3 py-2.5 text-xs text-ld-slate leading-relaxed">
                <Info size={15} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
                <span>Mentor membaca hasil project versi saat kamu mengajukan. Perubahan setelahnya di simulator tidak ikut direview.</span>
              </p>
              {review.hasPaymentProof && (
                <button type="button" onClick={viewProof} className="self-start inline-flex items-center gap-1.5 p-0 border-none bg-transparent text-[13px] text-ld-violet cursor-pointer hover:underline">
                  <Download size={14} aria-hidden="true" />Unduh bukti transfer
                </button>
              )}
              </div>
            </aside>
          </div>
        )}
      </div>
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
