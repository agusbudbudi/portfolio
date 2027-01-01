// Email broadcast campaigns: an admin writes one email, picks a segment of
// registered users and sends it through Resend. Shared by the admin tab and
// the /api functions — keep free of browser-only imports.

/** Who receives a campaign. Users who unsubscribed or bounced are always left out. */
export type EmailSegment =
  | { kind: 'all' }
  | { kind: 'no_simulator' }
  | { kind: 'no_course' }
  /** Finished at least one article of a published course but not all of them. */
  | { kind: 'course_incomplete'; courseId?: string; inactiveDays?: number }
  | { kind: 'registered_recent'; days: number }
  /** Has an active certificate (course or simulator) and has never made an order: warm leads for paid offers. */
  | { kind: 'graduated_no_order' }
  /** Specific registered users by email (lowercased, deduped). Unknown addresses are never mailed. */
  | { kind: 'manual'; emails: string[] };

export type EmailSegmentKind = EmailSegment['kind'];

export const EMAIL_SEGMENT_LABEL: Record<EmailSegmentKind, string> = {
  all: 'Semua user',
  no_simulator: 'Belum mulai QA Simulator',
  no_course: 'Belum mulai QA Course',
  course_incomplete: 'Course belum selesai',
  registered_recent: 'Daftar dalam N hari terakhir',
  graduated_no_order: 'Sudah lulus, belum pernah pesan',
  manual: 'Email tertentu',
};

/**
 * Per-recipient course progress variables. Only for a `course_incomplete`
 * segment that names one course (see `campaignCourseId`).
 * `{{course_progress}}` alone on its own line renders a progress card.
 */
const COURSE_VAR_RE = /\{\{\s*course_(title|done|total|percent|progress)\s*\}\}/;

export function usesCourseProgressVars(text: string): boolean {
  return COURSE_VAR_RE.test(text);
}

/** The course whose progress the variables show, or null when the segment has none. */
export function campaignCourseId(segment: EmailSegment): string | null {
  return segment.kind === 'course_incomplete' && segment.courseId ? segment.courseId : null;
}

export type EmailCampaignStatus = 'draft' | 'sending' | 'sent';

export interface EmailCampaignData {
  subject: string;
  /** Inbox preview text shown after the subject. */
  preheader: string;
  /** Markdown. Supports {{first_name}}, {{name}} and the course progress variables. */
  bodyMd: string;
  ctaLabel?: string;
  ctaUrl?: string;
  segment: EmailSegment;
}

export type EmailRecipientStatus = 'queued' | 'sent' | 'failed' | 'bounced' | 'complained';

export type EmailRecipientCounts = Record<EmailRecipientStatus, number> & { total: number };

export interface EmailCampaign extends EmailCampaignData {
  id: string;
  slug: string;
  status: EmailCampaignStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  /** Last test send; sending needs one made after the last edit. */
  testSentAt: string | null;
  sentAt: string | null;
  counts: EmailRecipientCounts;
}

export interface EmailRecipientRow {
  userId: string;
  name: string;
  email: string;
  status: EmailRecipientStatus;
  sentAt: string | null;
  error: string | null;
}

export interface EmailSendBatchResult {
  campaign: EmailCampaign;
  /** Recipients still waiting after this batch. */
  remaining: number;
  /** Set when this batch could not be sent; the recipients stay queued. */
  error?: string;
}

export const EMAIL_LIMITS = {
  subject: 150,
  preheader: 150,
  bodyMd: 20_000,
  ctaLabel: 40,
  ctaUrl: 500,
  days: 365,
  manualEmails: 500,
  /** Recipients per Resend batch call. */
  batchSize: 100,
} as const;

export const EMPTY_RECIPIENT_COUNTS: EmailRecipientCounts = {
  total: 0, queued: 0, sent: 0, failed: 0, bounced: 0, complained: 0,
};

/**
 * The editable content of a campaign, for "Duplikat jadi draft". The subject
 * is kept as is (a "Salinan:" prefix would reach recipients if forgotten);
 * status, recipients, test send and dates stay with the original.
 */
export function campaignDraftCopy(campaign: EmailCampaign): EmailCampaignData {
  const { subject, preheader, bodyMd, ctaLabel, ctaUrl } = campaign;
  const segment: EmailSegment = campaign.segment.kind === 'manual'
    ? { kind: 'manual', emails: [...campaign.segment.emails] }
    : { ...campaign.segment };
  return {
    subject, preheader, bodyMd, segment,
    ...(ctaLabel ? { ctaLabel } : {}),
    ...(ctaUrl ? { ctaUrl } : {}),
  };
}
