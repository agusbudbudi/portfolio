import { describe, expect, it } from 'vitest';
import {
  addWorkingDaysWib, buildReviewSnapshot, canRequestReview, canTransition, formatRupiah, isPaymentExpired,
  isReviewSource, mentorHasCapacity, newReviewId, REVIEW_ID_PATTERN, reviewsOpen, lowestReviewPrice, validateMenteeNote,
  validatePaymentSender, validateRejectReason, validateReviewSettings, DEFAULT_REVIEW_SETTINGS, normalizeReviewSettings,
  assignmentScores, emptyMentorReview, snapshotChanges, phaseScores, rubricUnderrated, selfCalibration, sortLearnerReviews, isEndedReview, newItemId, overallScores, reviewReadiness, rubricGaps, validateMentorReview,
  canRequestRevision, revisionDeadline, validateRating, validateRevisionResult, mentorFeeRecap,
  nextReviewTask, reviewChecklist, reviewStage,
} from './portfolioReview';
import type { MentorReview, ReviewSnapshot } from '../types/portfolioReview';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator';

const project = {
  id: 'ewallet',
  title: 'DompetKu: Top Up & Transfer Saldo',
  product: 'DompetKu',
  phases: [
    {
      id: 'p1',
      title: 'Analisa PRD',
      assignments: [
        { id: 'a1', title: 'Pertanyaan ke PM', input: { type: 'textarea' }, rubric: [{ id: 'r1', label: 'Tajam', weight: 2 }] },
      ],
    },
    {
      id: 'p2',
      title: 'Test case',
      assignments: [
        {
          id: 'a2',
          title: 'Test case transfer',
          input: { type: 'list', itemLabel: 'Test case', fields: [{ id: 'title', label: 'Judul', type: 'text' }, { id: 'expected', label: 'Expected', type: 'textarea' }] },
          rubric: [{ id: 'r2', label: 'Boundary', weight: 1 }, { id: 'r3', label: 'Prioritas', weight: 1 }],
        },
      ],
    },
  ],
} as unknown as SimulatorProject;

function progress(done: string[]): ProjectProgress {
  const assignments: ProjectProgress['assignments'] = {};
  if (done.includes('a1')) assignments.a1 = { content: { text: 'Berapa batas transfer?' }, status: 'submitted', checkedRubric: ['r1'], updatedAt: '' };
  if (done.includes('a2')) {
    assignments.a2 = {
      content: { items: [{ title: 'Saldo cukup', expected: 'Saldo berkurang' }, { title: 'Rp0', expected: 'Tombol nonaktif' }] },
      status: 'submitted',
      checkedRubric: ['r2'],
      updatedAt: '',
    };
  }
  return { assignments, updatedAt: '' };
}

describe('status transitions', () => {
  it('follows the payment then review path', () => {
    expect(canTransition('awaiting_payment', 'payment_submitted')).toBe(true);
    expect(canTransition('payment_submitted', 'submitted')).toBe(true);
    expect(canTransition('payment_submitted', 'payment_rejected')).toBe(true);
    expect(canTransition('payment_rejected', 'payment_submitted')).toBe(true);
    expect(canTransition('submitted', 'in_review')).toBe(true);
    expect(canTransition('in_review', 'reviewed')).toBe(true);
    expect(canTransition('reviewed', 'revision_submitted')).toBe(true);
    expect(canTransition('revision_submitted', 'closed')).toBe(true);
  });

  it('lets an admin hand an overdue review back to the queue', () => {
    expect(canTransition('in_review', 'submitted')).toBe(true);
    expect(canTransition('submitted', 'submitted')).toBe(true);
  });

  it('goes straight to the mentor queue when paid online (no proof to check)', () => {
    expect(canTransition('awaiting_payment', 'submitted')).toBe(true);
    expect(canTransition('payment_rejected', 'submitted')).toBe(true);
  });

  it('refuses skipping payment or leaving a final status', () => {
    expect(canTransition('awaiting_payment', 'in_review')).toBe(false);
    expect(canTransition('awaiting_payment', 'reviewed')).toBe(false);
    expect(canTransition('payment_submitted', 'in_review')).toBe(false);
    expect(canTransition('reviewed', 'cancelled')).toBe(false);
    expect(canTransition('closed', 'in_review')).toBe(false);
    expect(canTransition('cancelled', 'awaiting_payment')).toBe(false);
  });
});

