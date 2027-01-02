// Project thumbnails for /personal-portfolio (cards on home, /projects, case study headers).
//
//   npm run portfolio:thumbs              # every project below
//   npm run portfolio:thumbs -- testgen   # just one
//   npm run portfolio:thumbs -- --format=square   # one format only
//   npm run portfolio:thumbs -- testgen --bg=#ffffff --out=/tmp/try   # try a backdrop without touching public/
//   npm run portfolio:thumbs -- --bg=soft   # presets: dark (default), soft (light), bold (blue)
//
// Two formats per project:
//   <id>-thumb.webp   1600x1000, case study headers
//   <id>-square.webp  1200x1200 (1000 CSS px at 1.2x), the square media on home + /projects cards
//
// Each thumbnail is a 1600x1000 composition: a dark aurora backdrop, the product
// screenshot (scripts/portfolio-thumbs/src/<id>.png) in a browser frame, and a
// couple of feature chips. Rendered with the same Chrome/Playwright setup as
// og:build, then converted to WebP with cwebp (brew install webp).
//
// Cards show the image with object-cover, so keep everything that matters in
// the SAFE area: the centre 1200x900 (survives both the 16:9 home card and the
// roughly 6:5 /projects row).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = join(import.meta.dirname, '..', '..');
const SRC = join(import.meta.dirname, 'src');
const OUT = join(ROOT, 'public/personal-portfolio/img/banner');

type Box = { x: number; y: number };
/** Canvas size in CSS px, output scale, the browser window box, and (square only) where chips/panels go. */
type Format = {
  suffix: 'thumb' | 'square';
  w: number;
  h: number;
  scale: number;
  window: Box & { w: number };
  chips?: Box[];
  panels?: Box[];
  /** Centre of the address field, as a share of the window width (default: centred). */
  urlAt?: number;
};

const FORMATS: Format[] = [
  { suffix: 'thumb', w: 1600, h: 1000, scale: 1, window: { x: 240, y: 163, w: 1120 } },
  // Panel top right, window under it, chip over the window's bottom-left corner.
  // Same element sizes as the wide format, so text reads bigger in a card.
  {
    suffix: 'square',
    w: 1000,
    h: 1000,
    scale: 1.2,
    window: { x: 60, y: 330, w: 860 },
    chips: [{ x: 36, y: 800 }],
    panels: [{ x: 572, y: 72 }],
    urlAt: 0.4, // keep the address clear of the panel
  },
];

type Chip = { text: string; sub?: string; icon: keyof typeof ICONS; x: number; y: number };
type Tone = 'red' | 'honey' | 'violet' | 'green';
/** A bigger floating panel: icon + title, a few labelled rows, and a footer line. */
type Panel = {
  icon: keyof typeof ICONS;
  title: string;
  sub: string;
  items: { tone: Tone; label: string; text: string }[];
  footer: string;
  x: number;
  y: number;
  w: number;
};
/** `bg`: CSS background for the backdrop (default: DARK_AURORA; SOFT_WHITE for light cards, BOLD_BLUE for standalone images). */
/** `plain`: the screenshot alone, edge to edge at exactly 16:9 (the card's ratio); no frame, chips or panels
 *  (they stay in the entry so the framed look can come back by dropping the flag). Thumb format only. */
type Thumb = { id: string; url: string; bg?: string; plain?: boolean; chips: Chip[]; panels?: Panel[] };

