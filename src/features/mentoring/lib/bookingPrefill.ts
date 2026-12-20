// Deep links into the booking wizard that pick a topic and start the
// "Jelaskan Materi & Pendekatan Diskusi" text, e.g. from the mentoring promo
// on a results page:
//   /mentoring/booking?topik=review-portfolio&dari=simulator&nama=SplitBill
// `topik` must be a topic in the config (unknown ids are ignored, so a link
// keeps working before the topic exists); `dari` + `nama` say what the
// learner just finished. `mentor` picks a mentor (unknown ids are ignored),
// e.g. the pricing CTA on the landing (/): /mentoring/booking?mentor=<id>.

export const REVIEW_TOPIC_ID = 'review-portfolio';

export type PrefillSource = 'simulator' | 'course';

export interface BookingPrefill {
  topicId: string | null;
  introduction: string | null;
  mentorId: string | null;
}

/** Query keys the wizard consumes (and then drops from the URL). */
export const PREFILL_PARAMS = ['topik', 'dari', 'nama', 'mentor'] as const;

const MAX_NAME_LENGTH = 80;

function cleanName(raw: string | null): string {
  return (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}

export function prefillIntroduction(source: PrefillSource, name: string): string {
  return source === 'simulator'
    ? `Saya baru menyelesaikan QA Simulator ${name}. Saya ingin review test case dan bug report yang saya buat, serta masukan apa yang perlu diperbaiki.`
    : `Saya baru menyelesaikan QA Course ${name}. Saya ingin review hasil belajar dan portfolio saya, serta masukan untuk langkah berikutnya.`;
}

export function readBookingPrefill(
  params: URLSearchParams,
  topicIds: readonly string[],
  mentorIds: readonly string[] = [],
): BookingPrefill {
  const topik = params.get('topik');
  const topicId = topik && topicIds.includes(topik) ? topik : null;
  const dari = params.get('dari');
  const name = cleanName(params.get('nama'));
  const introduction = (dari === 'simulator' || dari === 'course') && name ? prefillIntroduction(dari, name) : null;
  const mentor = params.get('mentor');
  const mentorId = mentor && mentorIds.includes(mentor) ? mentor : null;
  return { topicId, introduction, mentorId };
}

/** Booking wizard with this mentor already selected. */
export function bookingMentorUrl(mentorId: string): string {
  return `/mentoring/booking?${new URLSearchParams({ mentor: mentorId }).toString()}`;
}

/** Topic + description prefill, optionally with a mentor already picked (e.g. the reviewing mentor). */
export function bookingPrefillUrl(source: PrefillSource, name: string, topicId: string = REVIEW_TOPIC_ID, mentorId?: string): string {
  const q = new URLSearchParams({ topik: topicId, dari: source, nama: cleanName(name) });
  if (mentorId) q.set('mentor', mentorId);
  return `/mentoring/booking?${q.toString()}`;
}

/**
 * Topics after a prefill: the linked topic first, then what the draft already
 * had, capped at the config's limit.
 */
export function mergePrefillTopic(current: readonly string[], topicId: string, max: number): string[] {
  if (current.includes(topicId)) return [...current];
  return [topicId, ...current].slice(0, Math.max(1, max));
}
