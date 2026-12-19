import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, ChevronDown, ListChecks, Star } from 'lucide-react';
import { GlassAlertIcon, GlassChartIcon, GlassChecklistIcon, GlassCheckIcon, GlassMentoringIcon, GlassRedoIcon, GlassReviewedSealIcon } from '../../../components/illustration/GlassProgramIcons';
import { AMBER_HUE, GREEN_HUE, RED_HUE } from '../lib/reviewHues';
import TabToggle from '../../../components/common/TabToggle';
import PersonAvatar from './PersonAvatar';
import { ADMIN_CARD as CARD } from '../../admin/components/shared/adminCard';
import Checkbox from '../../../components/common/Checkbox';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { track } from '../../../lib/analytics';
import { bookingPrefillUrl } from '../../mentoring/lib/bookingPrefill';
import {
  ACTION_PRIORITIES, ANNOTATION_LABELS, assignmentScores, canRequestRevision, overallScores, phaseScores, PRIORITY_LABELS, revisionDeadline, rubricGaps,
  rubricUnderrated, selfCalibration, VERDICT_LABELS,
} from '../../../lib/portfolioReview';
import type {
  ActionPriority, AnnotationKind, PhaseVerdict, PortfolioReviewDetail, ReviewAnnotation, ReviewSnapshotAssignment,
} from '../../../types/portfolioReview';
import { confirmAction } from '../../../store/useConfirmStore';
import { rateReview, requestReviewRevision, setReviewActionDone, setReviewBadgeHidden } from '../lib/portfolioReviewApi';
import RatingForm from './RatingForm';
import AnnotationNote from './AnnotationNote';
import AnnotationKindIcon from './AnnotationKindIcon';
import SnapshotAssignment from './SnapshotAssignment';
import { REVIEW_SPLIT } from '../lib/reviewLayout';

// The learner's review result (mockups PR-Result / PR-Mobile): mentor summary,
// self vs mentor score, verdict per phase, notes per assignment and the
// action item checklist. Also shown read-only to the mentor and admins.

const VERDICT_TONE: Record<PhaseVerdict, string> = {
  ready: 'border-[#d5efe2] bg-[#f6faf8] text-emerald-700',
  almost: 'border-[#f7dcb4] bg-[#fffaf2] text-amber-800',
  redo: 'border-red-200 bg-red-50 text-red-700',
};
const PRIORITY_TONE: Record<ActionPriority, string> = {
  high: 'border-red-200 bg-red-50 text-red-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  low: 'border-ld-frost bg-ld-cloud text-ld-slate',
};

/**
 * Overall rubric score: the mentor's score large, one bar with the
 * self-assessment as a marker, how accurate the self-assessment was, the
 * score per phase, and the criteria the two disagree on in both directions.
 */
