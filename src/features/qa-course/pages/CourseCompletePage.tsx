import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../../components/common/StatusState';
import LoadErrorIllustration from '../../../components/illustration/LoadErrorIllustration';
import { useCourse } from '../hooks/useCourse';
import CourseNotFound from '../components/CourseNotFound';
import LessonLinkCard from '../components/LessonLinkCard';
import { useCheckpointPopup } from '../hooks/useCheckpointPopup';
import { track } from '../../../lib/analytics';
import CompletionView, { CompletionPending, CompletionPendingSkeleton, CompletionSkeleton, type CompletionPortfolio } from '../../certificate/CompletionView';

const graduatedBefore = (slug: string | undefined) => {
  try {
    return Boolean(slug && localStorage.getItem(`analytics:graduated:${slug}`));
  } catch {
    return false;
  }
};

// Course "hasil" page (/courses/:slug/selesai): the shared CompletionView with
// the course certificate and the portfolio of every project it practiced on.
const CourseCompletePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, retry, course, lessons, completion, loggedIn, progressLoaded, checkpoints, submitFeedback } = useCourse(slug);
  // A checkpoint after the last lesson (course rating + review) asks here.
  const { popup: feedbackPopup } = useCheckpointPopup({ course, lessons, checkpoints, loggedIn, progressLoaded, submitFeedback });

  // course_graduated: once per browser per course (the page is revisited to
  // grab the share link, which shouldn't count as another graduation).
  const graduated = Boolean(course) && progressLoaded && completion.allDone;
  useEffect(() => {
    if (!graduated || !course) return;
    const key = `analytics:graduated:${course.slug}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      // Storage blocked: still record it (may double count on revisits).
    }
    track('course_graduated', { course_slug: course.slug, lessons_total: completion.total });
  }, [graduated, course, completion.total]);

  // Not found first: without a course, a learner's progress never loads.
  if (state.status === 'not-found') return <CourseNotFound slug={slug ?? ''} target="selesai" />;
  if (state.status === 'loading' || (course && loggedIn && !progressLoaded)) {
    // Results layout only when this browser already saw this course graduate
    // (the analytics key below); otherwise the "not yet" layout, the common case.
    return graduatedBefore(slug) ? <CompletionSkeleton /> : <CompletionPendingSkeleton />;
  }
  if (!course) {
    // Network/server error: not the same as a missing course.
    return (
      <div className="max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
        <StatusState
          role="alert"
          illustration={<LoadErrorIllustration className="w-full h-auto" />}
          title="Course belum bisa dimuat"
          message="Koneksi ke server sedang bermasalah. Cek internetmu lalu coba lagi. Progress dan sertifikatmu tetap aman."
          actions={(
            <>
              <button type="button" onClick={retry} className={STATUS_PRIMARY}><RotateCw size={15} /> Coba lagi</button>
              <Link to="/courses" className={STATUS_SECONDARY}>Lihat semua course</Link>
            </>
          )}
        />
      </div>
    );
  }

  if (!completion.allDone) {
    // Guests start at lesson 1; learners pick up at their next unfinished lesson.
    const nextLesson = loggedIn ? lessons.find((l) => l.isNext) : lessons[0];
    const left = completion.total - completion.done;
    const pendingTitle = !loggedIn
      ? 'Login untuk lihat kelulusan'
      : completion.done === 0
        ? 'Kelulusanmu menunggu di sini'
        : left <= 2
          ? `Sedikit lagi, tinggal ${left} lesson`
          : 'Lanjutkan perjalananmu';
    return (
      <CompletionPending
        eyebrow={`QA Course · ${course.title}`}
        title={pendingTitle}
        message={loggedIn
          ? `Selesaikan semua ${completion.total} lesson untuk membuka sertifikat dan halaman kelulusan.`
          : 'Login dan selesaikan semua lesson untuk membuka sertifikat dan halaman kelulusan.'}
        progress={loggedIn ? { done: completion.done, total: completion.total, unit: 'lesson selesai' } : undefined}
        next={nextLesson && {
          href: nextLesson.href,
          card: (
            <LessonLinkCard
              lesson={nextLesson}
              label={completion.done === 0 ? 'Mulai dari sini' : nextLesson.kind === 'mission' ? 'Misi berikutnya' : 'Lesson berikutnya'}
              className="border-transparent"
            />
          ),
        }}
        nextCta={completion.done === 0 ? 'Mulai belajar' : 'Lanjutkan belajar'}
        backTo={`/courses/${course.slug}`}
        backLabel="Kembali ke course"
      />
    );
  }

  const portfolios: CompletionPortfolio[] = [];
  lessons.forEach((l) => {
    const item = l.item;
    if (item.kind === 'mission' && !portfolios.some((p) => p.projectId === item.projectId)) {
      portfolios.push({ projectId: item.projectId, product: l.product ?? item.projectId });
    }
  });

  return (
    <CompletionView
      seo={{ path: `/courses/${course.slug}/selesai`, title: `Lulus: ${course.title} | QA Course`, description: course.description }}
      eyebrow={`QA Course · ${course.title}`}
      title="Selamat, kamu lulus!"
      description={<>Kamu menyelesaikan {course.title}: {completion.total} lesson, termasuk misi praktik di QA Simulator. Sekarang tunjukkan hasil kerjamu.</>}
      certificate={{ kind: 'course', programId: course.slug, label: `QA Course ${course.title}` }}
      programName={course.title}
      portfolios={portfolios}
      reviewSource={`course:${course.slug}`}
      links={[{ to: '/courses', label: 'Lihat course lain' }, { to: '/mentoring/booking', label: 'Booking review mentor' }]}
    >
      {feedbackPopup}
    </CompletionView>
  );
};

export default CourseCompletePage;
