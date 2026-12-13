import { describe, expect, it } from 'vitest';
import {
  CERTIFICATE_CODE_PATTERN, CERTIFICATE_TEMPLATE_VERSION, certificateFileUrl, certificateVersion, courseEligible, courseProjectIds, courseSnapshot, credentialId, defaultRecipientName,
  newCertificateCode, normalizeCertificateCode, simulatorEligible, simulatorSnapshot, validateRecipientName,
} from './certificate';
import { course, progress, project } from '../features/qa-course/lib/__tests__/fixtures';
import type { SimulatorProject } from '../types/qaSimulator';

describe('certificate codes', () => {
  it('mints 6-symbol Crockford codes', () => {
    for (let i = 0; i < 200; i++) expect(newCertificateCode()).toMatch(CERTIFICATE_CODE_PATTERN);
  });

  it('maps every byte into the alphabet', () => {
    expect(newCertificateCode(() => new Uint8Array([0, 31, 32, 255, 10, 200]))).toBe('0Z0ZA8');
  });

  it('normalizes typed codes and full credential IDs', () => {
    expect(normalizeCertificateCode('7k2p9x')).toBe('7K2P9X');
    expect(normalizeCertificateCode(' 7K2-P9X ')).toBe('7K2P9X');
    expect(normalizeCertificateCode('MQA-SIM-7K2P9X')).toBe('7K2P9X');
    expect(normalizeCertificateCode('mqa-crs-4ht8qa')).toBe('4HT8QA');
    expect(normalizeCertificateCode('O1LI00')).toBe('011100');
  });

  it('rejects anything that cannot be a code', () => {
    expect(normalizeCertificateCode('')).toBeNull();
    expect(normalizeCertificateCode('7K2P9')).toBeNull();
    expect(normalizeCertificateCode('7K2P9XX')).toBeNull();
    expect(normalizeCertificateCode('UUUUUU')).toBeNull();
    expect(normalizeCertificateCode('../etc')).toBeNull();
  });

  it('versions file URLs by updated_at', () => {
    const v = certificateVersion('2026-12-08T03:00:00.000Z');
    expect(v).toMatch(new RegExp(`^${CERTIFICATE_TEMPLATE_VERSION}-[0-9a-z]+$`));
    expect(certificateVersion('2026-12-09T03:00:00.000Z')).not.toBe(v);
    expect(certificateVersion('garbage')).toBe(`${CERTIFICATE_TEMPLATE_VERSION}-0`);
    expect(certificateFileUrl('7K2P9X', 'certificate.pdf', '2026-12-08T03:00:00.000Z', { download: true }))
      .toBe(`/c/7K2P9X/certificate.pdf?v=${v}&download=1`);
    expect(certificateFileUrl('7K2P9X', 'og.png', '2026-12-08T03:00:00.000Z')).toBe(`/c/7K2P9X/og.png?v=${v}`);
  });

  it('prints the credential ID by kind', () => {
    expect(credentialId('simulator', '7K2P9X')).toBe('MQA-SIM-7K2P9X');
    expect(credentialId('course', '4HT8QA')).toBe('MQA-CRS-4HT8QA');
  });
});

