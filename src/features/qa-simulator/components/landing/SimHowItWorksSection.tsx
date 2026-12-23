import React from 'react';
import { BookOpen, Check, ClipboardCheck, FileText, Minus } from 'lucide-react';
import { GlassLoopIcon } from '../../../../components/illustration/GlassProgramIcons';
import TeamAvatar from '../TeamAvatar';
import { SPLITBILL_TEAM } from '../../data/splitbillTeam';
import { SIM_PHASE_STEPS } from '../../data/landingContent';

// "Cara kerja": how ONE phase runs, the loop every phase of every project
// follows (phase data: brief → learn → assignments → rubric / answer key).
// Each card shows a small, static preview of that step's screen (a few short
// labels, no sentences) on its own colour, above its title.
// Amber/honey is left out on purpose (reserved for feedback & rating, DESIGN.md).
// What the tasks are lives in the "Tugas di simulator" bento, what ends up in
// the portfolio in SimPortfolioSection and login rules in the hero / project
// header, so none of that is repeated here.

interface Tone {
  /** preview panel background */
  panel: string;
  /** solid accent (dots, checks, buttons) */
  solid: string;
  /** soft accent surface */
  soft: string;
  /** mock card shadow, tinted with the panel colour */
  shadow: string;
}

const TONES = {
  rose: { panel: 'bg-[linear-gradient(160deg,#e11d48_0%,#f43f5e_55%,#fb7185_100%)]', solid: 'bg-rose-500', soft: 'bg-rose-50', shadow: 'shadow-[0_24px_40px_-16px_rgba(136,19,55,0.55)]' },
  violet: { panel: 'bg-[linear-gradient(160deg,#6d28d9_0%,#8b5cf6_55%,#a78bfa_100%)]', solid: 'bg-violet-500', soft: 'bg-violet-50', shadow: 'shadow-[0_24px_40px_-16px_rgba(76,29,149,0.55)]' },
  blue: { panel: 'bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_55%,#4aa6ff_100%)]', solid: 'bg-ld-violet', soft: 'bg-ld-lilac', shadow: 'shadow-[0_24px_40px_-16px_rgba(8,40,90,0.55)]' },
  emerald: { panel: 'bg-[linear-gradient(160deg,#047857_0%,#10b981_55%,#34d399_100%)]', solid: 'bg-emerald-500', soft: 'bg-emerald-50', shadow: 'shadow-[0_24px_40px_-16px_rgba(6,78,59,0.55)]' },
} satisfies Record<string, Tone>;

const MOCK = 'w-full max-w-[210px] h-[142px] flex flex-col p-3 rounded-xl bg-white text-left font-ld-sans ring-1 ring-white/60';

const LABEL = 'text-[11px] leading-tight text-ld-slate';

// Every mock has the same frame (fixed height, header row + 3 rows) so the
// four cards line up.
const HEAD = 'flex items-center gap-2 h-7';
const ROWS = 'm-0 mt-3 p-0 list-none flex flex-col gap-2';
const ROW = 'flex items-center gap-2 h-4';

// round check (done / to do)
const Dot: React.FC<{ t: Tone; done: boolean }> = ({ t, done }) => (
  <span className={`flex items-center justify-center w-4 h-4 shrink-0 rounded-full ${done ? `${t.solid} text-white` : 'border border-slate-200 text-transparent'}`}>
    <Check size={10} strokeWidth={3} aria-hidden="true" />
  </span>
);

// 1. a message from the QA Lead in the squad chat
const BriefMock: React.FC<{ t: Tone }> = ({ t }) => (
  <div className={`${MOCK} ${t.shadow}`}>
    <div className={HEAD}>
      <TeamAvatar member={SPLITBILL_TEAM.qaLead} size="sm" />
      <span className="flex-1 leading-tight">
        <span className="block text-[11px] font-semibold text-ld-graphite">Sari</span>
        <span className="block text-[10px] text-ld-steel">QA Lead</span>
      </span>
    </div>
    <p className={`m-0 mt-3 rounded-lg rounded-tl-sm ${t.soft} px-2.5 py-2 text-[11px] leading-snug text-ld-graphite`}>
      Tolong review PRD-nya dulu ya.
    </p>
    <span className="mt-2 self-start inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-ld-graphite">
      <FileText size={11} aria-hidden="true" /> PRD Split Bill v2
    </span>
  </div>
);

// 2. the phase's learn panel: key points, two read
const LearnMock: React.FC<{ t: Tone }> = ({ t }) => (
  <div className={`${MOCK} ${t.shadow}`}>
    <div className={HEAD}>
      <span className={`flex items-center justify-center w-7 h-7 rounded-lg ${t.soft}`}>
        <BookOpen size={15} className="text-violet-500" aria-hidden="true" />
      </span>
      <span className="text-[12px] font-semibold text-ld-graphite">Test design</span>
    </div>
    <ul className={ROWS}>
      {['Scenario vs case', 'Boundary value', 'Partitioning'].map((label, i) => (
        <li key={label} className={ROW}>
          <Dot t={t} done={i < 2} />
          <span className={LABEL}>{label}</span>
        </li>
      ))}
    </ul>
  </div>
);

