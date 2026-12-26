// Renders a broadcast email: markdown body inside a fixed Mentor.QA layout,
// with inline styles (email clients drop <style> blocks unevenly), a hidden
// preheader, an optional CTA button and the unsubscribe footer. Pure: no env,
// no network, so it is unit tested and reused by the admin preview.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** One learner's progress in the campaign's course (articles marked done). */
export interface CourseProgressVars {
  title: string;
  done: number;
  total: number;
}

export interface EmailRecipientVars {
  name: string;
  /** Set when the campaign's segment names one course. */
  course?: CourseProgressVars;
}

export interface RenderEmailInput {
  subject: string;
  preheader: string;
  bodyMd: string;
  ctaLabel?: string;
  ctaUrl?: string;
  /** Goes into utm_campaign. */
  campaignSlug: string;
  recipient: EmailRecipientVars;
  /**
   * Prebuilt body (service emails with cards, steps, lists): used instead of
   * bodyMd (pass an empty string); bodyText is its plain-text part.
   * The caller escapes every dynamic value.
   */
  bodyHtml?: string;
  bodyText?: string;
  /** Absolute https URLs. */
  unsubscribeUrl: string;
  siteUrl: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export const COLORS = {
  brand: '#3b9eff',
  /** Gradient end, as on the site's blue CTA bands (from-ld-violet to-[#1f87e6]). */
  brandDeep: '#1f87e6',
  ink: '#1a1b25',
  body: '#36394a',
  muted: '#666d80',
  border: '#eceff3',
  canvas: '#f6f8fa',
};

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const UTM_HOSTS = new Set(['mentorqa.com', 'www.mentorqa.com']);

/** Adds utm_* to links that point at our own site; other links stay untouched. */
export function withUtm(url: string, campaignSlug: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!UTM_HOSTS.has(parsed.hostname)) return url;
  const set = (k: string, v: string) => { if (!parsed.searchParams.has(k)) parsed.searchParams.set(k, v); };
  set('utm_source', 'email');
  set('utm_medium', 'broadcast');
  set('utm_campaign', campaignSlug);
  return parsed.toString();
}

/**
 * First word of the Google display name. Login stores the email as the name
 * when Google sends none, so an address falls back to a neutral greeting.
 */
export function firstNameOf(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.includes('@')) return 'teman';
  return trimmed.split(/\s+/)[0];
}

const MD_SPECIAL = /[\\`*_{}[\]()#+\-.!|<>~]/g;
const escapeMarkdown = (s: string) => s.replace(MD_SPECIAL, (c) => `\\${c}`);

export function coursePercent(course: CourseProgressVars): number {
  return course.total > 0 ? Math.min(100, Math.round((course.done / course.total) * 100)) : 0;
}

const progressSentence = (c: CourseProgressVars) => `${c.done} dari ${c.total} materi selesai (${coursePercent(c)}%)`;

/**
 * Replaces {{first_name}} / {{name}} and the inline course variables;
 * `escape` keeps a name or course title from adding markdown. Leaves
 * {{course_progress}} alone: renderEmail turns it into a card (or a line in
 * the plain-text part). Course variables without course data become empty;
 * validation keeps that from being saved.
 */
export function fillVars(template: string, recipient: EmailRecipientVars, escape: (s: string) => string = (s) => s): string {
  const c = recipient.course;
  const vars: Record<string, string> = {
    first_name: firstNameOf(recipient.name),
    name: recipient.name.includes('@') ? 'teman' : recipient.name.trim() || 'teman',
    course_title: c?.title ?? '',
    course_done: c ? String(c.done) : '',
    course_total: c ? String(c.total) : '',
    course_percent: c ? `${coursePercent(c)}%` : '',
  };
  return template.replace(
    /\{\{\s*(first_name|name|course_title|course_done|course_total|course_percent)\s*\}\}/g,
    (_, key: string) => escape(vars[key]),
  );
}

const PROGRESS_TOKEN_RE = /\{\{\s*course_progress\s*\}\}/g;

/** Plain-text stand-in for the progress card. */
export function fillProgressText(text: string, course: CourseProgressVars | undefined): string {
  return text.replace(PROGRESS_TOKEN_RE, course ? `Progres ${course.title}: ${progressSentence(course)}` : '');
}

/**
 * The progress card: label, "5 dari 9 materi selesai", percent and a bar.
 * Tables and a percent-width cell, since email clients drop flex and most
 * of CSS layout.
 */
export function progressCardHtml(course: CourseProgressVars): string {
  const pct = coursePercent(course);
  const track = '#dfe3e8';
  const bar = pct <= 0
    ? `<td style="height:8px;background:${track};border-radius:99px;font-size:0;line-height:0">&nbsp;</td>`
    : pct >= 100
      ? `<td style="height:8px;background:${COLORS.brand};border-radius:99px;font-size:0;line-height:0">&nbsp;</td>`
      : `<td width="${pct}%" style="width:${pct}%;height:8px;background:${COLORS.brand};border-radius:99px 0 0 99px;font-size:0;line-height:0">&nbsp;</td>
          <td style="height:8px;background:${track};border-radius:0 99px 99px 0;font-size:0;line-height:0">&nbsp;</td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.canvas}" style="margin:0 0 16px;background:${COLORS.canvas};border:1px solid ${COLORS.border};border-radius:12px">
  <tr><td style="padding:16px 18px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td style="font-size:13px;line-height:1.4;font-weight:600;color:${COLORS.muted}">Progres ${escapeHtml(course.title)}</td>
        <td align="right" style="font-size:13px;line-height:1.4;font-weight:700;color:${COLORS.brand}">${pct}%</td>
      </tr>
    </table>
    <p style="margin:6px 0 12px;font-size:22px;line-height:1.3;font-weight:700;color:${COLORS.ink}">${course.done} <span style="font-size:15px;font-weight:500;color:${COLORS.muted}">dari ${course.total} materi selesai</span></p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate">
      <tr>
          ${bar}
      </tr>
    </table>
  </td></tr>
