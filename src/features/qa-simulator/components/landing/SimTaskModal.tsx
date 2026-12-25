import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { useFocusTrap } from '../../../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../../../hooks/useMediaQuery';
import { SIM_PRODUCT, type SimTask } from './simTasks';
import ProjectPhoneThumb from '../ProjectPhoneThumb';
import DifficultyBadge from '../../../../components/common/DifficultyBadge';
import { useSimulatorIndex } from '../../hooks/useSimulatorData';
import { trackSimProjectClicked, type SimTaskSource } from './landingAnalytics';

// Detail of one task tile: what it is, the assignments of that kind, and the
// projects that have it (links). Same motion and sheet behaviour as
// ReviewChoiceModal; the parent renders it inside <AnimatePresence>.

const BACKDROP = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }, exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } } } as const;
const SPRING = { type: 'spring', damping: 30, stiffness: 340, mass: 0.8 } as const;
const EXIT = { duration: 0.16, ease: [0.4, 0, 1, 1] } as const;

const SimTaskModal: React.FC<{ task: SimTask; source: SimTaskSource; onClose: () => void }> = ({ task, source, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const sheet = useIsMobileSheet();
  const reduce = useReducedMotion();
  const { title, body, Icon, projects, steps } = task;
  // titles + levels (the index is fetched once per page load, see useSimulatorIndex)
  const { index } = useSimulatorIndex();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <motion.div
      className={`fixed inset-0 z-[1100] flex font-ld-sans ${sheet ? 'items-end' : 'items-center justify-center p-4'}`}
      exit={{ pointerEvents: 'none' }}
    >
      <motion.div {...BACKDROP} className="absolute inset-0 bg-ld-midnight/40" onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={ref}
        initial={reduce ? { opacity: 0 } : sheet ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.96 }}
        animate={reduce ? { opacity: 1, transition: { duration: 0.15 } } : sheet ? { y: 0, transition: SPRING } : { opacity: 1, y: 0, scale: 1, transition: SPRING }}
        exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : sheet ? { y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } } : { opacity: 0, y: 8, scale: 0.97, transition: EXIT }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-task-title"
        className={`relative w-full bg-white shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] ${sheet ? 'rounded-t-2xl max-h-[85vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]' : 'max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto'}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-ld-cloud"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="px-6 pt-6 pb-6 flex flex-col gap-6">
          <div className="flex items-center gap-4 pr-8">
            <Icon size={56} className="shrink-0" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">Tugas di simulator</p>
              <h2 id="sim-task-title" className="m-0 mt-1 text-xl font-semibold leading-snug tracking-[-0.01em] text-ld-onyx">{title}</h2>
            </div>
          </div>
          <p className="m-0 -mt-2 text-sm leading-relaxed text-ld-slate">{body}</p>

          {/* numbered list: gradient number discs */}
          <section aria-labelledby="sim-task-steps" className="rounded-2xl border border-ld-frost bg-[linear-gradient(180deg,#f7faff,#ffffff)] p-4">
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <h3 id="sim-task-steps" className="m-0 text-sm font-semibold text-ld-graphite">Yang kamu kerjakan</h3>
              <span className="text-[11px] font-medium text-ld-steel">{steps.length} assignment</span>
            </div>
            <ol className="m-0 p-0 list-none">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-3 pb-3 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="relative flex items-center justify-center w-7 h-7 shrink-0 rounded-full bg-[linear-gradient(135deg,#6cbcff,#1f87e6)] text-white text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_10px_-4px_rgba(31,135,230,0.6)]"
                  >
                    {i + 1}
                  </span>
                  <span className="pt-1 text-sm leading-snug text-ld-graphite">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* project cards: phone thumbnail on the product's panel colour, name, level */}
          <section aria-labelledby="sim-task-projects">
            <h3 id="sim-task-projects" className="m-0 mb-3 text-sm font-semibold text-ld-graphite">
              Ada di {projects.length === 1 ? '1 project' : `${projects.length} project`}
            </h3>
            <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
              {projects.map((id) => {
                const info = index?.projects.find((p) => p.id === id);
                return (
                  <li key={id}>
                    <Link
                      to={`/qa-simulator/${id}`}
                      onClick={() => trackSimProjectClicked({ projectId: id, placement: `task_modal_${source}`, difficulty: info?.difficulty })}
                      className="group flex items-stretch overflow-hidden rounded-xl border border-ld-frost bg-white no-underline transition-[border-color,box-shadow] duration-300 hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
                    >
                      <ProjectPhoneThumb projectId={id} className="w-[84px] self-stretch min-h-[76px]" scaleClassName="scale-[0.36]" topClassName="top-2.5" />
                      <span className="flex-1 min-w-0 flex flex-col justify-center gap-1.5 px-3.5 py-3">
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-ld-steel">{SIM_PRODUCT[id]}</span>
                        <span className="text-[13px] font-semibold leading-snug text-ld-graphite line-clamp-2 transition-colors group-hover:text-ld-violet">
                          {info?.title ?? SIM_PRODUCT[id]}
                        </span>
                        {info && <DifficultyBadge difficulty={info.difficulty} className="self-start !py-1 !pl-2.5 !pr-3 !text-[11px]" />}
                      </span>
                      <span className="flex items-center pr-3.5 text-ld-fog transition-colors group-hover:text-ld-violet">
                        <ArrowRight size={16} aria-hidden="true" className="transition-[translate] duration-300 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default SimTaskModal;
