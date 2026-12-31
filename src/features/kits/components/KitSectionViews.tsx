import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Download, ExternalLink, Eye, FileText, PanelLeftClose, PanelLeftOpen, RotateCcw, Smartphone } from 'lucide-react';
import TabToggle from '../../../components/common/TabToggle';
import SideDrawer from '../../../components/common/SideDrawer';
import {
  GlassApiIcon, GlassBugIcon, GlassDocIcon, GlassLinkIcon, GlassRegressionIcon, GlassReleaseIcon, GlassSearchIcon, GlassTestPlanIcon, type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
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
import InfoButton from './InfoButton';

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

/** A glass illustration per phase kind (by phase id), else by position. */
const PHASE_ICONS: { match: RegExp; icon: React.FC<GlassIconProps> }[] = [
  { match: /requirement|analysis|prd/i, icon: GlassSearchIcon },
  { match: /design|scenario|case/i, icon: GlassTestPlanIcon },
  { match: /bug|execution|hunt/i, icon: GlassBugIcon },
  { match: /api/i, icon: GlassApiIcon },
  { match: /regression/i, icon: GlassRegressionIcon },
  { match: /release|report/i, icon: GlassReleaseIcon },
];
const FALLBACK_PHASE_ICONS = [GlassSearchIcon, GlassTestPlanIcon, GlassBugIcon, GlassReleaseIcon];
function phaseIcon(id: string, index: number): React.FC<GlassIconProps> {
  return PHASE_ICONS.find((p) => p.match.test(id))?.icon ?? FALLBACK_PHASE_ICONS[index % FALLBACK_PHASE_ICONS.length];
}

const WorkedProjectView: React.FC<{ project: KitWorkedProject | null; progress: KitProgress }> = ({ project, progress }) => {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [assignmentIdx, setAssignmentIdx] = useState(0);
  const [prdOpen, setPrdOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(true);
  // Left menu: phases as an accordion with their tasks; collapsible on desktop to widen the content.
  const [navOpen, setNavOpen] = useState(true);
  const [openPhases, setOpenPhases] = useState<Set<number>>(() => new Set([0]));
  if (!project || project.phases.length === 0) return <p className="m-0 text-sm text-ld-slate">Project ini belum tersedia.</p>;

  const phase = project.phases[phaseIdx];
  const assignment = phase.assignments[assignmentIdx] ?? phase.assignments[0];
  const flat = project.phases.flatMap((p, pi) => p.assignments.map((a, ai) => ({ pi, ai, id: a.id })));
  const pos = flat.findIndex((x) => x.id === assignment.id);
  const go = (i: number) => {
    const t = flat[i];
    if (!t) return;
    setPhaseIdx(t.pi); setAssignmentIdx(t.ai); setTaskOpen(true);
    setOpenPhases((prev) => (prev.has(t.pi) ? prev : new Set(prev).add(t.pi)));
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
          <p className="m-0 mt-1 flex items-center gap-1.5 text-[17px] font-semibold tracking-[-0.01em] text-ld-onyx">
            {project.title}
            <InfoButton title={`Studi kasus: ${project.product}`} body={project.summary} />
          </p>

        </div>
        {project.prd && (
          <button type="button" onClick={() => setPrdOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-ld-frost bg-white px-3.5 py-2 text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-ash">
            <FileText size={16} className="text-ld-violet" aria-hidden="true" /> Baca PRD {project.prd.version}
          </button>
        )}
      </div>

      <div id="kit-worked-top" className={`scroll-mt-[132px] grid gap-4 ${navOpen ? 'lg:grid-cols-[240px_minmax(0,1fr)]' : 'lg:grid-cols-[44px_minmax(0,1fr)]'}`}>
        <aside className="self-start lg:sticky lg:top-[132px]" aria-label="Phase dan tugas">
          {navOpen ? (
            <nav className="rounded-2xl border border-ld-frost bg-white p-1.5 lg:max-h-[calc(100dvh-160px)] lg:overflow-y-auto">
              <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-0.5">
                <span className="text-xs font-medium text-ld-steel">Isi project</span>
                <button type="button" onClick={() => setNavOpen(false)} aria-label="Sembunyikan menu" className="hidden lg:inline-flex rounded-md p-1.5 text-ld-fog hover:bg-ld-cloud hover:text-ld-graphite cursor-pointer border-none bg-transparent">
                  <PanelLeftClose size={16} />
                </button>
              </div>
              <ol className="m-0 p-0 list-none flex flex-col gap-0.5">
                {project.phases.map((p, pi) => {
                  const expanded = openPhases.has(pi);
                  const complete = phaseDone(pi);
                  const current = pi === phaseIdx;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setOpenPhases((prev) => { const next = new Set(prev); if (next.has(pi)) next.delete(pi); else next.add(pi); return next; })}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left cursor-pointer border-none transition-colors ${current ? 'bg-ld-cloud' : 'bg-transparent hover:bg-ld-cloud/70'}`}
                      >
                        {React.createElement(phaseIcon(p.id, pi), { size: 24, className: 'shrink-0' })}
                        <span className="flex-1 min-w-0 leading-tight">
                          <span className="block text-[11px] text-ld-steel">Phase {pi + 1}{complete && <span className="text-emerald-600"> · Selesai</span>}</span>
                          <span className="block text-[13px] leading-snug text-ld-onyx">{p.title}</span>
                        </span>
                        <ChevronDown size={15} className={`shrink-0 text-ld-fog transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </button>
                      <Collapse open={expanded}>
                        <ul className="m-0 mt-0.5 mb-1 ml-[19px] p-0 list-none flex flex-col">
                          {p.assignments.map((a, ai) => {
                            const active = pi === phaseIdx && a.id === assignment.id;
                            return (
                              <li key={a.id}>
                                <button
                                  type="button"
                                  onClick={() => { setPhaseIdx(pi); setAssignmentIdx(ai); setTaskOpen(true); }}
                                  aria-current={active ? 'true' : undefined}
                                  className={`w-full flex items-start gap-2 border-l-2 border-y-0 border-r-0 rounded-r-md px-2.5 py-1.5 text-left text-[12.5px] cursor-pointer transition-colors ${active ? 'border-l-ld-violet bg-ld-lilac/40' : 'border-l-ld-frost bg-transparent hover:bg-ld-cloud'}`}
                                >
                                  <span className="mt-[1px]"><DoneMark done={progress.has(`wp:${a.id}`)} size={14} /></span>
                                  <span className={`leading-snug ${active ? 'font-medium text-ld-onyx' : 'text-ld-graphite'}`}>{a.title}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </Collapse>
                    </li>
                  );
                })}
              </ol>
            </nav>
          ) : (
            <button type="button" onClick={() => setNavOpen(true)} aria-label="Tampilkan menu phase dan tugas" className="hidden lg:flex h-11 w-11 items-center justify-center rounded-xl border border-ld-frost bg-white text-ld-graphite hover:border-ld-ash cursor-pointer">
              <PanelLeftOpen size={18} />
            </button>
          )}
        </aside>

        <div className="min-w-0 flex flex-col gap-4">
        {/* Assignment */}
        <article className={`${CARD} p-5 md:p-7 flex flex-col gap-6`}>
          <div>
            <p className={`${LABEL} flex items-center gap-1`}>
              Tugas {assignmentIdx + 1} dari {phase.assignments.length} · Phase {phaseIdx + 1}: {phase.title}
              <InfoButton title={`Phase ${phaseIdx + 1}: ${phase.title}`} body={phase.summary} />
            </p>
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

const VIEW_HINT: Record<AnswerView, string> = {
  list: '',
  prd: '**Lihat di PRD:** bagian PRD yang ditandai biru punya catatan di sampingnya. Klik catatan untuk menyorot bagiannya.',
  app: '**Lihat di aplikasi:** aplikasi staging dibuka dalam kondisi saat bug terjadi, dan bagian yang salah ditandai merah. Aplikasi di dalam frame tetap bisa dicoba.',
};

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
        {(answerKey.intro || VIEW_HINT[view]) && <InfoButton title="Tentang jawaban ini" body={[answerKey.intro, VIEW_HINT[view]].filter(Boolean).join('\n\n')} />}
        {options.length > 1 && (
          <div className="ml-auto">
            <TabToggle<AnswerView> value={view} onChange={setView} animate={false} label="Tampilan jawaban" options={options} />
          </div>
        )}
      </div>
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

// iPhone 15 Pro: 393 × 852 pt screen. Rendered at real CSS size, then scaled, so the app lays out as on the device.
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 12;
const FRAME_SCALE = 0.8;

const StatusIcons: React.FC = () => (
  <span className="flex items-center gap-1.5 text-black" aria-hidden="true">
    <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" /><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" /><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" /></svg>
    <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.4a9 9 0 0 1 6.2 2.5l1.3-1.4A11 11 0 0 0 8 .4 11 11 0 0 0 .5 3.5l1.3 1.4A9 9 0 0 1 8 2.4Zm0 3.7a5.4 5.4 0 0 1 3.7 1.5L13 6.2a7.3 7.3 0 0 0-10 0l1.3 1.4A5.4 5.4 0 0 1 8 6.1Zm0 3.6a2 2 0 0 1 1.3.5L8 11.6l-1.3-1.4A2 2 0 0 1 8 9.7Z" fill="currentColor" /></svg>
    <svg width="27" height="13" viewBox="0 0 27 13"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor" /><rect x="25" y="4.5" width="1.6" height="4" rx="0.8" fill="currentColor" opacity="0.4" /></svg>
  </span>
);

/** An iPhone frame (dynamic island, status bar, home indicator) around a scrollable screen. */
const IPhoneFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const outerW = SCREEN_W + BEZEL * 2;
  const outerH = SCREEN_H + BEZEL * 2;
  return (
    <div className="relative mx-auto" style={{ width: outerW * FRAME_SCALE, height: outerH * FRAME_SCALE }}>
      <div
        className="absolute left-0 top-0 rounded-[68px] bg-[#1c1c1e] shadow-[0_30px_60px_rgba(15,23,42,0.28),inset_0_0_0_2px_#3a3a3c]"
        style={{ width: outerW, height: outerH, padding: BEZEL, transform: `scale(${FRAME_SCALE})`, transformOrigin: 'top left' }}
      >
        {/* side buttons */}
        <span aria-hidden="true" className="absolute -left-[3px] top-[180px] h-[34px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <span aria-hidden="true" className="absolute -left-[3px] top-[240px] h-[62px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <span aria-hidden="true" className="absolute -left-[3px] top-[318px] h-[62px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <span aria-hidden="true" className="absolute -right-[3px] top-[262px] h-[100px] w-[3px] rounded-r bg-[#2c2c2e]" />
        <div className="relative h-full w-full overflow-hidden rounded-[56px] bg-white">
          <div className="absolute inset-x-0 top-0 z-20 flex h-[54px] items-center justify-between bg-white px-9 pt-1.5 text-[16px] font-semibold text-black">
            <span>9:41</span>
            <StatusIcons />
          </div>
          <span aria-hidden="true" className="absolute left-1/2 top-[11px] z-30 h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />
          <div className="absolute inset-x-0 bottom-0 top-[54px] overflow-y-auto overscroll-contain [scrollbar-width:none]">{children}</div>
          <span aria-hidden="true" className="absolute bottom-2 left-1/2 z-30 h-[5px] w-[140px] -translate-x-1/2 rounded-full bg-black/85" />
        </div>
      </div>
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
      <div className="grid gap-5 xl:grid-cols-[210px_auto_minmax(0,1fr)]">
        <ul className="m-0 p-0 list-none flex gap-1.5 overflow-x-auto xl:flex-col xl:overflow-visible xl:max-h-[700px] xl:overflow-y-auto">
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

        <div className="mx-auto">
          <IPhoneFrame>
            <Suspense fallback={<LoadingState label="Memuat aplikasi…" />}>
              <App key={sel} preset={current.it.screen!.preset} highlight={current.it.screen!.anchor} embedded />
            </Suspense>
          </IPhoneFrame>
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
            <div key={section.id} className="grid border-b border-ld-frost last:border-b-0 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)]">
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