describe('working days (WIB)', () => {
  it('skips the weekend', () => {
    // Thu 18 Dec 2026, 10:00 WIB + 3 working days = Tue 23 Dec, 10:00 WIB.
    expect(addWorkingDaysWib('2026-12-18T03:00:00.000Z', 3)).toBe('2026-12-23T03:00:00.000Z');
  });

  it('uses the WIB date, not UTC, near midnight', () => {
    // Fri 18 Dec 2026 23:30 UTC = Sat 19 Dec 06:30 WIB → Mon, Tue, Wed.
    expect(addWorkingDaysWib('2026-12-18T23:30:00.000Z', 3)).toBe('2026-12-22T23:30:00.000Z');
  });

  it('counts a weekday start from the next day', () => {
    // Mon 21 Dec 2026 09:00 WIB + 2 = Wed 23 Dec 09:00 WIB.
    expect(addWorkingDaysWib('2026-12-21T02:00:00.000Z', 2)).toBe('2026-12-23T02:00:00.000Z');
  });
});

describe('payment window', () => {
  it('expires an unpaid request after 48 hours', () => {
    expect(isPaymentExpired('awaiting_payment', '2026-12-18T00:00:00.000Z', '2026-12-19T23:59:00.000Z')).toBe(false);
    expect(isPaymentExpired('awaiting_payment', '2026-12-18T00:00:00.000Z', '2026-12-20T00:01:00.000Z')).toBe(true);
    expect(isPaymentExpired('payment_rejected', '2026-12-18T00:00:00.000Z', '2026-12-21T00:00:00.000Z')).toBe(true);
  });

  it('never expires a proof waiting for the admin', () => {
    expect(isPaymentExpired('payment_submitted', '2026-12-01T00:00:00.000Z', '2026-12-30T00:00:00.000Z')).toBe(false);
  });
});

describe('snapshot', () => {
  it('needs a finished project', () => {
    expect(canRequestReview(project, progress(['a1']))).toBe(false);
    expect(canRequestReview(project, null)).toBe(false);
    expect(canRequestReview(project, progress(['a1', 'a2']))).toBe(true);
  });

  it('freezes content, list fields, rubric and self-assessment', () => {
    const p = progress(['a1', 'a2']);
    const snap = buildReviewSnapshot(project, p, '2026-12-19T00:00:00.000Z');
    expect(snap).toMatchObject({ projectId: 'ewallet', product: 'DompetKu', takenAt: '2026-12-19T00:00:00.000Z' });
    expect(snap.phases.map((ph) => ph.id)).toEqual(['p1', 'p2']);
    const a2 = snap.phases[1].assignments[0];
    expect(a2.fields).toEqual([{ id: 'title', label: 'Judul' }, { id: 'expected', label: 'Expected' }]);
    expect(a2.content.items?.[1]).toEqual({ title: 'Rp0', expected: 'Tombol nonaktif' });
    expect(a2.selfRubric).toEqual(['r2']);
    expect(snap.phases[0].assignments[0].fields).toBeUndefined();

    // Later edits to the progress don't reach the snapshot.
    p.assignments.a2.content.items![1].title = 'diubah';
    p.assignments.a2.checkedRubric.push('r3');
    expect(a2.content.items?.[1].title).toBe('Rp0');
    expect(a2.selfRubric).toEqual(['r2']);
  });
});