// 3. the workspace: a test case being written, caret blinking
const WorkMock: React.FC<{ t: Tone }> = ({ t }) => (
  <div className={`${MOCK} ${t.shadow}`}>
    <div className={HEAD}>
      <span className={`flex items-center justify-center w-7 h-7 rounded-lg ${t.soft} font-ld-mono text-[9px] font-semibold text-ld-violet`}>TC</span>
      <span className="flex-1 text-[12px] font-semibold text-ld-graphite">TC-07</span>
      <span className={`rounded-md ${t.solid} px-2 py-0.5 text-[10px] font-semibold text-white`}>Simpan</span>
    </div>
    <ul className={`${ROWS} font-ld-mono text-[10px] text-ld-slate`}>
      <li className={ROW}><b className="w-9 font-semibold text-ld-violet">Given</b>total Rp0</li>
      <li className={ROW}><b className="w-9 font-semibold text-ld-violet">When</b>tap Bagi</li>
      <li className={ROW}>
        <b className="w-9 font-semibold text-ld-violet">Then</b>tombol nonaktif
        <span aria-hidden="true" className={`-ml-1.5 w-[3px] h-3 ${t.solid} motion-safe:animate-pulse`} />
      </li>
    </ul>
  </div>
);

// 4. self-assessment against the rubric: score + criteria
const RubricMock: React.FC<{ t: Tone }> = ({ t }) => (
  <div className={`${MOCK} ${t.shadow}`}>
    <div className={HEAD}>
      <span className={`flex items-center justify-center w-7 h-7 rounded-lg ${t.soft}`}>
        <ClipboardCheck size={15} className="text-emerald-600" aria-hidden="true" />
      </span>
      <span className="flex-1 text-[12px] font-semibold text-ld-graphite">Rubrik</span>
      <span className={`rounded-md ${t.soft} px-2 py-0.5 text-[11px] font-semibold text-emerald-700`}>81%</span>
    </div>
    <ul className={ROWS}>
      {[
        { label: 'Coverage', ok: true },
        { label: 'Boundary', ok: true },
        { label: 'PRD v1.1', ok: false },
      ].map(({ label, ok }) => (
        <li key={label} className={ROW}>
          <span className={`flex items-center justify-center w-4 h-4 shrink-0 rounded-full ${ok ? `${t.solid} text-white` : 'bg-slate-100 text-slate-400'}`}>
            {ok ? <Check size={10} strokeWidth={3} aria-hidden="true" /> : <Minus size={10} strokeWidth={3} aria-hidden="true" />}
          </span>
          <span className={LABEL}>{label}</span>
        </li>
      ))}
    </ul>
  </div>
);

// visuals per step, in the order of SIM_PHASE_STEPS (copy in data/landingContent.ts)
const STEP_ART: { Mock: React.FC<{ t: Tone }>; tone: Tone }[] = [
  { Mock: BriefMock, tone: TONES.rose },
  { Mock: LearnMock, tone: TONES.violet },
  { Mock: WorkMock, tone: TONES.blue },
  { Mock: RubricMock, tone: TONES.emerald },
];

const STEPS = SIM_PHASE_STEPS.map((step, i) => ({ ...step, ...STEP_ART[i % STEP_ART.length] }));

const HOVER_EASE = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';

const SimHowItWorksSection: React.FC = () => (
  <section id="cara-kerja" className="py-16 md:py-24 bg-ld-cloud scroll-mt-16">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
      <div className="max-w-2xl mb-10 md:mb-12">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Cara kerja</p>
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1]">
          Setiap phase berjalan seperti <span className="text-ld-violet">sprint sungguhan</span>
        </h2>
        <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed">
          Tim mengirim brief, kamu belajar secukupnya, mengerjakan, lalu menilai hasilmu sendiri. Seperti kerja QA sehari-hari.
        </p>
      </div>

      {/* phones: a swipeable row (scroll-snap, the next card peeks in, track runs
          to the screen edges); sm and up: a 2 / 4 column grid */}
      <ol
        aria-label="Alur satu phase"
        className="m-0 p-0 list-none flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 scroll-px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-5"
      >
        {STEPS.map(({ Mock, tone, title, body }) => (
          <li
            key={title}
            // not clickable: no card lift (that means "opens something" elsewhere
            // on the page); only the preview rises a little on hover
            className="group shrink-0 w-[82%] snap-start sm:w-auto flex flex-col rounded-2xl border border-ld-frost/70 bg-white overflow-hidden"
          >
            {/* preview panel in the step's colour, soft light from the top, the white
                mock floating on a tinted shadow; it rises on hover */}
            <div aria-hidden="true" className={`relative flex items-center justify-center h-44 sm:h-52 px-4 overflow-hidden ${tone.panel}`}>
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(255,255,255,0.28),transparent_70%)]" />
              <div className={`relative w-full flex justify-center transition-[translate] ${HOVER_EASE} group-hover:-translate-y-1.5 motion-reduce:transition-none`}>
                <Mock t={tone} />
              </div>
            </div>
            <div className="flex-1 p-4 sm:p-6">
              <h3 className="m-0 text-base sm:text-lg font-semibold text-ld-graphite leading-snug">{title}</h3>
              <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* the loop: answers move the story on, then the next phase opens */}
      <div className="mt-5 flex items-start sm:items-center gap-4 rounded-2xl border border-ld-frost/70 bg-white p-4 sm:px-6 sm:py-5">
        {/* brand duotone on a white disc, same as the FAQ "Masih ada pertanyaan?" card */}
        <span aria-hidden="true" className="flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full bg-ld-cloud">
          <GlassLoopIcon size={44} className="sm:w-[52px] sm:h-[52px]" />
        </span>
        <p className="m-0 text-sm text-ld-slate leading-relaxed">
          <span className="font-semibold text-ld-graphite">Lalu tim merespons dan phase berikutnya terbuka.</span>{' '}
          Pertanyaanmu dijawab PM jadi PRD baru, staging siap diuji, dan seterusnya. Ulangi di 3 sampai 4 phase per project, sampai keputusan rilis.
        </p>
      </div>
    </div>
  </section>
);

export default SimHowItWorksSection;
