// Builds the outgoing message for one recipient of a campaign: rendered
// body, unsubscribe links and the List-Unsubscribe headers Gmail and Yahoo
// require from bulk senders (RFC 8058 one-click).
import type { EmailCampaignData } from '../../../src/types/emailCampaign.js';
import type { OutgoingEmail } from './resend.js';
import { unsubscribeToken } from './signing.js';
import { renderEmail, type CourseProgressVars, type RenderedEmail } from './template.js';

export const DEFAULT_SITE_URL = 'https://www.mentorqa.com';

export function siteUrlFromEnv(): string {
  return (process.env.EMAIL_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export interface UnsubscribeLinks {
  /** Footer link: the confirmation page. */
  page: string;
  /** List-Unsubscribe target: the API, which accepts the one-click POST. */
  oneClick: string;
}

export async function unsubscribeLinks(siteUrl: string, secret: string, userId: string): Promise<UnsubscribeLinks> {
  const query = `u=${encodeURIComponent(userId)}&t=${await unsubscribeToken(secret, userId)}`;
  return {
    page: `${siteUrl}/email/unsubscribe?${query}`,
    oneClick: `${siteUrl}/api/email/unsubscribe?${query}`,
  };
}

export interface ComposeInput {
  campaign: EmailCampaignData & { slug: string };
  recipient: { userId: string; email: string; name: string; course?: CourseProgressVars };
  siteUrl: string;
  unsubscribeSecret: string;
  subjectPrefix?: string;
}

export async function composeEmail(input: ComposeInput): Promise<OutgoingEmail & RenderedEmail> {
  const links = await unsubscribeLinks(input.siteUrl, input.unsubscribeSecret, input.recipient.userId);
  const rendered = renderEmail({
    subject: input.campaign.subject,
    preheader: input.campaign.preheader,
    bodyMd: input.campaign.bodyMd,
    ctaLabel: input.campaign.ctaLabel,
    ctaUrl: input.campaign.ctaUrl,
    campaignSlug: input.campaign.slug,
    recipient: { name: input.recipient.name, course: input.recipient.course },
    unsubscribeUrl: links.page,
    siteUrl: input.siteUrl,
  });
  return {
    ...rendered,
    subject: `${input.subjectPrefix ?? ''}${rendered.subject}`,
    to: input.recipient.email,
    headers: {
      'List-Unsubscribe': `<${links.oneClick}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    tags: [{ name: 'campaign', value: input.campaign.slug.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 256) }],
  };
}