describe('input checks', () => {
  it('trims and caps the note', () => {
    expect(validateMenteeNote(undefined)).toEqual({ ok: true, value: '' });
    expect(validateMenteeNote('  fokus bug report ')).toEqual({ ok: true, value: 'fokus bug report' });
    expect(validateMenteeNote('x'.repeat(501)).ok).toBe(false);
    expect(validateMenteeNote(12).ok).toBe(false);
  });

  it('needs a sender name and a reject reason', () => {
    expect(validatePaymentSender('  Rani   Putri ')).toEqual({ ok: true, value: 'Rani Putri' });
    expect(validatePaymentSender('R').ok).toBe(false);
    expect(validateRejectReason('ok').ok).toBe(false);
    expect(validateRejectReason('Nominal kurang').ok).toBe(true);
  });

  it('accepts simulator and course sources only', () => {
    expect(isReviewSource('simulator')).toBe(true);
    expect(isReviewSource('course:fintech-qa-ready')).toBe(true);
    expect(isReviewSource('course:')).toBe(false);
    expect(isReviewSource('email')).toBe(false);
  });

  it('mints review ids', () => {
    for (let i = 0; i < 50; i++) expect(newReviewId()).toMatch(REVIEW_ID_PATTERN);
  });
});

describe('settings', () => {
  const bca = { id: 'bank00001', kind: 'bank', name: ' BCA ', accountNumber: '123 456', accountName: 'Agus' };
  const gopay = { id: 'gopay0001', kind: 'ewallet', name: 'GoPay', accountNumber: '+62 812-3456', accountName: 'Agus' };
  const qris = { id: 'qris00001', kind: 'qris', name: 'QRIS Mentor.QA', imageUrl: 'https://x.public.blob.vercel-storage.com/q.png' };

  it('accepts bank, e-wallet and QRIS methods', () => {
    const result = validateReviewSettings({
      prices: { ewallet: 79000 },
      paymentMethods: [bca, gopay, qris],
      mentors: [{ mentorId: 'agus', quota: 3 }, { mentorId: 'rina' }],
    });
    expect(result).toEqual({
      ok: true,
      settings: {
        prices: { ewallet: 79000 },
        paymentMethods: [
          { id: 'bank00001', kind: 'bank', name: 'BCA', accountNumber: '123 456', accountName: 'Agus' },
          { id: 'gopay0001', kind: 'ewallet', name: 'GoPay', accountNumber: '+62 812-3456', accountName: 'Agus' },
          { id: 'qris00001', kind: 'qris', name: 'QRIS Mentor.QA', imageUrl: 'https://x.public.blob.vercel-storage.com/q.png' },
        ],
        mentors: [{ mentorId: 'agus', quota: 3 }, { mentorId: 'rina', quota: 5 }],
        onlinePayment: false,
      },
    });
    const online = validateReviewSettings({ prices: {}, paymentMethods: [], mentors: [], onlinePayment: true });
    expect(online.ok && online.settings.onlinePayment).toBe(true);
    // Anything but a real true stays off.
    const truthy = validateReviewSettings({ onlinePayment: 'yes' });
    expect(truthy.ok && truthy.settings.onlinePayment).toBe(false);
  });

  it('lowest public price: cheapest project, only while requests are open', () => {
    const open = { prices: { splitbill: 149000, ewallet: 99000, kosong: 0 }, paymentMethods: [qris], mentors: [{ mentorId: 'agus', quota: 3 }] } as never;
    expect(lowestReviewPrice(open)).toBe(99000);
    expect(lowestReviewPrice({ ...(open as object), mentors: [] } as never)).toBeNull();
    expect(lowestReviewPrice({ ...(open as object), prices: {} } as never)).toBeNull();
  });

  it('reports bad prices, methods, quotas and duplicates', () => {
    const result = validateReviewSettings({
      prices: { ewallet: 500, 'Bad Id': 79000 },
      paymentMethods: [
        { ...bca, accountNumber: 'abc' },
        { ...qris, imageUrl: '' },
        { ...gopay, kind: 'cash' },
        { ...gopay, id: 'bank00001' },
      ],
      mentors: [{ mentorId: 'agus', quota: 0 }, { mentorId: 'rina' }, { mentorId: 'rina' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(7);
  });

  it('turns a legacy single bank account into one bank method', () => {
    expect(normalizeReviewSettings({ prices: { splitbill: 49000 }, bank: { bankName: 'BCA', accountNumber: '1', accountName: 'A' }, mentors: [] }))
      .toEqual({ prices: { splitbill: 49000 }, paymentMethods: [{ id: 'legacybank', kind: 'bank', name: 'BCA', accountNumber: '1', accountName: 'A' }], mentors: [], onlinePayment: false });
    expect(normalizeReviewSettings({ bank: { bankName: '', accountNumber: '', accountName: '' } }).paymentMethods).toEqual([]);
    expect(normalizeReviewSettings(null)).toEqual({ prices: {}, paymentMethods: [], mentors: [], onlinePayment: false });
    expect(normalizeReviewSettings({ onlinePayment: true }).onlinePayment).toBe(true);
  });

  it('opens only with a payment method and a mentor', () => {
    expect(reviewsOpen(DEFAULT_REVIEW_SETTINGS)).toBe(false);
    const paymentMethods = [{ id: 'bank00001', kind: 'bank' as const, name: 'BCA', accountNumber: '1', accountName: 'A' }];
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, paymentMethods })).toBe(false);
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, paymentMethods, mentors: [{ mentorId: 'agus', quota: 1 }] })).toBe(true);
    // Online payment alone is a way to pay.
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, onlinePayment: true, mentors: [{ mentorId: 'agus', quota: 1 }] })).toBe(true);
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, onlinePayment: true })).toBe(false);
  });

  it('checks mentor capacity and formats rupiah', () => {
    expect(mentorHasCapacity(4, 5)).toBe(true);
    expect(mentorHasCapacity(5, 5)).toBe(false);
    expect(formatRupiah(79000)).toBe('Rp79.000');
  });
});

