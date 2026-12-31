// Order service emails. Best effort, like the review emails: a missing config
// or a Resend error is logged and never fails the request that triggered it.
import { emailConfigFromEnv, sendEmail } from './email/resend.js';
import { siteUrlFromEnv, unsubscribeLinks } from './email/compose.js';
import { renderEmail } from './email/template.js';
import { readOrderNotifyContext } from './orderStore.js';
import { orderEmailMessage, type OrderEmailEvent } from './orderEmailContent.js';

export async function notifyOrder(event: OrderEmailEvent, orderId: string, extra: { deliveryUrl?: string | null; kitPage?: boolean } = {}): Promise<boolean> {
  try {
    const config = emailConfigFromEnv();
    const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
    if (!config || !secret) return false;
    const ctx = await readOrderNotifyContext(orderId);
    if (!ctx?.buyer) return false;
    const siteUrl = siteUrlFromEnv();
    const msg = orderEmailMessage(event, ctx.order, extra);
    const links = await unsubscribeLinks(siteUrl, secret, ctx.buyer.userId);
    const rendered = renderEmail({
      subject: msg.subject,
      preheader: msg.preheader,
      bodyMd: '',
      bodyHtml: msg.bodyHtml,
      bodyText: msg.bodyText,
      ctaLabel: msg.ctaLabel,
      ctaUrl: /^https:\/\//.test(msg.cta) ? msg.cta : `${siteUrl}${msg.cta}`,
      campaignSlug: `order-${event.replace(/_/g, '-')}`,
      recipient: { name: ctx.buyer.name },
      unsubscribeUrl: links.page,
      siteUrl,
    });
    const result = await sendEmail(config, {
      ...rendered,
      to: ctx.buyer.email,
      tags: [{ name: 'type', value: 'order' }, { name: 'event', value: event }],
    });
    if (!result.ok) console.error('order email failed', event, orderId, result.message);
    return result.ok;
  } catch (err) {
    console.error('order email failed', event, orderId, err);
    return false;
  }
}
