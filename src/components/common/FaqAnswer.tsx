import React from 'react';
import { Link } from 'react-router-dom';

// Renders an FAQ answer written in light markdown: paragraphs (blank line),
// line breaks, `-`/`1.` lists, **bold**, *italic*, `code`, [text](url) and
// bare https:// links. Hand-rolled instead of react-markdown so every landing
// stays light; React escapes all text, and only http(s)/mailto/same-site
// links become anchors.

type Block = { kind: 'p'; lines: string[] } | { kind: 'ul' | 'ol'; items: string[] };

const UL_RE = /^\s*[-*+]\s+(.*)$/;
const OL_RE = /^\s*\d+[.)]\s+(.*)$/;

function parseFaqBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  let current = null as Block | null;
  const flush = () => { if (current) blocks.push(current); current = null; };

  for (const raw of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    const ul = UL_RE.exec(line);
    const ol = ul ? null : OL_RE.exec(line);
    const kind = ul ? 'ul' : ol ? 'ol' : 'p';
    const text = (ul?.[1] ?? ol?.[1] ?? line).trim();
    if (current?.kind !== kind) { flush(); current = kind === 'p' ? { kind, lines: [] } : { kind, items: [] }; }
    if (current.kind === 'p') current.lines.push(text);
    else current.items.push(text);
  }
  flush();
  return blocks;
}

function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:)/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  if (href.startsWith('#')) return href;
  return null;
}

const LINK_CLASS = 'text-ld-violet underline underline-offset-2 hover:text-[#1f87e6]';

function renderLink(href: string, children: React.ReactNode, key: string): React.ReactNode {
  const safe = safeHref(href);
  if (!safe) return <React.Fragment key={key}>{children}</React.Fragment>;
  if (safe.startsWith('/')) return <Link key={key} to={safe} className={LINK_CLASS}>{children}</Link>;
  const external = !safe.startsWith('#');
  return (
    <a key={key} href={safe} className={LINK_CLASS} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

// code | bold | link | bare url | italic (*x* or _x_, not inside words)
const INLINE_RE = /`([^`\n]+)`|(\*\*|__)(.+?)\2|\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:!?)\]'"])|(^|[^\w*])\*([^*\n]+)\*(?![\w*])|(^|[^\w_])_([^_\n]+)_(?![\w_])/g;

function renderInline(text: string, keyPrefix = 'i'): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let n = 0;
  const re = new RegExp(INLINE_RE.source, 'g');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const key = `${keyPrefix}-${n++}`;
    let start = m.index;
    if (m[7] !== undefined || m[9] !== undefined) {
      // Italic: the captured prefix character is plain text, not part of the mark.
      start += (m[7] ?? m[9]).length;
    }
    if (start > last) out.push(text.slice(last, start));
    if (m[1] !== undefined) out.push(<code key={key} className="px-1 py-0.5 rounded bg-ld-cloud text-[0.9em]">{m[1]}</code>);
    else if (m[3] !== undefined) out.push(<strong key={key} className="font-semibold text-ld-graphite">{renderInline(m[3], key)}</strong>);
    else if (m[4] !== undefined) out.push(renderLink(m[5], renderInline(m[4], key), key));
    else if (m[6] !== undefined) out.push(renderLink(m[6], m[6], key));
    else if (m[8] !== undefined) out.push(<em key={key}>{renderInline(m[8], key)}</em>);
    else if (m[10] !== undefined) out.push(<em key={key}>{renderInline(m[10], key)}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const FaqAnswer: React.FC<{ markdown: string; className?: string }> = ({ markdown, className = '' }) => (
  <div className={`space-y-3 ${className}`}>
    {parseFaqBlocks(markdown).map((block, b) => {
      if (block.kind === 'p') {
        return (
          <p key={b} className="m-0">
            {block.lines.map((line, l) => (
              <React.Fragment key={l}>
                {l > 0 && <br />}
                {renderInline(line, `${b}-${l}`)}
              </React.Fragment>
            ))}
          </p>
        );
      }
      const List = block.kind;
      return (
        <List key={b} className={`m-0 pl-5 space-y-1 ${List === 'ul' ? 'list-disc' : 'list-decimal'}`}>
          {block.items.map((item, i) => <li key={i}>{renderInline(item, `${b}-${i}`)}</li>)}
        </List>
      );
    })}
  </div>
);

export default FaqAnswer;
