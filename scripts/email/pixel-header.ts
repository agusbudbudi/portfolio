// Renders the brand pixel mosaic (white variant, as on the blue CTA bands)
// to a transparent PNG for the email header: email clients can't lay out the
// CSS grid <PixelMosaic> uses. Run with `npm run email:pixels` after changing
// src/components/illustration/pixelPattern.ts.
//
// 2× resolution; template.ts shows it at half size.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';
import { PIXEL_PATTERN } from '../../src/components/illustration/pixelPattern';

const TILE = 22;
const GAP = 8;
const RADIUS = 4;
// Same tints as PixelMosaic's "white" variant.
const ALPHA: Record<string, number> = { B: 0.2, W: 0.12, P: 0.07 };

const cols = PIXEL_PATTERN[0].length;
const rows = PIXEL_PATTERN.length;
const width = cols * TILE + (cols - 1) * GAP;
const height = rows * TILE + (rows - 1) * GAP;

const tiles = PIXEL_PATTERN.flatMap((row, y) =>
  [...row].map((ch, x) =>
    ch === '.'
      ? ''
      : `<div style="position:absolute;left:${x * (TILE + GAP)}px;top:${y * (TILE + GAP)}px;width:${TILE}px;height:${TILE}px;border-radius:${RADIUS}px;background:rgba(255,255,255,${ALPHA[ch]})"></div>`,
  ),
).join('');

const out = resolve(import.meta.dirname, '../../public/shared/img/email-header-pixels.png');

const browser = await chromium.launch({ channel: process.env.OG_BROWSER_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<html><body style="margin:0;background:transparent"><div style="position:relative;width:${width}px;height:${height}px">${tiles}</div></body></html>`);
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width, height } });
  console.log(`wrote ${out} (${width}×${height})`);
} finally {
  await browser.close();
}
