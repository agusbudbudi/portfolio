import { describe, expect, it } from 'vitest';
import { bodyRows, fillVars, firstNameOf, markdownToText, renderEmail, withUtm } from './template';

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

describe('bodyRows', () => {
  it('puts a standalone image in its own row with no padding, spanning the column', () => {
    const html = bodyRows('Halo\n\n![Dashboard baru](https://cdn.example.com/a.png)\n\nLanjut', 'c', '');
    expect(html).toContain('<td style="padding:0;line-height:0;font-size:0">');
    expect(html).toMatch(/<img src="https:\/\/cdn\.example\.com\/a\.png" alt="Dashboard baru" width="480" style="display:block;border:0;width:100%/);
    expect(html).not.toContain('email-full-bleed');
    // Text before and after stays in padded rows.
    expect(html).toContain('padding:32px 24px 0px');
    expect(html).toContain('padding:24px 24px 16px');
  });

  it('lets a leading image sit right under the header', () => {
    const html = bodyRows('![Hero](https://cdn.example.com/h.png)\n\nIsi', 'c', '');
    expect(html.indexOf('<img')).toBeLessThan(html.indexOf('Isi'));
    expect(html).not.toContain('padding:32px');
  });

  it('keeps an image inside a sentence inline', () => {
    const html = bodyRows('Lihat ![ikon](https://cdn.example.com/i.png) ini', 'c', '');
    expect(html).not.toContain('width="480"');
    expect(html).toContain('<p ');
  });

  it('keeps an image inside a list item or quote inline, without splitting rows', () => {
    for (const md of ['> ![promo](https://cdn.example.com/a.png)', '- satu\n\n  ![promo](https://cdn.example.com/a.png)\n\n- dua']) {
      const html = bodyRows(md, 'c', '');
      expect(html).not.toContain('width="480"');
      expect(html.match(/<tr>/g)).toHaveLength(1);
      expect(html).toContain('src="https://cdn.example.com/a.png"');
    }
  });

  it('escapes image attributes and drops unsafe sources', () => {
    const html = bodyRows('![a" onerror="x](javascript:alert(1))', 'c', '');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('" onerror="');
  });
});
