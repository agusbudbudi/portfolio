// Content of the Portfolio Review service emails: what each event says, to
// whom, and the blocks it is built from (status pill, details card, progress
// steps, callouts, lists). Pure (no env, no DB), so it is unit tested and
// rendered by scripts/email-preview for a visual check. Every dynamic value
// goes through escapeHtml; the layout around it is template.ts renderEmail.
import { COLORS, FONT, escapeHtml, firstNameOf } from './email/template.js';
import {
  formatRupiah, overallScores, phaseScores, PAYMENT_WINDOW_HOURS, PRIORITY_LABELS, revisionDeadline, snapshotAssignments, VERDICT_LABELS,
} from '../../src/lib/portfolioReview.js';
import type { ActionPriority, MentorReview, PhaseVerdict, ReviewSnapshot, RevisionResult } from '../../src/types/portfolioReview.js';

export type ReviewEmailEvent =
  | 'payment_rejected'
  | 'payment_confirmed'
  | 'review_sent'
  | 'revision_submitted'
  | 'revision_checked';

/** Everything an email may show about one review (read by readNotifyContext). */
export interface ReviewEmailData {
  reviewId: string;
  snapshot: ReviewSnapshot;
  menteeName: string;
  mentorName: string;
  price: number;
  paymentMethodName: string | null;
  paymentRejectReason: string | null;
  /** When the admin rejected the proof (re-upload window starts here). */
  paymentReviewedAt: string | null;
  slaDueAt: string | null;
  reviewedAt: string | null;
  menteeNote: string;
  review: MentorReview | null;
  /** Action item id → when the learner ticked it. */
  actionsDone: Record<string, string>;
  revisionResult: RevisionResult | null;
}

export interface ReviewEmailMessage {
  to: 'mentee' | 'mentor';
  subject: string;
  preheader: string;
  bodyHtml: string;
  bodyText: string;
  ctaLabel: string;
  path: string;
}

// ---- formatting -------------------------------------------------------------

export function formatWib(iso: string | null): string {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
  }).format(new Date(iso)).replace('pukul ', '') + ' WIB';
}

const addHours = (iso: string, hours: number) => new Date(Date.parse(iso) + hours * 60 * 60 * 1000).toISOString();

// ---- blocks (tables + inline styles: email clients drop most CSS) -----------

export type Tone = 'brand' | 'success' | 'warning';

const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  brand: { fg: '#1f6fc2', bg: '#eef6ff', border: '#d4e8ff' },
  success: { fg: '#16794c', bg: '#ecfaf2', border: '#c9eedb' },
  warning: { fg: '#9a5b00', bg: '#fff7e8', border: '#fbe3b4' },
};

const VERDICT_TONE: Record<PhaseVerdict, Tone> = { ready: 'success', almost: 'brand', redo: 'warning' };
const PRIORITY_TONE: Record<ActionPriority, Tone> = { high: 'warning', medium: 'brand', low: 'success' };

const e = escapeHtml;

export function pill(tone: Tone, label: string): string {
  const t = TONES[tone];
  return `<span style="display:inline-block;padding:3px 10px;border-radius:99px;background:${t.bg};border:1px solid ${t.border};color:${t.fg};font-size:12px;line-height:1.5;font-weight:600;white-space:nowrap">${e(label)}</span>`;
}

function chip(tone: Tone, label: string): string {
  const t = TONES[tone];
  return `<span style="display:inline-block;padding:1px 8px;border-radius:6px;background:${t.bg};color:${t.fg};font-size:11px;line-height:1.6;font-weight:600;white-space:nowrap">${e(label)}</span>`;
}

export const p = (html: string, mb = 16) => `<p style="margin:0 0 ${mb}px;font-size:15px;line-height:1.65;color:${COLORS.body}">${html}</p>`;
export const h1 = (text: string) => `<h1 style="margin:12px 0 12px;font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-0.01em;color:${COLORS.ink}">${e(text)}</h1>`;
const sectionTitle = (text: string) => `<p style="margin:24px 0 10px;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${COLORS.muted}">${e(text)}</p>`;
export const b = (text: string) => `<strong style="color:${COLORS.ink}">${e(text)}</strong>`;

function card(inner: string, mb = 16): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.canvas}" style="margin:0 0 ${mb}px;background:${COLORS.canvas};border:1px solid ${COLORS.border};border-radius:12px;border-collapse:separate">
  <tr><td style="padding:4px 16px">${inner}</td></tr>
