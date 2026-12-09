import { describe, expect, it } from 'vitest';
import { fillVars, firstNameOf, markdownToText, renderEmail, withUtm } from './template';

const input = {
  subject: 'Halo {{first_name}}',
  preheader: 'Lanjutkan belajar',
  bodyMd: 'Hai **{{first_name}}**,\n\nLanjutkan [course kamu](https://www.mentorqa.com/courses/dasar).\n\n- satu\n- dua',
  ctaLabel: 'Buka course',
  ctaUrl: 'https://www.mentorqa.com/courses/dasar',
  campaignSlug: 'reminder-abc123',
  recipient: { name: 'Budi Santoso' },
  unsubscribeUrl: 'https://www.mentorqa.com/email/unsubscribe?u=1&t=x',
  siteUrl: 'https://www.mentorqa.com',
};

describe('withUtm', () => {
  it('tags our own links only', () => {
    expect(withUtm('https://www.mentorqa.com/courses?x=1', 'c1'))
      .toBe('https://www.mentorqa.com/courses?x=1&utm_source=email&utm_medium=broadcast&utm_campaign=c1');
    expect(withUtm('https://example.com/a', 'c1')).toBe('https://example.com/a');
    expect(withUtm('not a url', 'c1')).toBe('not a url');
  });

  it('keeps utm values already in the link', () => {
    expect(withUtm('https://mentorqa.com/?utm_source=wa', 'c1')).toContain('utm_source=wa');
  });
});

describe('variables', () => {
  it('uses the first word of the name, and a neutral word for an email or blank name', () => {
    expect(firstNameOf('Budi Santoso')).toBe('Budi');
    expect(firstNameOf('budi@example.com')).toBe('teman');
    expect(firstNameOf('  ')).toBe('teman');
  });

  it('fills both variables and escapes them when asked', () => {
    expect(fillVars('{{ first_name }} / {{name}}', { name: 'Budi Santoso' })).toBe('Budi / Budi Santoso');
    expect(fillVars('{{name}}', { name: '*Bold* [x](y)' }, (s) => s.replace(/[*[\]()]/g, (c) => `\\${c}`)))
      .toBe('\\*Bold\\* \\[x\\]\\(y\\)');
  });
});

describe('renderEmail', () => {
  const email = renderEmail(input);

  it('personalizes the subject and body', () => {
    expect(email.subject).toBe('Halo Budi');
    expect(email.html).toContain('<strong>Budi</strong>');
  });

  it('adds UTM to body links and the CTA', () => {
    expect(email.html).toContain('href="https://www.mentorqa.com/courses/dasar?utm_source=email&amp;utm_medium=broadcast&amp;utm_campaign=reminder-abc123"');
    expect(email.text).toContain('Buka course: https://www.mentorqa.com/courses/dasar?utm_source=email');
  });

  it('has the preheader, footer and unsubscribe link', () => {
    expect(email.html).toContain('Lanjutkan belajar');
    expect(email.html).toContain('Kamu menerima email ini karena terdaftar di Mentor.QA');
    expect(email.html).toContain('href="https://www.mentorqa.com/email/unsubscribe?u=1&amp;t=x"');
    expect(email.text).toContain('Berhenti berlangganan: https://www.mentorqa.com/email/unsubscribe?u=1&t=x');
  });

  it('does not let a name inject markup or markdown', () => {
    const evil = renderEmail({ ...input, recipient: { name: '<script>x</script> [klik](https://evil.test)' } });
    expect(evil.html).not.toContain('<script>');
    expect(evil.html).not.toContain('href="https://evil.test"');
  });

  it('does not render raw HTML or javascript links from the body', () => {
    const unsafe = renderEmail({ ...input, bodyMd: '<b>x</b> [a](javascript:alert(1))' });
    expect(unsafe.html).not.toContain('<b>x</b>');
    expect(unsafe.html).not.toContain('javascript:');
  });

  it('leaves the CTA out when there is none', () => {
    const plain = renderEmail({ ...input, ctaLabel: undefined, ctaUrl: undefined });
    expect(plain.html).not.toContain('Buka course');
  });
});

describe('markdownToText', () => {
  it('turns links into "text (url)" and drops formatting', () => {
    expect(markdownToText('## Judul\n\n**tebal** dan _miring_ [link](https://example.com)', 'c'))
      .toBe('Judul\n\ntebal dan miring link (https://example.com)');
  });
});