// Custom duotone icons (48x48), drawn for these thumbnails: brand gradient body,
// white detail, one accent colour. Gradient ids are unique per icon.
const ICONS = {
  // Test case sheet: checked rows + green "passed" badge.
  cases: `
    <defs><linearGradient id="g-cases" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6cb8ff"/><stop offset="1" stop-color="#2f6bff"/></linearGradient></defs>
    <rect x="8" y="5" width="27" height="35" rx="6" fill="url(#g-cases)"/>
    <g fill="#fff"><circle cx="15" cy="14" r="2.6"/><circle cx="15" cy="22.5" r="2.6"/><circle cx="15" cy="31" r="2.6"/></g>
    <g fill="#fff" opacity="0.9"><rect x="20" y="12.6" width="10" height="2.8" rx="1.4"/>
      <rect x="20" y="21.1" width="8" height="2.8" rx="1.4"/><rect x="20" y="29.6" width="9" height="2.8" rx="1.4"/></g>
    <circle cx="35" cy="36" r="8.5" fill="#2EA043" stroke="#fff" stroke-width="2.5"/>
    <path d="M31.4 36.1l2.5 2.5 4.7-4.9" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  // Acceptance criteria clipboard under a magnifier, with a spark.
  analyzer: `
    <defs><linearGradient id="g-analyzer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9d8cff"/><stop offset="1" stop-color="#3b9eff"/></linearGradient></defs>
    <rect x="6" y="8" width="26" height="33" rx="6" fill="url(#g-analyzer)"/>
    <rect x="13" y="5" width="12" height="6.5" rx="3.2" fill="#fff" stroke="#c9b9ff" stroke-width="1.5"/>
    <g fill="#fff" opacity="0.9"><rect x="11" y="17" width="14" height="2.8" rx="1.4"/>
      <rect x="11" y="23.5" width="10" height="2.8" rx="1.4"/><rect x="11" y="30" width="12" height="2.8" rx="1.4"/></g>
    <circle cx="31" cy="30" r="8" fill="#fff" stroke="#F5B301" stroke-width="3.2"/>
    <path d="M36.8 35.8l5 5" stroke="#F5B301" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M39 6.5l1.3 3.4 3.4 1.3-3.4 1.3L39 15.9l-1.3-3.4-3.4-1.3 3.4-1.3Z" fill="#F5B301"/>`,
  // Test summary report: bar chart on a sheet, green check badge.
  summary: `
    <defs><linearGradient id="g-summary" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6cb8ff"/><stop offset="1" stop-color="#2f6bff"/></linearGradient></defs>
    <rect x="6" y="5" width="29" height="35" rx="6" fill="url(#g-summary)"/>
    <rect x="11" y="10" width="14" height="2.8" rx="1.4" fill="#fff" opacity="0.9"/>
    <g fill="#fff"><rect x="11" y="24" width="4.5" height="10" rx="1.5"/><rect x="18" y="18" width="4.5" height="16" rx="1.5"/>
      <rect x="25" y="21" width="4.5" height="13" rx="1.5" opacity="0.75"/></g>
    <circle cx="35" cy="36" r="8.5" fill="#2EA043" stroke="#fff" stroke-width="2.5"/>
    <path d="M31.4 36.1l2.5 2.5 4.7-4.9" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  // Booking calendar guarded by a shield: one slot, one booking.
  slot: `
    <defs><linearGradient id="g-slot" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9d8cff"/><stop offset="1" stop-color="#3b9eff"/></linearGradient></defs>
    <rect x="5" y="9" width="30" height="29" rx="6" fill="url(#g-slot)"/>
    <rect x="5" y="9" width="30" height="8" rx="4" fill="#fff" opacity="0.25"/>
    <g fill="#fff"><rect x="11" y="5.5" width="3" height="7" rx="1.5"/><rect x="26" y="5.5" width="3" height="7" rx="1.5"/></g>
    <g fill="#fff" opacity="0.9"><rect x="10" y="21" width="5" height="4" rx="1.2"/><rect x="17.5" y="21" width="5" height="4" rx="1.2"/>
      <rect x="10" y="28" width="5" height="4" rx="1.2"/></g>
    <path d="M35 24l8 3v6.5c0 5-3.5 8.3-8 9.5-4.5-1.2-8-4.5-8-9.5V27Z" fill="#F5B301" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M31.8 33.6l2.3 2.3 4.3-4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
} as const;

// Bold brand gradient: light sky blue top-left into deep blue/indigo bottom-right,
// with a soft white glow behind the window so the screenshot pops.
const BOLD_BLUE = [
  'radial-gradient(45% 55% at 20% 15%, rgba(255,255,255,0.28), rgba(255,255,255,0) 70%)',
  'radial-gradient(40% 50% at 90% 95%, rgba(91,91,255,0.45), rgba(91,91,255,0) 70%)',
  'linear-gradient(135deg, #5cb3ff 0%, #3b9eff 40%, #2f6bff 100%)',
].join(', ');

