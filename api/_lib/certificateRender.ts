// Renders a Certificate of Completion to PNG / PDF / Open Graph image.
// One renderer for every format so the download, the LinkedIn preview and the
// print copy are identical: React elements → satori (SVG, text as paths) →
// resvg (PNG) → pdf-lib (one A4 landscape page). Design: Design canvas page
// "Certificate of Completion" (QA Simulator dark, QA Course light).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement as h, type CSSProperties, type ReactNode } from 'react';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { PDFDocument } from 'pdf-lib';
import QRCode from 'qrcode';
import type { CertificateKind, PublicCertificate } from '../../src/types/certificate.js';
import { certificatePath, credentialId } from '../../src/lib/certificate.js';
import { SITE_URL } from '../../src/lib/pageSeo.js';

/** "mentorqa.com": the host as printed on the certificate. */
export const SITE_HOST = new URL(SITE_URL).host.replace(/^www\./, '');

// A4 landscape at 96 dpi: the layout grid. Print output is scaled from it.
const W = 1123;
const H = 794;
const OG_W = 1200;
const OG_H = 627;

// ---- Fonts (bundled via includeFiles; static TTF: satori and resvg both need it) ----

const FONT_DIR = path.join(process.cwd(), 'api', '_assets', 'fonts');
const FONT_FILES = {
  interRegular: 'Inter-Regular.ttf',
  interMedium: 'Inter-Medium.ttf',
  interSemiBold: 'Inter-SemiBold.ttf',
  monoRegular: 'IBMPlexMono-Regular.ttf',
  monoMedium: 'IBMPlexMono-Medium.ttf',
} as const;

// The official Mentor.QA logo (blue rounded square, white monogram), as PNG:
// satori renders PNG/JPEG/SVG images, not WebP.
const LOGO_FILE = path.join(process.cwd(), 'api', '_assets', 'mentor-logo.png');
let logoCache: string | null = null;
function logo(): string {
  if (!logoCache) logoCache = `data:image/png;base64,${readFileSync(LOGO_FILE).toString('base64')}`;
  return logoCache;
}
const logoImg = (size: number, radius = size * 0.22) =>
  h('img', { src: logo(), width: size, height: size, style: { width: size, height: size, borderRadius: radius } });

let fontCache: Record<keyof typeof FONT_FILES, Buffer> | null = null;
function fonts() {
  if (!fontCache) {
    fontCache = Object.fromEntries(
      Object.entries(FONT_FILES).map(([key, file]) => [key, readFileSync(path.join(FONT_DIR, file))])
    ) as Record<keyof typeof FONT_FILES, Buffer>;
  }
  return fontCache;
}

function satoriFonts() {
  const f = fonts();
  return [
    { name: 'Inter', data: f.interRegular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: f.interMedium, weight: 500 as const, style: 'normal' as const },
    { name: 'Inter', data: f.interSemiBold, weight: 600 as const, style: 'normal' as const },
    { name: 'IBM Plex Mono', data: f.monoRegular, weight: 400 as const, style: 'normal' as const },
    { name: 'IBM Plex Mono', data: f.monoMedium, weight: 500 as const, style: 'normal' as const },
  ];
}

// ---- Themes ----

interface Theme {
  paper: string;
  ink: string;
  ink2: string;
  muted: string;
  rule: string;
}

// QA Simulator = dark, QA Course = light (decided 2026-12-10).
const THEMES: Record<CertificateKind, Theme> = {
  simulator: { paper: '#1a1b25', ink: '#ffffff', ink2: '#e3f2ff', muted: '#a4abb8', rule: '#3a3d50' },
  course: { paper: '#ffffff', ink: '#1a1b25', ink2: '#36394a', muted: '#666d80', rule: '#cdd2d9' },
};
const ACCENT = '#3b9eff';
const MONO = 'IBM Plex Mono';

// ---- Pieces ----

type Style = CSSProperties;
const div = (style: Style, ...children: ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...children);
const text = (style: Style, value: ReactNode) => h('div', { style: { display: 'flex', ...style } }, value);