describe('mentor review', () => {
  const snap = buildReviewSnapshot(project, progress(['a1', 'a2']), '2026-12-19T00:00:00.000Z');
  const full = (): MentorReview => ({
    annotations: [
      { id: 'ann000001', assignmentId: 'a1', itemIndex: null, kind: 'praise', body: 'Pertanyaan tajam.' },
      { id: 'ann000002', assignmentId: 'a2', itemIndex: 1, kind: 'issue', body: 'Tambah boundary.' },
      { id: 'ann000003', assignmentId: 'a2', itemIndex: null, kind: 'suggestion', body: 'Urutkan per risiko.' },
    ],
    rubric: { a1: ['r1'], a2: [] },
    verdicts: { p1: 'ready', p2: 'almost' },
    summary: 'x'.repeat(200),
    actions: [
      { id: 'act000001', text: 'Tulis 3 test case boundary', priority: 'high', link: '/qa-library/boundary' },
      { id: 'act000002', text: 'Tambah prioritas', priority: 'low' },
    ],
  });

  it('mints item ids the validator accepts', () => {
    const id = newItemId();
    const r = validateMentorReview({ ...emptyMentorReview(), actions: [{ id, text: 'a', priority: 'low' }] }, snap);
    expect(r.ok).toBe(true);
  });

  it('accepts a complete review and trims text', () => {
    const input = full();
    input.annotations[0].body = '  Pertanyaan tajam.  ';
    const r = validateMentorReview(input, snap);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.review.annotations[0].body).toBe('Pertanyaan tajam.');
  });

  it('refuses anything that does not exist in the snapshot', () => {
    const r = validateMentorReview({
      annotations: [
        { id: 'ann000009', assignmentId: 'nope', itemIndex: null, kind: 'praise', body: 'x' },
        { id: 'ann000010', assignmentId: 'a2', itemIndex: 5, kind: 'issue', body: 'x' },
        { id: 'ann000011', assignmentId: 'a1', itemIndex: null, kind: 'shout', body: 'x' },
      ],
      rubric: { a1: ['r9'], ghost: [] },
      verdicts: { p9: 'ready', p1: 'great' },
      summary: '',
      actions: [{ id: 'act000009', text: 'x', priority: 'low', link: 'javascript:alert(1)' }],
    }, snap);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(7);
  });

  it('drops unsafe links instead of storing them', () => {
    const r = validateMentorReview({ ...emptyMentorReview(), actions: [{ id: 'act000009', text: 'x', priority: 'low', link: 'javascript:alert(1)' }] }, snap);
    expect(r.ok && r.review.actions[0]).toEqual({ id: 'act000009', text: 'x', priority: 'low' });
  });

  it('keeps the source note of an action item only while that note exists', () => {
    const input = full();
    const noteId = input.annotations[0].id;
    input.actions = [
      { id: 'act000001', text: 'a', priority: 'high', fromNote: noteId },
      { id: 'act000002', text: 'b', priority: 'low', fromNote: 'ann999999' },
    ];
    const r = validateMentorReview(input, snap);
    expect(r.ok && r.review.actions.map((x) => x.fromNote)).toEqual([noteId, undefined]);
  });

  it('lists what is missing before sending', () => {
    const empty = reviewReadiness(emptyMentorReview(), snap);
    expect(empty.ready).toBe(false);
    expect(empty).toMatchObject({ assessed: 0, totalAssignments: 2 });
    expect(empty.missing).toEqual([
      'rubric 2 assignment', 'verdict 2 fase', 'ringkasan minimal 200 karakter', 'minimal 3 catatan', 'minimal 2 action item',
    ]);
    expect(reviewReadiness(full(), snap)).toMatchObject({ ready: true, assessed: 2, missing: [] });
  });

  it('counts an assessed assignment even with nothing ticked', () => {
    const r = full();
    delete r.rubric.a2;
    expect(reviewReadiness(r, snap).missing).toEqual(['rubric 1 assignment']);
  });

  it('compares self and mentor scores and finds the gaps', () => {
    const r = full();
    const a2 = snap.phases[1].assignments[0];
    expect(assignmentScores(a2, r)).toEqual({ self: 50, mentor: 0 });
    // a1: self 2/2, mentor 2/2; a2: self 1/2, mentor 0/2 → 3/4 vs 2/4.
    expect(overallScores(snap, r)).toEqual({ self: 75, mentor: 50 });
    expect(rubricGaps(snap, r)).toEqual([{ assignmentId: 'a2', label: 'Boundary', weight: 1 }]);
  });
});

