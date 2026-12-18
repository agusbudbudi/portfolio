// Renders the sample certificates shown on the /home portfolio band with the
// real certificate template (api/_lib/certificateRender.ts, the Certificate of
// Completion feature; it lives on main, merge it first if this branch lacks it).
//
//   npx tsx scripts/home/render-sample-certificates.ts <out-dir>
//   cwebp -q 88 -resize 1600 0 <out-dir>/cert-course.png -o public/shared/img/home/certificate-course-1600.webp
//   (same for 800px and for cert-simulator.png)
//
// Sample data only: the codes are not issued certificates.
import { writeFileSync } from 'node:fs';
import { renderCertificate } from '../../api/_lib/certificateRender';
import type { PublicCertificate } from '../../src/types/certificate';

const out = process.argv[2] ?? '.';
const base = { revoked: false, portfolioPath: null, issuedAt: '2026-12-10T09:00:00.000Z', updatedAt: '2026-12-10T09:00:00.000Z' };

const course: PublicCertificate = {
  ...base,
  code: 'K7Q2MX',
  kind: 'course',
  programId: 'junior-qa-ready',
  recipientName: 'Rizky Ramadhan',
  snapshot: { title: 'Junior QA Ready', subtitle: 'SplitBill', items: ['Requirement', 'Test Design', 'Bug Hunting'], lessonCount: 12, missionCount: 3, projectId: 'splitbill' },
};

const simulator: PublicCertificate = {
  ...base,
  code: 'R4TN8P',
  kind: 'simulator',
  programId: 'splitbill',
  recipientName: 'Rizky Ramadhan',
  snapshot: { title: 'SplitBill', subtitle: 'Fitur Biaya Tambahan', items: ['Requirement Analysis', 'Test Design', 'Bug Hunting'], assignmentCount: 9, estimatedHours: 4, projectId: 'splitbill' },
};

for (const [name, cert] of [['course', course], ['simulator', simulator]] as const) {
  const { body } = await renderCertificate(cert, 'png');
  writeFileSync(`${out}/cert-${name}.png`, body);
  console.log(`wrote ${out}/cert-${name}.png`);
}
