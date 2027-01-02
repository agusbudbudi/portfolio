import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { GlassClockIcon, GlassLayersIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useSimulatorIndex } from '../../../qa-simulator/hooks/useSimulatorData';
import { PROJECT_MOCKUPS } from '../../../qa-simulator/components/landing/projectMockupMap';
import type { SimulatorProjectSummary } from '../../../../types/qaSimulator';
import CtaLink from './CtaLink';
import { useSwipeSlider } from '../../../../hooks/useSwipeSlider';
import DifficultyBadge from '../../../../components/common/DifficultyBadge';

// One QA Simulator project per slide (from /qa-simulator/config/index.json).
// Renders nothing when the index can't be loaded.

const Slide: React.FC<{ project: SimulatorProjectSummary; active: boolean }> = ({ project, active }) => {
  const mock = PROJECT_MOCKUPS[project.id];
  const available = project.status === 'available';
  return (
    <article
      aria-hidden={!active}
      inert={!active}
      className="shrink-0 basis-full min-w-0 bg-white rounded-2xl border border-ld-frost p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 items-center"
    >
      <div className={`relative aspect-[4/3] rounded-xl overflow-hidden ${mock?.bg ?? 'bg-ld-lilac'}`}>
        {mock && (
          <div className="absolute top-[12%] left-1/2 -translate-x-1/2">
            <div className="scale-[1.25] sm:scale-[1.45] origin-top"><mock.Mockup /></div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3.5">
        {/* product name is already on the mockup, so only the level here */}
        <div className="flex">
          <DifficultyBadge difficulty={project.difficulty} />
        </div>
        <h3 className="m-0 font-semibold text-2xl sm:text-[32px] leading-tight tracking-[-0.02em] text-ld-graphite">{project.title}</h3>
        <p className="m-0 text-base sm:text-lg text-ld-slate leading-relaxed">{project.summary}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ld-steel">
          <span className="inline-flex items-center gap-1.5"><GlassClockIcon size={20} /> ±{project.estimatedHours} jam</span>
          <span className="inline-flex items-center gap-1.5"><GlassLayersIcon size={20} /> {project.phaseTitles.length} phase</span>
        </div>
        {/* phases, kept simple: readable text with a light chevron between */}
        <ol aria-label="Tahapan project" className="m-0 p-0 list-none flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ld-slate">
          {project.phaseTitles.map((title, i) => (
            <li key={title} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-ld-mist" />}
              {title}
            </li>
          ))}
        </ol>
        {available ? (
          <Link
            to={`/qa-simulator/${project.id}`}
            className="group self-start mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ld-violet no-underline"
          >
            Mulai simulasi <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <span className="mt-1 text-sm font-medium text-ld-fog">Segera hadir</span>
        )}
      </div>
    </article>
  );
};

const ProjectSlider: React.FC = () => {
  const { index, loading, error } = useSimulatorIndex();
  const [current, setCurrent] = useState(0);
  const count = index?.projects.length ?? 0;
  const at = Math.min(current, Math.max(0, count - 1));
  // phones: swipe the cards left / right (the track follows the finger)
  const swipe = useSwipeSlider({ atStart: at === 0, atEnd: at >= count - 1, onStep: (d) => setCurrent(at + d) });
  if (!loading && (error || !index || index.projects.length === 0)) return null;

  const projects = index?.projects ?? [];
  const last = Math.max(0, projects.length - 1);

  return (
    <section id="project" className="bg-ld-canvas scroll-mt-16 font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 lg:py-28 flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="m-0 font-semibold text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
              Project simulasi, gratis semua
            </h2>
          </div>
          <CtaLink to="/qa-simulator" tone="ghost">Lihat semua</CtaLink>
        </div>

        {loading ? (
          <div className="h-[420px] rounded-2xl bg-ld-cloud animate-pulse" aria-label="Memuat project" />
        ) : (
          <>
            <div className="overflow-hidden touch-pan-y -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:rounded-2xl" aria-roledescription="carousel" aria-label="Project QA Simulator" {...swipe.bind}>
              <div
                className={`flex gap-4 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${swipe.dragging ? '' : 'transition-transform duration-500'}`}
                // one step = a card (100%) + the gap (gap-4 = 16px)
            style={{ transform: `translateX(calc(${-at} * (100% + 16px) + ${swipe.dragX}px))` }}
              >
                {projects.map((p, i) => <Slide key={p.id} project={p} active={i === at} />)}
              </div>
            </div>

            {projects.length > 1 && (
              <div className="flex justify-center items-center gap-4">
                <button
                  type="button"
                  aria-label="Project sebelumnya"
                  onClick={() => setCurrent(Math.max(0, at - 1))}
                  disabled={at === 0}
                  className="w-12 h-12 rounded-full border border-ld-ash bg-white text-ld-graphite flex items-center justify-center cursor-pointer hover:border-ld-steel transition-colors disabled:opacity-40 disabled:cursor-default"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="flex gap-1">
                  {projects.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Tampilkan ${p.title}`}
                      aria-current={i === at}
                      onClick={() => setCurrent(i)}
                      className="w-7 h-7 border-0 bg-transparent p-0 flex items-center justify-center cursor-pointer"
                    >
                      <span className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${i === at ? 'w-7 bg-ld-violet' : 'w-2 bg-ld-ash'}`} />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Project berikutnya"
                  onClick={() => setCurrent(Math.min(last, at + 1))}
                  disabled={at === last}
                  className="w-12 h-12 rounded-full border-0 bg-ld-midnight text-white flex items-center justify-center cursor-pointer hover:bg-ld-onyx transition-colors disabled:opacity-40 disabled:cursor-default"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default ProjectSlider;
