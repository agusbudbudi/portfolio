// Portfolio Review service emails (stage 3). Best effort: a missing config or a
// Resend error is logged and never fails the request that triggered it. The
// content (cards, steps, lists) is built in portfolioReviewEmailContent.ts and
// wrapped in the campaign layout so the look matches; the footer keeps the
// marketing unsubscribe link, which doesn't stop these service emails.
import { emailConfigFromEnv, sendEmail } from './email/resend.js';
import { siteUrlFromEnv, unsubscribeLinks } from './email/compose.js';
import { renderEmail } from './email/template.js';
import { readNotifyContext } from './portfolioReviewStore.js';
import { reviewEmailMessages, type ReviewEmailEvent } from './portfolioReviewEmailContent.js';

export type { ReviewEmailEvent };

export async function notifyReview(event: ReviewEmailEvent, reviewId: string): Promise<void> {
  try {
    const config = emailConfigFromEnv();
    const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
    if (!config || !secret) return;
    const ctx = await readNotifyContext(reviewId);
    if (!ctx) return;
    const siteUrl = siteUrlFromEnv();
    for (const msg of reviewEmailMessages(event, ctx.data)) {
      const person = msg.to === 'mentee' ? ctx.mentee : ctx.mentor;
      if (!person) continue;
      const links = await unsubscribeLinks(siteUrl, secret, person.userId);
      const rendered = renderEmail({
        subject: msg.subject,
        preheader: msg.preheader,
        bodyMd: '',
        bodyHtml: msg.bodyHtml,
        bodyText: msg.bodyText,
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