describe('recipient name', () => {
  it('accepts real names in any script and tidies spacing', () => {
    expect(validateRecipientName('  Rania   Putri  Maharani ')).toEqual({ ok: true, name: 'Rania Putri Maharani' });
    expect(validateRecipientName("D'Angelo O'Neil-Smith")).toMatchObject({ ok: true });
    expect(validateRecipientName('Muh. Rizky')).toMatchObject({ ok: true });
    expect(validateRecipientName('Zoë Ñúñez')).toMatchObject({ ok: true });
  });

  it('rejects empty, too long, digits, emails and symbols', () => {
    expect(validateRecipientName('')).toMatchObject({ ok: false });
    expect(validateRecipientName('A')).toMatchObject({ ok: false });
    expect(validateRecipientName('a'.repeat(61))).toMatchObject({ ok: false });
    expect(validateRecipientName('Rania 123')).toMatchObject({ ok: false });
    expect(validateRecipientName('rania@gmail.com')).toMatchObject({ ok: false });
    expect(validateRecipientName('<script>')).toMatchObject({ ok: false });
    // The certificate fonts only cover Latin script.
    expect(validateRecipientName('王小明')).toMatchObject({ ok: false });
    expect(validateRecipientName('Рания')).toMatchObject({ ok: false });
    expect(validateRecipientName(42)).toMatchObject({ ok: false });
  });

  it('defaults to the account name, or a placeholder when it is not a name', () => {
    expect(defaultRecipientName('Agus Budiman')).toBe('Agus Budiman');
    expect(defaultRecipientName('agus_99')).toBe('QA Engineer');
    expect(defaultRecipientName(null)).toBe('QA Engineer');
  });
});

describe('simulator eligibility', () => {
  it('needs every assignment of every phase submitted', () => {
    expect(simulatorEligible(project, progress('a1', 'a2', 'a3'))).toBe(true);
    expect(simulatorEligible(project, progress('a1', 'a2'))).toBe(false);
    expect(simulatorEligible(project, null)).toBe(false);
  });

  it('waives a phase added after the learner had finished the earlier ones', () => {
    const extended = {
      ...project,
      phases: [...project.phases, { id: 'p3', title: 'Regression', addedAt: '2026-11-25T00:00:00.000Z', assignments: [{ id: 'a4' }] }],
    } as unknown as SimulatorProject;
    expect(simulatorEligible(extended, progress('a1', 'a2', 'a3'))).toBe(true);
  });
});

describe('course eligibility', () => {
  const allArticles = ['art1', 'art2', 'art3'];
  const projects = { splitbill: project };

  it('needs every article and every mission done', () => {
    expect(courseEligible({ course: course(), projects, simulatorProgress: { splitbill: progress('a1', 'a2', 'a3') }, completedArticleIds: allArticles })).toBe(true);
    expect(courseEligible({ course: course(), projects, simulatorProgress: { splitbill: progress('a1', 'a2', 'a3') }, completedArticleIds: ['art1', 'art2'] })).toBe(false);
    expect(courseEligible({ course: course(), projects, simulatorProgress: { splitbill: progress('a1', 'a2') }, completedArticleIds: allArticles })).toBe(false);
  });

  it('skips an unpublished article, like the course page does', () => {
    const c = course();
    c.articles.art3 = { ...c.articles.art3, available: false };
    expect(courseEligible({ course: c, projects, simulatorProgress: { splitbill: progress('a1', 'a2', 'a3') }, completedArticleIds: ['art1', 'art2'] })).toBe(true);
  });

  it('never passes when a mission project could not be loaded', () => {
    expect(courseEligible({ course: course(), projects: {}, simulatorProgress: {}, completedArticleIds: allArticles })).toBe(false);
  });

  it('lists the projects a course practices on, once each', () => {
    expect(courseProjectIds(course())).toEqual(['splitbill']);
  });
});

describe('snapshots', () => {
  it('freezes the simulator program', () => {
    const titled = { ...project, title: 'SplitBill: Biaya Tambahan & Metode Pembagian', estimatedHours: 4 } as SimulatorProject;
    expect(simulatorSnapshot(titled)).toEqual({
      title: 'SplitBill',
      subtitle: 'Biaya Tambahan & Metode Pembagian',
      items: ['Requirement', 'Test Design'],
      assignmentCount: 3,
      estimatedHours: 4,
      projectId: 'splitbill',
    });
  });

  it('freezes the course program', () => {
    expect(courseSnapshot(course(), { splitbill: project })).toEqual({
      title: 'Junior',
      subtitle: 'practiced on SplitBill',
      items: ['Requirement', 'Test Design'],
      lessonCount: 5,
      missionCount: 2,
      estimatedHours: 4,
      projectId: 'splitbill',
    });
  });
});
