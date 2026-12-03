// Slack-style message formatting. The body stays plain text in the database;
// this turns it into a small tree for rendering. Nothing is ever treated as HTML.
//
//   *bold* or **bold**   _italic_   ~strike~   `code`
//   ++underline++   ``` code block ```   > quote   - bullet   1. numbered
//   http(s) links

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'link'; href: string }
  | { type: 'code'; text: string }
  | { type: Mark; children: Inline[] };

type Mark = 'bold' | 'italic' | 'underline' | 'strike';

export type Block =
  | { type: 'code'; text: string }
  | { type: 'text' | 'quote'; children: Inline[] }
  | { type: 'bullet'; items: Inline[][] }
  | { type: 'ordered'; start: number; items: Inline[][] };

const count = (text: string, char: string) => text.split(char).length - 1;

// Punctuation right after a URL belongs to the sentence. A closing bracket does
// too, unless it pairs with one inside the URL (e.g. a Wikipedia title). So does
// a formatting mark that was opened before the URL ("*lihat https://x.id*").
function trimUrl(raw: string, before: string): string {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  let url = raw;
  for (;;) {
    const last = url.slice(-1);
    const open = last === ')' ? '(' : last === ']' ? '[' : null;
    const closesMark = '*_~+'.includes(last) && new RegExp(`(^|[^\\p{L}\\p{N}])[${last}](?!\\s)`, 'u').test(line);
    if ('.,!?;:'.includes(last) || closesMark || (open && count(url, last) > count(url, open))) url = url.slice(0, -1);
    else return url;
  }
}

// Opening mark not glued to a word, closing mark not followed by one, so
// snake_case and 2*3*4 stay as typed. No lookbehind: older iOS can't parse it.
const mark = (delimiter: string, one: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}${one}])${delimiter}(?![\\s${one}])([^\\n]*?[^\\s${one}])${delimiter}(?![\\p{L}\\p{N}${one}])`, 'u');

const MARKS = [
  { type: 'bold', pattern: mark('\\*\\*', '*') },
  { type: 'bold', pattern: mark('\\*', '*') },
  { type: 'italic', pattern: mark('_', '_') },
  { type: 'strike', pattern: mark('~', '~') },
  // Two plus signs, so "i++" and "C++" stay as typed.
  { type: 'underline', pattern: mark('\\+\\+', '+') },
] as const;

// Code spans and links are set aside as placeholders first, so nothing inside
// them is read as formatting. The two private-use characters are stripped from input.
const OPEN = '';
const CLOSE = '';
const PLACEHOLDER = new RegExp(`${OPEN}(\\d+)${CLOSE}`, 'g');

function fill(text: string, atoms: Inline[]): Inline[] {
  return text.split(PLACEHOLDER).flatMap((piece, i): Inline[] => {
    if (i % 2) return [atoms[Number(piece)]];
    return piece ? [{ type: 'text', text: piece }] : [];
  });
}

function emphasis(text: string, atoms: Inline[]): Inline[] {
  let best: { type: Mark; start: number; end: number; inner: string } | null = null;
  for (const { type, pattern } of MARKS) {
    const match = pattern.exec(text);
    if (!match) continue;
    const start = match.index + match[1].length;
    if (!best || start < best.start) best = { type, start, end: match.index + match[0].length, inner: match[2] };
  }
  if (!best) return fill(text, atoms);
  // The editor's separators around a mid-word mark have done their job.
  return [
    ...fill(text.slice(0, best.start).replace(/\u200B$/, ''), atoms),
    { type: best.type, children: emphasis(best.inner, atoms) },
    ...emphasis(text.slice(best.end).replace(/^\u200B/, ''), atoms),
  ];
}

export function parseInline(source: string): Inline[] {
  const text = source.split(OPEN).join('').split(CLOSE).join('');
  const atoms: Inline[] = [];
  const hold = (atom: Inline) => `${OPEN}${atoms.push(atom) - 1}${CLOSE}`;
  let masked = '';
  let last = 0;
  for (const match of text.matchAll(/`([^`\n]+)`|https?:\/\/[^\s<>"'`\u200B]+/g)) {
    masked += text.slice(last, match.index);
    if (match[1] !== undefined) {
      masked += hold({ type: 'code', text: match[1] });
      last = match.index + match[0].length;
    } else {
      const href = trimUrl(match[0], text.slice(0, match.index));
      masked += hold({ type: 'link', href });
      last = match.index + href.length;
    }
  }
  return emphasis(masked + text.slice(last), atoms);
}

const QUOTE = /^>[ \t]?/;
// A language name right after the opening fence is a habit from GitHub, not code.
const LANGUAGE = /^(js|jsx|ts|tsx|json|sql|bash|sh|html|css|xml|yaml|python|java|gherkin)\n/;

// "- " needs something after it, so a lone dash stays text.
const BULLET = /^[ \t]*[-*•][ \t]+(?=\S)/;
const ORDERED = /^[ \t]*(\d{1,3})[.)][ \t]+(?=\S)/;

