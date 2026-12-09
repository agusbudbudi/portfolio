import type { StatusBadgeTone } from '../../shared/StatusBadge';
import {
  EMAIL_SEGMENT_LABEL, type EmailCampaignStatus, type EmailRecipientStatus, type EmailSegment,
} from '../../../../../types/emailCampaign';

export const EMAIL_BASE = '/dashboard/email-campaigns';

export const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';

export const CAMPAIGN_STATUS: Record<EmailCampaignStatus, { label: string; tone: StatusBadgeTone }> = {
  draft: { label: 'Draft', tone: 'slate' },
  sending: { label: 'Mengirim', tone: 'amber' },
  sent: { label: 'Terkirim', tone: 'emerald' },
};

export const RECIPIENT_STATUS: Record<EmailRecipientStatus, { label: string; tone: StatusBadgeTone }> = {
  queued: { label: 'Antre', tone: 'slate' },
  sent: { label: 'Terkirim', tone: 'emerald' },
  failed: { label: 'Gagal', tone: 'red' },
  bounced: { label: 'Bounce', tone: 'amber' },
  complained: { label: 'Spam', tone: 'red' },
};

export function segmentSummary(segment: EmailSegment, courseTitles: Record<string, string> = {}): string {
  switch (segment.kind) {
    case 'registered_recent':
      return `Daftar dalam ${segment.days} hari terakhir`;
    case 'manual':
      return `Email tertentu (${segment.emails.length} alamat)`;
    case 'course_incomplete': {
      const course = segment.courseId ? (courseTitles[segment.courseId] ?? 'course terpilih') : 'semua course';
      const idle = segment.inactiveDays ? `, tidak aktif ≥ ${segment.inactiveDays} hari` : '';
      return `Belum selesai: ${course}${idle}`;
    }
    default:
      return EMAIL_SEGMENT_LABEL[segment.kind];
  }
}

export const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
