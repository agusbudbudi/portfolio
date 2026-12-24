import { track } from '../../../../lib/analytics';
import type { QaCourseLevel } from '../../../../types/qaCourse';

// PostHog events of the /courses landing, one helper per event so the names
// and props stay in one place (see "Product Analytics" in CLAUDE.md). The FAQ
// accordion already sends `faq_opened` (source landing_courses).

export type CourseLandingPlacement = 'hero' | 'learner_card' | 'proof' | 'faq' | 'final';
export type CourseLandingTarget =
  | 'first_course' | 'continue_learning' | 'graduation' | 'next_course' | 'all_courses' | 'qa_simulator' | 'verify_certificate' | 'whatsapp';

/** A landing CTA that is not a course card. */
export function trackCourseLandingCta(placement: CourseLandingPlacement, target: CourseLandingTarget): void {
  track('course_landing_cta_clicked', { placement, target });
}

/** A course card picked in the "Pilih course" list (`step` = place on the learning path). */
export function trackCourseCardClicked(props: { course: string; level: QaCourseLevel; step: number }): void {
  track('course_card_clicked', props);
}
