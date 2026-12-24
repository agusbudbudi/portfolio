import React, { useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import SimTaskModal from './SimTaskModal';
import { SIM_TASKS, type SimTask } from './simTasks';
import { trackSimTaskOpened } from './landingAnalytics';

// Compact bento under "Pilih project": every kind of task across the
// simulator projects (simTasks.ts), each tile only its duotone icon and title;
// clicking opens SimTaskModal with the description, the assignments and the
// projects. The two tasks every project shares are the wide tiles.

const HOVER_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

// Big bare duotone icon as the tile's focal point; grows a little on hover.
const TaskIcon: React.FC<{ task: SimTask; wide?: boolean }> = ({ task, wide }) => (
  <task.Icon size={wide ? 56 : 52}className={`shrink-0 transition-[scale] ${HOVER_EASE} group-hover:scale-110 motion-reduce:transition-none`} />
);

const TaskTile: React.FC<{ task: SimTask; onOpen: (t: SimTask) => void }> = ({ task, onOpen }) => {
  const { title, wide } = task;
  return (
    <li className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
      <button
        type="button"
        onClick={() => onOpen(task)}
        aria-haspopup="dialog"
        className={`group w-full h-full flex items-center gap-3 sm:gap-4 rounded-2xl border border-ld-frost bg-white p-3.5 sm:p-4 text-left cursor-pointer transition-[border-color,box-shadow,translate] ${HOVER_EASE} hover:-translate-y-0.5 hover:border-ld-lavender hover:shadow-[0_10px_24px_-14px_rgba(16,60,120,0.3)] focus-visible:outline-2 focus-visible:outline-ld-violet motion-reduce:hover:translate-y-0`}
      >
        <TaskIcon task={task} wide={wide} />
        <span className="flex-1 min-w-0">
          <span className={`block font-semibold leading-snug text-ld-graphite transition-colors ${HOVER_EASE} group-hover:text-ld-violet ${wide ? 'text-base' : 'text-[13px] sm:text-[15px]'}`}>{title}</span>
          {wide && <span className="block mt-1 text-xs text-ld-steel">Ada di semua project</span>}
        </span>
        {/* same affordance as the SimFeaturesSection tiles; narrow tiles drop it on
            phones (half-width, the title needs the room) */}
        <ChevronRight
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-ld-fog transition-colors group-hover:text-ld-violet ${wide ? '' : 'hidden sm:block'}`}
        />
      </button>
    </li>
  );
};

const SimTasksSection: React.FC = () => {
  const [active, setActive] = useState<SimTask | null>(null);
  const close = useCallback(() => setActive(null), []);
  const open = useCallback((t: SimTask) => { trackSimTaskOpened(t.id, 'tasks'); setActive(t); }, []);

  return (
    <section
      // same light-blue to white gradient as the modal's "Yang kamu kerjakan" card
      className="py-16 md:py-24 bg-[linear-gradient(180deg,#f7faff,#ffffff)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 md:mb-12">
          <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Tugas di simulator</p>
          <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1]">
            Semua tugas QA yang akan kamu kerjakan
          </h2>
          <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed">
            Dari membaca PRD sampai memutuskan rilis. Klik tiap tugas untuk lihat detail dan project yang melatihnya.
          </p>
        </div>
        {/* 2 columns below lg (wide tiles span both), 4 on desktop: 3 rows of 4 cells */}
        <ul className="m-0 p-0 list-none grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {SIM_TASKS.map((t) => (
            <TaskTile key={t.id} task={t} onOpen={open} />
          ))}
        </ul>
      </div>
      <AnimatePresence>{active && <SimTaskModal key={active.id} task={active} source="tasks" onClose={close} />}</AnimatePresence>
    </section>
  );
};

export default SimTasksSection;