const ScoreCard: React.FC<{
  self: number;
  mentor: number;
  labels: { self: string; mentor: string };
  phases: { phaseId: string; title: string; self: number; mentor: number }[];
  overrated: string[];
  underrated: string[];
  viewerRole: PortfolioReviewDetail['viewerRole'];
}> = ({ self, mentor, labels, phases, overrated, underrated, viewerRole }) => {
  const diff = Math.abs(mentor - self);
  const calibration = selfCalibration({ self, mentor });
  const mentee = viewerRole === 'mentee';
  const calibrationView = {
    accurate: { tone: 'border-emerald-200 bg-emerald-50 text-emerald-800', text: mentee ? `Penilaian dirimu akurat (selisih ${diff} poin)` : `Penilaian diri mentee akurat (selisih ${diff} poin)` },
    over: { tone: 'border-amber-200 bg-amber-50 text-amber-800', text: mentee ? `Kamu menilai diri ${diff} poin lebih tinggi` : `Mentee menilai diri ${diff} poin lebih tinggi` },
    under: { tone: 'border-indigo-200 bg-indigo-50 text-indigo-700', text: mentee ? `Kamu lebih baik dari penilaianmu (+${diff} poin)` : `Mentee lebih baik dari penilaian dirinya (+${diff} poin)` },
  }[calibration];
  const gapList = (items: string[], dot: string) => (
    <ul className="m-0 p-0 list-none flex flex-col gap-1">
      {items.slice(0, 3).map((g) => (
        <li key={g} className="flex items-start gap-1.5 text-xs leading-relaxed text-ld-slate">
          <span aria-hidden="true" className={`mt-1.5 w-1 h-1 rounded-full shrink-0 ${dot}`} />{g}
        </li>
      ))}
      {items.length > 3 && <li className="text-xs text-ld-fog pl-2.5">dan {items.length - 3} lainnya</li>}
    </ul>
  );
  return (
    <div className={`${CARD} p-4 md:p-5 flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Skor rubric</p>
          <p className="m-0 mt-1.5 flex items-baseline gap-1.5">
            <span className="text-[32px] leading-none font-bold tracking-tight text-ld-onyx tabular-nums">{mentor}%</span>
            <span className="text-xs text-ld-slate">penilaian {labels.mentor.toLowerCase()}</span>
          </p>
        </div>
        <GlassChartIcon size={36} />
      </div>
      <div>
        <span className="relative block h-2.5 rounded-full bg-[#e3e7ec]" role="img" aria-label={`Penilaian ${labels.mentor.toLowerCase()} ${mentor}%, penilaian ${labels.self.toLowerCase()} ${self}%`}>
          <span className="absolute inset-y-0 left-0 rounded-full bg-ld-violet" style={{ width: `${mentor}%` }} />
          <span aria-hidden="true" className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-ld-graphite" style={{ left: `calc(${self}% - 1px)` }} />
        </span>
        <p className="m-0 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ld-slate">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-ld-violet" />{labels.mentor} {mentor}%</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="w-0.5 h-3 rounded-full bg-ld-graphite" />{labels.self} {self}%</span>
        </p>
      </div>
      <span className={`self-start px-2 py-1 rounded-md border text-xs font-medium ${calibrationView.tone}`}>{calibrationView.text}</span>

      {phases.length > 1 && (
        <div className="pt-3 border-0 border-t border-solid border-ld-frost">
          <p className="m-0 mb-2 text-xs font-medium text-ld-graphite">Per fase</p>
          <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
            {phases.map((p) => (
              <li key={p.phaseId}>
                <p className="m-0 flex items-baseline justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate text-ld-graphite">{p.title}</span>
                  <span className="shrink-0 font-semibold text-ld-onyx tabular-nums">{p.mentor}%</span>
                </p>
                <span className="relative mt-1 block h-1.5 rounded-full bg-[#e3e7ec]" role="img" aria-label={`${p.title}: ${labels.mentor.toLowerCase()} ${p.mentor}%, ${labels.self.toLowerCase()} ${p.self}%`}>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-ld-violet" style={{ width: `${p.mentor}%` }} />
                  <span aria-hidden="true" className="absolute -top-0.5 -bottom-0.5 w-0.5 rounded-full bg-ld-graphite" style={{ left: `calc(${p.self}% - 1px)` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(overrated.length > 0 || underrated.length > 0) && (
        <div className="pt-3 border-0 border-t border-solid border-ld-frost flex flex-col gap-3">
          {overrated.length > 0 && (
            <div>
              <p className="m-0 mb-1.5 text-xs font-medium text-ld-graphite">{mentee ? 'Kamu centang, mentor belum' : 'Dicentang mentee, belum oleh mentor'}</p>
              {gapList(overrated, 'bg-amber-500')}
            </div>
          )}
          {underrated.length > 0 && (
            <div>
              <p className="m-0 mb-1.5 text-xs font-medium text-ld-graphite">{mentee ? 'Sudah terpenuhi, tapi tidak kamu centang' : 'Terpenuhi, tapi tidak dicentang mentee'}</p>
              {gapList(underrated, 'bg-emerald-500')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface Props {
  review: PortfolioReviewDetail;
  token: string;
  /** Reload the review after a status change (revision, close, rating). */
  onChanged?: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
}

/**
 * "Langkah berikutnya" at the top of the learner's result while the revision
 * round is open (Design canvas PR2-Result): how many action items are left,
 * the revision deadline, progress, and Ajukan revisi / Tutup tanpa revisi
 * (the latter opens the rating form in place).
 */
const NextStepBanner: React.FC<{ review: PortfolioReviewDetail; token: string; onChanged?: () => void; doneCount: number }> = ({ review, token, onChanged, doneCount }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [mode, setMode] = useState<'idle' | 'close'>('idle');
  const [busy, setBusy] = useState(false);
  // Time-based: read once when the banner mounts (lint-pure render).
  const [now] = useState(() => new Date().toISOString());
  const total = review.review!.actions.length;
  const left = total - doneCount;
  const open = canRequestRevision(review.status, review.reviewedAt, now);
  const deadline = review.reviewedAt ? formatDate(revisionDeadline(review.reviewedAt)) : '';

  const run = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try { await fn(); showSnackbar(message, 'success'); onChanged?.(); } catch (err) { showSnackbar(err instanceof Error ? err.message : 'Gagal.', 'error'); } finally { setBusy(false); }
  };

  if (mode === 'close') {
    return (
      <section aria-label="Tutup review" className={`${CARD} p-4 md:p-5`}>
        <RatingForm
          submitLabel="Tutup review"
          busy={busy}
          onCancel={() => setMode('idle')}
          onSubmit={(rating, comment) => run(async () => {
            await rateReview(review.id, 'close', rating, comment, token);
            track('portfolio_review_closed', { project_id: review.projectId, rating, revised: false });
          }, 'Review ditutup. Terima kasih atas rating-nya.')}
        />
      </section>
    );
  }

  const title = !open
    ? 'Masa revisi sudah lewat'
    : left > 0 ? `Kerjakan ${left} action item lagi, lalu ajukan revisi` : 'Semua action item selesai. Ajukan revisi sekarang';
  return (
    <section aria-label="Langkah berikutnya" className={`${CARD} relative p-4 md:p-5 flex flex-wrap items-center gap-4 md:gap-5 bg-[linear-gradient(135deg,#f3f9ff_0%,#ffffff_70%)]`}>
      <GlassChecklistIcon size={44} className="shrink-0" />
      <div className="flex-[999_1_360px] min-w-0 flex flex-col gap-1.5">
        <h2 className="m-0 text-base md:text-lg font-semibold text-ld-onyx">{title}</h2>
        <p className="m-0 text-[13px] leading-relaxed text-ld-graphite">
          {open
            ? <>Revisi 1x sudah termasuk, sampai <strong className="text-ld-onyx">{deadline}</strong>. Mentor mengecek dalam 2 hari kerja.</>
            : 'Kamu masih bisa menutup review dan memberi rating.'}
        </p>
        {total > 0 && (
          <div className="mt-1 flex items-center gap-2.5 max-w-md">
            <span className="flex-1 h-2 rounded-full bg-[#dbeafe] overflow-hidden" aria-hidden="true">
              <span className="block h-2 rounded-full bg-ld-violet transition-[width]" style={{ width: `${(doneCount / total) * 100}%` }} />
            </span>
            <span className="text-xs font-semibold text-ld-onyx tabular-nums">{doneCount}/{total} selesai</span>
          </div>
        )}
      </div>
      <div className="shrink-0 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setMode('close')} className="h-10 px-4 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite whitespace-nowrap cursor-pointer hover:bg-ld-cloud">
          Tutup tanpa revisi
        </button>
        {open && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!(await confirmAction({
                title: 'Ajukan revisi?',
                description: `Mentor akan membaca hasil project terbaru kamu di simulator. Revisi hanya 1x. ${doneCount} dari ${total} action item sudah kamu tandai selesai.`,
                confirmLabel: 'Ajukan revisi',
              }))) return;
              await run(async () => {
                await requestReviewRevision(review.id, token);
                track('portfolio_review_revision_requested', { project_id: review.projectId, actions_done: doneCount, actions_total: total });
              }, 'Revisi diajukan. Mentor akan mengecek dalam 2 hari kerja.');
            }}
            className="h-10 px-4 rounded-lg border-none bg-ld-midnight text-sm font-medium text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            Ajukan revisi
          </button>
        )}
      </div>
    </section>
  );
};

