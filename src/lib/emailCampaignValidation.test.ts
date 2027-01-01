import { describe, expect, it } from 'vitest';
import { parseEmailList, validateEmailCampaignData, validateEmailSegment } from './emailCampaignValidation';
import { campaignDraftCopy, EMPTY_RECIPIENT_COUNTS, type EmailCampaign } from '../types/emailCampaign';

const base = { subject: 'Halo', preheader: '', bodyMd: 'Isi', segment: { kind: 'all' } };

describe('validateEmailSegment', () => {
  it('accepts the plain kinds and drops unknown fields', () => {
    expect(validateEmailSegment({ kind: 'no_course', extra: 1 })).toEqual({ ok: true, value: { kind: 'no_course' } });
    expect(validateEmailSegment({ kind: 'graduated_no_order' })).toEqual({ ok: true, value: { kind: 'graduated_no_order' } });
  });

  it('needs whole days in range for registered_recent', () => {
    expect(validateEmailSegment({ kind: 'registered_recent', days: 7 })).toEqual({ ok: true, value: { kind: 'registered_recent', days: 7 } });
    expect(validateEmailSegment({ kind: 'registered_recent', days: 0 }).ok).toBe(false);
    expect(validateEmailSegment({ kind: 'registered_recent', days: 1.5 }).ok).toBe(false);
    expect(validateEmailSegment({ kind: 'registered_recent' }).ok).toBe(false);
  });

  it('treats an empty course as "any course"', () => {
    expect(validateEmailSegment({ kind: 'course_incomplete', courseId: '', inactiveDays: 7 }))
      .toEqual({ ok: true, value: { kind: 'course_incomplete', inactiveDays: 7 } });
    expect(validateEmailSegment({ kind: 'course_incomplete', courseId: 'bad id!' }).ok).toBe(false);
  });

  it('rejects unknown kinds', () => {
    expect(validateEmailSegment({ kind: 'everyone' }).ok).toBe(false);
    expect(validateEmailSegment(null).ok).toBe(false);
  });
});

describe('validateEmailCampaignData', () => {
  it('trims and keeps a valid campaign', () => {
    const result = validateEmailCampaignData({ ...base, subject: '  Halo  ', bodyMd: 'a\r\nb\n' });
    expect(result).toEqual({ ok: true, value: { subject: 'Halo', preheader: '', bodyMd: 'a\nb', segment: { kind: 'all' } } });
  });

  it('requires subject and body', () => {
    const result = validateEmailCampaignData({ ...base, subject: ' ', bodyMd: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(2);
  });

  it('needs both CTA fields, with an https link', () => {
    expect(validateEmailCampaignData({ ...base, ctaLabel: 'Buka' }).ok).toBe(false);
    expect(validateEmailCampaignData({ ...base, ctaLabel: 'Buka', ctaUrl: 'http://mentorqa.com' }).ok).toBe(false);
    expect(validateEmailCampaignData({ ...base, ctaLabel: 'Buka', ctaUrl: 'javascript:alert(1)' }).ok).toBe(false);
    const ok = validateEmailCampaignData({ ...base, ctaLabel: 'Buka', ctaUrl: 'https://www.mentorqa.com/courses' });
    expect(ok.ok && ok.value.ctaUrl).toBe('https://www.mentorqa.com/courses');
  });

  it('reports segment errors with the rest', () => {
    const result = validateEmailCampaignData({ ...base, subject: '', segment: { kind: 'registered_recent', days: -1 } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(2);
  });
});

describe('manual email segment', () => {
  it('parses commas, semicolons, spaces and new lines; lowercases and dedupes', () => {
    expect(parseEmailList(' Budi@Contoh.com, sari@contoh.com;\nBUDI@contoh.com  rina@contoh.com ,'))
      .toEqual(['budi@contoh.com', 'sari@contoh.com', 'rina@contoh.com']);
  });

  it('accepts a typed string or an array', () => {
    expect(validateEmailSegment({ kind: 'manual', emails: 'a@x.com, b@x.com' }))
      .toEqual({ ok: true, value: { kind: 'manual', emails: ['a@x.com', 'b@x.com'] } });
    expect(validateEmailSegment({ kind: 'manual', emails: ['A@x.com'] }))
      .toEqual({ ok: true, value: { kind: 'manual', emails: ['a@x.com'] } });
  });

  it('rejects an empty list, bad addresses and too many', () => {
    expect(validateEmailSegment({ kind: 'manual', emails: ' , ' }).ok).toBe(false);
    const bad = validateEmailSegment({ kind: 'manual', emails: 'a@x.com, bukan-email' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors[0]).toContain('bukan-email');
    const many = Array.from({ length: 501 }, (_, i) => `u${i}@x.com`).join(',');
    expect(validateEmailSegment({ kind: 'manual', emails: many }).ok).toBe(false);
  });
});

describe('course progress variables', () => {
  const base = { subject: 'Hai', preheader: '', bodyMd: '{{course_progress}}' };
  it('need a course_incomplete segment with one course', () => {
    expect(validateEmailCampaignData({ ...base, segment: { kind: 'course_incomplete', courseId: 'c1' } }).ok).toBe(true);
    expect(validateEmailCampaignData({ ...base, segment: { kind: 'course_incomplete' } }).ok).toBe(false);
    expect(validateEmailCampaignData({ ...base, subject: '{{course_done}} selesai', bodyMd: 'x', segment: { kind: 'all' } }).ok).toBe(false);
    expect(validateEmailCampaignData({ ...base, bodyMd: 'x', segment: { kind: 'all' } }).ok).toBe(true);
  });
});

describe('campaignDraftCopy', () => {
  const sent: EmailCampaign = {
    id: 'c1', slug: 'c1', status: 'sent', createdBy: 'u1', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-02T00:00:00Z',
    testSentAt: '2026-12-02T00:00:00Z', sentAt: '2026-12-03T00:00:00Z', counts: { ...EMPTY_RECIPIENT_COUNTS, total: 2, sent: 2 },
    subject: 'Halo', preheader: 'Pra', bodyMd: 'Isi {{first_name}}', ctaLabel: 'Buka', ctaUrl: 'https://www.mentorqa.com/courses',
    segment: { kind: 'manual', emails: ['a@b.co'] },
  };

  it('keeps only the content and passes validation as a new draft', () => {
    const copy = campaignDraftCopy(sent);
    expect(copy).toEqual({
      subject: 'Halo', preheader: 'Pra', bodyMd: 'Isi {{first_name}}', ctaLabel: 'Buka', ctaUrl: 'https://www.mentorqa.com/courses',
      segment: { kind: 'manual', emails: ['a@b.co'] },
    });
    expect(validateEmailCampaignData(copy).ok).toBe(true);
  });

  it('does not share the segment with the original', () => {
    const copy = campaignDraftCopy(sent);
    expect(copy.segment).not.toBe(sent.segment);
    if (copy.segment.kind === 'manual' && sent.segment.kind === 'manual') expect(copy.segment.emails).not.toBe(sent.segment.emails);
  });

  it('leaves out empty CTA fields', () => {
    const copy = campaignDraftCopy({ ...sent, ctaLabel: undefined, ctaUrl: undefined, segment: { kind: 'all' } });
    expect(copy).not.toHaveProperty('ctaLabel');
    expect(copy).not.toHaveProperty('ctaUrl');
  });
});