</table>`;
}

/** Label / value rows, separated by hairlines. Values are HTML (already escaped). */
export function details(rows: [string, string][]): string {
  const body = rows.map(([label, value], i) => `<tr>
      <td valign="top" width="128" style="width:128px;padding:10px 12px 10px 0;font-size:13px;line-height:1.5;color:${COLORS.muted};${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}">${e(label)}</td>
      <td valign="top" style="padding:10px 0;font-size:14px;line-height:1.5;font-weight:600;color:${COLORS.ink};${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}">${value}</td>
    </tr>`).join('');
  return card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${body}</table>`);
}

export function callout(tone: Tone, title: string, bodyHtml: string): string {
  const t = TONES[tone];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${t.bg}" style="margin:0 0 16px;background:${t.bg};border:1px solid ${t.border};border-radius:12px;border-collapse:separate">
  <tr><td style="padding:14px 16px">
    <p style="margin:0 0 4px;font-size:13px;line-height:1.4;font-weight:700;color:${t.fg}">${e(title)}</p>
    <p style="margin:0;font-size:14px;line-height:1.6;color:${COLORS.body}">${bodyHtml}</p>
  </td></tr>
</table>`;
}

/** Numbered steps with a filled number disc. */
function numbered(items: string[]): string {
  const rows = items.map((html, i) => `<tr>
      <td valign="top" width="30" style="width:30px;padding:0 0 12px">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td width="22" height="22" align="center" valign="middle" bgcolor="${TONES.brand.bg}" style="width:22px;height:22px;border-radius:99px;background:${TONES.brand.bg};color:${TONES.brand.fg};font-size:12px;font-weight:700;line-height:22px">${i + 1}</td>
        </tr></table>
      </td>
      <td valign="top" style="padding:1px 0 12px;font-size:14px;line-height:1.6;color:${COLORS.body}">${html}</td>
    </tr>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">${rows}</table>`;
}

/** Checklist with a tick or an empty circle. */
function checklist(items: { html: string; done?: boolean }[]): string {
  const rows = items.map(({ html, done = true }) => `<tr>
      <td valign="top" width="26" style="width:26px;padding:1px 0 10px;font-size:14px;line-height:1.6;font-weight:700;color:${done ? TONES.success.fg : COLORS.muted}">${done ? '&#10003;' : '&#9675;'}</td>
      <td valign="top" style="padding:1px 0 10px;font-size:14px;line-height:1.6;color:${COLORS.body}">${html}</td>
    </tr>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">${rows}</table>`;
}

function quote(text: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr>
    <td width="3" style="width:3px;background:${COLORS.brand};border-radius:3px;font-size:0;line-height:0">&nbsp;</td>
    <td style="padding:2px 0 2px 14px;font-size:14px;line-height:1.65;color:${COLORS.body};font-style:italic">${e(text).replace(/\n/g, '<br>')}</td>
  </tr></table>`;
}

function progressBar(pct: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const track = '#dfe3e8';
  const cells = clamped <= 0
    ? `<td style="height:8px;background:${track};border-radius:99px;font-size:0;line-height:0">&nbsp;</td>`
    : clamped >= 100
      ? `<td style="height:8px;background:${TONES.success.fg};border-radius:99px;font-size:0;line-height:0">&nbsp;</td>`
      : `<td width="${clamped}%" style="width:${clamped}%;height:8px;background:${COLORS.brand};border-radius:99px 0 0 99px;font-size:0;line-height:0">&nbsp;</td><td style="height:8px;background:${track};border-radius:0 99px 99px 0;font-size:0;line-height:0">&nbsp;</td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr>${cells}</tr></table>`;
}

const LEARNER_STEPS = ['Bayar', 'Konfirmasi', 'Direview', 'Revisi', 'Selesai'];

/**
 * Where the review stands, as five discs on a line: done = filled tick,
 * current = ring, later = grey. `current` = index of the step in progress
 * (LEARNER_STEPS.length = everything done).
 */
function steps(current: number): string {
  const cells = LEARNER_STEPS.map((label, i) => {
    const done = i < current;
    const now = i === current;
    const disc = done
      ? `background:${COLORS.brand};color:#ffffff;border:2px solid ${COLORS.brand}`
      : now
        ? `background:#ffffff;color:${COLORS.brand};border:2px solid ${COLORS.brand}`
        : `background:#ffffff;color:#a3a9b6;border:2px solid #dfe3e8`;
    return `<td align="center" valign="top" width="20%" style="width:20%;padding:0 2px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>
        <td width="22" height="22" align="center" valign="middle" style="width:22px;height:22px;border-radius:99px;${disc};font-size:11px;font-weight:700;line-height:22px">${done ? '&#10003;' : i + 1}</td>
      </tr></table>
      <p style="margin:6px 0 0;font-size:11px;line-height:1.3;font-weight:${now ? 700 : 500};color:${done || now ? COLORS.ink : COLORS.muted}">${label}</p>
    </td>`;
  }).join('');
  return card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0"><tr>${cells}</tr></table>`);
}

