import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Download, ExternalLink, Eye, FileText, RotateCcw, Smartphone } from 'lucide-react';
import TabToggle from '../../../components/common/TabToggle';
import SideDrawer from '../../../components/common/SideDrawer';
import { GlassDocIcon, GlassLinkIcon } from '../../../components/illustration/GlassProgramIcons';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import Markdown from '../../qa-simulator/components/Markdown';
import { track } from '../../../lib/analytics';
import { formatFileSize } from '../../../lib/kitValidation';
import { fetchKitFileLink } from '../lib/kitsApi';
import type { KitProgress } from '../lib/kitProgress';
import { anchorItemsToPrd, type PrdSection } from '../lib/prdAnchors';
import type { KitQaLevel, KitSectionView, KitWorkedProject } from '../../../types/kit';
import type { SandboxPreset, SimulatorAnswerKeyItem } from '../../../types/qaSimulator';
import LoadingState from '../../../components/common/LoadingState';

// The kit reader's section views. Each one guides the reader through its
// content (one assignment, one question, one step at a time) and lets them
// tick off what they studied (KitProgress, this browser only).

type Of<K extends KitSectionView['kind']> = Extract<KitSectionView, { kind: K }>;

const LEVEL_LABEL: Record<KitQaLevel, string> = { junior: 'Junior', mid: 'Mid', senior: 'Senior' };

const CARD = 'rounded-2xl border border-ld-frost bg-white';
const LABEL = 'm-0 text-[13px] font-medium text-ld-steel';

/** Smooth open/close (grid rows 0fr → 1fr, same as FaqAccordion). Closed content stays mounted but inert. */
const Collapse: React.FC<{ open: boolean; children: React.ReactNode }> = ({ open, children }) => (
  <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} inert={!open}>
    <div className={`min-h-0 overflow-hidden transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}>{children}</div>
  </div>
);

/** Round tick: done / not done. */
export const DoneMark: React.FC<{ done: boolean; size?: number }> = ({ done, size = 20 }) => (
  <span
    aria-hidden="true"
    style={{ width: size, height: size }}
    className={`inline-flex shrink-0 items-center justify-center rounded-full border transition-colors ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ld-ash bg-white text-transparent'}`}
  >
    <Check size={size * 0.62} strokeWidth={3} />
  </span>
);

