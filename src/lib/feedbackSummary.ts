// Public summary of Feedback Checkpoint answers for the course page ("Kata
// peserta"). Pure: the API feeds it rows + questions, tests feed it fixtures.
// Keep free of browser-only imports (used by /api).
import {
  FEEDBACK_LIMITS,
  PUBLIC_SUMMARY_TYPES,
  type CourseFeedbackSummary,
  type FeedbackAnswers,
  type FeedbackQuestion,
  type FeedbackSummaryItem,
  type FeedbackSummaryOption,
} from '../types/feedback.js';

/** One submitted response; `updatedAt` decides which answer of a learner counts. */
export interface SummaryResponse {
  userId: string;
  updatedAt: string;
  answers: FeedbackAnswers;
}

/** Is this question summarised publicly at all (before the answer threshold)? */
export function isPublicQuestion(q: Pick<FeedbackQuestion, 'type' | 'status' | 'publicLabel'>): boolean {
  return Boolean(q.publicLabel?.trim()) && q.status === 'active' && PUBLIC_SUMMARY_TYPES.includes(q.type);
}

/**
 * Whole percents that add up to 100 (largest remainder), so a card never
 * reads 33% + 33% + 33%.
 */
export function roundPercents(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return counts.map(() => 0);
  const exact = counts.map((c) => (c / total) * 100);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => ({ i, rest: v - floors[i] })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

/** Option rows in display order (scale/choice: as configured; rating: 5 down to 1), counts filled. */
function tally(q: FeedbackQuestion, values: unknown[]): { label: string; count: number }[] {
  if (q.type === 'rating') {
    return [5, 4, 3, 2, 1].map((n) => ({ label: `${n} bintang`, count: values.filter((v) => v === n).length }));
  }
  return (q.config.options ?? []).map((o) => ({ label: o.label, count: values.filter((v) => v === o.id).length }));
}

/**
 * Cards for the course page. Each learner counts once per question (their
 * latest answer across checkpoints). Options nobody picked are dropped, and a
 * question with fewer than `minAnswers` learners is left out. Rating cards come
 * first, then the order of `questionOrder` (the course's flows).
 */
export function buildFeedbackSummary(
  responses: SummaryResponse[],
  questions: FeedbackQuestion[],
  questionOrder: string[] = [],
  minAnswers: number = FEEDBACK_LIMITS.publicMinAnswers,
): CourseFeedbackSummary {
  const newestFirst = [...responses].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
  const rank = (id: string) => {
    const i = questionOrder.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const counted = new Set<string>();
  const items: FeedbackSummaryItem[] = [];

  for (const q of questions.filter(isPublicQuestion)) {
    const latest = new Map<string, unknown>();
    for (const r of newestFirst) {
      if (latest.has(r.userId) || !(q.id in r.answers)) continue;
      latest.set(r.userId, r.answers[q.id]);
    }
    const rows = tally(q, [...latest.values()]);
    const total = rows.reduce((n, r) => n + r.count, 0);
    if (total < minAnswers) continue;

    const kept = rows.filter((r) => r.count > 0);
    const percents = roundPercents(kept.map((r) => r.count));
    const top = Math.max(...kept.map((r) => r.count));
    const options: FeedbackSummaryOption[] = kept.map((r, i) => ({ ...r, percent: percents[i], top: r.count === top }));
    const item: FeedbackSummaryItem = { questionId: q.id, type: q.type, statement: q.publicLabel!.trim(), total, options };
    if (q.type === 'rating') {
      const sum = rows.reduce((n, r, i) => n + r.count * (5 - i), 0);
      item.average = Math.round((sum / total) * 10) / 10;
    }
    items.push(item);
    const valid = q.type === 'rating'
      ? (v: unknown) => typeof v === 'number' && v >= 1 && v <= 5
      : (v: unknown) => (q.config.options ?? []).some((o) => o.id === v);
    for (const [userId, value] of latest) if (valid(value)) counted.add(userId);
  }

  items.sort((a, b) => Number(b.type === 'rating') - Number(a.type === 'rating') || rank(a.questionId) - rank(b.questionId));
  return { respondents: counted.size, items };
}