/** Mentor / admin side panel: the learner, how far they are with the action items, the revision window, their rating. */
const MenteeProgressCard: React.FC<{ review: PortfolioReviewDetail; doneCount: number }> = ({ review, doneCount }) => {
  // Time-based: read once on mount (lint-pure render).
  const [now] = useState(() => Date.now());
  const total = review.review!.actions.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const deadline = review.reviewedAt ? revisionDeadline(review.reviewedAt) : null;
  const daysLeft = deadline ? Math.ceil((Date.parse(deadline) - now) / 86_400_000) : null;
  const revisionWindow = review.status === 'reviewed' && deadline
    ? daysLeft !== null && daysLeft >= 0
      ? { tone: daysLeft <= 3 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-ld-frost bg-ld-cloud text-ld-graphite', text: daysLeft === 0 ? 'Masa revisi berakhir hari ini' : `Sisa ${daysLeft} hari masa revisi` }
      : { tone: 'border-ld-frost bg-ld-cloud text-ld-slate', text: 'Masa revisi sudah lewat' }
    : review.status === 'revision_submitted'
      ? { tone: 'border-[#9fd0ff] bg-[#eef7ff] text-[#1f6fbf]', text: 'Revisi diajukan, menunggu dicek' }
      : review.status === 'closed'
        ? { tone: 'border-emerald-200 bg-emerald-50 text-emerald-800', text: review.revisionResult ? 'Selesai setelah revisi' : 'Ditutup tanpa revisi' }
        : null;
  return (
    <div className={`${CARD} p-4 flex flex-col gap-3.5`}>
      <div className="flex items-center gap-3">
        <PersonAvatar name={review.menteeName ?? 'Mentee'} src={review.menteeAvatar} size={40} />
        <div className="min-w-0">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Progres mentee</p>
          <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{review.menteeName ?? 'Mentee'}</p>
        </div>
      </div>
      <div>
        <p className="m-0 mb-1.5 flex items-baseline justify-between text-[13px]">
          <span className="text-ld-graphite">Action item ditandai selesai</span>
          <span className="font-semibold text-ld-onyx tabular-nums">{doneCount}/{total}</span>
        </p>
        <span className="block h-2 rounded-full bg-ld-frost overflow-hidden" role="img" aria-label={`${doneCount} dari ${total} action item selesai`}>
          <span className="block h-2 rounded-full bg-emerald-500 transition-[width]" style={{ width: `${pct}%` }} />
        </span>
      </div>
      {revisionWindow && (
        <p className={`m-0 self-start inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium ${revisionWindow.tone}`}>
          <CalendarDays size={13} aria-hidden="true" />{revisionWindow.text}
          {review.status === 'reviewed' && deadline && daysLeft !== null && daysLeft >= 0 && <span className="font-normal opacity-80">· sampai {formatDate(deadline)}</span>}
        </p>
      )}
      {review.rating !== null && (
        <div className="pt-3 border-0 border-t border-solid border-ld-frost">
          <p className="m-0 flex items-center gap-1.5 text-[13px] text-ld-graphite">
            <span className="inline-flex" aria-label={`Rating ${review.rating} dari 5`}>
              {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} aria-hidden="true" className={i <= review.rating! ? 'text-ld-honey' : 'text-ld-frost'} fill="currentColor" />)}
            </span>
            <span className="font-semibold text-ld-onyx">{review.rating}/5</span>
          </p>
          {review.ratingComment && <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-ld-slate break-words">"{review.ratingComment}"</p>}
        </div>
      )}
    </div>
  );
};

