import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Lesson } from '../lib/courseOutline';
import ProjectPhoneThumb from '../../qa-simulator/components/ProjectPhoneThumb';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';

/**
 * A lesson's 16:9 thumbnail: the article thumbnail, the simulator project's
 * phone mockup for a mission, else the QA Course icon. Optional lesson-number
 * badge in the corner.
 */
export const LessonThumb: React.FC<{ lesson: Lesson; showNumber?: boolean; className?: string }> = ({
  lesson, showNumber = false, className = 'w-[72px] min-[400px]:w-24 sm:w-28',
}) => {
  const box = `relative aspect-video shrink-0 overflow-hidden rounded-lg ${className}`;
  const badge = showNumber && (
    <span className="absolute left-1.5 top-1.5 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-ld-violet px-1.5 text-[11px] font-semibold text-white">
      {lesson.index + 1}
    </span>
  );
  if (lesson.item.kind === 'mission') {
    return (
      <span className={box}>
        <ProjectPhoneThumb projectId={lesson.item.projectId} className="h-full w-full" scaleClassName="scale-[0.3] sm:scale-[0.34]" topClassName="top-2" />
        {badge}
      </span>
    );
  }
  return (
    <span className={`${box} bg-ld-lilac flex items-center justify-center`}>
      {lesson.thumbnailUrl ? (
        <img src={lesson.thumbnailUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <QaCourseIcon size={32} />
      )}
      {badge}
    </span>
  );
};

interface LessonLinkCardProps {
  lesson: Lesson;
  /** Small line above the title, e.g. "Lesson berikutnya". Omit for none. */
  label?: string;
  /** Lesson number badge on the thumbnail. */
  showNumber?: boolean;
  /** Text next to the arrow on sm+, e.g. "Buka". */
  action?: string;
  className?: string;
}

/**
 * One lesson as a clickable row: thumbnail, label, title, "Modul n: … ·
 * Lesson n", arrow. Used wherever a page points at the lesson to open next
 * (sequence lock, graduation page not yet unlocked).
 */
const LessonLinkCard: React.FC<LessonLinkCardProps> = ({ lesson, label, showNumber = false, action, className = '' }) => (
  <Link
    to={lesson.href}
    className={`group flex items-center gap-3 sm:gap-4 rounded-xl border border-ld-frost bg-ld-cloud/50 p-2.5 pr-3 sm:p-3 sm:pr-4 text-left no-underline transition-colors hover:border-ld-violet hover:bg-white ${className}`}
  >
    <LessonThumb lesson={lesson} showNumber={showNumber} />
    <span className="min-w-0 flex-1">
      {label && <span className="block text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{label}</span>}
      <span className={`${label ? 'mt-0.5' : ''} block text-sm font-semibold leading-snug text-ld-onyx`}>{lesson.title}</span>
      <span className="mt-0.5 block text-xs text-ld-steel line-clamp-2">
        Modul {lesson.moduleIndex + 1}: {lesson.moduleTitle} · Lesson {lesson.index + 1}
      </span>
    </span>
    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ld-violet">
      {action && <span className="hidden sm:inline">{action}</span>}
      <ArrowRight size={16} aria-hidden="true" className="hidden min-[400px]:block transition-transform group-hover:translate-x-0.5" />
    </span>
  </Link>
);

export default LessonLinkCard;
