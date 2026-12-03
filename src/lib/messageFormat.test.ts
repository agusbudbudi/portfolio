import { describe, expect, it } from 'vitest';
import { firstLink, parseInline, parseMessage, plainText } from './messageFormat';

const text = (t: string) => ({ type: 'text', text: t });
const link = (href: string) => ({ type: 'link', href });

describe('parseInline', () => {
  it('reads bold, italic, strike and code, nested too', () => {
    expect(parseInline('*a* **b** _c_ ~d~ `e`').filter((n) => n.type !== 'text').map((n) => n.type))
      .toEqual(['bold', 'bold', 'italic', 'strike', 'code']);
    expect(parseInline('*tebal _miring_*')).toEqual([{ type: 'bold', children: [text('tebal '), { type: 'italic', children: [text('miring')] }] }]);
  });

  it('leaves words, math and code contents alone', () => {
    for (const plain of ['user_id_baru', '2*3*4', '__init__', '* belum ditutup', 'a ~ b ~ c']) {
      expect(parseInline(plain)).toEqual([text(plain)]);
    }
    expect(parseInline('`*x*`')).toEqual([{ type: 'code', text: '*x*' }]);
    expect(parseInline('<b>x</b> javascript:alert(1)')).toEqual([text('<b>x</b> javascript:alert(1)')]);
  });

  it('links http(s) only, without formatting marks or punctuation around it', () => {
    expect(parseInline('cek https://example.com/a_b_c?x=1. ya')).toEqual([text('cek '), link('https://example.com/a_b_c?x=1'), text('. ya')]);
    expect(parseInline('*lihat https://example.com*')).toEqual([{ type: 'bold', children: [text('lihat '), link('https://example.com')] }]);
    const wiki = 'https://en.wikipedia.org/wiki/Test_(assessment)';
    expect(parseInline(`(lihat ${wiki}).`)[1]).toEqual(link(wiki));
  });
});

describe('parseMessage', () => {
  it('splits code blocks and quotes from text', () => {
    expect(parseMessage('Error:\n```json\n{"a": "*b*"}\n```\n> kata dokumentasi\nselesai')).toEqual([
      { type: 'text', children: [text('Error:')] },
      { type: 'code', text: '{"a": "*b*"}' },
      { type: 'quote', children: [text('kata dokumentasi')] },
      { type: 'text', children: [text('selesai')] },
    ]);
    expect(parseMessage('```belum ditutup')).toEqual([{ type: 'text', children: [text('```belum ditutup')] }]);
  });

  it('reads underline and lists, and leaves C++ and i++ alone', () => {
    expect(parseInline('++penting++')).toEqual([{ type: 'underline', children: [text('penting')] }]);
    expect(parseInline('i++ lalu C++')).toEqual([text('i++ lalu C++')]);
    expect(parseMessage('- satu\n- *dua*\n3. tiga\n4) empat\n-5 derajat')).toEqual([
      { type: 'bullet', items: [[text('satu')], [{ type: 'bold', children: [text('dua')] }]] },
      { type: 'ordered', start: 3, items: [[text('tiga')], [text('empat')]] },
      { type: 'text', children: [text('-5 derajat')] },
    ]);
  });

  it('gives previews plain text and skips links inside code', () => {
    expect(plainText('> *halo* `x`')).toBe('halo x');
    expect(firstLink('```\nhttp://localhost:3000\n``` `https://a.id` *https://b.id*')).toBe('https://b.id');
  });
});
