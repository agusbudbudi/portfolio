/** Alt text from a file name: "hero-banner_v2.png" → "hero banner v2". */
export function altFromFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return base.replace(/[[\]]/g, '') || 'Gambar';
}

/**
 * Puts `![alt](url)` at the cursor as a paragraph of its own (blank line
 * before and after), which is what makes the email render it full-bleed.
 * Returns the new text and where the cursor should go: just after the image.
 */
export function insertImageMarkdown(text: string, cursor: number, url: string, alt: string): { text: string; cursor: number } {
  const at = Math.max(0, Math.min(cursor, text.length));
  const before = text.slice(0, at).replace(/[ \t]+$/, '');
  const after = text.slice(at).replace(/^[ \t]+/, '');
  const image = `![${alt.replace(/[[\]]/g, '')}](${url})`;
  const lead = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail = after === '' ? '\n\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const head = `${before}${lead}${image}`;
  return { text: `${head}${trail}${after}`, cursor: head.length + trail.length };
}
