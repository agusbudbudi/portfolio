import { describe, expect, it } from 'vitest';
import { validateEmailCampaignData, validateEmailSegment } from './emailCampaignValidation';

const base = { subject: 'Halo', preheader: '', bodyMd: 'Isi', segment: { kind: 'all' } };

describe('validateEmailSegment', () => {
  it('accepts the plain kinds and drops unknown fields', () => {
    expect(validateEmailSegment({ kind: 'no_course', extra: 1 })).toEqual({ ok: true, value: { kind: 'no_course' } });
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
