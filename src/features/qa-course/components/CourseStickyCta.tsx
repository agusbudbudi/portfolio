import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Award } from 'lucide-react';

interface CourseStickyCtaProps {
  /** The hero's own button: the bar shows only once it has scrolled above the viewport. */
  anchor: HTMLElement | null;
  /** End of the page content: the bar slides away once it's in view (footer stays clear). */
  end: HTMLElement | null;
  title: string;
  href: string;
  label: string;
  finished: boolean;
  /** Learner progress; omitted for guests (or while loading). */
  progress?: { done: number; total: number; percent: number };
}

/**
 * Phones and tablets (< lg): the course page's main button as a bar along the
 * bottom once the hero button is scrolled away, so the long curriculum never
 * leaves the learner without a way to start. Desktop has the hero + sidebar.
 */
const CourseStickyCta: React.FC<CourseStickyCtaProps> = ({ anchor, end, title, href, label, finished, progress }) => {
  const [pastHero, setPastHero] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  const reduce = !!useReducedMotion();

  useEffect(() => {
    if (!anchor || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      // Only after scrolling past it (not before it comes into view).
      setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [anchor]);

  useEffect(() => {
    if (!end || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting || entry.boundingClientRect.top < 0));
    observer.observe(end);
    return () => observer.disconnect();
  }, [end]);

  const visible = pastHero && !atEnd;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { y: '100%' }}
          animate={reduce ? { opacity: 1 } : { y: 0 }}
          exit={reduce ? { opacity: 0 } : { y: '100%' }}
          transition={{ duration: reduce ? 0.15 : 0.28, ease: [0.4, 0, 0.2, 1] }}
          className="lg:hidden fixed inset-x-0 bottom-0 z-[1040] border-t border-ld-frost bg-white/95 backdrop-blur px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] font-ld-sans shadow-[0_-8px_24px_-12px_rgba(39,40,53,0.18)]"
        >
          {progress && (
            <div
              className="absolute inset-x-0 -top-px h-0.5"
              role="progressbar"
              aria-label="Progress course"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full bg-ld-violet" style={{ width: `${progress.percent}%` }} />
            </div>
          )}
          <div className="mx-auto flex max-w-[1200px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-semibold text-ld-onyx">{title}</p>
              <p className="m-0 mt-0.5 text-xs text-ld-slate tabular-nums">
                {progress ? `${progress.done} dari ${progress.total} lesson selesai` : 'Gratis, mulai dari lesson pertama'}
              </p>
            </div>
            <Link
              to={href}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-ld-violet px-4 text-sm font-semibold text-white no-underline hover:bg-[#1f87e6] transition-colors"
            >
              {finished && <Award size={15} aria-hidden="true" />}
              {label}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CourseStickyCta;
