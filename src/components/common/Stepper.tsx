import React from 'react';
import { Check } from 'lucide-react';

// Horizontal wizard stepper: numbered dots joined by lines, the current step
// in brand blue, finished steps with a check. A step the wizard allows going
// back (or forward) to is a button; the rest are inert. Used by the mentoring
// booking wizard and the Review Mentor request wizard. `short` labels show
// below sm so three steps fit a phone.

export interface StepperStep {
  label: string;
  short?: string;
}

interface Props {
  steps: StepperStep[];
  /** 1-based current step. */
  current: number;
  /** Whether step n (1-based) can be opened from here. Default: none. */
  reachable?: (step: number) => boolean;
  onGo?: (step: number) => void;
  ariaLabel: string;
}

const Stepper: React.FC<Props> = ({ steps, current, reachable, onGo, ariaLabel }) => (
  <ol className="m-0 p-0 w-full list-none flex items-center gap-2 sm:gap-3" aria-label={ariaLabel}>
    {steps.map(({ label, short }, i) => {
      const step = i + 1;
      const done = step < current;
      const active = step === current;
      const canGo = !active && !!onGo && !!reachable?.(step);
      return (
        <li key={label} className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 last:flex-none">
          <button
            type="button"
            onClick={() => canGo && onGo?.(step)}
            disabled={!canGo}
            aria-current={active ? 'step' : undefined}
            className={`flex items-center gap-2 min-w-0 p-0 border-none bg-transparent font-ld-sans ${canGo ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <span
              className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold transition-colors ${
                active ? 'bg-ld-violet text-white' : done ? 'bg-[#e3f2ff] text-[#1a74d4]' : 'bg-white text-ld-steel border border-ld-frost'
              }`}
            >
              {done ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : step}
            </span>
            <span className={`text-[13px] font-medium truncate ${active ? 'text-ld-onyx' : done ? 'text-ld-graphite' : 'text-ld-steel'}`}>
              {short ? (
                <>
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{label}</span>
                </>
              ) : label}
              {done && <span className="sr-only"> (selesai)</span>}
            </span>
          </button>
          {i < steps.length - 1 && <span aria-hidden="true" className={`flex-1 h-px min-w-3 ${done ? 'bg-ld-violet/30' : 'bg-ld-frost'}`} />}
        </li>
      );
    })}
  </ol>
);

export default Stepper;
