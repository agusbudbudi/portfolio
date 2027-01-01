import { describe, expect, it } from 'vitest';
import { biggestDrop, buildAdminStats, median, percentDelta, statsWindow, wibDateId, type AdminStatsInput } from './adminStats';
import type { SimulatorProject } from '../types/qaSimulator';

// 2027-01-10 10:00 WIB
const NOW = Date.parse('2027-01-10T03:00:00.000Z');
const daysAgo = (n: number, hours = 0) => new Date(NOW - n * 86_400_000 + hours * 3_600_000).toISOString();

const project = {
  id: 'splitbill',
  product: 'SplitBill',
  phases: [
    { id: 'p1', title: 'Requirement', assignments: [{ id: 'a1' }] },
    { id: 'p2', title: 'Test Design', assignments: [{ id: 'a2' }] },
  ],
} as unknown as SimulatorProject;

const submitted = (id: string) => ({ [id]: { status: 'submitted', content: {}, checkedRubric: [], updatedAt: daysAgo(1) } });

const order = (o: Partial<AdminStatsInput['orders'][number]>): AdminStatsInput['orders'][number] => ({
  userId: 'u1', productId: 'interview-kit', productName: 'Interview Kit', offer: 'kit',
  amount: 79_000, status: 'paid', createdAt: daysAgo(2), paidAt: daysAgo(1), ...o,
});

function input(overrides: Partial<AdminStatsInput> = {}): AdminStatsInput {
  return {
    users: [
      { id: 'u1', roles: ['mentee'], createdAt: daysAgo(2) },
      { id: 'u2', roles: ['mentee'], createdAt: daysAgo(3) },
      { id: 'u3', roles: ['mentee'], createdAt: daysAgo(10) },
      { id: 'adm', roles: ['admin'], createdAt: daysAgo(1) },
    ],
    courseProgress: [
      { userId: 'u1', courseId: 'c1', articleId: 'art1', completedAt: daysAgo(1) },
      { userId: 'u1', courseId: 'c1', articleId: 'art2', completedAt: daysAgo(1) },
      { userId: 'u2', courseId: 'c1', articleId: 'art1', completedAt: daysAgo(2) },
      { userId: 'adm', courseId: 'c1', articleId: 'art1', completedAt: daysAgo(1) },
    ],
    simulatorProgress: [
      { userId: 'u1', projectId: 'splitbill', data: { assignments: { ...submitted('a1'), ...submitted('a2') } } as never, updatedAt: daysAgo(1), shareId: 'abc' },
      { userId: 'u3', projectId: 'splitbill', data: { assignments: submitted('a1') } as never, updatedAt: daysAgo(9), shareId: null },
    ],
    certificates: [
      { userId: 'u1', kind: 'simulator', programId: 'splitbill', issuedAt: daysAgo(1), revokedAt: null },
      { userId: 'u2', kind: 'course', programId: 'c1', issuedAt: daysAgo(1), revokedAt: daysAgo(0) },
    ],
    portfolios: [
      { ownerId: 'u1', status: 'published', createdAt: daysAgo(1) },
      { ownerId: 'u3', status: 'draft', createdAt: daysAgo(20) },
    ],
    orders: [
      order({}),
      order({ userId: 'u3', productId: 'portfolio-review', productName: 'Portfolio Review', offer: 'portfolio_review', amount: 99_000, createdAt: daysAgo(12), paidAt: daysAgo(11) }),
      order({ userId: 'u2', status: 'payment_submitted', paidAt: null }),
      order({ userId: 'u2', status: 'refunded', amount: 79_000, createdAt: daysAgo(4), paidAt: daysAgo(4) }),
      order({ userId: 'u3', status: 'expired', paidAt: null, createdAt: daysAgo(20) }),
    ],
    products: [
      { id: 'interview-kit', name: 'Interview Kit', offer: 'kit', status: 'active', preorderUntil: '2027-01-31', deliveryDate: '2027-02-01' },
      { id: 'old-kit', name: 'Old Kit', offer: 'kit', status: 'archived', preorderUntil: null, deliveryDate: null },
      { id: 'portfolio-review', name: 'Portfolio Review', offer: 'portfolio_review', status: 'active', preorderUntil: null, deliveryDate: null },
    ],
    confirmations: [
      { submittedAt: daysAgo(2), confirmedAt: daysAgo(2, 3) },
      { submittedAt: daysAgo(3), confirmedAt: daysAgo(3, 5) },
      { submittedAt: daysAgo(40), confirmedAt: daysAgo(40, 48) },
    ],
    reviews: [
      { status: 'payment_submitted', submittedAt: null, reviewedAt: null, closedAt: null, rating: null },
      { status: 'in_review', submittedAt: daysAgo(1), reviewedAt: null, closedAt: null, rating: null },
      { status: 'closed', submittedAt: daysAgo(6), reviewedAt: daysAgo(6, 30), closedAt: daysAgo(2), rating: 5 },
      { status: 'revision_submitted', submittedAt: daysAgo(5), reviewedAt: daysAgo(5, 10), closedAt: null, rating: null },
    ],
    feedback: [
      { contextType: 'course', contextId: 'c1', status: 'submitted', rating: 5 },
      { contextType: 'course', contextId: 'c1', status: 'submitted', rating: 4 },
      { contextType: 'course', contextId: 'c1', status: 'skipped', rating: null },
      { contextType: 'simulator', contextId: 'splitbill', status: 'submitted', rating: 1 },
    ],
    courses: [
      {
        id: 'c1', slug: 'junior', title: 'Junior QA Ready', status: 'published',
        modules: [{
          id: 'mod1', title: 'M1',
          items: [
            { kind: 'article', articleId: 'art1' },
            { kind: 'feedback', flowId: 'f1' },
            { kind: 'article', articleId: 'art2' },
            { kind: 'mission', projectId: 'splitbill', phaseId: 'p2' },
          ],
        }] as never,
      },
      { id: 'c2', slug: 'draft', title: 'Draft', status: 'draft', modules: [] },
    ],
    articleTitles: { art1: 'Apa itu QA', art2: 'Test case' },
    projects: { splitbill: project },
    ...overrides,
  };
}

