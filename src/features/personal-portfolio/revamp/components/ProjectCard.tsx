import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import ProjectMedia from './ProjectMedia';
import AgentsVisual from './AgentsVisual';
import PipelineVisual from './PipelineVisual';
import { Tag } from './shared';
import type { Project } from '../data';

/**
 * Simple project card, shared by the home bento and /projects: 16:9 media,
 * two tags, title and a two-line summary. Highlights, stack and the other
 * links live on the detail page, which the whole card opens (its first link).
 */
const ProjectCard: React.FC<{ p: Project; className?: string }> = ({ p, className = '' }) => {
  const link = p.links[0];
  const body = (
    <>
      <ProjectMedia
        alt={p.title}
        thumbnail={p.thumbnail}
        image={p.image}
        visual={p.visual === 'agents' ? <AgentsVisual compact /> : <PipelineVisual compact />}
      />
      <div className="px-3 sm:px-4 pt-5 pb-3 flex flex-col gap-3 flex-grow">
        <div className="flex flex-wrap gap-2">
          <Tag dark>{p.kind === 'work' ? 'At work' : 'Own product'}</Tag>
          <Tag>{p.tag}</Tag>
        </div>
        <div className="flex items-start justify-between gap-4">
          <h3 className="m-0 text-[20px] leading-snug tracking-[-0.015em] font-semibold text-ld-graphite">{p.title}</h3>
          <span className="w-9 h-9 flex-shrink-0 rounded-full border border-white/15 grid place-items-center text-ld-slate transition-colors duration-300 group-hover:bg-ld-violet group-hover:text-white group-hover:border-ld-violet">
            <ArrowUpRight size={17} />
          </span>
        </div>
        <p className="m-0 text-[14px] leading-relaxed text-ld-slate line-clamp-2">{p.summary}</p>
      </div>
    </>
  );
  const cls = `pp-card group p-2.5 flex flex-col no-underline hover:-translate-y-1 ${className}`;
  if (!link) return <article id={p.id} className={cls}>{body}</article>;
  return link.internal ? (
    <Link id={p.id} to={link.href} className={`${cls} scroll-mt-24`}>
      {body}
    </Link>
  ) : (
    <a id={p.id} href={link.href} target="_blank" rel="noopener noreferrer" className={`${cls} scroll-mt-24`}>
      {body}
    </a>
  );
};

export default ProjectCard;