/** What the learner can do next: revision round, close with a rating, rate later, badge. */
const ClosingPanel: React.FC<{ review: PortfolioReviewDetail; token: string; onChanged?: () => void }> = ({ review, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [badgeHidden, setBadgeHidden] = useState(review.badgeHidden);

  const run = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try { await fn(); showSnackbar(message, 'success'); onChanged?.(); } catch (err) { showSnackbar(err instanceof Error ? err.message : 'Gagal.', 'error'); } finally { setBusy(false); }
  };

  // The revision round itself lives in NextStepBanner at the top of the page.
  if (review.status === 'reviewed') return null;

  if (review.status === 'revision_submitted') {
    return (
      <div className={`${CARD} p-4`}>
        <p className="m-0 text-sm font-semibold text-ld-onyx">Revisi sedang dicek</p>
        <p className="m-0 mt-1 text-[13px] text-ld-slate leading-relaxed">Mentor mengecek action item kamu paling lambat {formatDate(review.slaDueAt)}.</p>
      </div>
    );
  }

  const month = review.closedAt
    ? new Date(review.closedAt).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
    : '';
  return (
    <div className={`${CARD} overflow-hidden`}>
      {review.rating === null ? (
        <div className="p-4">
          <RatingForm
            submitLabel="Kirim rating"
            busy={busy}
            onSubmit={(rating, comment) => run(async () => {
              await rateReview(review.id, 'rating', rating, comment, token);
              track('portfolio_review_closed', { project_id: review.projectId, rating, revised: !!review.revisionResult });
            }, 'Terima kasih atas rating-nya.')}
          />
        </div>
      ) : (
        <div className="px-4 py-3.5">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Rating kamu</p>
          <p className="m-0 mt-1.5 flex items-center gap-2">
            <span className="inline-flex" aria-label={`Rating ${review.rating} dari 5`}>
              {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={18} aria-hidden="true" className={i <= review.rating! ? 'text-ld-honey' : 'text-ld-frost'} fill="currentColor" />)}
            </span>
            <span className="text-sm font-semibold text-ld-onyx">{review.rating}/5</span>
          </p>
          {review.ratingComment && <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-ld-slate break-words">"{review.ratingComment}"</p>}
        </div>
      )}
      <div className="px-4 py-3.5 border-0 border-t border-solid border-ld-frost flex flex-col gap-3">
        <div className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-opacity ${badgeHidden ? 'border-dashed border-ld-ash bg-ld-cloud/40 opacity-60' : 'border-[#cfe6ff] bg-[linear-gradient(135deg,#f3f9ff_0%,#ffffff_75%)]'}`}>
          <GlassReviewedSealIcon size={36} className="shrink-0" />
          <div className="min-w-0">
            <p className="m-0 text-[10px] font-semibold uppercase tracking-wider text-ld-violet">Direview mentor</p>
            <p className="m-0 text-[13px] font-semibold text-ld-onyx truncate">{review.mentorName}</p>
            {month && <p className="m-0 text-[11px] text-ld-slate">{month}</p>}
          </div>
          <span className="ml-auto shrink-0 text-[11px] font-medium text-ld-slate">{badgeHidden ? 'Disembunyikan' : 'Pratinjau'}</span>
        </div>
        <Checkbox
          checked={!badgeHidden}
          disabled={busy}
          onChange={(on) => {
            setBadgeHidden(!on);
            void run(() => setReviewBadgeHidden(review.id, !on, token), on ? 'Badge ditampilkan di portfolio.' : 'Badge disembunyikan.');
          }}
          description="Tampil di portfolio QA Simulator publik kamu. Isi review tetap privat."
        >
          Tampilkan badge di portfolio
        </Checkbox>
        <Link
          to={`/qa-simulator/${review.projectId}/portfolio`}
          className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-onyx no-underline hover:bg-ld-cloud"
        >
          Lihat badge di portfolio<ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};

type NoteFilter = 'all' | AnnotationKind;
const KIND_ORDER: Record<AnnotationKind, number> = { issue: 0, suggestion: 1, praise: 2 };
const FILTER_ACTIVE: Record<NoteFilter, string> = {
  all: 'border-ld-violet bg-ld-lilac text-[#1f6fbf]',
  issue: 'border-amber-300 bg-amber-50 text-amber-800',
  suggestion: 'border-indigo-300 bg-indigo-50 text-indigo-700',
  praise: 'border-emerald-300 bg-emerald-50 text-emerald-700',
};

/** One assignment's notes: grouped by what they point at (whole assignment, then rows), or shown inside the work. */
const AssignmentNotes: React.FC<{
  assignment: ReviewSnapshotAssignment;
  notes: ReviewAnnotation[];
  score: { self: number; mentor: number };
  labels: { self: string; mentor: string };
  workLabel: string;
  /** Note id → the action item made from it ("Jadikan action item"), numbered as in the list. */
  actionFor: Map<string, { id: string; number: number }>;
}> = ({ assignment, notes, score, labels, workLabel, actionFor }) => {
  const [inWork, setInWork] = useState(false);
  const sorted = [...notes].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
  const groups = new Map<number | null, ReviewAnnotation[]>();
  for (const n of [...sorted].sort((a, b) => (a.itemIndex ?? -1) - (b.itemIndex ?? -1))) {
    groups.set(n.itemIndex, [...(groups.get(n.itemIndex) ?? []), n]);
  }
  const firstField = assignment.fields?.[0]?.id;
  const rowTitle = (i: number) => {
    const row = assignment.content.items?.[i];
    const t = row && firstField ? row[firstField] : '';
    return `Baris ${i + 1}${t ? ` · ${t}` : ''}`;
  };
  const hasRows = (assignment.content.items?.length ?? 0) > 0;
  const note = (n: ReviewAnnotation) => {
    const action = actionFor.get(n.id);
    return (
      <div key={n.id} className="flex flex-col gap-1">
        <AnnotationNote annotation={n} assignment={assignment} hideAnchor />
        {action && (
          <a href={`#review-action-${action.id}`} className="self-start inline-flex items-center gap-1 pl-1 text-xs font-medium text-ld-violet no-underline hover:underline">
            <ListChecks size={13} aria-hidden="true" />Jadi action item #{action.number}
          </a>
        )}
      </div>
    );
  };

  return (
    <section aria-label={assignment.title} className="px-4 md:px-5 py-4 border-0 border-t border-solid border-ld-frost first:border-t-0">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="m-0 min-w-0 text-[15px] font-semibold text-ld-onyx">{assignment.title}</h4>
        <span className="shrink-0 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-ld-frost bg-ld-cloud/60 text-xs text-ld-slate">
          {labels.mentor} <strong className="text-ld-onyx">{score.mentor}%</strong>
          <span aria-hidden="true">·</span> {labels.self} {score.self}%
        </span>
      </header>

      <div className="pt-3">
        <TabToggle
          label={`Tampilan catatan ${assignment.title}`}
          animate={false}
          value={inWork ? 'work' : 'notes'}
          onChange={(v) => setInWork(v === 'work')}
          options={[{ value: 'notes', label: 'Catatan', count: notes.length }, { value: 'work', label: workLabel }]}
        />
      </div>

      <div className="pt-3 flex flex-col gap-3">
        {inWork ? (
          <>
            {groups.get(null) && (
              <div className="flex flex-col gap-2">
                <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Untuk seluruh assignment</p>
                {groups.get(null)!.map(note)}
              </div>
            )}
            <SnapshotAssignment
              assignment={assignment}
              rowClassName={(i) => (groups.get(i) ? 'border-[#f7dcb4]' : 'border-ld-frost')}
              renderRowFooter={(i) => groups.get(i) && (
                <div className="mt-3 pt-3 border-0 border-t border-dashed border-ld-frost flex flex-col gap-2">
                  {groups.get(i)!.map(note)}
                </div>
              )}
            />
          </>
        ) : notes.length === 0 ? (
          <p className="m-0 text-sm text-ld-fog">Tidak ada catatan dengan filter ini.</p>
        ) : (
          [...groups.entries()].map(([index, list]) => (
            <div key={index ?? 'all'} className="flex flex-col gap-2">
              <p className="m-0 text-xs font-semibold text-ld-graphite truncate">
                {index === null ? 'Seluruh assignment' : rowTitle(index)}
                {index !== null && hasRows && <span className="font-normal text-ld-slate"> ({list.length} catatan)</span>}
              </p>
              {list.map(note)}
            </div>
          ))
        )}
      </div>
    </section>
  );
};

