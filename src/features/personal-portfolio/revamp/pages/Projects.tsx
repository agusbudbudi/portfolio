import React, { useState } from 'react';
import ProjectCard from '../components/ProjectCard';
import { DarkBackdrop } from '../components/shared';
import { type Project, PROJECTS } from '../data';

type Filter = 'all' | Project['kind'];

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'work', label: 'At work' },
  { id: 'product', label: 'Own products' },
];

const countOf = (f: Filter) => (f === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.kind === f).length);

const Hero: React.FC = () => (
  // Centred aurora hero, pulled up under the transparent header (same as home, shorter).
  <section className="relative overflow-hidden -mt-[68px] pt-[68px]">
    <DarkBackdrop glow="heroShort" />
    <div className="relative max-w-[900px] mx-auto px-3 sm:px-6 pt-10 sm:pt-14 pb-8 sm:pb-10 flex flex-col items-center text-center gap-5">
      <h1 className="m-0 text-[40px] sm:text-[60px] leading-[1.04] tracking-[-0.025em] font-semibold text-[#eeeef8]">
        Things I've <span className="pp-gradient-text">built and tested</span>
      </h1>
      <p className="m-0 text-[15px] sm:text-[17px] leading-relaxed text-white/65 max-w-[600px]">
        QA tooling from the job, and products I build and test myself.
      </p>
    </div>
  </section>
);

const ProjectList: React.FC = () => {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.kind === filter);
  return (
    <section className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-12 sm:pt-16 pb-20 sm:pb-24 flex flex-col gap-8">
      <div role="tablist" aria-label="Filter projects" className="flex flex-wrap justify-center gap-2">
        {FILTERS.map((f) => {
          const active = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`h-10 px-4 inline-flex items-center gap-2 rounded-full text-sm font-medium cursor-pointer border-none transition-colors ${
                active ? 'bg-ld-violet text-white' : 'bg-white/[0.04] text-ld-slate ring-1 ring-white/10 hover:text-ld-graphite'
              }`}
            >
              {f.label}
              <span className={`text-xs ${active ? 'text-white/60' : 'text-ld-steel'}`}>{countOf(f.id)}</span>
            </button>
          );
        })}
      </div>
      {/* Simple cards; the detail page holds highlights, stack and links. */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {shown.map((p) => (
          <ProjectCard key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
};

const Projects: React.FC = () => (
  <>
    <Hero />
    <ProjectList />
  </>
);

export default Projects;
