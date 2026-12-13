import { describe, expect, it } from 'vitest';
import { certificateTitle, linkedInAddToProfileUrl, linkedInShareUrl, sharePostText } from './share';
import type { ShareableCertificate } from './share';

const sim: ShareableCertificate = {
  code: '7K2P9X',
  kind: 'simulator',
  issuedAt: '2026-12-08T03:00:00.000Z',
  snapshot: { title: 'SplitBill', subtitle: 'Biaya Tambahan & Metode Pembagian', items: ['Requirement Analysis', 'Bug Reporting'] },
};

describe('certificate sharing', () => {
  it('titles the certificate by program', () => {
    expect(certificateTitle(sim)).toBe('QA Simulator: SplitBill');
    expect(certificateTitle({ kind: 'course', snapshot: { title: 'Junior QA Ready', items: [] } })).toBe('QA Course: Junior QA Ready');
  });

  it('prefills LinkedIn Add to profile with the issuer as text', () => {
    const url = new URL(linkedInAddToProfileUrl(sim));
    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/profile/add');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      startTask: 'CERTIFICATION_NAME',
      name: 'QA Simulator: SplitBill',
      organizationName: 'Mentor.QA',
      issueYear: '2026',
      issueMonth: '12',
      certUrl: 'https://www.mentorqa.com/c/7K2P9X',
      certId: 'MQA-SIM-7K2P9X',
    });
  });

  it('uses the company page id instead of the name once there is one', () => {
    const url = new URL(linkedInAddToProfileUrl(sim, '12345'));
    expect(url.searchParams.get('organizationId')).toBe('12345');
    expect(url.searchParams.has('organizationName')).toBe(false);
  });

  it('shares the verification link', () => {
    expect(linkedInShareUrl('7K2P9X')).toBe('https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fwww.mentorqa.com%2Fc%2F7K2P9X');
  });

  it('writes a post with the program, the work and the link, no em-dash', () => {
    const text = sharePostText(sim);
    expect(text).toContain('simulasi kerja QA SplitBill (Biaya Tambahan & Metode Pembagian)');
    expect(text).toContain('Yang saya kerjakan: Requirement Analysis, Bug Reporting.');
    expect(text).toContain('https://www.mentorqa.com/c/7K2P9X');
    expect(text).not.toContain('—');
    expect(text).not.toMatch(/\n\n\n/);
  });
});
