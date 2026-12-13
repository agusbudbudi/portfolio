import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import FaqAnswer from './FaqAnswer';

const render = (markdown: string) =>
  renderToStaticMarkup(<MemoryRouter><FaqAnswer markdown={markdown} /></MemoryRouter>)
    // Drop class attributes: these tests are about structure, not styling.
    .replace(/ class="[^"]*"/g, '');

describe('FaqAnswer', () => {
  it('renders paragraphs and line breaks', () => {
    expect(render('Satu\ndua\n\nTiga')).toBe('<div><p>Satu<br/>dua</p><p>Tiga</p></div>');
  });

  it('renders bullet and numbered lists', () => {
    expect(render('Pilih:\n- A\n- B\n\n1. Satu\n2. Dua')).toBe(
      '<div><p>Pilih:</p><ul><li>A</li><li>B</li></ul><ol><li>Satu</li><li>Dua</li></ol></div>',
    );
  });

  it('renders bold, italic and code', () => {
    expect(render('**Gratis** dan *cepat*, _mudah_, `npm i`')).toBe(
      '<div><p><strong>Gratis</strong> dan <em>cepat</em>, <em>mudah</em>, <code>npm i</code></p></div>',
    );
  });

  it('leaves asterisks inside words and math alone', () => {
    expect(render('5*3*2 dan snake_case_name')).toBe('<div><p>5*3*2 dan snake_case_name</p></div>');
  });

  it('links same-site paths in the SPA and external URLs in a new tab', () => {
    const html = render('Lihat [harga](/mentoring#pricing) atau https://www.mentorqa.com/faq.');
    expect(html).toMatch(/<a href="\/mentoring#pricing"[^>]*>harga<\/a>/);
    expect(html).toContain('<a href="https://www.mentorqa.com/faq" target="_blank" rel="noopener noreferrer">https://www.mentorqa.com/faq</a>.');
  });

  it('never makes an unsafe link and escapes HTML', () => {
    const html = render('[klik](javascript:alert(1)) <b>x</b>');
    expect(html).not.toContain('href');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});
