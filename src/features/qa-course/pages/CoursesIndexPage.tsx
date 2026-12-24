import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Seo from '../../../components/common/Seo';
import type { QaCourseSummary } from '../../../types/qaCourse';
import { fetchCourses } from '../lib/courseApi';
import CourseHeroSection, { CourseLearnerStrip } from '../components/landing/CourseHeroSection';
import {
  CourseCompareSection, CourseFactRail, CourseFaqSection, CourseFinalCtaSection, CourseHowItWorksSection, CourseListSection,
} from '../components/landing/CourseSections';
import { pageSeo } from '../../../lib/pageSeo';
import { coursesJsonLd } from '../data/coursesSeo';

const SEO = pageSeo('/courses');

type ListState = { courses: QaCourseSummary[] | null; error: string | null };

// Landing page for QA Course: same section rhythm as /qa-simulator (curved
// blue hero, fact rail, blue list band, how it works, FAQ, dark CTA) so the two products feel
// like siblings.
const CoursesIndexPage: React.FC = () => {
  const { hash } = useLocation();
  const [list, setList] = useState<ListState>({ courses: null, error: null });
  // bumped by "Coba lagi" on the list's error state to fetch again
  const [attempt, setAttempt] = useState(0);
  const retry = () => { setList({ courses: null, error: null }); setAttempt((n) => n + 1); };

  useEffect(() => {
    let cancelled = false;
    fetchCourses()
      .then((courses) => { if (!cancelled) setList({ courses, error: null }); })
      .catch((e: unknown) => { if (!cancelled) setList({ courses: null, error: e instanceof Error ? e.message : 'Gagal memuat course.' }); });
    return () => { cancelled = true; };
  }, [attempt]);

  // Deep links like /courses#course or /courses#faq.
  useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 100);
    return () => window.clearTimeout(t);
  }, [hash]);

  // Course ItemList (learning-path order) + breadcrumb; the FAQ section adds its own FAQPage.
  const jsonLd = coursesJsonLd(SEO.description, list.courses ?? []);

  return (
    <div className="w-full bg-ld-canvas font-ld-sans">
      <Seo {...SEO} jsonLd={jsonLd} />
      <CourseHeroSection />
      <CourseFactRail courses={list.courses} error={list.error} />
      <CourseLearnerStrip />
      <CourseListSection courses={list.courses} error={list.error} onRetry={retry} />
      <CourseHowItWorksSection />
      <CourseCompareSection />
      <CourseFaqSection />
      <CourseFinalCtaSection />
    </div>
  );
};

export default CoursesIndexPage;
