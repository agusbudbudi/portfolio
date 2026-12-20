// Renders every Portfolio Review service email with sample data, for a visual
// check: `npx tsx scripts/preview-review-emails.ts <out-dir>` writes one HTML
// file per message plus index.html (all of them side by side). No env, no DB,
// nothing is sent. Names and numbers below are made up.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderEmail } from '../api/_lib/email/template.js';
import { reviewEmailMessages, type ReviewEmailData, type ReviewEmailEvent } from '../api/_lib/portfolioReviewEmailContent.js';
import type { ReviewSnapshotAssignment } from '../src/types/portfolioReview.js';

const outDir = process.argv[2];
if (!outDir) {
  console.error('usage: tsx scripts/preview-review-emails.ts <out-dir>');
  process.exit(1);
}

const rubric = [{ id: 'r1', label: 'Lengkap', weight: 2 }, { id: 'r2', label: 'Jelas', weight: 1 }, { id: 'r3', label: 'Terukur', weight: 1 }];
const assignment = (id: string, title: string): ReviewSnapshotAssignment => ({ id, title, content: { text: '…' }, rubric, selfRubric: ['r1', 'r2', 'r3'] });

const data: ReviewEmailData = {
  reviewId: 'rv_sample0001',
  snapshot: {
    projectId: 'splitbill',
    projectTitle: 'Aplikasi patungan tagihan',
    product: 'SplitBill',
    takenAt: '2026-12-14T03:00:00.000Z',
    phases: [
      { id: 'p1', title: 'Test planning', assignments: [assignment('a1', 'Test plan'), assignment('a2', 'Risiko')] },
      { id: 'p2', title: 'Test case', assignments: [assignment('a3', 'Test case checkout'), assignment('a4', 'Edge case')] },
      { id: 'p3', title: 'Bug report', assignments: [assignment('a5', 'Bug report')] },
    ],
  },
  menteeName: 'Rani Pratiwi',
  mentorName: 'Dimas Saputra',
  price: 49000,
  paymentMethodName: 'BCA',
  paymentRejectReason: 'Nominal di bukti Rp40.000, kurang Rp9.000 dari harga review.',
  paymentReviewedAt: '2026-12-15T02:30:00.000Z',
  slaDueAt: '2026-12-18T02:30:00.000Z',
  reviewedAt: '2026-12-17T09:00:00.000Z',
  menteeNote: 'Tolong fokus ke test case checkout, aku belum yakin edge case pembagian tagihannya sudah cukup.',
  review: {
    annotations: Array.from({ length: 7 }, (_, i) => ({ id: `n${i}`, assignmentId: 'a3', itemIndex: null, kind: 'note', text: '…' })) as never,
    rubric: { a1: ['r1', 'r2', 'r3'], a2: ['r1', 'r2'], a3: ['r1'], a4: ['r2'], a5: ['r2'] },
    verdicts: { p1: 'ready', p2: 'almost', p3: 'redo' },
    summary: '…',
    actions: [
      { id: 'x1', text: 'Tambahkan expected result yang terukur di test case checkout', priority: 'high' },
      { id: 'x2', text: 'Pisahkan bug pembulatan ke laporan sendiri dengan langkah reproduksi', priority: 'high' },
      { id: 'x3', text: 'Tulis edge case untuk pembagian tagihan dengan 1 peserta', priority: 'medium' },
      { id: 'x4', text: 'Rapikan penamaan test case agar konsisten', priority: 'low' },
    ],
  },
  actionsDone: { x1: '2026-12-19T01:00:00.000Z', x2: '2026-12-19T01:00:00.000Z', x3: '2026-12-19T01:00:00.000Z' },
  revisionResult: {
    actions: { x1: true, x2: true, x3: true, x4: false },
    note: 'Perbaikan test case checkout sudah jauh lebih jelas. Penamaan masih campur, rapikan sebelum dipasang di CV.',
  },
};

const EVENTS: ReviewEmailEvent[] = ['payment_rejected', 'payment_confirmed', 'review_sent', 'revision_submitted', 'revision_checked'];
const siteUrl = 'https://www.mentorqa.com';

mkdirSync(outDir, { recursive: true });
const pages: { file: string; subject: string; to: string; event: string }[] = [];
for (const event of EVENTS) {
  for (const msg of reviewEmailMessages(event, data)) {
    const rendered = renderEmail({
      subject: msg.subject,
      preheader: msg.preheader,
      bodyMd: '',
      bodyHtml: msg.bodyHtml,
      bodyText: msg.bodyText,
      ctaLabel: msg.ctaLabel,
      ctaUrl: `${siteUrl}${msg.path}`,
      campaignSlug: `portfolio-review-${event.replace(/_/g, '-')}`,
      recipient: { name: msg.to === 'mentee' ? data.menteeName : data.mentorName },
      unsubscribeUrl: `${siteUrl}/berhenti-berlangganan`,
      siteUrl,
    });
    const file = `${String(pages.length + 1).padStart(2, '0')}-${event}-${msg.to}.html`;
    writeFileSync(join(outDir, file), rendered.html);
    writeFileSync(join(outDir, file.replace('.html', '.txt')), `${rendered.subject}\n\n${rendered.text}`);
    pages.push({ file, subject: rendered.subject, to: msg.to, event });
  }
}
console.log(pages.map((p) => `${p.file}  [${p.to}] ${p.subject}`).join('\n'));
