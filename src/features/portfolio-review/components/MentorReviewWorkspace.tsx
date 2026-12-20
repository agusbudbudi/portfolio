import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import Checkbox from '../../../components/common/Checkbox';
import Select from '../../../components/common/Select';
import { MentorWorkspaceSkeleton } from './ReviewSkeletons';
import SideDrawer from '../../../components/common/SideDrawer';
import { invalidateReviewData } from '../lib/reviewCache';
import PersonAvatar from './PersonAvatar';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { confirmAction } from '../../../store/useConfirmStore';
import { ConflictError } from '../../../lib/adminApi';
import { track } from '../../../lib/analytics';
import {
  ANNOTATION_KINDS, ANNOTATION_LABELS, ACTION_PRIORITIES, assignmentScores, emptyMentorReview, isSafeActionLink, newItemId, overallScores, PHASE_VERDICTS,
  nextReviewTask, PRIORITY_LABELS, REVIEW_LIMITS, REVIEW_MIN, REVIEW_STAGES, reviewChecklist, reviewReadiness, reviewStage, VERDICT_LABELS,
} from '../../../lib/portfolioReview';
import type {
  AnnotationKind, MentorReview, PortfolioReviewDetail, ReviewAnnotation, ReviewSnapshotAssignment,
} from '../../../types/portfolioReview';
import { saveMentorReviewDraft, startMentorReview, submitMentorReview } from '../lib/portfolioReviewApi';
import AnnotationNote from './AnnotationNote';
import ReviewStatusChip from './ReviewStatusChip';
import SnapshotAssignment from './SnapshotAssignment';
import ReviewResultView from './ReviewResultView';
import RevisionCheckView from './RevisionCheckView';
import { REVIEW_ASIDE_FLEX } from '../lib/reviewLayout';
import { ADMIN_CARD } from '../../admin/components/shared/adminCard';
import ReviewProgress from './ReviewProgress';
import { VERDICT_CHIP } from '../lib/verdictStyle';
import { GlassBulbIcon, GlassChartIcon } from '../../../components/illustration/GlassProgramIcons';

// Mentor review screen (mockup PR-Mentor): assignments on the left, the
// learner's frozen work in the middle with "+ Catatan" per row, rubric +
// notes + phase verdict on the right, summary & action items on their own
// page, and a bottom bar that says what's missing before "Kirim review".
// The draft autosaves (compare-and-swap, so a second tab can't overwrite it).

type Selection = { kind: 'assignment'; id: string } | { kind: 'summary' };
type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

interface Composer {
  editingId: string | null;
  itemIndex: number | null;
  kind: AnnotationKind;
  body: string;
}

const AUTOSAVE_MS = 1200;
const INPUT = 'w-full box-border px-3 py-2.5 rounded-lg border border-ld-frost text-[13px] leading-relaxed text-ld-onyx font-[inherit] focus:outline-2 focus:outline-ld-violet';
const KIND_ACTIVE: Record<AnnotationKind, string> = {
  praise: 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold',
  issue: 'border-[#f5b971] bg-[#fff4e0] text-[#9a5b00] font-semibold',
  suggestion: 'border-indigo-300 bg-indigo-50 text-indigo-800 font-semibold',
};

function formatDue(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) + ' WIB';
}

/** The learner's note, kept in the side column (3 lines, expandable) so a long note never pushes the work down. */
const MenteeNote: React.FC<{ note: string }> = ({ note }) => {
  const [open, setOpen] = useState(false);
  const long = note.length > 120;
  return (
    <div className="rounded-lg border border-[#fde4a8] bg-[#fffaeb] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#5c4400]">
      <p className="m-0 mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#8a6500]">Catatan mentee</p>
      <p className={`m-0 whitespace-pre-wrap break-words ${open ? '' : 'line-clamp-3'}`}>{note}</p>
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 p-0 border-none bg-transparent text-[12px] font-medium text-[#8a6500] underline cursor-pointer">
          {open ? 'Ringkas' : 'Lihat semua'}
        </button>
      )}
    </div>
  );
};

const GUIDE_KEY = 'mentor-review-guide-dismissed';

/** The three parts of a good summary (PRD), shown above the textarea. */
const SUMMARY_GUIDE = [
  { title: 'Kekuatan utama', hint: 'Yang sudah bagus dan perlu dipertahankan.' },
  { title: 'Yang paling menahan', hint: 'Satu-dua hal terbesar yang membuat hasilnya belum siap kerja.' },
  { title: 'Langkah berikutnya', hint: 'Apa yang dikerjakan duluan, merujuk ke action item.' },
] as const;

function readGuideDismissed(): boolean {
  try { return window.localStorage.getItem(GUIDE_KEY) === '1'; } catch { return false; }
}

