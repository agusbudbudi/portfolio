import { describe, expect, it } from 'vitest';
import { buildFeedbackSummary, isPublicQuestion, roundPercents, type SummaryResponse } from './feedbackSummary';
import type { FeedbackQuestion } from '../types/feedback';

const base = { isSystem: false, createdAt: '2026-01-01', updatedAt: '2026-01-01', status: 'active' as const };

const confidence: FeedbackQuestion = {
  ...base,
  id: 'q-conf',
  type: 'scale',
  prompt: 'Seberapa yakin kamu?',
  publicLabel: 'Keyakinan menerapkan materi',
  config: { options: [
    { id: 'belum', label: 'Belum yakin' },
    { id: 'mulai', label: 'Mulai paham' },
    { id: 'cukup', label: 'Cukup yakin' },
    { id: 'yakin', label: 'Yakin' },
  ] },
};
const rating: FeedbackQuestion = { ...base, id: 'q-rate', type: 'rating', prompt: 'Rating?', publicLabel: 'Rating keseluruhan course', config: {} };
const improve: FeedbackQuestion = { ...base, id: 'q-text', type: 'text', prompt: 'Apa yang kurang?', publicLabel: 'x', config: {} };
const hidden: FeedbackQuestion = { ...confidence, id: 'q-hidden', publicLabel: undefined };

const resp = (userId: string, updatedAt: string, answers: SummaryResponse['answers']): SummaryResponse => ({ userId, updatedAt, answers });

/** n learners answering `value` for `qid`, user ids prefixed so groups never collide. */
const many = (prefix: string, n: number, qid: string, value: string | number) =>
  Array.from({ length: n }, (_, i) => resp(`${prefix}${i}`, '2026-02-01', { [qid]: value }));

describe('roundPercents', () => {
  it('adds up to 100', () => {
    expect(roundPercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(roundPercents([7, 25, 16]).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it('is all zero without counts', () => {
    expect(roundPercents([0, 0])).toEqual([0, 0]);
  });
});

describe('isPublicQuestion', () => {
  it('needs a statement, an active status and a summarisable type', () => {
    expect(isPublicQuestion(confidence)).toBe(true);
    expect(isPublicQuestion(hidden)).toBe(false);
    expect(isPublicQuestion(improve)).toBe(false);
    expect(isPublicQuestion({ ...confidence, status: 'archived' })).toBe(false);
    expect(isPublicQuestion({ ...confidence, publicLabel: '   ' })).toBe(false);
  });
});

describe('buildFeedbackSummary', () => {
  it('drops options nobody picked and marks the top one', () => {
    const rows = [...many('a', 3, 'q-conf', 'mulai'), ...many('b', 5, 'q-conf', 'cukup'), ...many('c', 2, 'q-conf', 'yakin')];
    const { items, respondents } = buildFeedbackSummary(rows, [confidence]);
    expect(respondents).toBe(10);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ statement: 'Keyakinan menerapkan materi', total: 10 });
    expect(items[0].options).toEqual([
      { label: 'Mulai paham', count: 3, percent: 30, top: false },
      { label: 'Cukup yakin', count: 5, percent: 50, top: true },
      { label: 'Yakin', count: 2, percent: 20, top: false },
    ]);
  });

  it('counts a learner once, with their latest answer', () => {
    const rows = [
      ...many('a', 4, 'q-conf', 'yakin'),
      resp('x', '2026-01-01', { 'q-conf': 'belum' }),
      resp('x', '2026-03-01', { 'q-conf': 'yakin' }),
    ];
    const [item] = buildFeedbackSummary(rows, [confidence]).items;
    expect(item.total).toBe(5);
    expect(item.options).toEqual([{ label: 'Yakin', count: 5, percent: 100, top: true }]);
  });

  it('hides a question under the answer threshold and questions without a statement or of text type', () => {
    const rows = [...many('a', 4, 'q-conf', 'yakin'), ...many('b', 9, 'q-hidden', 'yakin'), ...many('c', 9, 'q-text', 'bagus')];
    expect(buildFeedbackSummary(rows, [confidence, hidden, improve], [], 5).items).toEqual([]);
    expect(buildFeedbackSummary(rows, [confidence], [], 4).items).toHaveLength(1);
    // default threshold (FEEDBACK_LIMITS.publicMinAnswers) is 1 for now
    expect(buildFeedbackSummary(rows.slice(0, 1), [confidence]).items).toHaveLength(1);
  });

  it('summarises ratings from 5 down with an average, first in the list', () => {
    const rows = [
      ...many('a', 6, 'q-conf', 'cukup'),
      ...many('r5', 3, 'q-rate', 5),
      ...many('r4', 1, 'q-rate', 4),
      ...many('r3', 1, 'q-rate', 3),
    ];
    const { items, respondents } = buildFeedbackSummary(rows, [confidence, rating], ['q-conf', 'q-rate']);
    expect(items.map((i) => i.questionId)).toEqual(['q-rate', 'q-conf']);
    expect(items[0].average).toBe(4.4);
    expect(items[0].options.map((o) => o.label)).toEqual(['5 bintang', '4 bintang', '3 bintang']);
    expect(respondents).toBe(11);
  });

  it('follows the course flow order after ratings', () => {
    const other: FeedbackQuestion = { ...confidence, id: 'q-other', publicLabel: 'Lainnya' };
    const rows = [...many('a', 5, 'q-conf', 'yakin'), ...many('b', 5, 'q-other', 'yakin')];
    const ids = buildFeedbackSummary(rows, [confidence, other], ['q-other', 'q-conf']).items.map((i) => i.questionId);
    expect(ids).toEqual(['q-other', 'q-conf']);
  });

  it('ignores answers that match no option', () => {
    const rows = [...many('a', 5, 'q-conf', 'yakin'), resp('z', '2026-02-02', { 'q-conf': 'gone' })];
    const { items, respondents } = buildFeedbackSummary(rows, [confidence]);
    expect(items[0].total).toBe(5);
    expect(respondents).toBe(5);
  });
});