</table>`;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function markdownComponents(): Components {
  const p = { margin: '0 0 16px', fontSize: '15px', lineHeight: '1.65', color: COLORS.body };
  const heading = (size: string) => ({ margin: '24px 0 12px', fontSize: size, lineHeight: '1.3', color: COLORS.ink, fontWeight: 600 });
  return {
    p: ({ children }) => createElement('p', { style: p }, children),
    h1: ({ children }) => createElement('h1', { style: heading('22px') }, children),
    h2: ({ children }) => createElement('h2', { style: heading('19px') }, children),
    h3: ({ children }) => createElement('h3', { style: heading('16px') }, children),
    a: ({ children, href }) => createElement('a', { href, style: { color: COLORS.brand, textDecoration: 'underline' } }, children),
    ul: ({ children }) => createElement('ul', { style: { margin: '0 0 16px', paddingLeft: '22px', color: COLORS.body } }, children),
    ol: ({ children }) => createElement('ol', { style: { margin: '0 0 16px', paddingLeft: '22px', color: COLORS.body } }, children),
    li: ({ children }) => createElement('li', { style: { margin: '0 0 6px', fontSize: '15px', lineHeight: '1.6' } }, children),
    blockquote: ({ children }) =>
      createElement('blockquote', { style: { margin: '0 0 16px', padding: '4px 16px', borderLeft: `3px solid ${COLORS.brand}`, color: COLORS.muted } }, children),
    code: ({ children }) =>
      createElement('code', { style: { fontFamily: 'Menlo, Consolas, monospace', fontSize: '13px', background: COLORS.canvas, padding: '2px 4px', borderRadius: '4px' } }, children),
    hr: () => createElement('hr', { style: { border: 'none', borderTop: `1px solid ${COLORS.border}`, margin: '24px 0' } }),
    img: ({ src, alt }) =>
      // Inline image inside a sentence; a standalone one goes full-bleed.
      createElement('img', { src, alt: alt ?? '', style: { maxWidth: '100%', height: 'auto', verticalAlign: 'middle' } }),
    // Raw HTML in the markdown is not rendered (react-markdown default).
  };
}

const FULL_BLEED_TAG = 'email-full-bleed';
const PROGRESS_TAG = 'email-course-progress';
const COLUMN_WIDTH = 480;
const SIDE_PADDING = 24;

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const isBlank = (n: HastNode) => n.type === 'text' && !String((n as { value?: string }).value ?? '').trim();

/**
 * Rehype plugin: a top-level paragraph that holds only an image becomes a
 * marker element, which bodyRows() turns into a full-bleed row. Only the
 * root's own children: an image inside a list item or quote stays inline,
 * since splitting there would cut the list or quote across table rows.
 * Runs before react-markdown's own URL check, so the src is sanitized here.
 */
function markFullBleedImages() {
  return (tree: HastNode) => {
    tree.children = (tree.children ?? []).map((node) => {
      if (node.type !== 'element' || node.tagName !== 'p') return node;
      const kids = (node.children ?? []).filter((k) => !isBlank(k));
      // {{course_progress}} alone in its paragraph: the progress card.
      if (kids.length === 1 && kids[0].type === 'text' && /^\{\{\s*course_progress\s*\}\}$/.test(String((kids[0] as { value?: string }).value ?? '').trim())) {
        return { type: 'element', tagName: PROGRESS_TAG, properties: {}, children: [] };
      }
      const img = kids.length === 1 && kids[0].type === 'element' && kids[0].tagName === 'img' ? kids[0] : null;
      if (!img) return node;
      const src = defaultUrlTransform(String(img.properties?.src ?? ''));
      if (!src) return node;
      return {
        type: 'element',
        tagName: FULL_BLEED_TAG,
        properties: { dataSrc: src, dataAlt: String(img.properties?.alt ?? '') },
        children: [],
      };
    });
  };
}

function renderMarkdown(markdown: string, campaignSlug: string): string {
  const tree: ReactNode = createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [markFullBleedImages],
    components: markdownComponents(),
    urlTransform: (url: string) => withUtm(defaultUrlTransform(url), campaignSlug),
    children: markdown,
  });
  return renderToStaticMarkup(tree);
}

/**
 * The body as table rows: text in padded rows, and every image that stands
 * alone in its paragraph in a row of its own with no padding, so it spans
 * the whole column. Negative margins would be simpler but Gmail and Outlook
 * drop them. The CTA goes in the last text row.
 */
export function bodyRows(markdown: string, campaignSlug: string, cta: string, course?: CourseProgressVars): string {
  const progress = course ? progressCardHtml(course) : '';
  // A token left inside a sentence (not on its own line) is dropped.
  const html = renderMarkdown(markdown, campaignSlug)
    .replaceAll(`<${PROGRESS_TAG}></${PROGRESS_TAG}>`, progress)
    .replace(PROGRESS_TOKEN_RE, '');
  const marker = new RegExp(`<${FULL_BLEED_TAG} data-src="([^"]*)" data-alt="([^"]*)"></${FULL_BLEED_TAG}>`, 'g');
  const rows: string[] = [];
  let last = 0;
  let afterImage = false;
  const textRow = (chunk: string, isLast: boolean) => {
    if (!chunk.trim() && !isLast) return;
    const top = rows.length === 0 ? 32 : afterImage ? 24 : 0;
    const bottom = isLast ? 16 : 0;
    rows.push(`<tr><td style="padding:${top}px ${SIDE_PADDING}px ${bottom}px">${chunk}</td></tr>`);
    afterImage = false;
  };
  for (const m of html.matchAll(marker)) {
    textRow(html.slice(last, m.index), false);
    // Attribute values are already HTML-escaped by React.
    const [, src, alt] = m;
    // Space below the image only when text follows; the next text row adds it.
    rows.push(`<tr><td style="padding:0;line-height:0;font-size:0">
          <img src="${src}" alt="${alt}" width="${COLUMN_WIDTH}" style="display:block;border:0;width:100%;max-width:${COLUMN_WIDTH}px;height:auto">
        </td></tr>`);
    afterImage = true;
    last = m.index + m[0].length;
  }
  const tail = html.slice(last) + cta;
  if (tail.trim()) textRow(tail, true);
  else rows.push('<tr><td style="padding:0 0 16px;line-height:0;font-size:0">&nbsp;</td></tr>');
  return rows.join('\n');
}

/** Readable plain-text alternative of the markdown body. */
export function markdownToText(markdown: string, campaignSlug: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text: string, url: string) => `${text} (${withUtm(url, campaignSlug)})`)
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(?<![*\w])[*_](?!\s)(.+?)(?<!\s)[*_](?![*\w])/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|<>~])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function renderEmail(input: RenderEmailInput): RenderedEmail {
  const subject = fillProgressText(fillVars(input.subject, input.recipient), input.recipient.course);
  const preheader = fillProgressText(fillVars(input.preheader, input.recipient), input.recipient.course);
  const bodyMd = fillVars(input.bodyMd, input.recipient, escapeMarkdown);
  const bodyText = fillProgressText(fillVars(input.bodyMd, input.recipient), input.recipient.course);
  const ctaUrl = input.ctaUrl ? withUtm(input.ctaUrl, input.campaignSlug) : undefined;
  const privacyUrl = `${input.siteUrl}/kebijakan-privasi`;
  const termsUrl = `${input.siteUrl}/syarat-ketentuan`;
  // Questions go to the FAQ page (it links to WhatsApp), not to a reply.
  const faqUrl = withUtm(`${input.siteUrl}/faq`, input.campaignSlug);
  const logoUrl = `${input.siteUrl}/shared/img/mentor-logo-email.png`;
  const pixelsUrl = `${input.siteUrl}/shared/img/email-header-pixels.png`;
  const homeUrl = escapeHtml(withUtm(input.siteUrl, input.campaignSlug));

  const cta = input.ctaLabel && ctaUrl
    ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:8px auto 24px">
  <tr><td style="border-radius:10px;background:${COLORS.brand}">
    <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${escapeHtml(input.ctaLabel)}</a>
  </td></tr>
</table>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.canvas}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>
<!-- One phone-width column (480px), centered, no card border or rounded corners:
     brand band, white body, then the footer on the page background. -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.canvas}" style="font-family:${FONT};background:${COLORS.canvas}">
  <tr><td align="center" style="padding:0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px">
      <tr><td bgcolor="${COLORS.brand}" style="background-color:${COLORS.brand};background-image:linear-gradient(135deg,${COLORS.brand} 0%,${COLORS.brandDeep} 100%)">
        <!-- Brand band: logo left, pixel mosaic right (PNG of the site's PixelMosaic, white variant). -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td valign="middle" style="padding:28px 0 28px 24px">
              <a href="${homeUrl}" style="text-decoration:none">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td width="40" height="40" align="center" valign="middle" bgcolor="#ffffff" style="width:40px;height:40px;background-color:#ffffff;border-radius:10px">
                      <img src="${escapeHtml(logoUrl)}" width="28" height="28" alt="" style="display:block;border:0;width:28px;height:28px">
                    </td>
                    <td valign="middle" style="padding-left:10px;font-family:${FONT};font-size:18px;font-weight:700;letter-spacing:-0.01em;color:#ffffff">Mentor.QA</td>
                  </tr>
                </table>
              </a>
            </td>
            <td align="right" valign="top" width="140" style="width:140px;padding:0;line-height:0;font-size:0">
              <img src="${escapeHtml(pixelsUrl)}" width="140" height="104" alt="" style="display:block;border:0;width:140px;height:104px">
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${input.bodyHtml !== undefined
          ? `<tr><td style="padding:32px ${SIDE_PADDING}px 16px">${input.bodyHtml}${cta}</td></tr>`
          : bodyRows(bodyMd, input.campaignSlug, cta, input.recipient.course)}
        </table>
      </td></tr>
      <tr><td align="center" style="padding:24px 24px 32px;font-size:12px;line-height:1.6;color:${COLORS.muted};text-align:center">
        Kamu menerima email ini karena terdaftar di Mentor.QA. Ada pertanyaan? Cek <a href="${escapeHtml(faqUrl)}" style="color:${COLORS.muted}">FAQ</a>.<br>
        <a href="${escapeHtml(termsUrl)}" style="color:${COLORS.muted}">Syarat &amp; Ketentuan</a> &middot;
        <a href="${escapeHtml(privacyUrl)}" style="color:${COLORS.muted}">Kebijakan Privasi</a> &middot;
        <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:${COLORS.muted}">Berhenti berlangganan</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    input.bodyHtml !== undefined ? (input.bodyText ?? '') : markdownToText(bodyText, input.campaignSlug),
    input.ctaLabel && ctaUrl ? `${input.ctaLabel}: ${ctaUrl}` : '',
    '---',
    `Kamu menerima email ini karena terdaftar di Mentor.QA. Ada pertanyaan? Cek FAQ: ${faqUrl}`,
    `Syarat & Ketentuan: ${termsUrl}`,
    `Kebijakan Privasi: ${privacyUrl}`,
    `Berhenti berlangganan: ${input.unsubscribeUrl}`,
  ].filter(Boolean).join('\n\n');

  return { subject, html, text };
}
