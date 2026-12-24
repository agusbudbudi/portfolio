import { describe, expect, it } from 'vitest';
import { coursesBotHtml, coursesJsonLd, type CourseSeoCourse } from './coursesSeo';
import { COURSE_COMPARE, COURSE_STEPS } from './landingContent';

const course = (over: Partial<CourseSeoCourse> = {}): CourseSeoCourse => ({
  slug: 'junior-qa-ready',
  title: 'Junior QA Ready',
  description: 'Jalur pertama.',
  level: 'beginner',
  estimatedHours: 5,
  moduleCount: 3,
  articleCount: 9,
  missionCount: 3,
  ...over,
});

// catalog order differs from the learning path on purpose
const COURSES = [
  course({ slug: 'ecommerce', title: 'E-commerce QA Ready', level: 'advanced', estimatedHours: 14 }),
  course(),
  course({ slug: 'fintech', title: 'Fintech <QA>', level: 'intermediate', estimatedHours: 12 }),
];
const FAQS = [{ question: 'Apakah gratis?', answer: 'Ya, **gratis**.' }];
const types = (ld: Record<string, unknown>[]) => ld.map((n) => n['@type']);

describe('coursesJsonLd', () => {
  it('lists the courses in learning-path order with level and workload', () => {
    const [list] = coursesJsonLd('desc', COURSES);
    const items = (list.itemListElement as { item: Record<string, unknown> }[]).map((i) => i.item);
    expect(items.map((i) => i.url)).toEqual([
      'https://www.mentorqa.com/courses/junior-qa-ready',
      'https://www.mentorqa.com/courses/fintech',
      'https://www.mentorqa.com/courses/ecommerce',
    ]);
    expect(items[0].educationalLevel).toBe('Beginner');
    expect((items[2].hasCourseInstance as Record<string, unknown>).courseWorkload).toBe('PT14H');
  });

  it('adds the FAQPage only when FAQs are given, always the breadcrumb', () => {
    expect(types(coursesJsonLd('d', COURSES))).toEqual(['ItemList', 'BreadcrumbList']);
    expect(types(coursesJsonLd('d', COURSES, FAQS))).toEqual(['ItemList', 'BreadcrumbList', 'FAQPage']);
    expect(types(coursesJsonLd('d', []))).toEqual(['BreadcrumbList']);
  });
});

describe('coursesBotHtml', () => {
  it('has the hero, every course with its link and path step, steps and comparison', () => {
    const html = coursesBotHtml(COURSES, FAQS);
    expect(html).toContain('<h1>Course QA Engineer yang lulusannya bawa portfolio</h1>');
    expect(html).toContain('href="https://www.mentorqa.com/courses/junior-qa-ready"');
    expect(html).toContain('Langkah 2 dari 3, setelah Junior QA Ready');
    for (const s of COURSE_STEPS) expect(html).toContain(s.body);
    for (const r of COURSE_COMPARE) expect(html).toContain(r.ours);
    expect(html).toContain('<h3>Apakah gratis?</h3><p>Ya, gratis.</p>');
  });

  it('escapes course text and leaves out empty parts', () => {
    expect(coursesBotHtml(COURSES)).toContain('Fintech &lt;QA&gt;');
    const html = coursesBotHtml([]);
    expect(html).not.toContain('id="course"');
    expect(html).not.toContain('id="faq"');
  });
});
