import React from 'react';
import { Copy } from 'lucide-react';
import { parseMessage, type Inline } from '../../../lib/messageFormat';
import { useSnackbarStore } from '../../../store/useSnackbarStore';

const TEXT = 'm-0 text-sm leading-relaxed text-ld-graphite whitespace-pre-wrap [overflow-wrap:anywhere]';

function inline(nodes: Inline[]): React.ReactNode {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'link':
        return <a key={i} href={node.href} target="_blank" rel="noopener noreferrer nofollow" className="text-ld-violet underline">{node.href}</a>;
      case 'code':
        return <code key={i} className="px-1 py-px rounded border border-solid border-ld-frost bg-ld-cloud font-ld-mono text-[13px] text-ld-onyx">{node.text}</code>;
      case 'bold':
        return <strong key={i} className="font-semibold text-ld-onyx">{inline(node.children)}</strong>;
      case 'italic':
        return <em key={i}>{inline(node.children)}</em>;
      case 'underline':
        return <u key={i}>{inline(node.children)}</u>;
      case 'strike':
        return <s key={i}>{inline(node.children)}</s>;
      default:
        return <React.Fragment key={i}>{node.text}</React.Fragment>;
    }
  });
}

const CodeBlock: React.FC<{ text: string }> = ({ text }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const copy = () => {
    navigator.clipboard.writeText(text).then(
      () => showSnackbar('Kode disalin.', 'success'),
      () => showSnackbar('Gagal menyalin.', 'error'),
    );
  };
  return (
    <div className="group/code relative min-w-0">
      {/* Scrolls sideways: wrapping would mangle logs and JSON. */}
      <pre tabIndex={0} aria-label="Blok kode" className="m-0 max-w-full overflow-x-auto rounded-lg border border-solid border-ld-frost bg-ld-cloud py-2 pl-3 pr-11 font-ld-mono text-[13px] leading-relaxed text-ld-onyx">
        <code>{text}</code>
      </pre>
      {/* Always there on touch; on hover or keyboard focus with a mouse. */}
      <button type="button" onClick={copy} aria-label="Salin kode" title="Salin kode" className="absolute top-1 right-1 w-8 h-8 flex items-center justify-center rounded-md border border-solid border-ld-frost bg-white text-ld-slate cursor-pointer hover:text-ld-violet [@media(hover:hover)]:opacity-0 group-hover/code:opacity-100 focus-visible:opacity-100">
        <Copy size={14} aria-hidden="true" />
      </button>
    </div>
  );
};

/** A message's text with its formatting. */
const MessageBody: React.FC<{ body: string }> = ({ body }) => (
  <div className="flex min-w-0 flex-col gap-1">
    {parseMessage(body).map((block, i) => {
      if (block.type === 'code') return <CodeBlock key={i} text={block.text} />;
      if (block.type === 'quote') {
        return <blockquote key={i} className={`${TEXT} border-0 border-l-[3px] border-solid border-ld-ash pl-2.5`}>{inline(block.children)}</blockquote>;
      }
      if (block.type === 'bullet' || block.type === 'ordered') {
        const items = block.items.map((item, n) => <li key={n} className={TEXT}>{inline(item)}</li>);
        return block.type === 'bullet'
          ? <ul key={i} className="m-0 pl-5 list-disc">{items}</ul>
          : <ol key={i} start={block.start} className="m-0 pl-5 list-decimal">{items}</ol>;
      }
      return <p key={i} className={TEXT}>{inline(block.children)}</p>;
    })}
  </div>
);

export default MessageBody;
