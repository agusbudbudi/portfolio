import { EMAIL_LIMITS, type EmailCampaignData, type EmailSegment } from '../types/emailCampaign.js';

export type EmailValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function wholeDays(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= EMAIL_LIMITS.days ? v : null;
}

export function validateEmailSegment(input: unknown): EmailValidationResult<EmailSegment> {
  const s = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  switch (s.kind) {
    case 'all':
    case 'no_simulator':
    case 'no_course':
      return { ok: true, value: { kind: s.kind } };
    case 'course_incomplete': {
      const errors: string[] = [];
      const value: EmailSegment = { kind: 'course_incomplete' };
      if (s.courseId !== undefined && s.courseId !== null && s.courseId !== '') {
        if (typeof s.courseId !== 'string' || !ID_RE.test(s.courseId)) errors.push('Course tidak valid.');
        else value.courseId = s.courseId;
      }
      if (s.inactiveDays !== undefined && s.inactiveDays !== null) {
        const days = wholeDays(s.inactiveDays);
        if (days === null) errors.push(`Hari tidak aktif harus bilangan bulat 1–${EMAIL_LIMITS.days}.`);
        else value.inactiveDays = days;
      }
      return errors.length ? { ok: false, errors } : { ok: true, value };
    }
    case 'registered_recent': {
      const days = wholeDays(s.days);
      if (days === null) return { ok: false, errors: [`Jumlah hari harus bilangan bulat 1–${EMAIL_LIMITS.days}.`] };
      return { ok: true, value: { kind: 'registered_recent', days } };
    }
    default:
      return { ok: false, errors: ['Segmen tidak dikenal.'] };
  }
}

export function isHttpsUrl(v: string): boolean {
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateEmailCampaignData(input: unknown): EmailValidationResult<EmailCampaignData> {
  const d = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const errors: string[] = [];

  const subject = str(d.subject);
  if (!subject) errors.push('Subject wajib diisi.');
  else if (subject.length > EMAIL_LIMITS.subject) errors.push(`Subject maksimal ${EMAIL_LIMITS.subject} karakter.`);

  const preheader = str(d.preheader);
  if (preheader.length > EMAIL_LIMITS.preheader) errors.push(`Preheader maksimal ${EMAIL_LIMITS.preheader} karakter.`);

  const bodyMd = typeof d.bodyMd === 'string' ? d.bodyMd.replace(/\r\n/g, '\n').trim() : '';
  if (!bodyMd) errors.push('Isi email wajib diisi.');
  else if (bodyMd.length > EMAIL_LIMITS.bodyMd) errors.push(`Isi email maksimal ${EMAIL_LIMITS.bodyMd} karakter.`);

  const ctaLabel = str(d.ctaLabel);
  const ctaUrl = str(d.ctaUrl);
  if (ctaLabel || ctaUrl) {
    if (!ctaLabel) errors.push('Teks tombol wajib diisi kalau link tombol diisi.');
    else if (ctaLabel.length > EMAIL_LIMITS.ctaLabel) errors.push(`Teks tombol maksimal ${EMAIL_LIMITS.ctaLabel} karakter.`);
    if (!ctaUrl) errors.push('Link tombol wajib diisi kalau teks tombol diisi.');
    else if (ctaUrl.length > EMAIL_LIMITS.ctaUrl || !isHttpsUrl(ctaUrl)) errors.push('Link tombol harus URL https yang valid.');
  }

  const segment = validateEmailSegment(d.segment);
  if (!segment.ok) errors.push(...segment.errors);

  if (errors.length > 0 || !segment.ok) return { ok: false, errors };
  return {
    ok: true,
    value: {
      subject,
      preheader,
      bodyMd,
      ...(ctaLabel ? { ctaLabel, ctaUrl } : {}),
      segment: segment.value,
    },
  };
}