const VERDICT_META: Record<PhaseVerdict, { icon: React.ReactNode; meaning: string }> = {
  ready: { icon: <GlassCheckIcon size={28} hue={GREEN_HUE} />, meaning: 'Sudah sesuai standar kerja.' },
  almost: { icon: <GlassAlertIcon size={28} hue={AMBER_HUE} />, meaning: 'Sedikit lagi, perbaiki action item.' },
  redo: { icon: <GlassRedoIcon size={28} hue={RED_HUE} />, meaning: 'Perlu dikerjakan ulang.' },
};

/**
 * The mentor's summary, filling the height its grid row gives it (the score
 * card beside it sets that height on desktop, 11rem minimum on phones). While
 * collapsed the text is taken out of the flow, so a long summary never makes
 * the row taller; "Lihat selengkapnya" shows only when it really overflows.
 */
const SummaryText: React.FC<{ paragraphs: string[] }> = ({ paragraphs }) => {
  const [open, setOpen] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || open) return;
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, paragraphs]);

  return (
    <>
      <div className={`relative mt-3.5 ${open ? '' : 'flex-1 min-h-44'}`}>
        <div
          id="review-summary-text"
          ref={innerRef}
          className={`pl-3.5 border-0 border-l-[3px] border-solid border-ld-lilac flex flex-col gap-2.5 ${open ? '' : 'absolute inset-0 overflow-hidden'}`}
        >
          {paragraphs.map((t, i) => (
            <p key={i} className="m-0 text-[15px] leading-[1.7] text-ld-graphite whitespace-pre-wrap break-words">{t}</p>
          ))}
        </div>
        {!open && overflowing && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-white/0" />}
      </div>
      {(open || overflowing) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="review-summary-text"
          onClick={() => setOpen(!open)}
          className="mt-2 self-start inline-flex items-center gap-1 p-0 border-none bg-transparent text-[13px] font-medium text-ld-violet cursor-pointer hover:underline"
        >
          {open ? 'Sembunyikan' : 'Lihat selengkapnya'}
          <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    </>
  );
};

const ReviewResultView: React.FC<Props> = ({ review, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const result = review.review!;
  const [actionsDone, setActionsDone] = useState(review.actionsDone);
  const [filter, setFilter] = useState<NoteFilter>('all');
  const isOwner = review.viewerRole === 'mentee';
  // Who "kamu" is depends on who is reading.
  const labels = review.viewerRole === 'mentee'
    ? { self: 'Kamu', mentor: 'Mentor' }
    : review.viewerRole === 'mentor' ? { self: 'Mentee', mentor: 'Kamu' } : { self: 'Mentee', mentor: 'Mentor' };

  useEffect(() => {
    if (isOwner) track('portfolio_review_viewed', { project_id: review.projectId, round: 1 });
  }, [isOwner, review.projectId]);

  const scores = overallScores(review.snapshot, result);
  const gaps = rubricGaps(review.snapshot, result).map((g) => g.label);
  const counts = { all: result.annotations.length, issue: 0, suggestion: 0, praise: 0 } as Record<NoteFilter, number>;
  for (const n of result.annotations) counts[n.kind] += 1;
  // One card per phase, holding its assignments that have notes under the current filter.
  const phaseGroups = review.snapshot.phases.map((phase, index) => ({
    phase,
    index,
    items: phase.assignments
      .map((assignment) => ({ assignment, notes: result.annotations.filter((n) => n.assignmentId === assignment.id && (filter === 'all' || n.kind === filter)) }))
      .filter((x) => x.notes.length > 0),
  }));
  const sortedActions = [...result.actions].sort((a, b) => ACTION_PRIORITIES.indexOf(a.priority) - ACTION_PRIORITIES.indexOf(b.priority));
  const actionFor = new Map(sortedActions.flatMap((a, i) => (a.fromNote ? [[a.fromNote, { id: a.id, number: i + 1 }] as const] : [])));
  const doneCount = result.actions.filter((a) => actionsDone[a.id]).length;
  const paragraphs = result.summary.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);

  const toggle = async (actionId: string, done: boolean, priority: ActionPriority) => {
    const previous = actionsDone;
    setActionsDone((cur) => {
      const next = { ...cur };
      if (done) next[actionId] = new Date().toISOString(); else delete next[actionId];
      return next;
    });
    try {
      setActionsDone(await setReviewActionDone(review.id, actionId, done, token));
      if (done) track('portfolio_review_action_done', { project_id: review.projectId, priority });
    } catch (err) {
      setActionsDone(previous);
      showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      {isOwner && review.status === 'reviewed' && <NextStepBanner review={review} token={token} onChanged={onChanged} doneCount={doneCount} />}
      <section aria-label="Ringkasan review" className={REVIEW_SPLIT}>
        <div className={`min-w-0 ${CARD} p-4 md:p-5 flex flex-col`}>
          <div className="flex items-center gap-3">
            <PersonAvatar name={review.mentorName} src={review.mentorAvatar} size={40} />
            <div className="min-w-0">
              <p className="m-0 text-sm font-semibold text-ld-onyx">{review.viewerRole === 'mentor' ? 'Ringkasan kamu' : `Ringkasan dari ${review.mentorName}`}</p>
              <p className="m-0 text-xs text-ld-slate">Dikirim {formatDate(review.reviewedAt)}</p>
            </div>
          </div>
          <SummaryText paragraphs={paragraphs} />
        </div>
        <ScoreCard
          self={scores.self}
          mentor={scores.mentor}
          labels={labels}
          phases={phaseScores(review.snapshot, result)}
          overrated={gaps}
          underrated={rubricUnderrated(review.snapshot, result).map((g) => g.label)}
          viewerRole={review.viewerRole}
        />
      </section>

      <div className={`${REVIEW_SPLIT} items-start`}>
        <section aria-labelledby="review-notes" className="min-w-0 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="review-notes" className="m-0 text-base font-semibold text-ld-onyx">Catatan per assignment</h2>
            <div role="radiogroup" aria-label="Filter catatan" className="flex flex-wrap gap-1.5">
              {(['all', 'issue', 'suggestion', 'praise'] as const).map((k) => counts[k] > 0 && (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={filter === k}
                  onClick={() => setFilter(k)}
                  className={`h-8 inline-flex items-center gap-1 ${k === 'all' ? 'pl-3 pr-1.5' : 'pl-1.5 pr-1.5'} rounded-lg border text-xs font-medium cursor-pointer transition-colors ${filter === k ? FILTER_ACTIVE[k] : 'border-ld-frost bg-white text-ld-graphite hover:bg-ld-cloud'}`}
                >
                  {k !== 'all' && <AnnotationKindIcon kind={k} size={18} />}
                  {k === 'all' ? 'Semua' : ANNOTATION_LABELS[k]}
                  <span className={`ml-0.5 min-w-5 h-5 px-1 inline-flex items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${filter === k ? 'bg-white/80' : 'bg-ld-cloud text-ld-slate'}`}>{counts[k]}</span>
                </button>
              ))}
            </div>
          </div>
          {phaseGroups.map(({ phase, index, items }) => {
            const verdict = result.verdicts[phase.id];
            const noteCount = items.reduce((n, x) => n + x.notes.length, 0);
            return (
              <article key={phase.id} aria-labelledby={`phase-${phase.id}`} className={`${CARD} overflow-hidden`}>
                <header className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-0 border-b border-solid border-ld-frost bg-ld-cloud/40">
                  <div className="min-w-0">
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Fase {index + 1}</p>
                    <h3 id={`phase-${phase.id}`} className="m-0 mt-0.5 text-[15px] font-semibold text-ld-onyx">{phase.title}</h3>
                  </div>
                  <span className="text-xs text-ld-slate">{noteCount} catatan</span>
                </header>
                {verdict && (
                  <div className={`flex items-center gap-3 px-4 md:px-5 py-2.5 ${VERDICT_TONE[verdict]}`}>
                    <span className="shrink-0">{VERDICT_META[verdict].icon}</span>
                    <p className="m-0 min-w-0 text-[13px] leading-snug">
                      <span className="text-ld-slate">Verdict mentor: </span>
                      <span className="font-semibold">{VERDICT_LABELS[verdict]}</span>
                      <span className="text-ld-graphite"> · {VERDICT_META[verdict].meaning}</span>
                    </p>
                  </div>
                )}
                {items.length === 0 && (
                  <p className="m-0 px-4 md:px-5 py-4 text-sm text-ld-fog">{filter === 'all' ? 'Tidak ada catatan di fase ini.' : 'Tidak ada catatan dengan filter ini.'}</p>
                )}
                {items.map(({ assignment, notes }) => (
                  <AssignmentNotes
                    key={assignment.id}
                    assignment={assignment}
                    notes={notes}
                    score={assignmentScores(assignment, result)}
                    labels={labels}
                    workLabel={isOwner ? 'Lihat di karya kamu' : 'Lihat di karya mentee'}
                    actionFor={actionFor}
                  />
                ))}
              </article>
            );
          })}
        </section>

        <aside aria-labelledby="review-actions" className="min-w-0 flex flex-col gap-3 lg:sticky lg:top-20 self-start">
          <div className={`${CARD} p-4`}>
            <div className="flex justify-between items-baseline">
              <h2 id="review-actions" className="m-0 text-base font-semibold text-ld-onyx">Action item</h2>
              <span className="text-[13px] text-ld-slate">{doneCount}/{result.actions.length} selesai</span>
            </div>
            <span className="block mt-2 h-1.5 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
              <span className="block h-1.5 bg-emerald-500 transition-[width]" style={{ width: `${result.actions.length ? (doneCount / result.actions.length) * 100 : 0}%` }} />
            </span>
            {isOwner && <p className="m-0 mt-2 text-xs text-ld-slate">Kerjakan dari prioritas tinggi, lalu centang yang sudah selesai.</p>}
            <ul className="m-0 mt-2 p-0 list-none">
              {sortedActions.map((a, i) => (
                <li key={a.id} id={`review-action-${a.id}`} className="py-3 border-0 border-t border-solid border-ld-frost first:border-t-0 scroll-mt-24 target:bg-ld-lilac/40 target:-mx-2 target:px-2 target:rounded-lg">
                  <Checkbox checked={!!actionsDone[a.id]} disabled={!isOwner} onChange={(on) => toggle(a.id, on, a.priority)}>
                    <span className={`leading-snug ${actionsDone[a.id] ? 'text-ld-steel line-through' : 'text-ld-onyx'}`}><span className="text-ld-slate tabular-nums">#{i + 1} </span>{a.text}</span>
                  </Checkbox>
                  <span className="flex flex-wrap items-center gap-2 mt-1.5 pl-7 text-xs">
                    <span className={`px-2 py-0.5 rounded-md border font-semibold ${PRIORITY_TONE[a.priority]}`}>{PRIORITY_LABELS[a.priority]}</span>
                    {review.revisionResult && (
                      <span className={`font-semibold ${review.revisionResult.actions[a.id] ? 'text-emerald-700' : 'text-ld-slate'}`}>
                        Mentor: {review.revisionResult.actions[a.id] ? 'sudah' : 'belum'}
                      </span>
                    )}
                    {a.link && (a.link.startsWith('/')
                      ? <Link to={a.link} className="inline-flex items-center gap-0.5 font-medium text-ld-violet no-underline hover:underline">Buka materi<ArrowUpRight size={12} aria-hidden="true" /></Link>
                      : <a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-0.5 font-medium text-ld-violet no-underline hover:underline">Buka materi<ArrowUpRight size={12} aria-hidden="true" /></a>)}
                  </span>
                </li>
              ))}
            </ul>
            {review.revisionResult?.note && (
              <p className="m-0 mt-2 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite leading-relaxed whitespace-pre-wrap">
                <span className="block text-xs font-semibold text-ld-slate mb-0.5">Catatan revisi dari mentor</span>{review.revisionResult.note}
              </p>
            )}
          </div>
          {!isOwner && <MenteeProgressCard review={review} doneCount={doneCount} />}
          {isOwner && <ClosingPanel review={review} token={token} onChanged={onChanged} />}
          {isOwner && (
            <div className={`${CARD} overflow-hidden`}>
              <div className="relative px-4 pt-4 pb-3.5 bg-[linear-gradient(135deg,#f3f9ff_0%,#ffffff_70%)]">
                <GlassMentoringIcon size={40} className="absolute top-3 right-3 opacity-90" />
                <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">Sesi 1:1</p>
                <p className="m-0 mt-1 text-sm font-semibold text-ld-onyx">Mau bahas langsung?</p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="rounded-full ring-2 ring-white shadow-[0_2px_8px_rgba(39,40,53,0.12)]">
                    <PersonAvatar name={review.mentorName} src={review.mentorAvatar} size={48} />
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{review.mentorName}</p>
                    <p className="m-0 text-xs text-ld-slate">Mentor yang mereview project kamu</p>
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4 pt-3 flex flex-col gap-3 border-0 border-t border-solid border-ld-frost">
                <p className="m-0 text-[13px] leading-relaxed text-ld-graphite">Bahas catatan dan action item secara langsung. Topik Review Portfolio sudah terisi di form booking.</p>
                <Link
                  to={bookingPrefillUrl('simulator', review.product, undefined, review.mentorId)}
                  onClick={() => track('portfolio_review_booking_clicked', { mentor_id: review.mentorId })}
                  className="inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-onyx no-underline hover:bg-ld-cloud"
                >
                  <CalendarDays size={15} aria-hidden="true" />Booking sesi dengan {review.mentorName.split(' ')[0]}
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ReviewResultView;