type LineKind = 'text' | 'quote' | 'bullet' | 'ordered';

const kindOf = (line: string): LineKind =>
  QUOTE.test(line) ? 'quote' : BULLET.test(line) ? 'bullet' : ORDERED.test(line) ? 'ordered' : 'text';

const PREFIX = { text: null, quote: QUOTE, bullet: BULLET, ordered: ORDERED };

function textBlocks(text: string): Block[] {
  const groups: { kind: LineKind; start: number; lines: string[] }[] = [];
  for (const line of text.split('\n')) {
    const kind = kindOf(line);
    const prefix = PREFIX[kind];
    const value = prefix ? line.replace(prefix, '') : line;
    const current = groups[groups.length - 1];
    if (current?.kind === kind) current.lines.push(value);
    else groups.push({ kind, start: Number(ORDERED.exec(line)?.[1] ?? 1), lines: [value] });
  }
  return groups.flatMap(({ kind, start, lines }): Block[] => {
    if (kind === 'bullet') return [{ type: 'bullet', items: lines.map(parseInline) }];
    if (kind === 'ordered') return [{ type: 'ordered', start, items: lines.map(parseInline) }];
    const joined = lines.join('\n');
    return joined.trim() ? [{ type: kind, children: parseInline(joined) }] : [];
  });
}

export function parseMessage(body: string): Block[] {
  const blocks: Block[] = [];
  let last = 0;
  // Line breaks touching a fence belong to the fence, not to the text around it.
  const between = (text: string) => textBlocks(text.replace(/^\n/, '').replace(/\n$/, ''));
  for (const match of body.matchAll(/```([\s\S]*?)```/g)) {
    const code = match[1].replace(LANGUAGE, '').replace(/^\n/, '').replace(/\n$/, '');
    if (!code.trim()) continue;
    blocks.push(...between(body.slice(last, match.index)), { type: 'code', text: code });
    last = match.index + match[0].length;
  }
  blocks.push(...between(body.slice(last)));
  return blocks;
}

const inlineText = (nodes: Inline[]): string =>
  nodes.map((n) => (n.type === 'link' ? n.href : n.type === 'text' || n.type === 'code' ? n.text : inlineText(n.children))).join('');

/** The inline runs of a block; none for code. */
const runsOf = (block: Block): Inline[][] =>
  block.type === 'code' ? [] : 'items' in block ? block.items : [block.children];

/** Without the marks, for one-line previews. */
export function plainText(body: string): string {
  return parseMessage(body).map((b) => (b.type === 'code' ? b.text : runsOf(b).map(inlineText).join(', '))).join(' ');
}

function findLink(nodes: Inline[]): string | null {
  for (const node of nodes) {
    if (node.type === 'link') return node.href;
    if ('children' in node) {
      const found = findLink(node.children);
      if (found) return found;
    }
  }
  return null;
}

/** The link a preview is made for. Links inside code don't count. */
export function firstLink(body: string): string | null {
  for (const run of parseMessage(body).flatMap(runsOf)) {
    const found = findLink(run);
    if (found) return found;
  }
  return null;
}
