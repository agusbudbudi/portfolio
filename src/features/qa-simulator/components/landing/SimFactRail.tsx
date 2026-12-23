import React from 'react';
import { useSimulatorIndex } from '../../hooks/useSimulatorData';
import { SIM_TASKS } from './simTasks';

// Fact rail under the hero, same look as /mentoring's FactRail and
// /kerjasama's PartnershipFactRail. Counts come from the project index (live)
// and the task list behind the "Tugas di simulator" bento. Free / hours per
// project / portfolio are said in the hero and on the project cards, so not
// here. A count that is still loading or failed is left out rather than
// guessed. Up to three facts: one row everywhere (number above the caption on
// phones, beside it from sm).

const SimFactRail: React.FC = () => {
  const { index } = useSimulatorIndex();
  const projects = index?.projects.filter((p) => p.status === 'available') ?? [];
  const phases = projects.reduce((n, p) => n + p.phaseTitles.length, 0);

  const facts = [
    ...(projects.length ? [{ big: String(projects.length), small: 'project simulasi, dari pemula sampai lanjutan' }] : []),
    ...(phases ? [{ big: String(phases), small: 'phase kerja QA, dari review PRD sampai rilis' }] : []),
    { big: String(SIM_TASKS.length), small: 'jenis tugas QA yang dikerjakan langsung' },
  ];

  return (
    <section aria-label="Fakta QA Simulator" className="bg-ld-canvas border-b border-ld-frost font-ld-sans">
      <ul
        className={`m-0 list-none max-w-[1200px] mx-auto px-4 sm:px-6 py-6 lg:py-8 grid gap-x-4 sm:gap-x-6 ${facts.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        {facts.map((f) => (
          <li key={f.small} className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] leading-none text-ld-onyx tabular-nums">{f.big}</span>
            <span className="text-xs sm:text-sm leading-snug text-ld-slate">{f.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default SimFactRail;
