import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { SimulatorPhase } from '../../../types/qaSimulator';
import type { PhaseState } from '../lib/progress';
import { GlassCheckIcon, GlassLockIcon, GlassProgressIcon } from '../../../components/illustration/GlassProgramIcons';

interface PhaseStepperProps {
  phases: SimulatorPhase[];
  states: PhaseState[];
  activeIndex: number;
  onSelect: (index: number) => void;
  /** Share of submitted tasks per phase (0–1), drives the in-progress ring. */
  progress?: number[];
}

// Minimal stepper: phase titles in one row with a light chevron between
// (same reading as the landing project slider). The current phase is underlined
// in blue. Icons (glass duo-tone): done = check, open = progress ring,
// locked or login needed = padlock.
const PhaseStepper: React.FC<PhaseStepperProps> = ({ phases, states, activeIndex, onSelect, progress = [] }) => (
  <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <ol className="m-0 p-0 list-none flex items-center gap-1 min-w-max -ml-2" aria-label="Phase">
      {phases.map((phase, i) => {
        const state = states[i];
        const active = i === activeIndex;
        const locked = state === 'locked';
        const done = state === 'completed';
        return (
          <li key={phase.id} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-ld-ash" />}
            <button
              type="button"
              disabled={locked}
              onClick={() => onSelect(i)}
              aria-current={active ? 'step' : undefined}
              title={locked ? `${phase.title} (terkunci)` : state === 'login-required' ? `${phase.title} (perlu login)` : phase.title}
              className={`relative inline-flex items-center gap-1.5 px-2 py-1.5 bg-transparent border-none text-sm whitespace-nowrap transition-colors ${
                active
                  ? 'font-semibold text-ld-onyx cursor-default'
                  : locked
                    ? 'text-ld-fog cursor-not-allowed'
                    : 'text-ld-slate hover:text-ld-violet cursor-pointer'
              }`}
            >
              {done ? (
                <GlassCheckIcon size={18} />
              ) : locked || state === 'login-required' ? (
                <GlassLockIcon size={16} />
              ) : (
                <GlassProgressIcon size={18} value={progress[i] ?? 0} />
              )}
              {phase.shortTitle}
              {active && <span aria-hidden="true" className="absolute left-2 right-2 bottom-0 h-0.5 rounded-full bg-ld-violet" />}
            </button>
          </li>
        );
      })}
    </ol>
  </div>
);

export default PhaseStepper;