// Default backdrop: the same light cloud → lilac gradient as AgentsVisual and
// PipelineVisual, so every case study image reads as one set, separates from the
// white cards, and doesn't compete with the blue buttons. Elements keep a
// hairline border. (BOLD_BLUE suits standalone images like OG/social, not cards.)
const SOFT_WHITE = 'linear-gradient(135deg, #f6f8fa 0%, #e3f2ff 100%)';

// Dark aurora (default since the portfolio went dark, butternut.ai style): the
// same violet / pink / blue blobs as the page heroes (.pp-aurora in
// src/features/personal-portfolio/revamp/theme.css) on the card colour #0c0c10.
const DARK_AURORA = [
  'radial-gradient(38% 45% at 82% 18%, rgba(124,109,255,0.55), rgba(124,109,255,0) 70%)',
  'radial-gradient(30% 38% at 58% 0%, rgba(224,79,180,0.35), rgba(224,79,180,0) 70%)',
  'radial-gradient(40% 45% at 10% 100%, rgba(47,107,255,0.40), rgba(47,107,255,0) 70%)',
  'linear-gradient(180deg, #0c0c10 0%, #0c0c10 100%)',
].join(', ');

const TONES: Record<Tone, { bg: string; fg: string; dot: string }> = {
  red: { bg: '#FBE3E1', fg: '#B42318', dot: '#E5534B' },
  honey: { bg: '#FFF4D6', fg: '#8A5A00', dot: '#F5B301' },
  violet: { bg: '#E3F2FF', fg: '#1F6FD1', dot: '#3b9eff' },
  green: { bg: '#DAFBE1', fg: '#1A7F37', dot: '#2EA043' },
};

// Positions are the element's top-left in the 1600x1000 canvas; stay inside x 200..1400, y 50..950.
const THUMBS: Thumb[] = [
  {
    id: 'testgen',
    plain: true,
    url: 'testgen-diri.vercel.app',
    chips: [{ icon: 'cases', text: 'Positive · Negative · Edge', sub: 'Given / When / Then', x: 214, y: 676 }],
    panels: [
      {
        icon: 'analyzer',
        title: 'AC Analyzer',
        sub: 'Story reviewed before test design',
        // Illustrative findings, not from a real ticket.
        items: [
          { tone: 'honey', label: 'Ambiguous', text: '"Fast" has no target load time' },
          { tone: 'red', label: 'Missing', text: 'No error state when payment fails' },
          { tone: 'violet', label: 'Question', text: 'Can a member edit after approval?' },
        ],
        footer: '3 clarification questions drafted for the PM',
        x: 1000,
        y: 96,
        w: 392,
      },
    ],
  },
  {
    // Facts from the Mentor.QA case study (CaseStudyMentorQa.tsx): suite size, coverage, known gap.
    id: 'mentorqa',
    plain: true,
    url: 'mentorqa.com',
    chips: [{ icon: 'slot', text: 'Double booking blocked', sub: 'Unique slot index in the database', x: 214, y: 676 }],
    panels: [
      {
        icon: 'summary',
        title: 'Test summary',
        sub: 'Risk-based, before every release',
        items: [
          { tone: 'green', label: 'Passed', text: '185 unit tests across 25 files' },
          { tone: 'violet', label: 'Covered', text: 'Lessons, booking links, SEO' },
          { tone: 'honey', label: 'Gap', text: 'No end-to-end tests yet' },
        ],
        footer: 'Go, with the gaps written down',
        x: 1000,
        y: 96,
        w: 392,
      },
    ],
  },
  {
    // Facts from the SplitBill case study (caseStudies.ts): the split rules and settlement views.
    id: 'splitbill',
    plain: true,
    url: 'splitbill.my.id',
    chips: [{ icon: 'summary', text: 'Tax & service split fairly', sub: 'Equally or in proportion to items', x: 214, y: 676 }],
    panels: [
      {
        icon: 'analyzer',
        title: 'Where the math breaks',
        sub: 'The cases tested before anything else',
        items: [
          { tone: 'green', label: 'Covered', text: 'Tax and service on a shared bill' },
          { tone: 'violet', label: 'Covered', text: 'Settle in the fewest transfers' },
          { tone: 'honey', label: 'Limit', text: '1 free AI receipt scan a day' },
        ],
        footer: 'Every rupiah has to add up',
        x: 1000,
        y: 96,
        w: 392,
      },
    ],
  },
  {
    // Gous Studio landing page, screenshot only.
    id: 'gousstudio',
    plain: true,
    url: 'gousstudio',
    chips: [],
  },
  {
    // Internal Fit Hub console: the Jira key in src/agentic.png is blurred. Facts from the
    // Agentic QA case study (caseStudies.ts, evals of Nov 2026).
    id: 'agentic',
    plain: true,
    url: 'qa-console · bug report AI',
    chips: [{ icon: 'cases', text: '98% of drafted test cases accepted', sub: '106 cases, in QA review', x: 214, y: 676 }],
    panels: [
      {
        icon: 'analyzer',
        title: 'QA review gate',
        sub: 'A human signs off on every draft',
        items: [
          { tone: 'violet', label: '18 agents', text: 'One per STLC phase or step' },
          { tone: 'green', label: 'Precision', text: '80% on requirement questions' },
          { tone: 'honey', label: 'Autonomy', text: 'Raised only with eval data' },
        ],
        footer: '0 of 7 false "environment ready" verdicts',
        x: 1000,
        y: 96,
        w: 392,
      },
    ],
  },
];

