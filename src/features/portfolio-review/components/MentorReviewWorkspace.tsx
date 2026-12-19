import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import Checkbox from '../../../components/common/Checkbox';
import Select from '../../../components/common/Select';
import { MentorWorkspaceSkeleton } from './ReviewSkeletons';
import { invalidateReviewData } from '../lib/reviewCache';
import PersonAvatar from './PersonAvatar';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { confirmAction } from '../../../store/useConfirmStore';
import { ConflictError } from '../../../lib/adminApi';
import { track } from '../../../lib/analytics';
import {
  ANNOTATION_KINDS, ANNOTATION_LABELS, ACTION_PRIORITIES, assignmentScores, emptyMentorReview, isSafeActionLink, newItemId, PHASE_VERDICTS,
  PRIORITY_LABELS, REVIEW_LIMITS, REVIEW_MIN, reviewReadiness, VERDICT_LABELS,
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
  const updatedAtRef = useRef<string>('');
  const timerRef = useRef<number | null>(null);
  const draftRef = useRef(draft);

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

  const save = useCallback(async () => {
    timerRef.current = null;
    setSaveState('saving');
    try {
      const { updatedAt } = await saveMentorReviewDraft(id, draftRef.current, updatedAtRef.current, token);
      updatedAtRef.current = updatedAt;
      setSaveState((s) => (s === 'saving' ? 'saved' : s));
    } catch (err) {
      if (err instanceof ConflictError && err.current) {
        adopt(err.current as PortfolioReviewDetail);
        showSnackbar('Draft ini diubah di tab lain. Versi terbaru dimuat.', 'error');
      } else {
        setSaveState('error');
      }
    }
  }, [id, token, adopt, showSnackbar]);

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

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

  if (error) return <p className="m-0 p-4 text-sm text-red-600">{error}</p>;
  if (!detail || !readiness || !selection) return <MentorWorkspaceSkeleton />;

  if (detail.status !== 'in_review') {
    return (
      <section className="rounded-xl border border-ld-frost bg-white">
        <header className="flex flex-wrap items-center gap-3 px-4 md:px-6 py-4 border-b border-ld-frost">
          <button type="button" onClick={() => navigate('/dashboard/reviews')} className="text-sm text-ld-violet bg-transparent border-none cursor-pointer p-0">Antrian</button>
          <PersonAvatar name={detail.menteeName ?? 'Mentee'} src={detail.menteeAvatar} size={32} />
          <h1 className="m-0 text-base font-semibold text-ld-onyx">Review {detail.product} · {detail.menteeName}</h1>
          <ReviewStatusChip status={detail.status} />
        </header>
        <div className="p-4 md:p-6">
          {detail.status === 'revision_submitted' && detail.review
            ? <RevisionCheckView review={detail} token={token} onDone={() => { invalidateReviewData(); startMentorReview(id, token).then(adopt).catch(() => {}); }} />
            : detail.review ? <ReviewResultView review={detail} token={token} /> : <p className="m-0 text-sm text-ld-slate">Review ini belum bisa dibuka.</p>}
        </div>
      </section>
    );
  }

  const current = selection.kind === 'assignment' ? assignments.find((x) => x.assignment.id === selection.id) : undefined;
  const notesFor = (assignmentId: string) => draft.annotations.filter((n) => n.assignmentId === assignmentId);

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

  // From lg the screen is a workspace: exactly the viewport height under the
  // dashboard header (4rem) minus main's p-3 (2 × 0.75rem); header and bottom
  // bar stay put and the three columns scroll on their own.
  return (
    <div className="flex flex-col gap-3 max-lg:pb-28 lg:h-[calc(100dvh-5.5rem)]">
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
        <nav aria-label="Assignment" className="flex-[1_1_220px] lg:flex-[0_0_220px] rounded-xl border border-ld-frost bg-white p-2.5 flex flex-col gap-3 lg:overflow-y-auto">
          {detail.menteeNote && <MenteeNote note={detail.menteeNote} />}
          {detail.snapshot.phases.map((p) => (
            <div key={p.id}>
              <p className="m-0 mb-1 px-2 flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">
                <span>{p.title}</span>
                {draft.verdicts[p.id] && <span className="normal-case tracking-normal px-2 py-0.5 rounded-full bg-ld-cloud text-ld-graphite">{VERDICT_LABELS[draft.verdicts[p.id]]}</span>}
              </p>
              {p.assignments.map((a) => {
                const active = selection.kind === 'assignment' && selection.id === a.id;
                const done = draft.rubric[a.id] !== undefined;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => { setSelection({ kind: 'assignment', id: a.id }); setComposer(null); }}
                    className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg border-none text-left text-[13px] cursor-pointer ${active ? 'bg-ld-lilac text-[#1f6fbf] font-semibold' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}
                  >
                    <span aria-hidden="true" className={`w-4 h-4 rounded shrink-0 ${done ? 'bg-emerald-500' : 'border-[1.5px] border-ld-ash'}`} />
                    <span className="flex-1 min-w-0 truncate">{a.title}</span>
                    {notesFor(a.id).length > 0 && <span className="text-[11px] text-ld-slate">{notesFor(a.id).length}</span>}
                    <span className="sr-only">{done ? '(rubric dinilai)' : '(belum dinilai)'}</span>
                  </button>
                );
              })}
            </div>
          ))}
          <button
            type="button"
            aria-current={selection.kind === 'summary' ? 'page' : undefined}
            onClick={() => { setSelection({ kind: 'summary' }); setComposer(null); }}
            className={`w-full px-2 pt-3 pb-2 border-0 border-t border-solid border-ld-frost text-left text-[13px] font-semibold cursor-pointer ${selection.kind === 'summary' ? 'bg-ld-lilac text-[#1f6fbf] rounded-lg' : 'bg-transparent text-ld-onyx'}`}
          >
            Ringkasan &amp; action item
          </button>
        </nav>

        {current && (
          <>
            <section aria-label="Karya mentee" className="flex-[999_1_420px] min-w-0 rounded-xl border border-ld-frost bg-white p-4 md:p-5 lg:overflow-y-auto">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">{current.phase.title}</p>
              <h2 className="m-0 mt-1 text-lg font-semibold text-ld-onyx">{current.assignment.title}</h2>
              <div className="mt-4">
                <SnapshotAssignment
                  assignment={current.assignment}
                  rowClassName={(i) => (composer && composer.itemIndex === i ? 'border-[#9fd0ff] shadow-[0_0_0_3px_#e3f2ff]' : 'border-ld-frost')}
                  renderRowAside={(i) => {
                    const count = notesFor(current.assignment.id).filter((n) => n.itemIndex === i).length;
                    return (
                      <span className="flex items-center gap-2 shrink-0">
                        {count > 0 && <span className="text-[11px] font-semibold text-ld-slate">{count} catatan</span>}
                        <button type="button" onClick={() => openComposer(i)} className="h-8 px-2.5 rounded-md border border-dashed border-ld-ash bg-white text-xs font-medium text-ld-slate cursor-pointer hover:border-ld-violet hover:text-ld-violet">
                          + Catatan
                        </button>
                      </span>
                    );
                  }}
                />
              </div>
            </section>

            <aside aria-label="Penilaian mentor" className="flex-[1_1_320px] lg:flex-[0_0_360px] xl:flex-[0_0_400px] flex flex-col gap-3 lg:overflow-y-auto lg:pr-0.5">
              <div className="rounded-xl border border-ld-frost bg-white p-4">
                <div className="flex justify-between items-baseline">
                  <h3 className="m-0 text-sm font-semibold text-ld-onyx">Rubric</h3>
                  {draft.rubric[current.assignment.id] !== undefined && (() => {
                    const s = assignmentScores(current.assignment, draft);
                    return <p className="m-0 text-xs text-ld-slate">Mentee {s.self}% · <strong className="text-ld-onyx">Kamu {s.mentor}%</strong></p>;
                  })()}
                </div>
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
                <div className="flex items-center justify-between">
                  <h3 className="m-0 text-sm font-semibold text-ld-onyx">Catatan</h3>
                  {!composer && (
                    <button type="button" onClick={() => openComposer(null)} className="inline-flex items-center gap-1 text-xs font-medium text-ld-violet bg-transparent border-none cursor-pointer p-0">
                      <Plus size={13} aria-hidden="true" />Untuk seluruh assignment
                    </button>
                  )}
                </div>
                {notesFor(current.assignment.id).length === 0 && !composer && <p className="m-0 text-xs text-ld-fog">Belum ada catatan. Klik "+ Catatan" di baris untuk catatan per baris.</p>}
                {notesFor(current.assignment.id).filter((n) => n.id !== composer?.editingId).map((n) => (
                  <AnnotationNote
                    key={n.id}
                    annotation={n}
                    assignment={current.assignment}
                    actions={(
                      <>
                        <button type="button" aria-label="Ubah catatan" onClick={() => openComposer(n.itemIndex, n)} className="w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white"><Pencil size={13} /></button>
                        <button type="button" aria-label="Hapus catatan" onClick={() => update((d) => ({ ...d, annotations: d.annotations.filter((x) => x.id !== n.id) }))} className="w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white"><Trash2 size={13} /></button>
                      </>
                    )}
                  />
                ))}
                {composer && (
                  <div className="rounded-[10px] border border-[#9fd0ff] shadow-[0_0_0_3px_#e3f2ff] p-3 flex flex-col gap-2.5">
                    <div role="radiogroup" aria-label="Jenis catatan" className="flex flex-wrap items-center gap-1.5">
                      {ANNOTATION_KINDS.map((k) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={composer.kind === k}
                          onClick={() => setComposer({ ...composer, kind: k })}
                          className={`h-8 px-2.5 rounded-full border text-xs cursor-pointer ${composer.kind === k ? KIND_ACTIVE[k] : 'border-ld-frost bg-white text-ld-graphite'}`}
                        >
                          {ANNOTATION_LABELS[k]}
                        </button>
                      ))}
                      <span className="ml-auto text-[11px] text-ld-slate">{composer.itemIndex === null ? 'Seluruh assignment' : `Baris ${composer.itemIndex + 1}`}</span>
                    </div>
                    <label className="block">
                      <span className="sr-only">Isi catatan</span>
                      <textarea
                        autoFocus
                        rows={4}
                        maxLength={REVIEW_LIMITS.annotationBody}
                        value={composer.body}
                        onChange={(e) => setComposer({ ...composer, body: e.target.value })}
                        className={`${INPUT} resize-y`}
                        placeholder="Tulis apa yang perlu dipertahankan atau diperbaiki, dan caranya."
                      />
                    </label>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setComposer(null)} className="h-9 px-3 rounded-lg border border-ld-frost bg-white text-[13px] text-ld-graphite cursor-pointer">Batal</button>
                      <button type="button" disabled={!composer.body.trim()} onClick={() => saveNote(current.assignment)} className="h-9 px-3.5 rounded-lg border-none bg-ld-midnight text-[13px] font-medium text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Simpan catatan</button>
                    </div>
                  </div>
                )}
              </div>

              <fieldset className="m-0 rounded-xl border border-ld-frost bg-white p-4">
                <legend className="sr-only">Verdict fase {current.phase.title}</legend>
                <p className="m-0 mb-2 text-sm font-semibold text-ld-onyx">Verdict {current.phase.title}</p>
                <div className="flex flex-wrap gap-1.5">
                  {PHASE_VERDICTS.map((v) => (
                    <label key={v} className={`inline-flex items-center h-9 px-3 rounded-full border text-[13px] cursor-pointer ${draft.verdicts[current.phase.id] === v ? 'border-ld-violet bg-ld-lilac text-[#1f6fbf] font-semibold' : 'border-ld-frost text-ld-graphite'}`}>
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
          <section aria-label="Ringkasan dan action item" className="flex-[999_1_520px] min-w-0 rounded-xl border border-ld-frost bg-white p-4 md:p-5 flex flex-col gap-5 lg:overflow-y-auto">
            <label className="block">
              <span className="block text-sm font-semibold text-ld-onyx">Ringkasan untuk mentee</span>
              <span className="block mb-2 text-xs text-ld-slate">Kekuatan utama, yang paling menahan, dan langkah berikutnya. Minimal {REVIEW_MIN.summary} karakter.</span>
              <textarea
                rows={7}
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
        )}
      </div>

      <div className="shrink-0 sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-t-xl md:rounded-xl border border-ld-frost bg-white px-3.5 md:px-4 py-2.5 shadow-[0_-8px_24px_-12px_rgba(16,24,40,0.12)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <span className="inline-flex items-center gap-2 font-medium text-ld-onyx">
            <span className="w-28 h-1.5 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
              <span className="block h-1.5 bg-ld-violet" style={{ width: `${readiness.totalAssignments ? (readiness.assessed / readiness.totalAssignments) * 100 : 0}%` }} />
            </span>
            {readiness.assessed} dari {readiness.totalAssignments} assignment dinilai
          </span>
          {!readiness.ready && <span className="text-ld-slate">Belum: {readiness.missing.join(' · ')}</span>}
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