// ---- per event ----------------------------------------------------------------

interface Built {
  to: 'mentee' | 'mentor';
  subject: string;
  preheader: string;
  blocks: string[];
  text: string[];
  ctaLabel: string;
  path: string;
}

function projectLine(d: ReviewEmailData): string {
  return d.snapshot.projectTitle && d.snapshot.projectTitle !== d.snapshot.product
    ? `${e(d.snapshot.product)}<br><span style="font-weight:400;color:${COLORS.muted};font-size:13px">${e(d.snapshot.projectTitle)}</span>`
    : e(d.snapshot.product);
}

function sortedActions(review: MentorReview) {
  const rank: Record<ActionPriority, number> = { high: 0, medium: 1, low: 2 };
  return [...review.actions].sort((a, b) => rank[a.priority] - rank[b.priority]);
}

function build(event: ReviewEmailEvent, d: ReviewEmailData): Built[] {
  const product = d.snapshot.product;
  const mentee = firstNameOf(d.menteeName);
  const mentor = d.mentorName.trim() || 'Mentor';
  const menteePath = `/dashboard/reviews/${d.reviewId}`;
  const mentorPath = `/dashboard/reviews/mentor/${d.reviewId}`;
  const hiMentee = p(`Halo ${e(mentee)},`, 4);
  const hiMentor = p(`Halo ${e(firstNameOf(mentor))},`, 4);
  const paid = `${e(formatRupiah(d.price))}${d.paymentMethodName ? ` <span style="font-weight:400;color:${COLORS.muted}">via ${e(d.paymentMethodName)}</span>` : ''}`;

  switch (event) {
    case 'payment_rejected': {
      const deadline = d.paymentReviewedAt ? addHours(d.paymentReviewedAt, PAYMENT_WINDOW_HOURS) : null;
      const reason = d.paymentRejectReason?.trim() || 'Bukti transfer belum sesuai.';
      return [{
        to: 'mentee',
        subject: `Bukti transfer review ${product} perlu diunggah ulang`,
        preheader: `Unggah ulang sebelum ${formatWib(deadline)} supaya pengajuanmu tetap aktif.`,
        blocks: [
          pill('warning', 'Perlu tindakan'),
          h1('Bukti transfer perlu diunggah ulang'),
          hiMentee,
          p(`Admin belum bisa mengonfirmasi pembayaran review portfolio ${b(product)}. Pengajuanmu masih aktif, cukup unggah ulang bukti yang benar.`),
          callout('warning', 'Catatan dari admin', e(reason)),
          details([
            ['Project', projectLine(d)],
            ['Mentor', e(mentor)],
            ['Nominal', e(formatRupiah(d.price))],
            ['Batas unggah', e(formatWib(deadline))],
          ]),
          steps(0),
          sectionTitle('Cara memperbaikinya'),
          numbered([
            `Transfer tepat ${b(formatRupiah(d.price))}, tanpa pembulatan.`,
            'Pastikan bukti memperlihatkan nama pengirim, tanggal, dan nominal.',
            'Unggah ulang di halaman review (JPG, PNG, WebP, atau PDF, maks 2 MB).',
          ]),
          p(`<span style="font-size:13px;color:${COLORS.muted}">Lewat batas waktu, pengajuan otomatis kedaluwarsa dan kamu perlu mengajukan ulang.</span>`),
        ],
        text: [
          `Halo ${mentee},`,
          `Admin belum bisa mengonfirmasi pembayaran review portfolio ${product}.`,
          `Catatan dari admin: ${reason}`,
          `Nominal: ${formatRupiah(d.price)}\nBatas unggah ulang: ${formatWib(deadline)}`,
          `Cara memperbaikinya:\n1. Transfer tepat ${formatRupiah(d.price)}.\n2. Bukti memperlihatkan nama pengirim, tanggal, dan nominal.\n3. Unggah ulang di halaman review (JPG, PNG, WebP, PDF, maks 2 MB).`,
        ],
        ctaLabel: 'Unggah ulang bukti',
        path: menteePath,
      }];
    }

    case 'payment_confirmed': {
      const phases = d.snapshot.phases.length;
      const assignments = snapshotAssignments(d.snapshot).length;
      const note = d.menteeNote.trim();
      return [
        {
          to: 'mentee',
          subject: `Pembayaran review ${product} dikonfirmasi`,
          preheader: `${mentor} mulai mereview. Hasil paling lambat ${formatWib(d.slaDueAt)}.`,
          blocks: [
            pill('success', 'Pembayaran diterima'),
            h1('Review kamu masuk antrian mentor'),
            hiMentee,
            p(`Pembayaran review portfolio ${b(product)} sudah dikonfirmasi. ${b(mentor)} akan membaca hasil kerjamu dan menulis catatannya.`),
            details([
              ['Project', projectLine(d)],
              ['Mentor', e(mentor)],
              ['Dibayar', paid],
              ['Hasil paling lambat', e(formatWib(d.slaDueAt))],
            ]),
            steps(2),
            sectionTitle('Yang terjadi selanjutnya'),
            numbered([
              `Mentor mereview ${phases} fase (${assignments} assignment) dari salinan yang diambil saat kamu mengajukan. Perubahan setelah itu tidak ikut direview.`,
              'Kamu dapat email saat hasilnya siap: catatan per assignment, skor rubric, verdict per fase, dan daftar perbaikan.',
              'Setelah itu kamu punya 14 hari untuk 1x revisi, dicek ulang oleh mentor.',
            ]),
          ],
          text: [
            `Halo ${mentee},`,
            `Pembayaran review portfolio ${product} sudah dikonfirmasi. ${mentor} akan mereview hasil kerjamu.`,
            `Dibayar: ${formatRupiah(d.price)}${d.paymentMethodName ? ` via ${d.paymentMethodName}` : ''}\nHasil paling lambat: ${formatWib(d.slaDueAt)}`,
            'Kamu dapat email lagi saat hasilnya siap. Setelah itu ada 14 hari untuk 1x revisi.',
          ],
          ctaLabel: 'Lihat status review',
          path: menteePath,
        },
        {
          to: 'mentor',
          subject: `Review baru: ${product} dari ${mentee}`,
          preheader: `Tenggat ${formatWib(d.slaDueAt)}. ${phases} fase, ${assignments} assignment.`,
          blocks: [
            pill('brand', 'Review baru'),
            h1(`Review portfolio baru untukmu`),
            hiMentor,
            p(`${b(mentee)} meminta review project ${b(product)} dan pembayarannya sudah dikonfirmasi admin.`),
            details([
              ['Project', projectLine(d)],
              ['Cakupan', `${phases} fase &middot; ${assignments} assignment`],
              ['Tenggat', `${e(formatWib(d.slaDueAt))}<br><span style="font-weight:400;color:${COLORS.muted};font-size:13px">3 hari kerja sejak konfirmasi</span>`],
            ]),
            ...(note ? [sectionTitle(`Fokus yang diminta ${mentee}`), quote(note)] : []),
            sectionTitle('Sebelum Kirim review'),
            checklist([
              { html: 'Rubric terisi di setiap assignment' },
              { html: 'Verdict di setiap fase (Siap kerja, Hampir, atau Perlu ulang)' },
              { html: 'Ringkasan minimal 200 karakter' },
              { html: 'Minimal 3 catatan dan 2 action item' },
            ]),
            p(`<span style="font-size:13px;color:${COLORS.muted}">Draft tersimpan otomatis, jadi kamu bisa mencicilnya.</span>`),
          ],
          text: [
            `Halo ${firstNameOf(mentor)},`,
            `${mentee} meminta review project ${product}.`,
            `Cakupan: ${phases} fase, ${assignments} assignment\nTenggat: ${formatWib(d.slaDueAt)}`,
            note ? `Fokus yang diminta: ${note}` : '',
            'Sebelum Kirim review: rubric di setiap assignment, verdict tiap fase, ringkasan min. 200 karakter, min. 3 catatan dan 2 action item.',
          ],
          ctaLabel: 'Mulai review',
          path: mentorPath,
        },
      ];
    }

    case 'review_sent': {
      const review = d.review;
      const overall = review ? overallScores(d.snapshot, review).mentor : null;
      const phases = review ? phaseScores(d.snapshot, review) : [];
      const actions = review ? sortedActions(review) : [];
      const top = actions.slice(0, 3);
      const notes = review?.annotations.length ?? 0;
      const due = d.reviewedAt ? revisionDeadline(d.reviewedAt) : null;
      const verdictRows = phases.map((ph, i) => {
        const v = review?.verdicts[ph.phaseId];
        return `<tr>
          <td style="padding:10px 0;font-size:14px;line-height:1.4;color:${COLORS.ink};${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}">${e(ph.title)}</td>
          <td align="right" style="padding:10px 0 10px 8px;white-space:nowrap;${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}"><span style="font-size:13px;font-weight:600;color:${COLORS.muted};padding-right:8px">${ph.mentor}%</span>${v ? chip(VERDICT_TONE[v], VERDICT_LABELS[v]) : ''}</td>
        </tr>`;
      }).join('');
      const scoreCard = card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 4px"><tr>
          <td valign="middle"><p style="margin:0;font-size:13px;color:${COLORS.muted}">Skor rubric dari mentor</p>
            <p style="margin:2px 0 0;font-size:30px;line-height:1.2;font-weight:700;color:${COLORS.ink}">${overall ?? '-'}<span style="font-size:16px;color:${COLORS.muted}">%</span></p></td>
          <td align="right" valign="middle" style="font-size:13px;line-height:1.7;color:${COLORS.body}">${b(String(notes))} catatan<br>${b(String(actions.length))} action item</td>
        </tr></table>
        ${phases.length > 0 ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${COLORS.border};margin-top:8px">${verdictRows}</table>` : ''}`);
      const actionRows = top.map((a, i) => `<tr>
          <td valign="top" style="padding:10px 0;font-size:14px;line-height:1.5;color:${COLORS.body};${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}">${e(a.text)}</td>
          <td valign="top" align="right" style="padding:10px 0 10px 10px;${i > 0 ? `border-top:1px solid ${COLORS.border};` : ''}">${chip(PRIORITY_TONE[a.priority], PRIORITY_LABELS[a.priority])}</td>
        </tr>`).join('');
      return [{
        to: 'mentee',
        subject: `Hasil review ${product} sudah siap`,
        preheader: `Skor rubric ${overall ?? '-'}% · ${notes} catatan · ${actions.length} action item dari ${mentor}.`,
        blocks: [
          pill('success', 'Hasil review siap'),
          h1(`Hasil review ${product} sudah siap`),
          hiMentee,
          p(`${b(mentor)} selesai mereview project kamu. Ini ringkasannya, detail per assignment ada di halaman review.`),
          scoreCard,
          ...(top.length > 0 ? [
            sectionTitle(actions.length > top.length ? `Prioritas perbaikan (${top.length} dari ${actions.length})` : 'Prioritas perbaikan'),
            card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${actionRows}</table>`),
          ] : []),
          callout('brand', 'Revisi 1x sudah termasuk', `Kerjakan action item, lalu ajukan revisi sebelum ${b(formatWib(due))}. Mentor akan mengecek setiap perbaikanmu.`),
          steps(3),
        ],
        text: [
          `Halo ${mentee},`,
          `${mentor} selesai mereview project ${product}.`,
          `Skor rubric: ${overall ?? '-'}%\n${notes} catatan, ${actions.length} action item`,
          phases.map((ph) => { const v = review?.verdicts[ph.phaseId]; return `- ${ph.title}: ${ph.mentor}%${v ? ` (${VERDICT_LABELS[v]})` : ''}`; }).join('\n'),
          top.length > 0 ? `Prioritas perbaikan:\n${top.map((a) => `- [${PRIORITY_LABELS[a.priority]}] ${a.text}`).join('\n')}` : '',
          `Revisi 1x termasuk, ajukan sebelum ${formatWib(due)}.`,
        ],
        ctaLabel: 'Baca hasil review',
        path: menteePath,
      }];
    }

    case 'revision_submitted': {
      const actions = d.review?.actions ?? [];
      const done = actions.filter((a) => d.actionsDone[a.id]).length;
      return [{
        to: 'mentor',
        subject: `Revisi diajukan: ${product} dari ${mentee}`,
        preheader: `${done} dari ${actions.length} action item ditandai selesai. Cek sebelum ${formatWib(d.slaDueAt)}.`,
        blocks: [
          pill('brand', 'Revisi masuk'),
          h1(`${mentee} mengajukan revisi`),
          hiMentor,
          p(`${b(mentee)} sudah mengerjakan perbaikan dari review project ${b(product)} dan minta kamu mengeceknya.`),
          card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0"><tr>
              <td style="font-size:13px;color:${COLORS.muted}">Action item ditandai selesai</td>
              <td align="right" style="font-size:14px;font-weight:700;color:${COLORS.ink}">${done} / ${actions.length}</td>
            </tr><tr><td colspan="2" style="padding-top:10px">${progressBar(actions.length > 0 ? (done / actions.length) * 100 : 0)}</td></tr></table>`),
          details([
            ['Project', projectLine(d)],
            ['Tenggat cek', `${e(formatWib(d.slaDueAt))}<br><span style="font-weight:400;color:${COLORS.muted};font-size:13px">2 hari kerja</span>`],
          ]),
          sectionTitle('Yang perlu kamu lakukan'),
          numbered([
            'Buka layar cek revisi: perubahan sejak review ditandai per assignment.',
            'Tandai setiap action item sudah atau belum dikerjakan.',
            'Tulis catatan penutup. Review selesai setelah kamu kirim.',
          ]),
        ],
        text: [
          `Halo ${firstNameOf(mentor)},`,
          `${mentee} mengajukan revisi review project ${product}.`,
          `Action item ditandai selesai: ${done} dari ${actions.length}\nTenggat cek: ${formatWib(d.slaDueAt)}`,
          'Tandai setiap action item sudah atau belum dikerjakan, lalu tulis catatan penutup.',
        ],
        ctaLabel: 'Cek revisi',
        path: mentorPath,
      }];
    }

    case 'revision_checked': {
      const actions = d.review?.actions ?? [];
      const result = d.revisionResult;
      const done = actions.filter((a) => result?.actions[a.id]).length;
      const note = result?.note.trim() ?? '';
      const pct = actions.length > 0 ? (done / actions.length) * 100 : 0;
      return [{
        to: 'mentee',
        subject: `Revisi ${product} sudah dicek mentor`,
        preheader: `${done} dari ${actions.length} perbaikan diterima. Review portfolio kamu selesai.`,
        blocks: [
          pill('success', 'Review selesai'),
          h1(`Revisi ${product} sudah dicek`),
          hiMentee,
          p(`${b(mentor)} sudah mengecek setiap perbaikanmu. Review portfolio ini selesai.`),
          card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0"><tr>
              <td style="font-size:13px;color:${COLORS.muted}">Perbaikan diterima mentor</td>
              <td align="right" style="font-size:14px;font-weight:700;color:${COLORS.ink}">${done} / ${actions.length}</td>
            </tr><tr><td colspan="2" style="padding-top:10px">${progressBar(pct)}</td></tr></table>`),
          ...(note ? [sectionTitle(`Catatan dari ${mentor}`), quote(note)] : []),
          steps(LEARNER_STEPS.length),
          sectionTitle('Selanjutnya'),
          checklist([
            { html: `Beri rating untuk review ini (1-5), bantu mentor dan learner lain.`, done: false },
            { html: `Badge ${b('Direview mentor')} tampil di portfolio publik kamu. Bisa disembunyikan kapan saja.` },
            { html: 'Mau bahas langsung? Booking sesi 1-on-1 dengan mentor yang sama.' },
          ]),
        ],
        text: [
          `Halo ${mentee},`,
          `${mentor} sudah mengecek revisi ${product}. Review portfolio ini selesai.`,
          `Perbaikan diterima: ${done} dari ${actions.length}`,
          note ? `Catatan dari ${mentor}: ${note}` : '',
          'Beri rating untuk review ini. Badge "Direview mentor" tampil di portfolio publik kamu.',
        ],
        ctaLabel: 'Lihat hasil & beri rating',
        path: menteePath,
      }];
    }
  }
}

/** The messages one event sends (mentee and/or mentor), ready for renderEmail. */
export function reviewEmailMessages(event: ReviewEmailEvent, data: ReviewEmailData): ReviewEmailMessage[] {
  return build(event, data).map((m) => ({
    to: m.to,
    subject: m.subject,
    preheader: m.preheader,
    bodyHtml: `<div style="font-family:${FONT}">${m.blocks.join('\n')}</div>`,
    bodyText: m.text.filter(Boolean).join('\n\n'),
    ctaLabel: m.ctaLabel,
    path: m.path,
  }));
}