const icon = (name: keyof typeof ICONS) => `<span class="icon"><svg viewBox="0 0 48 48">${ICONS[name]}</svg></span>`;

const chipHtml = (c: Chip) => `
  <div class="chip" style="left:${c.x}px;top:${c.y}px">
    ${icon(c.icon)}
    <span class="chip-text"><b>${c.text}</b>${c.sub ? `<small>${c.sub}</small>` : ''}</span>
  </div>`;

const panelHtml = (p: Panel) => `
  <div class="panel" style="left:${p.x}px;top:${p.y}px;width:${p.w}px">
    <div class="panel-head">${icon(p.icon)}<span class="chip-text"><b>${p.title}</b><small>${p.sub}</small></span></div>
    <ul>${p.items
      .map(
        (it) => `<li><span class="tag" style="background:${TONES[it.tone].bg};color:${TONES[it.tone].fg}">
          <i style="background:${TONES[it.tone].dot}"></i>${it.label}</span><span class="row-text">${it.text}</span></li>`,
      )
      .join('')}</ul>
    <div class="panel-foot">${p.footer}</div>
  </div>`;

// Plain thumbnail: the screenshot fills a 16:9 canvas, anchored to the top (where the app's header is).
const PLAIN = { w: 1600, h: 900 };
const plainHtml = (shot: string) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { margin: 0; padding: 0; }
  body { width: ${PLAIN.w}px; height: ${PLAIN.h}px; overflow: hidden; background: #0c0c10; }
  img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
</style></head><body><img src="${shot}"></body></html>`;

const html = (t: Thumb, shot: string, f: Format) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${f.w}px; height: ${f.h}px; overflow: hidden; position: relative;
    font-family: -apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif;
    background: ${t.bg ?? DARK_AURORA};
  }
  .window {
    position: absolute; left: ${f.window.x}px; top: ${f.window.y}px; width: ${f.window.w}px;
    border-radius: 18px; overflow: hidden; background: #fff;
    /* Soft, wide and tinted to the backdrop rather than grey. */
    box-shadow: 0 0 0 1px rgba(26,27,37,0.07), 0 40px 100px -30px rgba(10,40,90,0.24), 0 8px 24px -12px rgba(10,40,90,0.10);
  }
  .bar { position: relative; height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 18px; border-bottom: 1px solid #eceff3; }
  .bar i { width: 12px; height: 12px; border-radius: 50%; display: block; }
  /* Centred in the bar, like Safari. */
  .url { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 420px; height: 28px;
         border-radius: 14px; background: #f6f8fa; font-size: 13px; color: #666d80;
         display: flex; align-items: center; justify-content: center; gap: 7px; }
  .url svg { width: 12px; height: 12px; }
  .window img { display: block; width: 100%; }
  .chip, .panel {
    position: absolute; background: #fff; border-radius: 18px;
    box-shadow: 0 0 0 1px rgba(26,27,37,0.07), 0 30px 70px -24px rgba(10,40,90,0.24), 0 6px 18px -10px rgba(10,40,90,0.10);
  }
  .chip { display: flex; align-items: center; gap: 14px; padding: 16px 24px 16px 16px; }
  .icon { width: 56px; height: 56px; flex-shrink: 0; border-radius: 15px; display: grid; place-items: center;
          background: linear-gradient(145deg, #f4f9ff, #e3f2ff); box-shadow: inset 0 0 0 1px rgba(59,158,255,0.16); }
  .icon svg { width: 38px; height: 38px; }
  .chip-text { display: flex; flex-direction: column; gap: 3px; }
  .chip-text b { font-size: 19px; font-weight: 600; color: #1a1b25; letter-spacing: -0.01em; }
  .chip-text small { font-size: 14.5px; color: #666d80; }
  .panel { padding: 20px; display: flex; flex-direction: column; gap: 16px; }
  .panel-head { display: flex; align-items: center; gap: 14px; }
  .panel ul { list-style: none; display: flex; flex-direction: column; gap: 10px; }
  .panel li { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #f6f8fa; }
  .tag { flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600;
         padding: 4px 9px; border-radius: 999px; }
  .tag i { width: 7px; height: 7px; border-radius: 50%; display: block; }
  .row-text { font-size: 14.5px; color: #36394a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .panel-foot { font-size: 13.5px; color: #1A7F37; display: flex; align-items: center; gap: 7px; }
  .panel-foot::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #2EA043; }
  ${f.urlAt ? `.url { left: ${f.urlAt * 100}%; }` : ''}
</style></head><body>
  <div class="window">
    <div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i>
      <span class="url"><svg viewBox="0 0 24 24" fill="none" stroke="#818898" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>${t.url}</span></div>
    <img src="${shot}">
  </div>
  ${t.chips.map((c, i) => chipHtml({ ...c, ...f.chips?.[i] })).join('')}
  ${(t.panels ?? []).map((p, i) => panelHtml({ ...p, ...f.panels?.[i] })).join('')}
</body></html>`;

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = args.filter((a) => !a.startsWith('--'));
// --bg=soft | bold | dark picks a preset backdrop, anything else is used as CSS.
const BG_PRESETS: Record<string, string> = { soft: SOFT_WHITE, bold: BOLD_BLUE, dark: DARK_AURORA };
const bgFlag = flag('bg');
const bgOverride = bgFlag ? (BG_PRESETS[bgFlag] ?? bgFlag) : undefined;
const outDir = flag('out') ?? OUT;
const browser = await chromium.launch({ channel: process.env.OG_BROWSER_CHANNEL ?? 'chrome' });
const only_ = args.find((a) => a.startsWith('--format='))?.slice(9);
const tmp = join(tmpdir(), 'portfolio-thumbs');
mkdirSync(tmp, { recursive: true });
mkdirSync(outDir, { recursive: true });

for (const f of FORMATS) {
  if (only_ && only_ !== f.suffix) continue;
  const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: f.scale });
  for (const t of THUMBS) {
    if (only.length && !only.includes(t.id)) continue;
    if (t.plain && f.suffix !== 'thumb') continue;
    const shot = `data:image/png;base64,${readFileSync(join(SRC, `${t.id}.png`)).toString('base64')}`;
    await page.setViewportSize(t.plain ? { width: PLAIN.w, height: PLAIN.h } : { width: f.w, height: f.h });
    await page.setContent(t.plain ? plainHtml(shot) : html(bgOverride ? { ...t, bg: bgOverride } : t, shot, f), { waitUntil: 'load' });
    const png = join(tmp, `${t.id}-${f.suffix}.png`);
    await page.screenshot({ path: png });
    const out = join(outDir, `${t.id}-${f.suffix}.webp`);
    execFileSync('cwebp', ['-quiet', '-q', '82', png, '-o', out]);
    rmSync(png);
    console.log(`✓ ${out.replace(`${ROOT}/`, '')}`);
  }
  await page.close();
}
await browser.close();