describe('revision and rating', () => {
  const review: MentorReview = {
    ...emptyMentorReview(),
    actions: [{ id: 'act000001', text: 'a', priority: 'high' }, { id: 'act000002', text: 'b', priority: 'low' }],
  };

  it('allows the revision round for 14 days after the review', () => {
    const sent = '2026-12-20T03:00:00.000Z';
    expect(canRequestRevision('reviewed', sent, '2027-01-03T03:00:00.000Z')).toBe(true);
    expect(canRequestRevision('reviewed', sent, '2027-01-03T03:00:01.000Z')).toBe(false);
    expect(canRequestRevision('closed', sent, '2026-12-21T00:00:00.000Z')).toBe(false);
    expect(canRequestRevision('reviewed', null, '2026-12-21T00:00:00.000Z')).toBe(false);
    expect(revisionDeadline(sent)).toBe('2027-01-03T03:00:00.000Z');
  });

  it('validates the rating', () => {
    expect(validateRating(5, '  Jelas sekali ')).toEqual({ ok: true, rating: 5, comment: 'Jelas sekali' });
    expect(validateRating(0, '').ok).toBe(false);
    expect(validateRating(4.5, '').ok).toBe(false);
    expect(validateRating(3, 'x'.repeat(501)).ok).toBe(false);
  });

  it('needs a mark on every action item', () => {
    expect(validateRevisionResult({ actions: { act000001: true, act000002: false }, note: ' ok ' }, review))
      .toEqual({ ok: true, result: { actions: { act000001: true, act000002: false }, note: 'ok' } });
    expect(validateRevisionResult({ actions: { act000001: true } }, review).ok).toBe(false);
    expect(validateRevisionResult({ actions: { act000001: true, act000002: true, ghost: true } }, review).ok).toBe(false);
  });
});

