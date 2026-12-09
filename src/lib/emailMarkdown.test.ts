import { describe, expect, it } from 'vitest';
import { altFromFileName, insertImageMarkdown } from './emailMarkdown';

const URL = 'https://blob.example.com/a.png';

describe('insertImageMarkdown', () => {
  it('splits a paragraph so the image stands alone', () => {
    const r = insertImageMarkdown('Halo dunia', 5, URL, 'Banner');
    expect(r.text).toBe(`Halo\n\n![Banner](${URL})\n\ndunia`);
    expect(r.text.slice(r.cursor)).toBe('dunia');
  });

  it('does not stack extra blank lines next to existing ones', () => {
    const text = 'Satu\n\nDua';
    const r = insertImageMarkdown(text, 6, URL, 'x');
    expect(r.text).toBe(`Satu\n\n![x](${URL})\n\nDua`);
  });

  it('works at the start and the end', () => {
    expect(insertImageMarkdown('Isi', 0, URL, 'x').text).toBe(`![x](${URL})\n\nIsi`);
    const end = insertImageMarkdown('Isi', 3, URL, 'x');
    expect(end.text).toBe(`Isi\n\n![x](${URL})\n\n`);
    expect(end.cursor).toBe(end.text.length);
  });

  it('strips brackets from the alt text', () => {
    expect(insertImageMarkdown('', 0, URL, 'a [b]').text).toBe(`![a b](${URL})\n\n`);
  });
});

describe('altFromFileName', () => {
  it('turns a file name into words', () => {
    expect(altFromFileName('hero-banner_v2.png')).toBe('hero banner v2');
    expect(altFromFileName('.png')).toBe('Gambar');
  });
});
