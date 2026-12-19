import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import LoadingState from '../../../components/common/LoadingState';
import { useCourse } from '../hooks/useCourse';
import { useCheckpointPopup } from '../hooks/useCheckpointPopup';
import { track } from '../../../lib/analytics';
import CompletionView, { CompletionPending, type CompletionPortfolio } from '../../certificate/CompletionView';

// Course "hasil" page (/courses/:slug/selesai): the shared CompletionView with
// the course certificate and the portfolio of every project it practiced on.
const CourseCompletePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, course, lessons, completion, loggedIn, progressLoaded, checkpoints, submitFeedback } = useCourse(slug);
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

  if (state.status === 'loading' || (loggedIn && !progressLoaded)) return <LoadingState className="min-h-[60vh]" />;
  if (!course) return <p className="pt-12 md:pt-16 px-4 text-center text-sm text-ld-slate">Course tidak ditemukan.</p>;

  if (!completion.allDone) {
    return (
      <CompletionPending
        message={loggedIn ? `Kamu sudah menyelesaikan ${completion.done} dari ${completion.total} lesson di ${course.title}.` : 'Login dan selesaikan semua lesson untuk membuka halaman kelulusan.'}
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