describe('mentor fee recap', () => {
  it('groups sent reviews per mentor per WIB month', () => {
    const rows = mentorFeeRecap([
      { mentorId: 'agus', mentorName: 'Agus', status: 'closed', reviewedAt: '2026-11-30T18:00:00.000Z', price: 79000 }, // 1 Dec WIB
      { mentorId: 'agus', mentorName: 'Agus', status: 'reviewed', reviewedAt: '2026-12-10T03:00:00.000Z', price: 49000 },
      { mentorId: 'rina', mentorName: 'Rina', status: 'revision_submitted', reviewedAt: '2026-11-20T03:00:00.000Z', price: 79000 },
      { mentorId: 'agus', mentorName: 'Agus', status: 'cancelled', reviewedAt: null, price: 79000 },
      { mentorId: 'agus', mentorName: 'Agus', status: 'in_review', reviewedAt: null, price: 79000 },
    ]);
    expect(rows).toEqual([
      { month: '2026-12', mentorId: 'agus', mentorName: 'Agus', reviews: 2, gross: 128000 },
      { month: '2026-11', mentorId: 'rina', mentorName: 'Rina', reviews: 1, gross: 79000 },
    ]);
  });
});

describe('mentor workspace guidance', () => {
  const snap = buildReviewSnapshot(project, progress(['a1', 'a2']), '2026-12-19T00:00:00.000Z');

  it('starts at assessing, pointing at the first unassessed assignment', () => {
    const items = reviewChecklist(emptyMentorReview(), snap);
    expect(reviewStage(items)).toBe('assess');
    expect(nextReviewTask(items)).toMatchObject({ key: 'rubric', hint: 'Centang rubric di "Pertanyaan ke PM".', jump: { kind: 'assignment', id: 'a1' } });
    expect(items.map((i) => `${i.label} ${i.current}/${i.target}`)).toEqual(['Rubric 0/2', 'Catatan 0/3', 'Verdict 0/2', 'Ringkasan 0/200', 'Action item 0/2']);
  });

  it('moves to verdicts once assignments are assessed and noted, preferring a phase that is ready', () => {
    const r: MentorReview = {
      ...emptyMentorReview(),
      rubric: { a1: [], a2: [] },
      annotations: [1, 2, 3].map((n) => ({ id: `ann00000${n}`, assignmentId: 'a2', itemIndex: null, kind: 'issue' as const, body: 'x' })),
    };
    const items = reviewChecklist(r, snap);
    expect(reviewStage(items)).toBe('verdict');
    expect(nextReviewTask(items)).toMatchObject({ key: 'verdicts', jump: { kind: 'assignment', id: 'a1' } });
  });

  it('ends at the summary, then ready', () => {
    const r: MentorReview = {
      annotations: [1, 2, 3].map((n) => ({ id: `ann00000${n}`, assignmentId: 'a1', itemIndex: null, kind: 'praise' as const, body: 'x' })),
      rubric: { a1: [], a2: [] },
      verdicts: { p1: 'ready', p2: 'almost' },
      summary: 'x'.repeat(50),
      actions: [{ id: 'act000001', text: 'a', priority: 'high' }],
    };
    expect(reviewStage(reviewChecklist(r, snap))).toBe('summary');
    expect(nextReviewTask(reviewChecklist(r, snap))?.hint).toBe('Tulis ringkasan untuk mentee (50/200 karakter).');
    const done = { ...r, summary: 'x'.repeat(200), actions: [...r.actions, { id: 'act000002', text: 'b', priority: 'low' as const }] };
    expect(reviewStage(reviewChecklist(done, snap))).toBe('ready');
    expect(nextReviewTask(reviewChecklist(done, snap))).toBeNull();
  });
});