const DoneToggle: React.FC<{ done: boolean; onChange: (v: boolean) => void; label?: string }> = ({ done, onChange, label = 'Tandai sudah dipelajari' }) => (
  <button
    type="button"
    aria-pressed={done}
    onClick={() => onChange(!done)}
    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium cursor-pointer transition-colors ${done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-ld-frost bg-white text-ld-graphite hover:border-ld-ash'}`}
  >
    <DoneMark done={done} size={18} /> {done ? 'Sudah dipelajari' : label}
  </button>
);

// ---- worked project ----------------------------------------------------------

const WorkedProjectView: React.FC<{ project: KitWorkedProject | null; progress: KitProgress }> = ({ project, progress }) => {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [assignmentIdx, setAssignmentIdx] = useState(0);
  const [prdOpen, setPrdOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(true);
  if (!project || project.phases.length === 0) return <p className="m-0 text-sm text-ld-slate">Project ini belum tersedia.</p>;

  const phase = project.phases[phaseIdx];
  const assignment = phase.assignments[assignmentIdx] ?? phase.assignments[0];
  const flat = project.phases.flatMap((p, pi) => p.assignments.map((a, ai) => ({ pi, ai, id: a.id })));
  const pos = flat.findIndex((x) => x.id === assignment.id);
  const go = (i: number) => {
    const t = flat[i];
    if (!t) return;
    setPhaseIdx(t.pi); setAssignmentIdx(t.ai); setTaskOpen(true);
    document.getElementById('kit-worked-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const next = () => { progress.set(`wp:${assignment.id}`, true); go(pos + 1); };
  const phaseDone = (pi: number) => project.phases[pi].assignments.every((a) => progress.has(`wp:${a.id}`));
  const done = progress.has(`wp:${assignment.id}`);
  // The PRD as of this phase: v1.0 plus every addendum unlocked up to here (v1.1 from Test Design on).
  const effectivePrd = project.prd
    ? [project.prd.markdown, ...project.phases.slice(0, phaseIdx + 1).flatMap((p) => (p.prdAddendum ? [`## Addendum PRD ${p.prdAddendum.version}\n\n${p.prdAddendum.markdown}`] : []))].join('\n\n')
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Project brief */}
      <div className={`${CARD} flex flex-wrap items-center gap-4 p-5 md:p-6 bg-gradient-to-br from-white to-ld-cloud/70`}>
        <div className="flex-1 min-w-[220px]">
          <p className={LABEL}>Studi kasus · {project.product}</p>
          <p className="m-0 mt-1 text-[17px] font-semibold tracking-[-0.01em] text-ld-onyx">{project.title}</p>
          <p className="m-0 mt-1.5 max-w-3xl text-[15px] leading-relaxed text-ld-slate">{project.summary}</p>
        </div>
        {project.prd && (
          <button type="button" onClick={() => setPrdOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-ld-frost bg-white px-3.5 py-2 text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-ash">
            <FileText size={16} className="text-ld-violet" aria-hidden="true" /> Baca PRD {project.prd.version}
          </button>
        )}
      </div>

      {/* Phase stepper */}
      <div id="kit-worked-top" className="scroll-mt-[132px]">
        <ol className="m-0 p-0 list-none flex gap-2 overflow-x-auto pb-1" aria-label="Phase project">
          {project.phases.map((p, pi) => {
            const active = pi === phaseIdx;
            const complete = phaseDone(pi);
            return (
              <li key={p.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  onClick={() => { setPhaseIdx(pi); setAssignmentIdx(0); }}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left cursor-pointer transition-colors ${active ? 'border-ld-violet bg-ld-lilac/40' : 'border-ld-frost bg-white hover:border-ld-ash'}`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${complete ? 'bg-emerald-500 text-white' : active ? 'bg-ld-violet text-white' : 'bg-ld-cloud text-ld-steel'}`}>
                    {complete ? <Check size={15} strokeWidth={3} /> : pi + 1}
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="text-[11px] font-medium text-ld-steel">Phase {pi + 1}</span>
                    <span className={`text-sm font-semibold whitespace-nowrap ${active ? 'text-ld-violet' : 'text-ld-onyx'}`}>{p.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="m-0 -mt-1 text-[15px] leading-relaxed text-ld-slate">{phase.summary}</p>

      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Assignments of this phase */}
        <ul className="m-0 p-0 list-none flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible self-start lg:sticky lg:top-[132px]">
          {phase.assignments.map((a, ai) => {
            const active = a.id === assignment.id;
            return (
              <li key={a.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => { setAssignmentIdx(ai); setTaskOpen(true); }}
                  aria-current={active ? 'true' : undefined}
                  className={`w-full flex items-start gap-2.5 rounded-r-lg border-l-[3px] px-3 py-2.5 text-left text-sm cursor-pointer border-y-0 border-r-0 transition-colors ${active ? 'border-l-ld-violet bg-ld-lilac/40' : 'border-l-ld-frost bg-transparent hover:bg-ld-cloud'}`}
                >
                  <DoneMark done={progress.has(`wp:${a.id}`)} size={18} />
                  <span className={`leading-snug ${active ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>{a.title}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Assignment */}
        <article className={`${CARD} p-5 md:p-7 flex flex-col gap-6`}>
          <div>
            <p className={LABEL}>Tugas {assignmentIdx + 1} dari {phase.assignments.length} · Phase {phaseIdx + 1}</p>
            <h4 className="m-0 mt-1 text-xl font-semibold tracking-[-0.015em] text-ld-onyx">{assignment.title}</h4>
          </div>

          <div className="rounded-xl bg-ld-cloud/60 p-4 md:p-5">
            <button type="button" onClick={() => setTaskOpen((v) => !v)} aria-expanded={taskOpen} className="flex w-full items-center gap-2 p-0 text-left cursor-pointer border-none bg-transparent">
              <span className="flex-1 text-[15px] font-semibold text-ld-onyx">Yang diminta di tugas ini</span>
              <ChevronDown size={17} className={`text-ld-fog transition-transform duration-300 ${taskOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <Collapse open={taskOpen}>
              <div className="pt-2.5 flex flex-col gap-3">
                <Markdown>{assignment.instructions}</Markdown>
                {assignment.expectedOutput.length > 0 && (
                  <div>
                    <p className="m-0 mb-2 text-sm font-semibold text-ld-graphite">Hasil yang diharapkan</p>
                    <ul className="m-0 p-0 list-none flex flex-col gap-1.5 text-sm text-ld-graphite">
                      {assignment.expectedOutput.map((o) => (
                        <li key={o} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-ld-violet" aria-hidden="true" />{o}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Collapse>
          </div>

          {assignment.answerKey ? (
            <AnswerKeyBlock key={assignment.id} answerKey={assignment.answerKey} prd={effectivePrd} projectId={project.projectId} />
          ) : (
            <p className="m-0 text-sm text-ld-slate">Tugas ini dinilai dengan rubrik, tanpa kunci jawaban tertulis.</p>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-ld-frost pt-4">
            <DoneToggle done={done} onChange={(v) => progress.set(`wp:${assignment.id}`, v)} />
            <span className="flex-1" />
            <button type="button" disabled={pos <= 0} onClick={() => go(pos - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-3 py-2 text-sm text-ld-graphite cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <ArrowLeft size={15} aria-hidden="true" /> Sebelumnya
            </button>
            {pos < flat.length - 1 ? (
              <button type="button" onClick={next} className="inline-flex items-center gap-1.5 rounded-lg bg-ld-violet px-3.5 py-2 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6]">
                Tugas berikutnya <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={() => progress.set(`wp:${assignment.id}`, true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white cursor-pointer border-none">
                <Check size={15} aria-hidden="true" /> Selesai
              </button>
            )}
          </div>
        </article>
      </div>

      {project.prd && (
        <SideDrawer open={prdOpen} onClose={() => setPrdOpen(false)} eyebrow={`PRD ${project.prd.version}`} title={project.prd.title} widthClassName="max-w-2xl">
          <div className="select-none" onCopy={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()}>
            <Markdown>{project.prd.markdown}</Markdown>
          </div>
        </SideDrawer>
      )}
    </div>
  );
};

// ---- answer key: list, "in the PRD" and "in the app" views -----------------------

type AnswerItem = SimulatorAnswerKeyItem;
type AnswerView = 'list' | 'prd' | 'app';

/** Practice apps the kit can embed for bugs, by simulator project. */
const SANDBOX_APPS: Record<string, React.LazyExoticComponent<React.FC<{ preset?: SandboxPreset; highlight?: string; embedded?: boolean }>>> = {
  splitbill: lazy(() => import('../../qa-simulator/pages/SplitBillSandboxPage').then((m) => ({ default: m.SplitBillApp }))),
};

const SEVERITY_TONE: Record<string, string> = {
  Critical: 'bg-red-50 text-red-700',
  Major: 'bg-amber-50 text-amber-700',
  Minor: 'bg-ld-cloud text-ld-steel',
};

const NumberBadge: React.FC<{ n: number; active?: boolean }> = ({ n, active }) => (
  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold transition-colors ${active ? 'bg-ld-violet text-white' : 'bg-ld-lilac text-ld-violet'}`}>{n}</span>
);

const TagChip: React.FC<{ tag?: string }> = ({ tag }) => (tag ? <span className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium ${SEVERITY_TONE[tag] ?? 'bg-ld-cloud text-ld-steel'}`}>{tag}</span> : null);

/** Long answers (test cases, bug reports) as an expandable list; short ones as a two-column grid. */
const AnswerList: React.FC<{ items: AnswerItem[]; actions: (i: number) => React.ReactNode }> = ({ items, actions }) => {
  const long = items.some((it) => it.detail.length > 360);
  const [open, setOpen] = useState<number | null>(long ? 0 : null);
  if (!long) {
    return (
      <ol className="m-0 p-0 list-none grid gap-2.5 md:grid-cols-2">
        {items.map((item, ii) => (
          <li key={ii} className="flex gap-3 rounded-xl border border-ld-frost p-4">
            <NumberBadge n={ii + 1} />
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[15px] font-semibold leading-snug text-ld-onyx">{item.title}</p>
              <TagChip tag={item.tag} />
              <Markdown className="mt-1.5">{item.detail}</Markdown>
              {actions(ii)}
            </div>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-2">
      {items.map((item, ii) => {
        const isOpen = open === ii;
        return (
          <li key={ii} className={`overflow-hidden rounded-xl border bg-white transition-colors ${isOpen ? 'border-ld-ash' : 'border-ld-frost'}`}>
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : ii)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left cursor-pointer border-none bg-transparent">
              <NumberBadge n={ii + 1} active={isOpen} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-snug text-ld-onyx">{item.title}</span>
                <TagChip tag={item.tag} />
              </span>
              <ChevronDown size={18} className={`mt-0.5 shrink-0 text-ld-fog transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <Collapse open={isOpen}>
              <div className="border-t border-ld-frost px-4 py-4 sm:pl-[52px] sm:pr-6">
                <Markdown className="[&_table]:text-[13px]">{item.detail}</Markdown>
                {actions(ii)}
              </div>
            </Collapse>
          </li>
        );
      })}
    </ol>
  );
};

const AnswerKeyBlock: React.FC<{ answerKey: { intro?: string; items: AnswerItem[] }; prd: string | null; projectId: string }> = ({ answerKey, prd, projectId }) => {
  const anchors = useMemo(() => (prd ? anchorItemsToPrd(prd, answerKey.items) : null), [prd, answerKey.items]);
  // The PRD view only when most items have a place in the PRD (gaps, scenarios, test cases, bugs).
  const canShowPrd = !!anchors && anchors.placed >= Math.ceil(answerKey.items.length / 2);
  const App = SANDBOX_APPS[projectId];
  const canShowApp = !!App && answerKey.items.some((it) => it.screen);
  const [view, setView] = useState<AnswerView>('list');
  const [focus, setFocus] = useState<number | null>(null);
  const showIn = (i: number, v: AnswerView) => { setFocus(i); setView(v); };
  const options = [
    { value: 'list' as const, label: 'Daftar jawaban' },
    ...(canShowApp ? [{ value: 'app' as const, label: 'Lihat di aplikasi' }] : []),
    ...(canShowPrd ? [{ value: 'prd' as const, label: 'Lihat di PRD' }] : []),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="m-0 text-base font-semibold text-ld-onyx">Jawaban lengkap</p>
        <span className="text-sm text-ld-steel">{answerKey.items.length} poin</span>
        {options.length > 1 && (
          <div className="ml-auto">
            <TabToggle<AnswerView> value={view} onChange={setView} animate={false} label="Tampilan jawaban" options={options} />
          </div>
        )}
      </div>
      {answerKey.intro && <Markdown className="text-ld-slate">{answerKey.intro}</Markdown>}
      {view === 'app' && canShowApp ? (
        <AppBugView App={App} items={answerKey.items} focus={focus} onFocus={setFocus} />
      ) : view === 'prd' && anchors ? (
        <PrdCommentView sections={anchors.sections} unplaced={anchors.unplaced} items={answerKey.items} focus={focus} onFocus={setFocus} />
      ) : (
        <AnswerList
          items={answerKey.items}
          actions={(ii) => (
            <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {canShowApp && answerKey.items[ii].screen && (
                <button type="button" onClick={() => showIn(ii, 'app')} className="inline-flex items-center gap-1 p-0 text-[13px] font-medium text-ld-violet cursor-pointer border-none bg-transparent">
                  <Smartphone size={13} aria-hidden="true" /> Lihat di aplikasi
                </button>
              )}
              {canShowPrd && !anchors!.unplaced.includes(ii) && (
                <button type="button" onClick={() => showIn(ii, 'prd')} className="inline-flex items-center gap-1 p-0 text-[13px] font-medium text-ld-violet cursor-pointer border-none bg-transparent">
                  <FileText size={13} aria-hidden="true" /> Lihat di PRD
                </button>
              )}
            </span>
          )}
        />
      )}
    </div>
  );
};

/**
 * Bugs shown where they happen: a bug list, the real practice app in a phone
 * frame opened in that bug's state with the faulty element outlined, and the
 * full bug report beside it.
 */
const AppBugView: React.FC<{
  App: React.LazyExoticComponent<React.FC<{ preset?: SandboxPreset; highlight?: string; embedded?: boolean }>>;
  items: AnswerItem[]; focus: number | null; onFocus: (i: number) => void;
}> = ({ App, items, focus, onFocus }) => {
  const withScreen = items.map((it, i) => ({ it, i })).filter((x) => x.it.screen);
  const current = withScreen.find((x) => x.i === focus) ?? withScreen[0];
  const sel = current.i;
  const pos = withScreen.findIndex((x) => x.i === sel);
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-sm text-ld-slate">Aplikasi staging dibuka dalam kondisi bug-nya terjadi. Bagian yang salah ditandai merah. Kamu juga bisa mencoba langsung di dalam frame.</p>
      <div className="grid gap-4 xl:grid-cols-[210px_360px_minmax(0,1fr)]">
        <ul className="m-0 p-0 list-none flex gap-1.5 overflow-x-auto xl:flex-col xl:overflow-visible xl:max-h-[680px] xl:overflow-y-auto">
          {withScreen.map(({ it, i }) => {
            const active = i === sel;
            return (
              <li key={i} className="shrink-0">
                <button type="button" onClick={() => onFocus(i)} aria-pressed={active} className={`flex w-full items-start gap-2 rounded-r-lg border-l-[3px] border-y-0 border-r-0 px-2.5 py-2 text-left text-[13px] cursor-pointer transition-colors ${active ? 'border-l-ld-violet bg-ld-lilac/40 font-semibold text-ld-onyx' : 'border-l-ld-frost bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}>
                  <span className="tabular-nums text-ld-steel">{i + 1}.</span>
                  <span className="leading-snug">{it.title.replace(/^BUG-\d+\s*/, '')}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mx-auto w-full max-w-[360px]">
          <div className="h-[640px] overflow-y-auto overscroll-contain rounded-[2.25rem] border-[10px] border-ld-onyx bg-slate-50 shadow-[0_20px_50px_rgba(15,23,42,0.18)] [scrollbar-width:thin]">
            <Suspense fallback={<LoadingState label="Memuat aplikasi…" />}>
              <App key={sel} preset={current.it.screen!.preset} highlight={current.it.screen!.anchor} embedded />
            </Suspense>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button type="button" disabled={pos <= 0} onClick={() => onFocus(withScreen[pos - 1].i)} className="inline-flex items-center gap-1 rounded-lg border border-ld-frost bg-white px-3 py-1.5 text-[13px] text-ld-graphite cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <ArrowLeft size={14} aria-hidden="true" /> Sebelumnya
            </button>
            <span className="text-xs tabular-nums text-ld-steel">{pos + 1} / {withScreen.length}</span>
            <button type="button" disabled={pos >= withScreen.length - 1} onClick={() => onFocus(withScreen[pos + 1].i)} className="inline-flex items-center gap-1 rounded-lg border border-ld-frost bg-white px-3 py-1.5 text-[13px] text-ld-graphite cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              Berikutnya <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <article className="min-w-0 rounded-2xl border border-ld-frost bg-white p-5">
          <div className="flex items-start gap-2.5">
            <NumberBadge n={sel + 1} active />
            <div className="min-w-0">
              <p className="m-0 text-[15px] font-semibold leading-snug text-ld-onyx">{current.it.title}</p>
              <TagChip tag={current.it.tag} />
            </div>
          </div>
          <Markdown className="mt-3 [&_p]:my-2">{current.it.detail}</Markdown>
        </article>
      </div>
    </div>
  );
};

/** The whole PRD, section by section, with each gap as a comment beside the section it is about. */
const PrdCommentView: React.FC<{
  sections: PrdSection[]; unplaced: number[]; items: AnswerItem[]; focus: number | null; onFocus: (i: number | null) => void;
}> = ({ sections, unplaced, items, focus, onFocus }) => {
  // Bring the focused gap (picked from the list view) into view once.
  useEffect(() => {
    if (focus === null) return;
    const el = document.getElementById(`prd-gap-${focus}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focus]);

  const comment = (i: number) => {
    const item = items[i];
    const active = focus === i;
    return (
      <button
        key={i}
        id={`prd-gap-${i}`}
        type="button"
        onClick={() => onFocus(active ? null : i)}
        aria-pressed={active}
        className={`flex w-full gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition-all scroll-mt-40 ${active ? 'border-ld-violet bg-white shadow-[0_6px_18px_rgba(59,158,255,0.18)]' : 'border-ld-frost bg-white hover:border-ld-ash'}`}
      >
        <NumberBadge n={i + 1} active={active} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-snug text-ld-onyx">{item.title}</span>
          <Markdown className="mt-1 text-[13px] text-ld-slate">{item.detail}</Markdown>
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-sm text-ld-slate">Bagian PRD yang ditandai biru punya gap. Klik catatan untuk menyorot bagiannya.</p>
      {unplaced.length > 0 && (
        <div className="rounded-xl border border-ld-frost bg-ld-cloud/50 p-3">
          <p className="m-0 mb-2 text-[13px] font-medium text-ld-steel">Catatan untuk PRD secara umum</p>
          <div className="grid gap-2 md:grid-cols-2">{unplaced.map(comment)}</div>
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-ld-frost">
        {sections.map((section) => {
          const has = section.items.length > 0;
          const active = focus !== null && section.items.includes(focus);
          return (
            <div key={section.id} className="grid border-b border-ld-frost last:border-b-0 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className={`relative px-5 py-4 transition-colors ${active ? 'bg-ld-lilac/45' : has ? 'bg-ld-lilac/15' : 'bg-white'}`}>
                {has && <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${active ? 'bg-ld-violet' : 'bg-ld-violet/40'}`} />}
                <Markdown className="[&_h2]:mt-0 [&_h3]:mt-0">{section.markdown}</Markdown>
              </div>
              <div className={`flex flex-col gap-2 border-t border-ld-frost p-3 lg:border-l lg:border-t-0 ${has ? 'bg-ld-cloud/40' : 'hidden lg:block bg-white'}`}>
                {has && (
                  <>
                    <p className="m-0 px-0.5 text-xs font-medium text-ld-steel">{section.items.length} gap di bagian ini</p>
                    {section.items.map(comment)}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---- interview Q&A -----------------------------------------------------------

type QaMode = 'read' | 'practice';

const QaView: React.FC<{ section: Of<'qa'>; progress: KitProgress }> = ({ section, progress }) => {
  const [mode, setMode] = useState<QaMode>('read');
  const [level, setLevel] = useState<KitQaLevel | 'all'>('all');
  const levels = useMemo(() => (['junior', 'mid', 'senior'] as const).filter((l) => section.items.some((q) => q.level === l)), [section.items]);
  const items = level === 'all' ? section.items : section.items.filter((q) => q.level === level);
  const doneCount = progress.count(section.items.map((q) => `qa:${q.id}`));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <TabToggle<QaMode> value={mode} onChange={setMode} animate={false} label="Mode" options={[{ value: 'read', label: 'Baca semua' }, { value: 'practice', label: 'Latihan' }]} />
        {levels.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Level">
            {(['all', ...levels] as const).map((l) => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)} className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${level === l ? 'border-ld-violet bg-ld-lilac/50 text-ld-violet' : 'border-ld-frost bg-white text-ld-graphite'}`}>
                {l === 'all' ? 'Semua' : LEVEL_LABEL[l]}
              </button>
            ))}
          </div>
        )}
        <span className="ml-auto text-sm text-ld-slate"><span className="font-semibold text-ld-onyx">{doneCount}</span> dari {section.items.length} dipelajari</span>
      </div>
      {mode === 'read' ? <QaReadList items={items} progress={progress} /> : <QaPractice key={level} items={items} progress={progress} />}
    </div>
  );
};

const QaReadList: React.FC<{ items: Of<'qa'>['items']; progress: KitProgress }> = ({ items, progress }) => {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-2.5">
      {items.map((q, i) => {
        const isOpen = open === q.id;
        const done = progress.has(`qa:${q.id}`);
        return (
          <li key={q.id} className={`${CARD} overflow-hidden ${isOpen ? 'shadow-[0_6px_20px_rgba(30,27,75,0.06)]' : ''}`}>
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : q.id)} className="w-full flex items-center gap-3 px-4 py-4 text-left cursor-pointer border-none bg-transparent">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${done ? 'bg-emerald-500 text-white' : 'bg-ld-cloud text-ld-steel'}`}>{done ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
              <span className="flex-1 text-[15px] font-semibold leading-snug text-ld-onyx">{q.question}</span>
              {q.level && <span className="hidden sm:inline rounded-md bg-ld-cloud px-2 py-0.5 text-[11px] font-medium text-ld-steel">{LEVEL_LABEL[q.level]}</span>}
              <ChevronDown size={18} className={`shrink-0 text-ld-fog transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <Collapse open={isOpen}>
              <div className="flex flex-col gap-3 border-t border-ld-frost px-4 py-5 sm:pl-14 sm:pr-6">
                <p className={LABEL}>Contoh jawaban</p>
                <Markdown>{q.answer}</Markdown>
                {q.why && <p className="m-0 rounded-xl bg-ld-cloud px-3.5 py-2.5 text-[13px] leading-relaxed text-ld-slate"><span className="font-semibold text-ld-graphite">Kenapa ditanya: </span>{q.why}</p>}
                <div><DoneToggle done={done} onChange={(v) => progress.set(`qa:${q.id}`, v)} /></div>
              </div>
            </Collapse>
          </li>
        );
      })}
    </ol>
  );
};

/** One question at a time: think first, then reveal the answer. */
const QaPractice: React.FC<{ items: Of<'qa'>['items']; progress: KitProgress }> = ({ items, progress }) => {
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);
  if (items.length === 0) return <p className="m-0 text-sm text-ld-slate">Tidak ada pertanyaan di level ini.</p>;
  const q = items[Math.min(i, items.length - 1)];
  const go = (to: number) => { setI(Math.max(0, Math.min(items.length - 1, to))); setRevealed(false); };
  const last = i >= items.length - 1;
  const answer = (understood: boolean) => {
    if (understood) progress.set(`qa:${q.id}`, true);
    if (last) setFinished(true); else go(i + 1);
  };
  if (finished) {
    const understood = progress.count(items.map((x) => `qa:${x.id}`));
    return (
      <div className={`${CARD} flex flex-col items-center gap-3 p-8 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={24} strokeWidth={3} aria-hidden="true" /></span>
        <p className="m-0 text-lg font-semibold text-ld-onyx">Latihan selesai</p>
        <p className="m-0 max-w-md text-sm text-ld-slate">{understood} dari {items.length} pertanyaan sudah kamu pahami. Ulangi yang belum, atau latih lagi beberapa hari sebelum interview.</p>
        <button type="button" onClick={() => { setFinished(false); go(0); }} className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-4 py-2 text-sm font-medium text-ld-graphite cursor-pointer">
          <RotateCcw size={15} aria-hidden="true" /> Latihan lagi dari awal
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-ld-frost" aria-hidden="true">
        <div className="h-full rounded-full bg-ld-violet transition-[width]" style={{ width: `${((i + 1) / items.length) * 100}%` }} />
      </div>
      <article className={`${CARD} p-6 md:p-8 flex flex-col gap-5 shadow-[0_10px_30px_rgba(30,27,75,0.06)]`}>
        <div className="flex items-center gap-2">
          <span className={LABEL}>Pertanyaan {i + 1} dari {items.length}</span>
          {q.level && <span className="rounded-md bg-ld-cloud px-2 py-0.5 text-[11px] font-medium text-ld-steel">{LEVEL_LABEL[q.level]}</span>}
          {progress.has(`qa:${q.id}`) && <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><Check size={13} strokeWidth={3} /> Sudah paham</span>}
        </div>
        <p className="m-0 text-xl md:text-2xl font-semibold leading-snug tracking-[-0.015em] text-ld-onyx">{q.question}</p>
        {!revealed ? (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-ld-ash bg-ld-cloud/50 p-5">
            <p className="m-0 text-sm text-ld-slate">Jawab dulu dengan kata-katamu sendiri, lalu bandingkan dengan contoh jawaban.</p>
            <button type="button" onClick={() => setRevealed(true)} className="inline-flex items-center gap-2 rounded-lg bg-ld-violet px-4 py-2.5 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6]">
              <Eye size={16} aria-hidden="true" /> Lihat contoh jawaban
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className={LABEL}>Contoh jawaban</p>
            <Markdown>{q.answer}</Markdown>
            {q.why && <p className="m-0 rounded-xl bg-ld-cloud px-3.5 py-2.5 text-[13px] leading-relaxed text-ld-slate"><span className="font-semibold text-ld-graphite">Kenapa ditanya: </span>{q.why}</p>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-ld-frost pt-4">
          <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-3 py-2 text-sm text-ld-graphite cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <ArrowLeft size={15} aria-hidden="true" /> Sebelumnya
          </button>
          <span className="flex-1" />
          {revealed && (
            <>
              <button type="button" onClick={() => answer(false)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-3.5 py-2 text-sm text-ld-graphite cursor-pointer">
                <RotateCcw size={15} aria-hidden="true" /> Ulangi nanti
              </button>
              <button type="button" onClick={() => answer(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white cursor-pointer border-none">
                <Check size={15} aria-hidden="true" /> {last ? 'Sudah paham, selesai' : 'Sudah paham, lanjut'}
              </button>
            </>
          )}
          {!revealed && !last && (
            <button type="button" onClick={() => go(i + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-3 py-2 text-sm text-ld-graphite cursor-pointer">
              Lewati <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </article>
    </div>
  );
};

// ---- guide -------------------------------------------------------------------

const GuideView: React.FC<{ section: Of<'guide'>; progress: KitProgress }> = ({ section, progress }) => (
  <ol className="relative m-0 p-0 list-none flex flex-col gap-4">
    {section.steps.map((s, i) => {
      const done = progress.has(`guide:${s.id}`);
      return (
        <li key={s.id} className="relative flex gap-4">
          {i < section.steps.length - 1 && <span aria-hidden="true" className="absolute left-[17px] top-10 bottom-[-16px] w-px bg-ld-frost" />}
          <span className={`relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-4 ring-white ${done ? 'bg-emerald-500 text-white' : 'bg-ld-violet text-white'}`}>
            {done ? <Check size={16} strokeWidth={3} /> : i + 1}
          </span>
          <div className={`${CARD} flex-1 min-w-0 p-5 md:p-6`}>
            <p className={LABEL}>Langkah {i + 1}</p>
            <p className="m-0 mt-0.5 text-[17px] font-semibold tracking-[-0.01em] text-ld-onyx">{s.title}</p>
            <Markdown className="mt-2">{s.body}</Markdown>
            <div className="mt-3"><DoneToggle done={done} onChange={(v) => progress.set(`guide:${s.id}`, v)} label="Tandai selesai" /></div>
          </div>
        </li>
      );
    })}
  </ol>
);

// ---- links and files ---------------------------------------------------------------

const LinksView: React.FC<{ section: Of<'links'> }> = ({ section }) => (
  <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
    {section.items.map((l) => (
      <li key={l.id}>
        <a href={l.url} target="_blank" rel="noopener noreferrer" className={`${CARD} group flex h-full items-start gap-3.5 p-4 no-underline transition-shadow hover:shadow-[0_8px_24px_rgba(30,27,75,0.07)]`}>
          <GlassLinkIcon size={40} className="shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-ld-onyx">{l.label}</span>
            {l.note && <span className="mt-0.5 block text-sm text-ld-slate">{l.note}</span>}
            <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-ld-violet">Buka template <ExternalLink size={13} aria-hidden="true" /></span>
          </span>
        </a>
      </li>
    ))}
  </ul>
);

const FilesView: React.FC<{ slug: string; section: Of<'files'>; token: string }> = ({ slug, section, token }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [busy, setBusy] = useState<string | null>(null);
  const download = async (fileId: string, label: string) => {
    setBusy(fileId);
    try {
      const url = await fetchKitFileLink(slug, fileId, token);
      window.location.assign(url); // same origin, served as an attachment
      track('kit_file_downloaded', { kit: slug, file: fileId });
      showSnackbar(`${label} sedang diunduh. File berisi nama dan email akunmu.`, 'success');
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Unduhan gagal.', 'error');
    } finally {
      setBusy(null);
    }
  };
  return (
    <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
      {section.items.map((f) => (
        <li key={f.id} className={`${CARD} flex flex-col gap-3 p-4`}>
          <div className="flex items-start gap-3.5">
            <GlassDocIcon size={40} className="shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-ld-onyx">{f.label}</span>
              <span className="mt-0.5 block text-sm text-ld-slate">PDF · {formatFileSize(f.size)}{f.note ? ` · ${f.note}` : ''}</span>
            </span>
          </div>
          <button type="button" disabled={busy === f.id} onClick={() => download(f.id, f.label)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-ld-violet px-3.5 py-2 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6] disabled:opacity-60">
            <Download size={15} aria-hidden="true" /> {busy === f.id ? 'Menyiapkan…' : 'Unduh PDF'}
          </button>
        </li>
      ))}
    </ul>
  );
};

export const KitSectionBody: React.FC<{ slug: string; section: KitSectionView; token: string; progress: KitProgress }> = ({ slug, section, token, progress }) => {
  // Links and files count as done once opened.
  const markDone = progress.set;
  useEffect(() => {
    if (section.kind === 'links' || section.kind === 'files') markDone(`sec:${section.id}`, true);
  }, [section.kind, section.id, markDone]);
  switch (section.kind) {
    case 'qa': return <QaView section={section} progress={progress} />;
    case 'links': return <LinksView section={section} />;
    case 'files': return <FilesView slug={slug} section={section} token={token} />;
    case 'guide': return <GuideView section={section} progress={progress} />;
    case 'worked_project': return <WorkedProjectView project={section.project} progress={progress} />;
  }
};
