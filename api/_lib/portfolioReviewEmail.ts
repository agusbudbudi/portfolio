// Portfolio Review service emails (stage 3). Best effort: a missing config or a
// Resend error is logged and never fails the request that triggered it. Uses
// the campaign template so the look matches; the footer keeps the marketing
// unsubscribe link, which doesn't stop these service emails.
import { emailConfigFromEnv, sendEmail } from './email/resend.js';
import { siteUrlFromEnv, unsubscribeLinks } from './email/compose.js';
import { renderEmail } from './email/template.js';
import { readNotifyContext, type NotifyContext } from './portfolioReviewStore.js';

export type ReviewEmailEvent =
  | 'payment_rejected'
  | 'payment_confirmed'
  | 'review_sent'
  | 'revision_submitted'
  | 'revision_checked';

interface Message {
  to: 'mentee' | 'mentor';
  subject: string;
  preheader: string;
  bodyMd: string;
  ctaLabel: string;
  path: string;
}

/** Plain text for markdown: drops characters that would turn admin input into links or emphasis. */
const plain = (s: string) => s.replace(/[[\]()*_`<>#]/g, '');

function formatDue(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) + ' WIB';
}

function messagesFor(event: ReviewEmailEvent, ctx: NotifyContext): Message[] {
  const menteePath = `/dashboard/reviews/${ctx.reviewId}`;
  const mentorPath = `/dashboard/reviews/mentor/${ctx.reviewId}`;
  const product = plain(ctx.product);
  switch (event) {
    case 'payment_rejected':
      return [{
        to: 'mentee',
        subject: `Bukti transfer review ${product} perlu diunggah ulang`,
        preheader: 'Admin belum bisa mengonfirmasi pembayaranmu.',
        bodyMd: `Admin belum bisa mengonfirmasi pembayaran review portfolio ${product}.\n\nAlasan: ${plain(ctx.paymentRejectReason ?? '-')}\n\nUnggah ulang bukti transfer yang benar dalam 48 jam supaya pengajuanmu tetap aktif.`,
        ctaLabel: 'Unggah ulang bukti',
        path: menteePath,
      }];
    case 'payment_confirmed':
      return [
        {
          to: 'mentee',
          subject: `Pembayaran review ${product} dikonfirmasi`,
          preheader: 'Review kamu sudah di antrian mentor.',
          bodyMd: `Pembayaran review portfolio ${product} sudah dikonfirmasi. Review kamu sekarang di antrian mentor dan selesai paling lambat ${formatDue(ctx.slaDueAt)}.\n\nKami kirim email lagi saat hasilnya siap.`,
          ctaLabel: 'Lihat status review',
          path: menteePath,
        },
        {
          to: 'mentor',
          subject: `Review baru: ${product}`,
          preheader: 'Ada review portfolio yang menunggu kamu.',
          bodyMd: `Ada review portfolio ${product} yang ditugaskan ke kamu. Tenggatnya ${formatDue(ctx.slaDueAt)}.`,
          ctaLabel: 'Buka review',
          path: mentorPath,
        },
      ];
    case 'review_sent':
      return [{
        to: 'mentee',
        subject: `Hasil review ${product} sudah siap`,
        preheader: 'Catatan mentor dan daftar perbaikan menunggumu.',
        bodyMd: `Mentor sudah selesai mereview project ${product}. Baca catatan per assignment, kerjakan action item, lalu ajukan revisi (1x, termasuk) dalam 14 hari.`,
        ctaLabel: 'Baca hasil review',
        path: menteePath,
      }];
    case 'revision_submitted':
      return [{
        to: 'mentor',
        subject: `Revisi diajukan: ${product}`,
        preheader: 'Mentee sudah mengerjakan action item.',
        bodyMd: `Mentee mengajukan revisi review portfolio ${product}. Cek setiap action item paling lambat ${formatDue(ctx.slaDueAt)}.`,
        ctaLabel: 'Cek revisi',
        path: mentorPath,
      }];
    case 'revision_checked':
      return [{
        to: 'mentee',
        subject: `Revisi ${product} sudah dicek mentor`,
        preheader: 'Review portfolio kamu selesai.',
        bodyMd: `Mentor sudah mengecek revisi ${product}. Lihat hasilnya dan beri rating untuk review ini.`,
        ctaLabel: 'Lihat hasil revisi',
        path: menteePath,
      }];
  }
}

export async function notifyReview(event: ReviewEmailEvent, reviewId: string): Promise<void> {
  try {
    const config = emailConfigFromEnv();
    const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
    if (!config || !secret) return;
    const ctx = await readNotifyContext(reviewId);
    if (!ctx) return;
    const siteUrl = siteUrlFromEnv();
    for (const msg of messagesFor(event, ctx)) {
      const person = msg.to === 'mentee' ? ctx.mentee : ctx.mentor;
      if (!person) continue;
      const links = await unsubscribeLinks(siteUrl, secret, person.userId);
      const rendered = renderEmail({
        subject: msg.subject,
        preheader: msg.preheader,
        bodyMd: msg.bodyMd,
        ctaLabel: msg.ctaLabel,
        ctaUrl: `${siteUrl}${msg.path}`,
        campaignSlug: `portfolio-review-${event.replace(/_/g, '-')}`,
        recipient: { name: person.name },
        unsubscribeUrl: links.page,
        siteUrl,
      });
      const result = await sendEmail(config, {
        ...rendered,
        to: person.email,
        tags: [{ name: 'type', value: 'portfolio-review' }, { name: 'event', value: event }],
      });
      if (!result.ok) console.error('portfolio review email failed', event, reviewId, result.message);
    }
  } catch (err) {
    console.error('portfolio review email failed', event, reviewId, err);
  }
}