describe('snapshotChanges', () => {
  const snap = (items: Record<string, string>[], text = ''): ReviewSnapshot => ({
    projectId: 'p', projectTitle: 'P', product: 'P', takenAt: '2026-12-01T00:00:00.000Z',
    phases: [{ id: 'ph', title: 'Ph', assignments: [{ id: 'a1', title: 'A', content: { items, text }, rubric: [], selfRubric: [] }] }],
  });

  it('flags edited and new rows by position, and removed rows', () => {
    const before = snap([{ t: 'x' }, { t: 'y' }, { t: 'z' }]);
    expect(snapshotChanges(before, snap([{ t: 'x' }, { t: 'Y' }, { t: 'z' }, { t: 'w' }])).a1)
      .toEqual({ changed: true, rows: { 1: 'changed', 3: 'new' }, removedRows: 0, textChanged: false });
    expect(snapshotChanges(before, snap([{ t: 'x' }])).a1).toMatchObject({ changed: true, rows: {}, removedRows: 2 });
  });

  it('says unchanged when nothing moved, ignoring surrounding spaces in text', () => {
    expect(snapshotChanges(snap([{ t: 'x' }], 'abc'), snap([{ t: 'x' }], ' abc ')).a1.changed).toBe(false);
    expect(snapshotChanges(snap([], 'abc'), snap([], 'abd')).a1).toMatchObject({ changed: true, textChanged: true });
  });
});

describe('sortLearnerReviews', () => {
  it('puts what needs the learner first, then results, waiting, done, ended', () => {
    const r = (status: string, updatedAt: string) => ({ status, updatedAt }) as { status: never; updatedAt: string };
    const sorted = sortLearnerReviews([
      r('cancelled', '2026-12-05'), r('closed', '2026-12-04'), r('in_review', '2026-12-03'),
      r('reviewed', '2026-12-02'), r('awaiting_payment', '2026-12-01'), r('submitted', '2026-12-06'),
    ]);
    expect(sorted.map((x) => x.status)).toEqual(['awaiting_payment', 'reviewed', 'submitted', 'in_review', 'closed', 'cancelled']);
    expect(isEndedReview('expired')).toBe(true);
    expect(isEndedReview('closed')).toBe(false);
  });
});

describe('score breakdown', () => {
  const snap: ReviewSnapshot = {
    projectId: 'p', projectTitle: 'P', product: 'P', takenAt: '2026-12-01T00:00:00.000Z',
    phases: [
      { id: 'ph1', title: 'Satu', assignments: [{ id: 'a1', title: 'A', content: {}, rubric: [{ id: 'r1', label: 'R1', weight: 3 }, { id: 'r2', label: 'R2', weight: 1 }], selfRubric: ['r1'] }] },
      { id: 'ph2', title: 'Dua', assignments: [{ id: 'a2', title: 'B', content: {}, rubric: [{ id: 'r3', label: 'R3', weight: 1 }], selfRubric: [] }] },
    ],
  };
  const review = { ...emptyMentorReview(), rubric: { a1: ['r2'], a2: ['r3'] } };

  it('scores each phase by weight', () => {
    expect(phaseScores(snap, review)).toEqual([
      { phaseId: 'ph1', title: 'Satu', self: 75, mentor: 25 },
      { phaseId: 'ph2', title: 'Dua', self: 0, mentor: 100 },
    ]);
  });

  it('lists what the mentor saw that the learner missed', () => {
    expect(rubricUnderrated(snap, review).map((r) => r.label)).toEqual(['R2', 'R3']);
  });

  it('reads the self-assessment within 10 points as accurate', () => {
    expect(selfCalibration({ self: 60, mentor: 65 })).toBe('accurate');
    expect(selfCalibration({ self: 80, mentor: 60 })).toBe('over');
    expect(selfCalibration({ self: 20, mentor: 40 })).toBe('under');
  });
});