const checkPath = 'M5 12.5l4.5 4.5L19 7.5';
const checkIcon = (size: number, stroke: string, width: number) =>
  h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none' },
    h('path', { d: checkPath, stroke, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' }));

/** Small seeded PRNG so a certificate's mosaic is stable across renders. */
function seeded(seed: string) {
  let x = 2166136261;
  for (const ch of seed) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

/** Pixel mosaic, densest at the top-right corner (the brand's one ornament). */
function mosaic(seed: string, color: string, cols = 7, rows = 5, size = 12, gap = 6) {
  const rand = seeded(seed);
  const rowEls: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const cells: ReactNode[] = [];
    for (let c = 0; c < cols; c++) {
      const d = (cols - 1 - c) / cols + r / rows;
      const on = rand() < 1.15 - d * 0.75;
      const opacity = [0.18, 0.3, 0.45, 0.65, 0.9][Math.floor(rand() * 5)] * Math.max(0.25, 1 - d * 0.5);
      cells.push(h('div', {
        key: c,
        style: { width: size, height: size, borderRadius: 2, backgroundColor: on ? color : 'transparent', opacity: on ? opacity : 1 },
      }));
    }
    rowEls.push(h('div', { key: r, style: { display: 'flex', gap } }, ...cells));
  }
  return h('div', { style: { display: 'flex', flexDirection: 'column', gap } }, ...rowEls);
}

/**
 * The seal, drawn with boxes (satori renders no SVG <text>): gradient disc,
 * two hairline rings, the Mentor.QA logo on a white tile, and the ring label
 * set letter by letter around the circle.
 */
function seal(year: string) {
  const label = `MENTOR.QA · VERIFIED COMPLETION · ${year} · `;
  const radius = 56;
  const step = 360 / label.length;
  const letters = Array.from(label).map((ch, i) =>
    h('div', {
      key: i,
      style: {
        position: 'absolute', left: 69, top: 68, width: 12, height: 14,
        display: 'flex', justifyContent: 'center',
        fontFamily: MONO, fontSize: 10.5, fontWeight: 500, color: '#ffffff', lineHeight: 1,
        transform: `rotate(${(i * step).toFixed(2)}deg) translateY(-${radius - 2}px)`,
      },
    }, ch === ' ' ? '\u00a0' : ch));
  const ring = (size: number) => div({
    position: 'absolute', left: 75 - size / 2, top: 75 - size / 2, width: size, height: size,
    borderRadius: 999, border: '1px solid rgba(255,255,255,0.35)',
  });
  return div({ position: 'relative', width: 150, height: 150 },
    div({ position: 'absolute', left: 3, top: 3, width: 144, height: 144, borderRadius: 999, backgroundImage: 'linear-gradient(135deg, #5cb0ff, #1a74d4)' }),
    ring(132),
    ring(88),
    ...letters,
    div({ position: 'absolute', left: 55, top: 55, width: 40, height: 40, borderRadius: 10, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
      logoImg(32, 7)));
}

/** Long names step down so they stay on one or two lines. */
function nameSize(name: string): number {
  if (name.length <= 22) return 62;
  if (name.length <= 30) return 54;
  if (name.length <= 40) return 46;
  return 40;
}

export function formatIssued(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
}

function statLine(cert: PublicCertificate): string {
  const s = cert.snapshot;
  if (cert.kind === 'simulator') {
    const parts = [s.assignmentCount ? `${s.assignmentCount} assignments` : null, `${s.items.length} phases`];
    return parts.filter(Boolean).join(' · ');
  }
  const parts = [
    s.lessonCount ? `${s.lessonCount} lessons` : null,
    s.missionCount ? `${s.missionCount} missions` : null,
    s.estimatedHours ? `±${s.estimatedHours} hours` : null,
  ];
  return parts.filter(Boolean).join(' · ');
}

export function verifyUrl(code: string): string {
  return `${SITE_URL}${certificatePath(code)}`;
}

async function qrDataUri(url: string): Promise<string> {
  const svg = await QRCode.toString(url, {
    type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a1b25', light: '#ffffff' },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// ---- The certificate (1123×794) ----

function certificateElement(cert: PublicCertificate, qr: string) {
  const t = THEMES[cert.kind];
  const s = cert.snapshot;
  const year = String(new Date(cert.issuedAt).getUTCFullYear());
  const kindLabel = cert.kind === 'simulator' ? 'QA SIMULATOR' : 'QA COURSE';
  const lead = cert.kind === 'simulator' ? 'has completed a hands-on QA work simulation on' : 'has completed the structured learning path';
  const mono = (style: Style, value: string) => text({ fontFamily: MONO, ...style }, value);

  const items = s.items.map((label, i) =>
    h('div', { key: i, style: { display: 'flex', alignItems: 'center', gap: 10 } },
      div({ width: 22, height: 22, borderRadius: 6, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' }, checkIcon(12, '#ffffff', 3.4)),
      text({ fontSize: 15, fontWeight: 500, color: t.ink2 }, label)));

  return div({ width: W, height: H, position: 'relative', backgroundColor: t.paper, fontFamily: 'Inter', color: t.ink, letterSpacing: -0.1 },
    div({ position: 'absolute', top: 34, right: 34 }, mosaic(cert.code, ACCENT)),
    div({ position: 'absolute', top: 22, left: 22, width: W - 44, height: H - 44, border: `1px solid ${t.rule}`, borderRadius: 4 }),

    // Content box: frame inset 22 + padding 52/72/48, sized explicitly (satori
    // doesn't shrink a fixed height by its padding).
    div({ position: 'absolute', top: 74, left: 94, width: W - 188, height: H - 44 - 100, flexDirection: 'column' },
      // Header: logo
      div({ alignItems: 'center', gap: 10 },
        logoImg(30),
        div({ fontSize: 21, fontWeight: 600, letterSpacing: -0.4, color: t.ink }, 'Mentor', h('span', { style: { color: ACCENT } }, '.QA'))),

      // Body
      div({ flexGrow: 1, maxWidth: 740, flexDirection: 'column', justifyContent: 'center' },
        mono({ fontSize: 13, fontWeight: 500, letterSpacing: 2.6, color: ACCENT }, `CERTIFICATE OF COMPLETION  ·  ${kindLabel}`),
        text({ marginTop: 26, fontSize: 16, color: t.muted }, 'This certifies that'),
        text({ marginTop: 8, fontSize: nameSize(cert.recipientName), lineHeight: 1.04, fontWeight: 600, letterSpacing: -2, color: t.ink }, cert.recipientName),
        div({ marginTop: 24, width: 72, height: 4, borderRadius: 2, backgroundColor: ACCENT }),
        text({ marginTop: 22, fontSize: 17, color: t.muted }, lead),
        div({ marginTop: 6, fontSize: 27, lineHeight: 1.25, fontWeight: 600, letterSpacing: -0.5, color: t.ink2, flexWrap: 'wrap' },
          s.title,
          s.subtitle ? h('span', { style: { fontWeight: 400, color: t.muted } }, `\u00a0·\u00a0${s.subtitle}`) : null),
        div({ marginTop: 26, gap: 28, flexWrap: 'wrap', rowGap: 12 }, ...items)),

      // Footer
      div({ alignItems: 'flex-end', justifyContent: 'space-between', gap: 32 },
        div({ alignItems: 'flex-end', gap: 56 },
          div({ flexDirection: 'column', gap: 6, width: 230 },
            mono({ fontSize: 11, letterSpacing: 0.9, color: t.muted }, 'ISSUED BY'),
            div({ fontSize: 15, fontWeight: 600, color: t.ink }, 'Mentor', h('span', { style: { color: ACCENT } }, '.QA')),
            text({ fontSize: 12, color: t.muted }, `QA career platform · ${SITE_HOST}`)),
          div({ flexDirection: 'column', gap: 6 },
            mono({ fontSize: 11, letterSpacing: 0.9, color: t.muted }, 'ISSUED'),
            text({ fontSize: 15, fontWeight: 600, color: t.ink }, formatIssued(cert.issuedAt)),
            text({ fontSize: 12, color: t.muted }, statLine(cert)))),
        div({ alignItems: 'flex-end', gap: 14 },
          div({ flexDirection: 'column', alignItems: 'flex-end', gap: 4 },
            mono({ fontSize: 11, letterSpacing: 0.9, color: t.muted }, 'VERIFY'),
            mono({ fontSize: 12, color: t.ink2 }, `${SITE_HOST}/c/${cert.code}`),
            mono({ fontSize: 11, color: t.muted }, `ID ${credentialId(cert.kind, cert.code)}`)),
          div({ padding: 6, backgroundColor: '#ffffff', borderRadius: 6, border: `1px solid ${t.rule}` },
            h('img', { src: qr, width: 78, height: 78 }))))),

    div({ position: 'absolute', top: 300, right: 100, width: 150, height: 150 }, seal(year)));
}

// ---- Open Graph / LinkedIn preview (1200×627) ----

function ogElement(cert: PublicCertificate, certificatePng: string) {
  const s = cert.snapshot;
  const program = cert.kind === 'simulator' ? 'the QA Simulator' : 'the QA Course';
  const what = s.items.length > 0 ? `: ${s.items.slice(0, 3).join(', ')}.` : '.';
  return div({ width: OG_W, height: OG_H, position: 'relative', backgroundImage: 'linear-gradient(135deg, #2f8fef, #1a74d4)', fontFamily: 'Inter', color: '#ffffff', overflow: 'hidden' },
    div({ position: 'absolute', bottom: 36, right: 40, opacity: 0.25 }, mosaic(`${cert.code}-og`, '#ffffff', 6, 2, 14, 8)),
    div({ position: 'absolute', left: 64, top: 64, width: 470, height: OG_H - 128, flexDirection: 'column', justifyContent: 'space-between' },
      div({ alignItems: 'center', gap: 10 },
        div({ width: 36, height: 36, borderRadius: 9, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }, logoImg(30)),
        text({ fontSize: 22, fontWeight: 600, letterSpacing: -0.4 }, 'Mentor.QA')),
      div({ flexDirection: 'column', gap: 14 },
        text({ fontFamily: MONO, fontSize: 14, fontWeight: 500, letterSpacing: 2.5, color: '#e3f2ff' }, 'CERTIFICATE OF COMPLETION'),
        text({ fontSize: cert.recipientName.length > 24 ? 40 : 50, lineHeight: 1.04, fontWeight: 600, letterSpacing: -1.5 }, cert.recipientName),
        text({ fontSize: 20, lineHeight: 1.45, color: '#e3f2ff' }, `Completed ${program} ${s.title}${what}`)),
      div({ alignSelf: 'flex-start', alignItems: 'center', gap: 10, padding: '10px 16px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.3)' },
        text({ fontSize: 15, fontWeight: 500 }, `Verified · ${SITE_HOST}/c/${cert.code}`))),
    div({ position: 'absolute', right: -40, top: 92, width: 600, height: 424, transform: 'rotate(-4deg)', borderRadius: 6, overflow: 'hidden', boxShadow: '0 30px 60px -10px rgba(10,40,90,0.35)' },
      h('img', { src: certificatePng, width: 600, height: 424 })));
}

// ---- Rendering ----

function toPng(svg: string, width: number): Buffer {
  // satori already turned every glyph into a path, so resvg needs no fonts.
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } });
  return resvg.render().asPng();
}

async function certificateSvg(cert: PublicCertificate): Promise<string> {
  const qr = await qrDataUri(verifyUrl(cert.code));
  return satori(certificateElement(cert, qr), { width: W, height: H, fonts: satoriFonts() });
}

export type CertificateFormat = 'png' | 'pdf' | 'og';

export const CERTIFICATE_FORMATS: readonly CertificateFormat[] = ['png', 'pdf', 'og'];

/** PNG for posts and stories (2×), print-resolution PDF (≈300 dpi), or the 1200×627 preview. */
export async function renderCertificate(cert: PublicCertificate, format: CertificateFormat): Promise<{ body: Buffer; contentType: string }> {
  const svg = await certificateSvg(cert);
  if (format === 'png') return { body: toPng(svg, W * 2), contentType: 'image/png' };

  if (format === 'og') {
    const card = `data:image/png;base64,${toPng(svg, 1200).toString('base64')}`;
    const ogSvg = await satori(ogElement(cert, card), { width: OG_W, height: OG_H, fonts: satoriFonts() });
    return { body: toPng(ogSvg, OG_W), contentType: 'image/png' };
  }

  const png = toPng(svg, 3508); // A4 width at 300 dpi
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificate of Completion - ${cert.snapshot.title} - ${cert.recipientName}`);
  pdf.setAuthor('Mentor.QA');
  pdf.setSubject(credentialId(cert.kind, cert.code));
  pdf.setCreator(SITE_HOST);
  const page = pdf.addPage([841.89, 595.28]); // A4 landscape, points
  const image = await pdf.embedPng(png);
  page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  return { body: Buffer.from(await pdf.save()), contentType: 'application/pdf' };
}

/** File name for downloads, e.g. "Sertifikat-SplitBill-MQA-SIM-7K2P9X.pdf". */
export function certificateFileName(cert: PublicCertificate, ext: 'pdf' | 'png'): string {
  const program = cert.snapshot.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'Program';
  return `Sertifikat-${program}-${credentialId(cert.kind, cert.code)}.${ext}`;
}
