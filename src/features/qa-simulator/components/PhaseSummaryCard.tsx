import React from 'react';
import { BookOpen, ListChecks } from 'lucide-react';
import { SIM_CARD } from '../lib/ui';
import type { SimulatorPhase } from '../../../types/qaSimulator';

// Summary of the open phase at the top of the workspace: title + summary,
// what's inside, and a task progress ring.

const ProgressRing: React.FC<{ done: number; total: number }> = ({ done, total }) => {
  const r = 24;
  const len = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  const complete = total > 0 && done >= total;
  return (
    <div className="relative w-16 h-16 shrink-0">
      <svg viewBox="0 0 60 60" className="w-16 h-16 -rotate-90" aria-hidden="true">
        <circle cx="30" cy="30" r={r} fill="none" strokeWidth="6" className="stroke-ld-frost" />
        <circle
          cx="30" cy="30" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${pct * len} ${len}`}
          className={`transition-[stroke-dasharray] duration-500 ${complete ? 'stroke-emerald-500' : 'stroke-ld-violet'} ${pct === 0 ? 'opacity-0' : ''}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-ld-onyx tabular-nums">
        {done}<span className="text-ld-fog font-medium">/{total}</span>
      </span>
    </div>
  );
};

interface PhaseSummaryCardProps {
  phase: SimulatorPhase;
  index: number;
  total: number;
  done: number;
  /** False while locked or login-gated: hides the task progress. */
  open: boolean;
}

const PhaseSummaryCard: React.FC<PhaseSummaryCardProps> = ({ phase, index, total, done, open }) => {
  const tasks = phase.assignments.length;
  const complete = open && tasks > 0 && done >= tasks;
  return (
    <div className={`${SIM_CARD} relative`}>
      {/* soft blue wash on the left */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-ld-lilac/45 to-transparent" />
      <div className="relative p-5 md:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
        <div className="min-w-0 flex-1">
          <p className="m-0 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">
            Phase {index + 1} dari {total}
            {complete && <span className="px-1.5 py-px rounded-md bg-emerald-50 text-emerald-700 normal-case tracking-normal text-[11px]">Selesai</span>}
          </p>
          <h2 className="m-0 mt-1 text-xl sm:text-2xl font-semibold text-ld-onyx tracking-[-0.01em] leading-tight">{phase.title}</h2>
          <p className="m-0 mt-1.5 text-sm text-ld-slate leading-relaxed">{phase.summary}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ld-steel">
            <span className="inline-flex items-center gap-1.5"><BookOpen size={13} className="text-ld-fog" /> {phase.learn.keyPoints.length} poin materi</span>
            <span className="inline-flex items-center gap-1.5"><ListChecks size={13} className="text-ld-fog" /> {tasks} tugas</span>
          </div>
        </div>
        {open && (
          <div className="flex sm:flex-col items-center gap-3 sm:gap-1.5 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-ld-frost/70 sm:pl-5">
            <ProgressRing done={done} total={tasks} />
            <p className="m-0 text-[11px] font-medium text-ld-fog whitespace-nowrap">tugas selesai</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PhaseSummaryCard;
