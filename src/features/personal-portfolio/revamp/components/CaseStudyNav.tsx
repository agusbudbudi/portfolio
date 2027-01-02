import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CASE_STUDIES, PROJECTS_PATH } from '../data';

const indexOf = (slug: string) => {
  const i = CASE_STUDIES.findIndex((c) => c.slug === slug);
  if (i < 0) throw new Error(`Unknown case study: ${slug}`);
  return i;
};

/** Top bar of every case study: back to projects + "CS-0n of 0N". */
export const CaseStudyTopBar: React.FC<{ slug: string }> = ({ slug }) => (
  <div className="border-b border-white/[0.07]">
    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 flex justify-between items-center gap-3">
      <Link to={PROJECTS_PATH} className="inline-flex items-center gap-2 text-sm text-ld-slate hover:text-ld-graphite no-underline">
        <ArrowLeft size={16} /> All projects
      </Link>
      <span className="text-xs text-ld-steel">
        {CASE_STUDIES[indexOf(slug)].code} of {String(CASE_STUDIES.length).padStart(2, '0')}
      </span>
    </div>
  </div>
);

/** Closing band: the next case study, or back to the first one after the last. */
export const CaseStudyNextBand: React.FC<{ slug: string }> = ({ slug }) => {
  const i = indexOf(slug);
  const isLast = i === CASE_STUDIES.length - 1;
  const next = CASE_STUDIES[isLast ? 0 : i + 1];
  return (
    // Featured card in the theme (same as the home's featured surfaces), before the footer card.
    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pb-4">
      <div className="pp-card pp-card-featured px-5 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row justify-between sm:items-center gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-[var(--pp-ink)]">
            {isLast ? 'Back to the start' : 'Next case study'} · {next.code}
          </span>
          <span className="text-[22px] sm:text-[26px] leading-snug font-semibold tracking-[-0.015em] text-white">{next.title}</span>
        </div>
        <Link
          to={next.path}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[10px] bg-ld-violet text-white text-[14px] font-medium no-underline hover:bg-[var(--pp-accent-hover)] flex-shrink-0"
        >
          Read {next.code} <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
};