describe('helpers', () => {
  it('wibDateId uses WIB', () => {
    expect(wibDateId('2027-01-09T17:30:00.000Z')).toBe('2027-01-10');
    expect(wibDateId('2027-01-09T16:59:00.000Z')).toBe('2027-01-09');
  });

  it('statsWindow ends today (WIB) and spans `range` days', () => {
    const w = statsWindow(7, NOW);
    expect(w.days).toHaveLength(7);
    expect(w.days[6]).toBe('2027-01-10');
    expect(w.days[0]).toBe('2027-01-04');
  });

  it('percentDelta hides a percent on a small or empty base', () => {
    expect(percentDelta(12, 10)).toBe(20);
    expect(percentDelta(3, 0)).toBeNull();
    expect(percentDelta(4, 2)).toBeNull();
    expect(percentDelta(4, 2, 1)).toBe(100);
  });

  it('median handles even and odd lists', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 4])).toBe(2.5);
  });

  it('biggestDrop ranks by users lost, not percent', () => {
    const drop = biggestDrop([
      { step: 'signup', count: 40 }, { step: 'started', count: 15 }, { step: 'graduated', count: 1 }, { step: 'ordered', count: 0 },
    ]);
    expect(drop).toMatchObject({ from: 'signup', to: 'started', lost: 25 });
  });
});

describe('buildAdminStats', () => {
  const stats = buildAdminStats(input(), 7, NOW);

  it('counts learners only, in the right period', () => {
    expect(stats.kpis.newUsers).toEqual({ current: 2, previous: 1 });
    expect(stats.kpis.activeLearners).toEqual({ current: 2, previous: 1 });
  });

  it('leaves revoked certificates out', () => {
    expect(stats.kpis.graduates).toEqual({ current: 1, previous: 0, course: 0, simulator: 1 });
  });

  it('counts revenue from paid orders by paid date, refunds left out', () => {
    expect(stats.kpis.revenue).toEqual({ current: 79_000, previous: 99_000 });
    expect(stats.kpis.paidOrders).toEqual({ current: 1, previous: 1 });
  });

  it('groups sales per product with proofs waiting', () => {
    expect(stats.sales.created).toBe(3);
    expect(stats.sales.createdPaid).toBe(1);
    expect(stats.sales.byProduct).toEqual([
      { productId: 'interview-kit', name: 'Interview Kit', offer: 'kit', paid: 1, revenue: 79_000, waiting: 1 },
    ]);
    expect(stats.sales.medianHoursToConfirm).toBe(4);
  });

  it('tracks kit pre-orders, active kits only', () => {
    expect(stats.kits).toEqual([{
      productId: 'interview-kit', name: 'Interview Kit', deliveryDate: '2027-02-01', preorderUntil: '2027-01-31',
      paid: 1, revenue: 79_000, waiting: 1, unpaid: 0, lost: 1,
    }]);
  });

  it('counts warm leads: certificate, never ordered', () => {
    // u1 has a certificate but ordered; u2's certificate is revoked.
    expect(stats.leads.graduatedNoOrder).toBe(0);
    const withLead = buildAdminStats(input({ orders: [] }), 7, NOW);
    expect(withLead.leads.graduatedNoOrder).toBe(1);
  });

  it('summarises Portfolio Review', () => {
    expect(stats.reviews.open).toEqual({ waitingPayment: 1, inReview: 1, revision: 1 });
    expect(stats.reviews.sent).toBe(2);
    expect(stats.reviews.medianHoursToReview).toBe(20);
    expect(stats.reviews.rating).toBe(5);
  });

  it('builds the money funnel for the signup cohort', () => {
    expect(stats.funnel).toEqual([
      { step: 'signup', count: 2 },
      { step: 'started', count: 2 },
      { step: 'graduated', count: 1 },
      { step: 'ordered', count: 2 },
      { step: 'paid', count: 2 },
    ]);
  });

  it('fills every day of the period', () => {
    expect(stats.daily).toHaveLength(7);
    expect(stats.daily.reduce((s, d) => s + d.signups, 0)).toBe(2);
  });

  it('computes course learners, rating and drop-off', () => {
    expect(stats.courses).toEqual([
      {
        id: 'c1', slug: 'junior', title: 'Junior QA Ready', learners: 3, graduates: 0, rating: 4.5,
        dropOff: { position: 2, title: 'Test case', lost: 2 },
      },
    ]);
  });

  it('computes simulator progress per project', () => {
    expect(stats.simulator).toEqual([{ id: 'splitbill', name: 'SplitBill', started: 2, submitted: 2, finished: 1, public: 1 }]);
  });

  it('works on an empty database', () => {
    const empty = buildAdminStats(input({
      users: [], courseProgress: [], simulatorProgress: [], certificates: [], portfolios: [], orders: [], confirmations: [],
      reviews: [], feedback: [], courses: [], products: [],
    }), 30, NOW);
    expect(empty.kpis.revenue).toEqual({ current: 0, previous: 0 });
    expect(empty.sales.medianHoursToConfirm).toBeNull();
    expect(empty.reviews.rating).toBeNull();
    expect(empty.funnel.every((r) => r.count === 0)).toBe(true);
  });
});
