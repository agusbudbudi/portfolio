// Between the composer's editor document and the plain-text markup a message is
// stored as (see messageFormat.ts).
import type { JSONContent } from '@tiptap/core';
import { parseMessage, type Inline } from './messageFormat.js';

const DELIMITERS: Record<string, string> = { underline: '++', strike: '~', bold: '*', italic: '_', code: '`' };
const ORDER = Object.keys(DELIMITERS);
// A mark is only read when it doesn't touch a letter. Formatting part of a word
// is kept readable by an invisible separator, which the parser drops again.
const SEPARATOR = '\u200B';
const GLUED = /[\p{L}\p{N}]/u;

interface Run {
  text: string;
  marks: string[];
}

// The mark covering the longest stretch becomes the outer pair.
function wrap(runs: Run[]): string {
  const start = runs.findIndex((run) => run.marks.length > 0);
  if (start === -1) return runs.map((run) => run.text).join('');
  const extent = (mark: string) => {
    let end = start;
    while (end < runs.length && runs[end].marks.includes(mark)) end += 1;
    return end;
  };
  const mark = ORDER.filter((m) => runs[start].marks.includes(m)).sort((a, b) => extent(b) - extent(a))[0];
  const end = extent(mark);
  const inner = wrap(runs.slice(start, end).map((run) => ({ text: run.text, marks: run.marks.filter((m) => m !== mark) })));
  // Spaces move outside: "* tebal *" would not be read back as bold.
  const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner)!;
  const d = DELIMITERS[mark];
  const before = runs.slice(0, start).map((run) => run.text).join('') + lead;
  const after = trail + wrap(runs.slice(end));
  if (!core) return before + after;
  // Backticks are read anywhere.
  const glued = (char: string) => mark !== 'code' && (GLUED.test(char) || char === d[0]);
  return before + (glued(before.slice(-1)) ? SEPARATOR : '')
    + `${d}${core}${d}`
    + (glued(after.charAt(0)) ? SEPARATOR : '') + after;
}

/** One string per line (hard breaks split them; marks don't cross lines). */
function linesOf(node: JSONContent): string[] {
  const lines: Run[][] = [[]];
  for (const child of node.content ?? []) {
    if (child.type === 'hardBreak') lines.push([]);
    else if (child.text) lines[lines.length - 1].push({ text: child.text, marks: (child.marks ?? []).map((m) => m.type).filter((m) => m in DELIMITERS) });
  }
  return lines.map(wrap);
}

// Messages show one list level, so anything nested is listed flat.
function itemsOf(list: JSONContent): string[] {
  return (list.content ?? []).flatMap((item) => {
    const [first, ...rest] = item.content ?? [];
    const own = first ? linesOf(first).join(' ').trim() : '';
    return [
      ...(own ? [own] : []),
      ...rest.flatMap((child) => (child.type === 'bulletList' || child.type === 'orderedList' ? itemsOf(child) : linesOf(child))),
    ];
  });
}

function blockMarkup(node: JSONContent): string {
  switch (node.type) {
    case 'bulletList':
      return itemsOf(node).map((item) => `- ${item}`).join('\n');
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      return itemsOf(node).map((item, i) => `${start + i}. ${item}`).join('\n');
    }
    case 'blockquote': {
      // Blank lines at either end would show as a stray ">" in the message.
      const quoted = (node.content ?? []).map(blockMarkup).join('\n').trim();
      return quoted ? quoted.split('\n').map((line) => `> ${line}`).join('\n') : '';
    }
    case 'codeBlock': {
      const code = (node.content ?? []).map((child) => child.text ?? '').join('');
      return code.trim() ? `\`\`\`\n${code}\n\`\`\`` : '';
    }
    default:
      return linesOf(node).join('\n');
  }
}

export const toMarkup = (doc: JSONContent): string => (doc.content ?? []).map(blockMarkup).join('\n').trim();

function textNodes(nodes: Inline[], marks: string[] = []): { text: string; marks: string[] }[] {
  return nodes.flatMap((node) => {
    if (node.type === 'text') return [{ text: node.text, marks }];
    if (node.type === 'link') return [{ text: node.href, marks }];
    // The editor's code mark excludes all others.
    if (node.type === 'code') return [{ text: node.text, marks: ['code'] }];
    return textNodes(node.children, [...marks, node.type]);
  });
}

function paragraphs(nodes: Inline[]): JSONContent[] {
  const lines: JSONContent[][] = [[]];
  for (const { text, marks } of textNodes(nodes)) {
    text.split('\n').forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece) lines[lines.length - 1].push({ type: 'text', text: piece, marks: marks.map((type) => ({ type })) });
    });
  }
  return lines.map((content) => (content.length ? { type: 'paragraph', content } : { type: 'paragraph' }));
}

/** Loads a saved draft (or any markup) back into the editor. */
export function toDoc(markup: string): JSONContent {
  const content = parseMessage(markup).flatMap((block): JSONContent[] => {
    if (block.type === 'code') return [{ type: 'codeBlock', content: [{ type: 'text', text: block.text }] }];
    if (!('items' in block)) {
      return block.type === 'quote' ? [{ type: 'blockquote', content: paragraphs(block.children) }] : paragraphs(block.children);
    }
    const items = block.items.map((item) => ({ type: 'listItem', content: paragraphs(item) }));
    return [block.type === 'bullet'
      ? { type: 'bulletList', content: items }
      : { type: 'orderedList', attrs: { start: block.start }, content: items }];
  });
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}
