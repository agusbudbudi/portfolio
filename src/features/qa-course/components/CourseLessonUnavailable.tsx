import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCw } from 'lucide-react';
import Seo from '../../../components/common/Seo';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../../components/common/StatusState';
import NotFoundSearchIllustration from '../../../components/illustration/NotFoundSearchIllustration';
import LoadErrorIllustration from '../../../components/illustration/LoadErrorIllustration';
import { useCourse } from '../hooks/useCourse';
import LessonLinkCard from './LessonLinkCard';

interface CourseLessonUnavailableProps {
  courseSlug: string;
  articleSlug: string;
  /** true = the article failed to load (network/server), not missing. */
  failed: boolean;
}

/**
 * /qa-library/:slug?course=… when the article can't be shown: removed or
 * unpublished (the lesson is skipped, so point at the lesson to open
 * instead), or failed to load (retry). Never sends a learner to the library.
 */
const CourseLessonUnavailable: React.FC<CourseLessonUnavailableProps> = ({ courseSlug, articleSlug, failed }) => {
  const { course, lessons, completion } = useCourse(courseSlug);
  const backTo = `/courses/${courseSlug}`;

  if (failed) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
        <StatusState
          role="alert"
          illustration={<LoadErrorIllustration className="w-full h-auto" />}
          title="Lesson belum bisa dimuat"
          message="Koneksi ke server sedang bermasalah. Cek internetmu lalu coba lagi. Progress belajarmu tetap aman."
          actions={(
            <>
              <button type="button" onClick={() => window.location.reload()} className={STATUS_PRIMARY}><RotateCw size={15} /> Coba lagi</button>
              <Link to={backTo} className={STATUS_SECONDARY}><ArrowLeft size={15} /> Kembali ke course</Link>
            </>
          )}
        />
      </div>
    );
  }

  // The lesson this slug was, and where to go instead: the next open lesson
  // after it, else the learner's next unfinished one.
  const index = course
    ? lessons.findIndex((l) => l.item.kind === 'article' && course.articles[l.item.articleId]?.slug === articleSlug)
    : -1;
  const after = index >= 0 ? lessons.slice(index + 1).find((l) => l.available && l.lock === null) : undefined;
  const next = after ?? lessons.find((l) => l.isNext);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
      <Seo path={`/qa-library/${articleSlug}`} title="Lesson tidak tersedia | Mentor.QA" description="Lesson ini sedang tidak tersedia." noindex />
      <StatusState
        illustration={<NotFoundSearchIllustration className="w-full h-auto" />}
        eyebrow={course ? `QA Course · ${course.title}` : undefined}
        title="Lesson ini sedang tidak tersedia"
        message={completion.allDone
          ? 'Materinya sedang diperbarui atau dipindahkan. Kamu sudah menyelesaikan semua lesson lain di course ini.'
          : 'Materinya sedang diperbarui atau dipindahkan. Lesson ini tidak menghalangi progress-mu, jadi kamu bisa lanjut ke lesson berikutnya.'}
      />
      {next && (
        <LessonLinkCard
          lesson={next}
          label={next === after ? 'Lanjut ke' : 'Lesson berikutnya'}
          className="mt-7"
        />
      )}
      <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
        <Link to={backTo} className={STATUS_SECONDARY}><ArrowLeft size={15} /> Kembali ke course</Link>
        {course && completion.allDone && (
          <Link to={`/courses/${courseSlug}/selesai`} className={STATUS_PRIMARY}>Lihat hasil kelulusan <ArrowRight size={15} /></Link>
        )}
      </div>
    </div>
  );
};

export default CourseLessonUnavailable;
