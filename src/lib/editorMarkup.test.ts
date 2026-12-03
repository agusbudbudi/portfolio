import { getSchema } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { EDITOR_EXTENSIONS } from './editorExtensions';
import { toDoc, toMarkup } from './editorMarkup';
import { plainText } from './messageFormat';

const text = (value: string, ...marks: string[]) => ({ type: 'text', text: value, marks: marks.map((type) => ({ type })) });
const paragraph = (...content: object[]) => ({ type: 'paragraph', content });

describe('editor markup', () => {
  it('survives a round trip', () => {
    for (const markup of [
      '*tebal* _miring_ ++garis++ ~coret~ `kode`',
      '*tebal _miring_*',
      '- satu\n- *dua*',
      '3. tiga\n4. empat',
      '> kutipan',
      'lihat:\n```\n{"a": "*b*"}\n```\nselesai',
      'baris satu\nbaris dua https://example.com/a_b',
    ]) {
      expect(toMarkup(toDoc(markup))).toBe(markup);
    }
  });

  it('builds documents the editor schema accepts', () => {
    const schema = getSchema(EDITOR_EXTENSIONS);
    for (const markup of ['', '*a `b` c*', '- *satu*\n1. dua', '> a\nb', '```\nx\n```', '++a ~b _c *d*_~++']) {
      const doc = schema.nodeFromJSON(toDoc(markup));
      expect(() => doc.check()).not.toThrow();
      expect(toMarkup(doc.toJSON())).toBe(toMarkup(toDoc(markup)));
    }
  });

  it('keeps quotes to plain lines, without stray ">" ones', () => {
    const schema = getSchema(EDITOR_EXTENSIONS);
    const quote = schema.nodes.blockquote;
    for (const inner of ['codeBlock', 'bulletList', 'blockquote']) {
      expect(quote.contentMatch.matchType(schema.nodes[inner])).toBeNull();
    }
    const doc = (...content: object[]) => ({ type: 'doc', content: [{ type: 'blockquote', content }] });
    expect(toMarkup(doc({ type: 'paragraph' }, paragraph(text('a')), { type: 'paragraph' }))).toBe('> a');
    expect(toMarkup(doc({ type: 'paragraph' }))).toBe('');
  });

  it('keeps formatting that covers only part of a word', () => {
    for (const content of [
      [text('un'), text('der', 'bold'), text('line')],
      [text('a', 'italic'), text('b')],
      [text('x'), text('y', 'underline')],
    ]) {
      const markup = toMarkup({ type: 'doc', content: [paragraph(...content)] });
      const [loaded] = toDoc(markup).content!;
      expect(loaded.content!.map((n) => [n.text, n.marks!.map((m) => m.type)])).toEqual(content.map((n) => [n.text, n.marks.map((m) => m.type)]));
      expect(plainText(markup)).toBe(content.map((n) => n.text).join(''));
    }
  });

  it('keeps spaces outside the marks and joins touching runs', () => {
    const doc = { type: 'doc', content: [paragraph(text('a'), text(' tebal ', 'bold'), text('miring', 'bold', 'italic'), text(' b'))] };
    expect(toMarkup(doc)).toBe('a *tebal _miring_* b');
  });

  it('drops empty list items and flattens nested ones', () => {
    const item = (...content: object[]) => ({ type: 'listItem', content });
    const doc = {
      type: 'doc',
      content: [{ type: 'bulletList', content: [item(paragraph(text('a')), { type: 'bulletList', content: [item(paragraph(text('b')))] }), item({ type: 'paragraph' })] }],
    };
    expect(toMarkup(doc)).toBe('- a\n- b');
    expect(toMarkup(toDoc(''))).toBe('');
  });
});