/** Numbered step marker: a number while open, a check once done. */
const StepMark: React.FC<{ n: number; done: boolean; active?: boolean }> = ({ n, done, active }) => (
  <span
    aria-hidden="true"
    className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[11px] font-semibold ${
      done ? 'bg-emerald-500 text-white' : active ? 'bg-ld-violet text-white' : 'bg-ld-cloud text-ld-slate'
    }`}
  >
    {done ? <Check size={12} strokeWidth={3} /> : n}
  </span>
);

const SectionHead: React.FC<{ n: number; done: boolean; title: string; tag: string; children?: React.ReactNode }> = ({ n, done, title, tag, children }) => (
  <div className="flex items-center gap-2">
    <StepMark n={n} done={done} active={!done} />
    <h3 className="m-0 text-sm font-semibold text-ld-onyx">{title}</h3>
    <span className={`text-[11px] font-medium ${tag === 'Wajib' ? 'text-[#9a5b00]' : 'text-ld-slate'}`}>{tag}</span>
    <span className="ml-auto">{children}</span>
  </div>
);

interface NoteDrawerProps {
  /** null = closed. The last composer stays on screen while the drawer slides out. */
  composer: Composer | null;
  assignment: ReviewSnapshotAssignment | undefined;
  notes: ReviewAnnotation[];
  onChange: (c: Composer) => void;
  onCancel: () => void;
  onSave: () => void;
}

/**
 * Note composer in the shared SideDrawer: room to write, plus the row being
 * annotated and its other notes, so the context stays in view.
 */
const NoteDrawer: React.FC<NoteDrawerProps> = ({ composer, assignment, notes, onChange, onCancel, onSave }) => {
  const [last, setLast] = useState(composer);
  if (composer && composer !== last) setLast(composer);
  const shown = composer ?? last;
  const open = !!composer && !!assignment;

  const row = shown && assignment && shown.itemIndex !== null ? assignment.content.items?.[shown.itemIndex] : undefined;
  const fields = assignment?.fields ?? (row ? Object.keys(row).map((id) => ({ id, label: id })) : []);
  const target = !shown || shown.itemIndex === null ? 'Seluruh assignment' : `Baris ${shown.itemIndex + 1}`;
  const others = shown ? notes.filter((n) => n.itemIndex === shown.itemIndex && n.id !== shown.editingId) : [];

  return (
    <SideDrawer
      open={open}
      onClose={onCancel}
      eyebrow={target}
      title={<>{shown?.editingId ? 'Ubah catatan' : 'Tulis catatan'} · <span className="font-normal text-ld-graphite">{assignment?.title}</span></>}
      widthClassName="max-w-[560px]"
      panelClassName="bg-white"
      bodyClassName="px-5 py-4 flex flex-col gap-4"
      footer={(
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 px-4 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer">Batal</button>
          <button type="button" disabled={!shown?.body.trim()} onClick={onSave} className="h-10 px-4 rounded-lg border-none bg-ld-midnight text-sm font-medium text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Simpan catatan</button>
        </div>
      )}
    >
      {shown && assignment && (
        <>
          {row && (
            <div className="rounded-lg border border-ld-frost bg-ld-cloud/50 p-3">
              <p className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Isi baris {(shown.itemIndex ?? 0) + 1}</p>
              <dl className="m-0 grid gap-x-3 gap-y-1.5 grid-cols-[minmax(90px,auto)_1fr] text-[12.5px] leading-relaxed max-h-56 overflow-y-auto">
                {fields.filter((f) => row[f.id]?.trim()).map((f) => (
                  <React.Fragment key={f.id}>
                    <dt className="text-ld-slate">{f.label}</dt>
                    <dd className="m-0 text-ld-onyx whitespace-pre-wrap break-words">{row[f.id]}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          )}

          <div role="radiogroup" aria-label="Jenis catatan" className="flex flex-wrap gap-1.5">
            {ANNOTATION_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={shown.kind === k}
                onClick={() => onChange({ ...shown, kind: k })}
                className={`h-9 px-3.5 rounded-lg border text-[13px] cursor-pointer transition-colors ${shown.kind === k ? KIND_ACTIVE[k] : 'border-ld-frost bg-white text-ld-graphite'}`}
              >
                {ANNOTATION_LABELS[k]}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="block mb-1.5 text-sm font-semibold text-ld-onyx">Isi catatan</span>
            <textarea
              autoFocus
              rows={9}
              maxLength={REVIEW_LIMITS.annotationBody}
              value={shown.body}
              onChange={(e) => onChange({ ...shown, body: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onSave(); } }}
              className={`${INPUT} resize-y text-sm`}
              placeholder="Tulis apa yang perlu dipertahankan atau diperbaiki, dan caranya."
            />
            <span className="flex justify-between mt-1 text-[11px] text-ld-slate">
              <span>Ctrl/⌘ + Enter untuk simpan</span>
              <span>{shown.body.length}/{REVIEW_LIMITS.annotationBody}</span>
            </span>
          </label>

          {others.length > 0 && (
            <div>
              <p className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Catatan lain di {target.toLowerCase()}</p>
              <div className="flex flex-col gap-2">
                {others.map((n) => <AnnotationNote key={n.id} annotation={n} assignment={assignment} />)}
              </div>
            </div>
          )}
        </>
      )}
    </SideDrawer>
  );
};

const MentorReviewWorkspace: React.FC<{ id: string; token: string }> = ({ id, token }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [detail, setDetail] = useState<PortfolioReviewDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<MentorReview>(emptyMentorReview);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [composer, setComposer] = useState<Composer | null>(null);
  const [sending, setSending] = useState(false);
  const closeComposer = useCallback(() => setComposer(null), []);
  const [guideHidden, setGuideHidden] = useState(readGuideDismissed);
  const updatedAtRef = useRef<string>('');
  const timerRef = useRef<number | null>(null);
  const draftRef = useRef(draft);
  // One save at a time: a second save sent before the first returns would
  // carry a stale updated_at and come back as a conflict.
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);

  const adopt = useCallback((d: PortfolioReviewDetail) => {
    setDetail(d);
    updatedAtRef.current = d.updatedAt;
    const next = d.review ?? emptyMentorReview();
    draftRef.current = next;
    setDraft(next);
    setSaveState('saved');
    setSelection((cur) => cur ?? (d.snapshot.phases[0]?.assignments[0] ? { kind: 'assignment', id: d.snapshot.phases[0].assignments[0].id } : { kind: 'summary' }));
  }, []);

  useEffect(() => {
    startMentorReview(id, token).then(adopt).catch((err) => setError(err instanceof Error ? err.message : 'Review tidak ditemukan.'));
  }, [id, token, adopt]);

  const save = useCallback(async function run(): Promise<void> {
    timerRef.current = null;
    if (inFlightRef.current) { pendingRef.current = true; return; }
    inFlightRef.current = true;
    pendingRef.current = false;
    setSaveState('saving');
    try {
      const { updatedAt } = await saveMentorReviewDraft(id, draftRef.current, updatedAtRef.current, token);
      updatedAtRef.current = updatedAt;
      setSaveState((s) => (s === 'saving' ? 'saved' : s));
    } catch (err) {
      pendingRef.current = false;
      if (err instanceof ConflictError && err.current) {
        adopt(err.current as PortfolioReviewDetail);
        showSnackbar('Draft ini diubah di tab lain. Versi terbaru dimuat.', 'error');
      } else {
        setSaveState('error');
      }
    } finally {
      inFlightRef.current = false;
    }
    // Edits made while that save was in flight go out now, with the new updated_at.
    if (pendingRef.current && !timerRef.current) await run();
  }, [id, token, adopt, showSnackbar]);

  // Leaving the workspace (sidebar, back) with an edit still waiting for the
  // autosave timer: send it now instead of dropping it. The request outlives
  // the unmount; save() queues it behind a save already in flight.
  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; }, [save]);
  useEffect(() => () => {
    if (!timerRef.current) return;
    window.clearTimeout(timerRef.current);
    void saveRef.current();
  }, []);

  // Closing or reloading the tab can't wait for a request: ask first while edits are unsaved.
  useEffect(() => {
    if (saveState === 'saved') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveState]);

  const update = (fn: (d: MentorReview) => MentorReview) => {
    const next = fn(draftRef.current);
    draftRef.current = next;
    setDraft(next);
    setSaveState('dirty');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(save, AUTOSAVE_MS);
  };

  const assignments = useMemo(() => detail?.snapshot.phases.flatMap((p) => p.assignments.map((a) => ({ phase: p, assignment: a }))) ?? [], [detail]);
  const readiness = detail ? reviewReadiness(draft, detail.snapshot) : null;
  const checklist = useMemo(() => (detail ? reviewChecklist(draft, detail.snapshot) : []), [draft, detail]);

  if (error) return <p className="m-0 p-4 text-sm text-red-600">{error}</p>;
  if (!detail || !readiness || !selection) return <MentorWorkspaceSkeleton />;

  if (detail.status !== 'in_review') {
    return (
      // Same frame as the learner's page: a header card (title + steps), then
      // the content's own cards on the dashboard background.
      <div className="flex flex-col gap-3 md:gap-4">
      <section className={ADMIN_CARD}>
        <header className="flex flex-wrap items-center gap-3 px-4 md:px-6 py-4 border-0 border-b border-solid border-ld-frost">
          <button type="button" aria-label="Kembali ke antrian" onClick={() => navigate('/dashboard/reviews')} className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-slate cursor-pointer hover:bg-ld-cloud hover:text-ld-onyx"><ArrowLeft size={18} /></button>
          <PersonAvatar name={detail.menteeName ?? 'Mentee'} src={detail.menteeAvatar} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="m-0 text-base font-semibold text-ld-onyx">{detail.status === 'revision_submitted' ? 'Cek revisi' : 'Review'} {detail.product} · {detail.menteeName}</h1>
              <ReviewStatusChip status={detail.status} />
            </div>
            <p className="m-0 mt-0.5 text-xs text-ld-slate">
              {detail.status === 'revision_submitted'
                ? <>Revisi diajukan {formatDue(detail.revisionSubmittedAt)} · <span className="font-medium text-ld-graphite">cek paling lambat {formatDue(detail.slaDueAt)}</span></>
                : <>Review dikirim {formatDue(detail.reviewedAt)}</>}
            </p>
          </div>
        </header>
        {!['expired', 'cancelled'].includes(detail.status) && (
          <div className="px-4 md:px-6 py-3 bg-ld-cloud/40"><ReviewProgress review={detail} /></div>
        )}
      </section>
      {detail.status === 'revision_submitted' && detail.review
        ? <RevisionCheckView review={detail} token={token} onDone={() => { invalidateReviewData(); startMentorReview(id, token).then(adopt).catch(() => {}); }} />
        : detail.review ? <ReviewResultView review={detail} token={token} /> : <p className={`${ADMIN_CARD} m-0 p-4 text-sm text-ld-slate`}>Review ini belum bisa dibuka.</p>}
      </div>
    );
  }

  const current = selection.kind === 'assignment' ? assignments.find((x) => x.assignment.id === selection.id) : undefined;
  const stage = reviewStage(checklist);
  const nextTask = nextReviewTask(checklist);
  const stageIndex = stage === 'ready' ? REVIEW_STAGES.length : REVIEW_STAGES.findIndex((s) => s.key === stage);
  const notesItem = checklist.find((c) => c.key === 'notes');
  const go = (sel: Selection) => { setSelection(sel); setComposer(null); };
  const currentIndex = current ? assignments.findIndex((x) => x.assignment.id === current.assignment.id) : -1;
  const prevItem = currentIndex > 0 ? assignments[currentIndex - 1] : null;
  const nextItem = currentIndex >= 0 && currentIndex < assignments.length - 1 ? assignments[currentIndex + 1] : null;
  const phaseAssessed = (phaseId: string) => {
    const p = detail.snapshot.phases.find((x) => x.id === phaseId);
    return p ? p.assignments.filter((a) => draft.rubric[a.id] !== undefined).length : 0;
  };
  const dismissGuide = () => {
    setGuideHidden(true);
    try { window.localStorage.setItem(GUIDE_KEY, '1'); } catch { /* private mode: hide for this visit only */ }
  };
  const notesFor = (assignmentId: string) => draft.annotations.filter((n) => n.assignmentId === assignmentId);

  const noteActions = (n: ReviewAnnotation) => (
    <>
      <button type="button" aria-label="Ubah catatan" onClick={() => openComposer(n.itemIndex, n)} className="w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white hover:text-ld-onyx"><Pencil size={13} /></button>
      <button type="button" aria-label="Hapus catatan" onClick={() => update((d) => ({ ...d, annotations: d.annotations.filter((x) => x.id !== n.id) }))} className="w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white hover:text-red-600"><Trash2 size={13} /></button>
    </>
  );

  const openComposer = (itemIndex: number | null, existing?: ReviewAnnotation) => setComposer(existing
    ? { editingId: existing.id, itemIndex: existing.itemIndex, kind: existing.kind, body: existing.body }
    : { editingId: null, itemIndex, kind: 'issue', body: '' });

  const saveNote = (assignment: ReviewSnapshotAssignment) => {
    if (!composer || !composer.body.trim()) return;
    const note: ReviewAnnotation = {
      id: composer.editingId ?? newItemId(),
      assignmentId: assignment.id,
      itemIndex: composer.itemIndex,
      kind: composer.kind,
      body: composer.body.trim().slice(0, REVIEW_LIMITS.annotationBody),
    };
    update((d) => ({
      ...d,
      annotations: composer.editingId ? d.annotations.map((n) => (n.id === note.id ? note : n)) : [...d.annotations, note],
    }));
    setComposer(null);
  };

  const send = async () => {
    if (!(await confirmAction({ title: 'Kirim review?', description: 'Mentee langsung melihat hasilnya. Review tidak bisa diubah setelah dikirim.', confirmLabel: 'Kirim review' }))) return;
    if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    setSending(true);
    try {
      await submitMentorReview(id, draftRef.current, token);
      const hours = detail.submittedAt ? Math.round((Date.now() - Date.parse(detail.submittedAt)) / 3_600_000) : null;
      track('portfolio_review_submitted', {
        project_id: detail.projectId, mentor_id: detail.mentorId, hours_to_review: hours,
        within_sla: detail.slaDueAt ? Date.now() <= Date.parse(detail.slaDueAt) : null,
        annotations: draftRef.current.annotations.length, actions: draftRef.current.actions.length,
      });
      invalidateReviewData();
      showSnackbar('Review terkirim ke mentee.', 'success');
      adopt(await startMentorReview(id, token));
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal mengirim review.', 'error');
    } finally {
      setSending(false);
    }
  };

  const saveLabel = { saved: 'Draft tersimpan', dirty: 'Belum tersimpan', saving: 'Menyimpan…', error: 'Gagal menyimpan, coba lagi' }[saveState];
  const saveDot = { saved: 'bg-emerald-500', dirty: 'bg-amber-500', saving: 'bg-ld-violet', error: 'bg-red-500' }[saveState];

  // Each scrolling column is `relative`: absolutely positioned children
  // (sr-only labels) would otherwise escape its clip and lengthen the page.
  // From lg the screen is a workspace: the viewport height under the dashboard
  // header (4rem) minus main's top padding (0.75rem; the bottom padding is
  // eaten by -mb-3 so the bar sits on the screen edge); header and bottom bar
  // stay put and the three columns scroll on their own.
  return (
    <div className="flex flex-col gap-3 max-lg:pb-36 lg:h-[calc(100dvh-4.75rem)] lg:-mb-3">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ld-frost bg-white px-3.5 md:px-4 py-2.5">
        <div className="min-w-0 flex items-center gap-3">
          <PersonAvatar name={detail.menteeName ?? 'Mentee'} src={detail.menteeAvatar} size={36} />
          <div className="min-w-0">
          <h1 className="m-0 text-base font-semibold text-ld-onyx">Review {detail.product} · {detail.menteeName}</h1>
          <p className="m-0 text-xs text-ld-slate">Tenggat {formatDue(detail.slaDueAt)} · snapshot {new Date(detail.snapshot.takenAt).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 text-xs text-ld-graphite" role="status">
          <span className={`w-2 h-2 rounded-full ${saveDot}`} aria-hidden="true" />{saveLabel}
          {saveState === 'error' && <button type="button" onClick={save} className="text-ld-violet bg-transparent border-none cursor-pointer p-0 text-xs underline">Simpan</button>}
        </span>
      </header>

      <div className="flex flex-wrap gap-3 items-start lg:flex-nowrap lg:items-stretch lg:flex-1 lg:min-h-0">
        <nav aria-label="Assignment" className="flex-[1_1_220px] lg:flex-[0_0_220px] rounded-xl border border-ld-frost bg-white p-2.5 flex flex-col gap-3 relative lg:overflow-y-auto">
          <ol aria-label="Langkah review" className="m-0 p-2.5 list-none rounded-lg bg-ld-cloud/60 flex flex-col gap-2">
            {REVIEW_STAGES.map((s, i) => {
              const done = i < stageIndex;
              const active = i === stageIndex;
              const items = checklist.filter((c) => (s.items as readonly string[]).includes(c.key));
              return (
                <li key={s.key} className="flex items-start gap-2" aria-current={active ? 'step' : undefined}>
                  <StepMark n={i + 1} done={done} active={active} />
                  <span className="min-w-0">
                    <span className={`block text-[12.5px] leading-5 ${active ? 'font-semibold text-ld-onyx' : done ? 'text-ld-graphite' : 'text-ld-slate'}`}>{s.label}</span>
                    {active && <span className="block text-[11px] text-ld-slate">{items.map((c) => `${c.label} ${Math.min(c.current, c.target)}/${c.target}`).join(' · ')}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          {detail.menteeNote && <MenteeNote note={detail.menteeNote} />}
          {detail.snapshot.phases.map((p) => {
            const allAssessed = p.assignments.every((a) => draft.rubric[a.id] !== undefined);
            return (
            <div key={p.id}>
              <p className="m-0 mb-1 px-2 flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">
                <span>{p.title}</span>
                {draft.verdicts[p.id]
                  ? <span className={`normal-case tracking-normal px-2 py-0.5 rounded-md border ${VERDICT_CHIP[draft.verdicts[p.id]]}`}>{VERDICT_LABELS[draft.verdicts[p.id]]}</span>
                  : allAssessed && <span className="normal-case tracking-normal px-2 py-0.5 rounded-md bg-[#fff4e0] text-[#9a5b00]">Butuh verdict</span>}
              </p>
              {p.assignments.map((a) => {
                const active = selection.kind === 'assignment' && selection.id === a.id;
                const done = draft.rubric[a.id] !== undefined;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => go({ kind: 'assignment', id: a.id })}
                    className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg border-none text-left text-[13px] cursor-pointer ${active ? 'bg-ld-lilac text-[#1f6fbf] font-semibold' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}
                  >
                    <span aria-hidden="true" className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center ${done ? 'bg-emerald-500 text-white' : 'border-[1.5px] border-ld-ash'}`}>{done && <Check size={10} strokeWidth={3} />}</span>
                    <span className="flex-1 min-w-0 truncate">{a.title}</span>
                    {notesFor(a.id).length > 0 && <span className="text-[11px] text-ld-slate">{notesFor(a.id).length}</span>}
                    <span className="sr-only">{done ? '(rubric dinilai)' : '(belum dinilai)'}</span>
                  </button>
                );
              })}
            </div>
            );
          })}
          <button
            type="button"
            aria-current={selection.kind === 'summary' ? 'page' : undefined}
            onClick={() => go({ kind: 'summary' })}
            className={`w-full flex items-center gap-2 px-2 pt-3 pb-2 border-0 border-t border-solid border-ld-frost text-left text-[13px] font-semibold cursor-pointer ${selection.kind === 'summary' ? 'bg-ld-lilac text-[#1f6fbf] rounded-lg' : 'bg-transparent text-ld-onyx'}`}
          >
            <span className="flex-1">Ringkasan &amp; action item</span>
            {stage === 'summary' && <span className="text-[11px] font-medium text-[#9a5b00]">Berikutnya</span>}
          </button>
        </nav>

        {current && (
          <>
            <section aria-label="Karya mentee" className="flex-[999_1_420px] min-w-0 rounded-xl border border-ld-frost bg-white p-4 md:p-5 relative lg:overflow-y-auto">
              {!guideHidden && (
                <div className="mb-4 relative rounded-none border-0 border-l-[3px] border-solid border-ld-violet bg-[#f3f9ff] pl-3.5 pr-10 py-3 flex gap-3 text-[13px] leading-relaxed text-ld-graphite">
                  <GlassBulbIcon size={28} className="shrink-0" />
                  <div>
                    <p className="m-0 font-semibold text-ld-onyx">Cara mengerjakan review</p>
                    <p className="m-0">Buka assignment satu per satu: baca karya mentee di sini, lalu di panel kanan <strong>centang rubric</strong> (wajib), tambah <strong>catatan</strong> bila perlu, dan pilih <strong>verdict fase</strong>. Terakhir tulis <strong>ringkasan &amp; action item</strong>. Bar bawah selalu menunjukkan langkah berikutnya. Draft tersimpan otomatis.</p>
                  </div>
                  <button type="button" aria-label="Tutup panduan" onClick={dismissGuide} className="absolute top-1.5 right-1.5 w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white"><X size={14} /></button>
                </div>
              )}
              <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">{current.phase.title}</p>
              <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
                <h2 className="m-0 text-lg font-semibold text-ld-onyx">{current.assignment.title}</h2>
                <button type="button" onClick={() => openComposer(null)} className="shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-dashed border-ld-ash bg-white text-xs font-medium text-ld-slate cursor-pointer hover:border-ld-violet hover:text-ld-violet">
                  <Plus size={13} aria-hidden="true" />Catatan untuk seluruh assignment
                </button>
              </div>
              {(() => {
                const general = notesFor(current.assignment.id).filter((n) => n.itemIndex === null);
                return general.length > 0 && (
                  <div className="mt-4 flex flex-col gap-2">
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Catatan untuk seluruh assignment</p>
                    {general.map((n) => <AnnotationNote key={n.id} annotation={n} assignment={current.assignment} hideAnchor actions={noteActions(n)} />)}
                  </div>
                );
              })()}
              <div className="mt-4">
                <SnapshotAssignment
                  assignment={current.assignment}
                  rowClassName={(i) => (composer && composer.itemIndex === i ? 'border-[#9fd0ff] shadow-[0_0_0_3px_#e3f2ff]' : 'border-ld-frost')}
                  renderRowAside={(i) => (
                    <button type="button" onClick={() => openComposer(i)} className="shrink-0 h-8 px-2.5 rounded-md border border-dashed border-ld-ash bg-white text-xs font-medium text-ld-slate cursor-pointer hover:border-ld-violet hover:text-ld-violet">
                      + Catatan
                    </button>
                  )}
                  renderRowFooter={(i) => {
                    const rowNotes = notesFor(current.assignment.id).filter((n) => n.itemIndex === i);
                    if (rowNotes.length === 0) return null;
                    return (
                      <div className="mt-3 pt-3 border-0 border-t border-dashed border-ld-frost flex flex-col gap-2" aria-label={`Catatan baris ${i + 1}`}>
                        {rowNotes.map((n) => <AnnotationNote key={n.id} annotation={n} assignment={current.assignment} hideAnchor actions={noteActions(n)} />)}
                      </div>
                    );
                  }}
                />
              </div>
              <div className="mt-6 pt-4 border-0 border-t border-solid border-ld-frost flex items-center justify-between gap-3">
                {prevItem ? (
                  <button type="button" onClick={() => go({ kind: 'assignment', id: prevItem.assignment.id })} className="inline-flex items-center gap-1 h-10 px-3 rounded-lg border border-ld-frost bg-white text-[13px] text-ld-graphite cursor-pointer hover:bg-ld-cloud">
                    <ChevronLeft size={15} aria-hidden="true" />Sebelumnya
                  </button>
                ) : <span />}
                <button
                  type="button"
                  onClick={() => go(nextItem ? { kind: 'assignment', id: nextItem.assignment.id } : { kind: 'summary' })}
                  className="inline-flex items-center gap-1 h-10 px-4 rounded-lg border-none bg-ld-midnight text-[13px] font-medium text-white cursor-pointer"
                >
                  {nextItem ? 'Assignment berikutnya' : 'Lanjut ke ringkasan'}<ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </section>

            <aside aria-label="Penilaian mentor" className={`${REVIEW_ASIDE_FLEX} flex flex-col gap-3 relative lg:overflow-y-auto lg:pr-0.5 [&>*]:shrink-0`}>
              <div className="rounded-xl border border-ld-frost bg-white p-4">
                <SectionHead n={1} done={draft.rubric[current.assignment.id] !== undefined} title="Centang rubric" tag="Wajib">
                  {draft.rubric[current.assignment.id] !== undefined && (() => {
                    const s = assignmentScores(current.assignment, draft);
                    return <span className="text-xs text-ld-slate">Mentee {s.self}% · <strong className="text-ld-onyx">Kamu {s.mentor}%</strong></span>;
                  })()}
                </SectionHead>
                <p className="m-0 mt-1 text-xs text-ld-slate">Centang kriteria yang sudah terpenuhi. Bandingkan dengan penilaian mentee.</p>
                <ul className="m-0 mt-3 p-0 list-none flex flex-col gap-2.5">
                  {current.assignment.rubric.map((r) => {
                    const ticked = (draft.rubric[current.assignment.id] ?? []).includes(r.id);
                    return (
                      <li key={r.id} className="flex items-start justify-between gap-3">
                        <Checkbox
                          checked={ticked}
                          onChange={(on) => update((d) => {
                            const list = d.rubric[current.assignment.id] ?? [];
                            return { ...d, rubric: { ...d.rubric, [current.assignment.id]: on ? [...list, r.id] : list.filter((x) => x !== r.id) } };
                          })}
                        >
                          {r.label}
                        </Checkbox>
                        <span className={`text-xs shrink-0 ${current.assignment.selfRubric.includes(r.id) ? 'text-emerald-700' : 'text-ld-slate'}`}>
                          Mentee: {current.assignment.selfRubric.includes(r.id) ? 'Ya' : 'Tidak'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {draft.rubric[current.assignment.id] === undefined && (
                  <button
                    type="button"
                    onClick={() => update((d) => ({ ...d, rubric: { ...d.rubric, [current.assignment.id]: [] } }))}
                    className="mt-3 text-xs text-ld-violet bg-transparent border-none cursor-pointer p-0 underline"
                  >
                    Tandai dinilai tanpa kriteria terpenuhi
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-2.5">
                <SectionHead n={2} done={notesFor(current.assignment.id).length > 0} title="Tulis catatan" tag="Opsional" />
                {notesItem && (
                  <p className="m-0 text-xs text-ld-slate">
                    Minimal {notesItem.target} catatan di seluruh review, sekarang <strong className={notesItem.done ? 'text-emerald-700' : 'text-ld-onyx'}>{notesItem.current}</strong>.
                  </p>
                )}
                {(() => {
                  const mine = notesFor(current.assignment.id);
                  if (mine.length === 0) {
                    return <p className="m-0 text-xs text-ld-fog">Klik "+ Catatan" di baris karya mentee, atau "Catatan untuk seluruh assignment" di atas karya. Catatan tampil langsung di bawah barisnya.</p>;
                  }
                  return (
                    <ul className="m-0 p-0 list-none flex flex-wrap gap-1.5" aria-label="Catatan di assignment ini">
                      {ANNOTATION_KINDS.map((k) => {
                        const n = mine.filter((x) => x.kind === k).length;
                        return n > 0 && <li key={k} className={`h-7 px-2.5 inline-flex items-center rounded-md border text-xs ${KIND_ACTIVE[k]}`}>{n} {ANNOTATION_LABELS[k].toLowerCase()}</li>;
                      })}
                    </ul>
                  );
                })()}
                <button type="button" onClick={() => openComposer(null)} className="self-start inline-flex items-center gap-1 text-xs font-medium text-ld-violet bg-transparent border-none cursor-pointer p-0">
                  <Plus size={13} aria-hidden="true" />Catatan untuk seluruh assignment
                </button>
              </div>

              <fieldset className="m-0 rounded-xl border border-ld-frost bg-white p-4">
                <legend className="sr-only">Verdict fase {current.phase.title}</legend>
                <SectionHead n={3} done={!!draft.verdicts[current.phase.id]} title={`Verdict ${current.phase.title}`} tag="Wajib" />
                {(() => {
                  const total = current.phase.assignments.length;
                  const n = phaseAssessed(current.phase.id);
                  return (
                    <p className="m-0 mt-1 mb-2.5 text-xs text-ld-slate">
                      {n < total ? `Paling pas setelah semua assignment di fase ini dinilai (${n}/${total}).` : 'Semua assignment di fase ini sudah dinilai. Pilih kesimpulan fase.'}
                    </p>
                  );
                })()}
                <div className="flex flex-wrap gap-1.5">
                  {PHASE_VERDICTS.map((v) => (
                    <label key={v} className={`inline-flex items-center h-9 px-3 rounded-lg border text-[13px] cursor-pointer ${draft.verdicts[current.phase.id] === v ? `${VERDICT_CHIP[v]} font-semibold` : 'border-ld-frost text-ld-graphite hover:bg-ld-cloud'}`}>
                      <input type="radio" className="sr-only" name={`verdict-${current.phase.id}`} checked={draft.verdicts[current.phase.id] === v} onChange={() => update((d) => ({ ...d, verdicts: { ...d.verdicts, [current.phase.id]: v } }))} />
                      {VERDICT_LABELS[v]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </aside>
          </>
        )}

        {selection.kind === 'summary' && (
          <>
          <section aria-label="Ringkasan dan action item" className="flex-[999_1_520px] min-w-0 rounded-xl border border-ld-frost bg-white p-4 md:p-5 flex flex-col gap-5 relative lg:overflow-y-auto">
            <label className="block">
              <span className="block text-sm font-semibold text-ld-onyx">Ringkasan untuk mentee</span>
              <span className="block mb-2 text-xs text-ld-slate">Minimal {REVIEW_MIN.summary} karakter. Pakai rekap di samping supaya tidak ada yang terlewat.</span>
              <ol className="m-0 mb-2.5 p-0 list-none grid gap-1.5 sm:grid-cols-3">
                {SUMMARY_GUIDE.map((g, i) => (
                  <li key={g.title} className="rounded-lg border border-ld-frost bg-ld-cloud/50 px-3 py-2">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ld-onyx"><StepMark n={i + 1} done={false} active />{g.title}</span>
                    <span className="block mt-0.5 text-[11.5px] leading-snug text-ld-slate">{g.hint}</span>
                  </li>
                ))}
              </ol>
              <textarea
                rows={9}
                placeholder={SUMMARY_GUIDE.map((g) => `${g.title}: …`).join('\n')}
                maxLength={REVIEW_LIMITS.summary}
                value={draft.summary}
                onChange={(e) => update((d) => ({ ...d, summary: e.target.value }))}
                className={`${INPUT} resize-y text-sm`}
              />
              <span className={`block mt-1 text-xs text-right ${draft.summary.trim().length < REVIEW_MIN.summary ? 'text-ld-slate' : 'text-emerald-700'}`}>{draft.summary.trim().length}/{REVIEW_MIN.summary}</span>
            </label>

            <div>
              <p className="m-0 text-sm font-semibold text-ld-onyx">Action item</p>
              <p className="m-0 mb-3 text-xs text-ld-slate">Tugas konkret yang dikerjakan mentee sebelum revisi. Minimal {REVIEW_MIN.actions}.</p>
              <ol className="m-0 p-0 list-none flex flex-col gap-3">
                {draft.actions.map((a, i) => (
                  <li key={a.id} className="rounded-xl border border-ld-frost p-3 grid gap-2 sm:grid-cols-[1fr_140px_auto] items-start">
                    <label className="block sm:col-span-1">
                      <span className="sr-only">Action item {i + 1}</span>
                      <input value={a.text} maxLength={REVIEW_LIMITS.actionText} placeholder={`Action item ${i + 1}`} onChange={(e) => update((d) => ({ ...d, actions: d.actions.map((x) => (x.id === a.id ? { ...x, text: e.target.value } : x)) }))} className={INPUT} />
                    </label>
                    <div className="block">
                      <Select
                        aria-label={`Prioritas action item ${i + 1}`}
                        value={a.priority}
                        onChange={(v) => update((d) => ({ ...d, actions: d.actions.map((x) => (x.id === a.id ? { ...x, priority: v as typeof a.priority } : x)) }))}
                        options={ACTION_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
                        className={INPUT}
                      />
                    </div>
                    <button type="button" aria-label={`Hapus action item ${i + 1}`} onClick={() => update((d) => ({ ...d, actions: d.actions.filter((x) => x.id !== a.id) }))} className="h-10 w-10 flex items-center justify-center rounded-lg border border-ld-frost bg-white text-ld-slate cursor-pointer hover:text-red-600"><Trash2 size={15} /></button>
                    <label className="block sm:col-span-3">
                      <span className="sr-only">Link materi (opsional)</span>
                      <input value={a.link ?? ''} placeholder="Link materi (opsional), misal /qa-library/boundary-value-analysis" onChange={(e) => update((d) => ({ ...d, actions: d.actions.map((x) => (x.id === a.id ? { ...x, link: e.target.value } : x)) }))} className={INPUT} />
                      {a.link?.trim() && !isSafeActionLink(a.link) && <span className="block mt-1 text-xs text-red-600">Link harus diawali / atau https://. Link ini tidak akan disimpan.</span>}
                    </label>
                  </li>
                ))}
              </ol>
              {draft.actions.length < REVIEW_LIMITS.actions && (
                <button
                  type="button"
                  onClick={() => update((d) => ({ ...d, actions: [...d.actions, { id: newItemId(), text: '', priority: 'medium' }] }))}
                  className="mt-3 w-full h-11 flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-ld-ash bg-white text-sm font-medium text-ld-violet cursor-pointer"
                >
                  <Plus size={15} aria-hidden="true" />Tambah action item
                </button>
              )}
            </div>
          </section>

          <aside aria-label="Rekap penilaian" className={`${REVIEW_ASIDE_FLEX} flex flex-col gap-3 relative lg:overflow-y-auto lg:pr-0.5 [&>*]:shrink-0`}>
            {(() => {
              const overall = overallScores(detail.snapshot, draft);
              const assessedCount = assignments.filter((x) => draft.rubric[x.assignment.id] !== undefined).length;
              return (
                <div className="shrink-0 rounded-xl border border-ld-frost bg-white overflow-hidden">
                  <div className="p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="m-0 text-sm font-semibold text-ld-onyx">Rekap penilaian</h3>
                        <p className="m-0 mt-0.5 text-xs text-ld-slate">Skor rubric kamu dibanding penilaian diri mentee.</p>
                      </div>
                      <GlassChartIcon size={32} />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-ld-cloud/70 px-3 py-2">
                        <p className="m-0 text-lg font-bold leading-tight text-ld-onyx tabular-nums">{overall.mentor}%</p>
                        <p className="m-0 text-[11px] text-ld-slate">Skor kamu</p>
                      </div>
                      <div className="rounded-lg bg-ld-cloud/70 px-3 py-2">
                        <p className="m-0 text-lg font-bold leading-tight text-ld-onyx tabular-nums">{overall.self}%</p>
                        <p className="m-0 text-[11px] text-ld-slate">Diri mentee</p>
                      </div>
                      <div className="rounded-lg bg-ld-cloud/70 px-3 py-2">
                        <p className="m-0 text-lg font-bold leading-tight text-ld-onyx tabular-nums">{assessedCount}/{assignments.length}</p>
                        <p className="m-0 text-[11px] text-ld-slate">Dinilai</p>
                      </div>
                    </div>
                  </div>
                  {detail.snapshot.phases.map((p) => (
                    <section key={p.id} aria-label={p.title} className="px-4 py-3 border-0 border-t border-solid border-ld-frost">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <p className="m-0 text-[11px] font-semibold uppercase tracking-wider leading-snug text-ld-slate">{p.title}</p>
                        {draft.verdicts[p.id]
                          ? <span className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${VERDICT_CHIP[draft.verdicts[p.id]]}`}>{VERDICT_LABELS[draft.verdicts[p.id]]}</span>
                          : <span className="shrink-0 px-2 py-0.5 rounded-md border border-ld-frost bg-ld-cloud text-[11px] font-medium text-ld-slate">Belum ada verdict</span>}
                      </div>
                      <ul className="-mx-2 my-0 p-0 list-none flex flex-col">
                        {p.assignments.map((a) => {
                          const assessed = draft.rubric[a.id] !== undefined;
                          const sc = assignmentScores(a, draft);
                          const gap = sc.mentor - sc.self;
                          return (
                            <li key={a.id}>
                              <button type="button" onClick={() => go({ kind: 'assignment', id: a.id })} className="w-full px-2 py-2 rounded-lg border-none bg-transparent text-left cursor-pointer hover:bg-ld-cloud">
                                <span className="flex items-start justify-between gap-3">
                                  <span className="min-w-0 text-[12.5px] leading-snug text-ld-graphite line-clamp-2">{a.title}</span>
                                  {assessed
                                    ? <span className="shrink-0 text-[13px] font-semibold text-ld-onyx tabular-nums">{sc.mentor}%</span>
                                    : <span className="shrink-0 px-1.5 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-[10.5px] font-semibold text-amber-800">Belum dinilai</span>}
                                </span>
                                {assessed && (
                                  <span className="mt-1.5 flex items-center gap-2">
                                    <span className="relative flex-1 h-1.5 rounded-full bg-[#e3e7ec]" aria-hidden="true">
                                      <span className="absolute inset-y-0 left-0 rounded-full bg-ld-violet" style={{ width: `${sc.mentor}%` }} />
                                      <span className="absolute -top-0.5 -bottom-0.5 w-0.5 rounded-full bg-ld-graphite" style={{ left: `calc(${sc.self}% - 1px)` }} />
                                    </span>
                                    <span className="shrink-0 text-[11px] text-ld-slate tabular-nums">mentee {sc.self}%</span>
                                    {Math.abs(gap) >= 20 && (
                                      <span className={`shrink-0 px-1.5 rounded-md border text-[10.5px] font-semibold tabular-nums ${gap < 0 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{gap > 0 ? '+' : ''}{gap}</span>
                                    )}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                  <p className="m-0 px-4 py-2.5 border-0 border-t border-solid border-ld-frost bg-ld-cloud/40 flex items-center gap-3 text-[11px] text-ld-slate">
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-1.5 rounded-full bg-ld-violet" />Skor kamu</span>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="w-0.5 h-3 rounded-full bg-ld-graphite" />Penilaian diri mentee</span>
                    <span className="ml-auto">Klik untuk membuka</span>
                  </p>
                </div>
              );
            })()}

            {(() => {
              const toFix = draft.annotations.filter((n) => n.kind !== 'praise');
              const praise = draft.annotations.length - toFix.length;
              const full = draft.actions.length >= REVIEW_LIMITS.actions;
              return (
                <div className="rounded-xl border border-ld-frost bg-white p-4">
                  <h3 className="m-0 text-sm font-semibold text-ld-onyx">Bahan action item</h3>
                  <p className="m-0 mt-0.5 text-xs text-ld-slate">
                    Catatan "Perlu perbaikan" dan "Saran" kamu ({praise} catatan bagus tidak ditampilkan). Jadikan action item lalu rapikan kalimatnya.
                  </p>
                  {toFix.length === 0 && <p className="m-0 mt-3 text-xs text-ld-fog">Belum ada catatan perbaikan atau saran.</p>}
                  <div className="mt-3 flex flex-col gap-2.5">
                    {toFix.map((n) => {
                      const a = assignments.find((x) => x.assignment.id === n.assignmentId)?.assignment;
                      const used = draft.actions.some((x) => x.fromNote === n.id);
                      return (
                        <div key={n.id}>
                          <p className="m-0 mb-1 text-[11px] font-medium text-ld-slate truncate">{a?.title}</p>
                          <AnnotationNote annotation={n} assignment={a} />
                          <button
                            type="button"
                            disabled={used || full}
                            onClick={() => update((d) => ({
                              ...d,
                              actions: [...d.actions, { id: newItemId(), text: n.body.slice(0, REVIEW_LIMITS.actionText), priority: n.kind === 'issue' ? 'high' : 'medium', fromNote: n.id }],
                            }))}
                            className="mt-1.5 inline-flex items-center gap-1 p-0 border-none bg-transparent text-xs font-medium text-ld-violet cursor-pointer disabled:text-ld-fog disabled:cursor-default"
                          >
                            {used ? <><Check size={12} aria-hidden="true" />Sudah jadi action item</> : <><Plus size={12} aria-hidden="true" />Jadikan action item</>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </aside>
          </>
        )}
      </div>

      <NoteDrawer
        composer={current ? composer : null}
        assignment={current?.assignment}
        notes={current ? notesFor(current.assignment.id) : []}
        onChange={setComposer}
        onCancel={closeComposer}
        onSave={() => { if (current) saveNote(current.assignment); }}
      />

      {/* Full-width bar glued to the bottom: fixed on phones, the last row of the workspace from lg (stretched over main's padding). */}
      <div className="shrink-0 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 z-20 lg:-mx-3 flex flex-wrap items-center justify-between gap-3 border-0 border-t border-solid border-ld-frost bg-white px-4 md:px-6 py-3 shadow-[0_-8px_24px_-12px_rgba(16,24,40,0.12)]">
        <div className="min-w-0 flex flex-col gap-1.5">
          <ul aria-label="Syarat kirim review" className="m-0 p-0 list-none flex flex-wrap gap-1.5">
            {checklist.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={() => go(c.jump)}
                  title={c.done ? undefined : c.hint}
                  className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-md border text-xs cursor-pointer ${
                    c.done ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : nextTask?.key === c.key ? 'border-[#f5b971] bg-[#fff4e0] text-[#9a5b00] font-semibold' : 'border-ld-frost bg-white text-ld-graphite hover:bg-ld-cloud'
                  }`}
                >
                  {c.done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  {c.label} {Math.min(c.current, c.target)}/{c.target}
                  <span className="sr-only">{c.done ? '(selesai)' : '(belum)'}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[12.5px] text-ld-slate">
            {nextTask
              ? <>Berikutnya: <button type="button" onClick={() => go(nextTask.jump)} className="p-0 border-none bg-transparent text-[12.5px] font-medium text-ld-violet underline cursor-pointer text-left">{nextTask.hint}</button></>
              : <span className="text-emerald-700 font-medium">Semua syarat terpenuhi. Review siap dikirim.</span>}
          </p>
        </div>
        <button
          type="button"
          disabled={!readiness.ready || sending || saveState === 'saving'}
          onClick={send}
          className="h-11 px-5 rounded-lg border-none bg-ld-midnight text-[15px] font-medium text-white cursor-pointer disabled:bg-ld-ash disabled:cursor-not-allowed"
        >
          {sending ? 'Mengirim…' : 'Kirim review'}
        </button>
      </div>
    </div>
  );
};

export default MentorReviewWorkspace;
