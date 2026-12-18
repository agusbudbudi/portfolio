// Builds the /home hero image: a laptop photo with a QA Course screenshot
// warped (perspective) onto its blank screen.
//
//   node scripts/home/compose-hero-laptop.mjs [screen.(png|webp)]
//
// Inputs (scripts/home/assets/):
//   laptop-blank.png          transparent laptop photo, plain white screen
//   course-lesson-screen.webp default screen (16:10, top of a lesson page)
// Output: public/shared/img/home/hero-laptop-course.webp (1800px) and
// hero-laptop-course-1000.webp (1000px). Needs `cwebp`.
//
// The screen area is found by flood-filling the white pixels from inside the
// screen, so the notch and rounded corners stay intact; its four corners give
// the homography. Rendering runs in Chrome (Playwright, channel "chrome"),
// same as og:build.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const laptopPath = join(here, 'assets/laptop-blank.png');
const screenPath = resolve(process.argv[2] ?? join(here, 'assets/course-lesson-screen.webp'));
const outPath = join(root, 'public/shared/img/home/hero-laptop-course.webp');

const dataUrl = (p) => {
  const mime = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }[extname(p)];
  return `data:${mime};base64,${readFileSync(p).toString('base64')}`;
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const png = await page.evaluate(
  async ({ laptopSrc, screenSrc }) => {
    const load = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    const laptop = await load(laptopSrc);
    const screen = await load(screenSrc);
    // The photo is only 1281px wide: render at SCALE x so the screenshot (the
    // part people read) keeps its own sharpness on retina screens.
    const SCALE = 2;
    const W = laptop.width * SCALE;
    const H = laptop.height * SCALE;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(laptop, 0, 0, W, H);
    const out = ctx.getImageData(0, 0, W, H);
    const d = out.data;

    // 1) screen mask: white, opaque pixels connected to the screen centre
    const white = (i) => d[i * 4 + 3] > 250 && d[i * 4] > 235 && d[i * 4 + 1] > 235 && d[i * 4 + 2] > 235;
    const mask = new Uint8Array(W * H);
    let seed = -1;
    for (let r = 0; r < 400 && seed < 0; r += 2) {
      const i = Math.round(H * 0.33 + r) * W + Math.round(W * 0.4);
      if (white(i)) seed = i;
    }
    if (seed < 0) throw new Error('screen not found');
    const stack = [seed];
    const c = { tl: [Infinity], tr: [-Infinity], bl: [-Infinity], br: [-Infinity] };
    while (stack.length) {
      const i = stack.pop();
      if (mask[i] || !white(i)) continue;
      mask[i] = 1;
      const x = i % W;
      const y = (i / W) | 0;
      if (x + y < c.tl[0]) c.tl = [x + y, x, y];
      if (x - y > c.tr[0]) c.tr = [x - y, x, y];
      if (y - x > c.bl[0]) c.bl = [y - x, x, y];
      if (x + y > c.br[0]) c.br = [x + y, x, y];
      if (x > 0) stack.push(i - 1);
      if (x < W - 1) stack.push(i + 1);
      if (y > 0) stack.push(i - W);
      if (y < H - 1) stack.push(i + W);
    }
    // grow the mask by 1px so the anti-aliased rim gets screen pixels too
    const grown = mask.slice();
    for (let i = 0; i < W * H; i++) {
      if (mask[i]) continue;
      if (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W]) {
        if (d[i * 4] > 160 && d[i * 4 + 3] > 200) grown[i] = 1;
      }
    }
    const [x0, y0] = c.tl.slice(1);
    const [x1, y1] = c.tr.slice(1);
    const [x2, y2] = c.br.slice(1);
    const [x3, y3] = c.bl.slice(1);

    // 2) unit square -> quad homography (Heckbert), then invert
    const sx = x0 - x1 + x2 - x3;
    const sy = y0 - y1 + y2 - y3;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / den;
    const h = (dx1 * sy - sx * dy1) / den;
    const M = [
      [x1 - x0 + g * x1, x3 - x0 + h * x3, x0],
      [y1 - y0 + g * y1, y3 - y0 + h * y3, y0],
      [g, h, 1],
    ];
    const inv = (m) => {
      const [[a, b, cc], [dd, e, f], [gg, hh, ii]] = m;
      const A = e * ii - f * hh, B = -(dd * ii - f * gg), C = dd * hh - e * gg;
      const det = a * A + b * B + cc * C;
      return [
        [A / det, -(b * ii - cc * hh) / det, (b * f - cc * e) / det],
        [B / det, (a * ii - cc * gg) / det, -(a * f - cc * dd) / det],
        [C / det, -(a * hh - b * gg) / det, (a * e - b * dd) / det],
      ];
    };
    const N = inv(M);

    // 3) screenshot pre-scaled near the on-screen size (less aliasing)
    const SW = Math.min(screen.width, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.25));
    const SH = Math.round((SW * screen.height) / screen.width);
    const sc = document.createElement('canvas');
    sc.width = SW;
    sc.height = SH;
    const sctx = sc.getContext('2d');
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(screen, 0, 0, SW, SH);
    const s = sctx.getImageData(0, 0, SW, SH).data;

    // 4) inverse-map every screen pixel, 2x2 supersampled bilinear
    const sample = (u, v, ch) => {
      const fx = Math.min(Math.max(u * (SW - 1), 0), SW - 1);
      const fy = Math.min(Math.max(v * (SH - 1), 0), SH - 1);
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const ax = fx - ix, ay = fy - iy;
      const i00 = (iy * SW + ix) * 4 + ch;
      const i10 = (iy * SW + Math.min(ix + 1, SW - 1)) * 4 + ch;
      const i01 = (Math.min(iy + 1, SH - 1) * SW + ix) * 4 + ch;
      const i11 = (Math.min(iy + 1, SH - 1) * SW + Math.min(ix + 1, SW - 1)) * 4 + ch;
      return (s[i00] * (1 - ax) + s[i10] * ax) * (1 - ay) + (s[i01] * (1 - ax) + s[i11] * ax) * ay;
    };
    const offs = [0.167, 0.5, 0.833]; // 3x3 supersampling
    for (let i = 0; i < W * H; i++) {
      if (!grown[i]) continue;
      const px = i % W;
      const py = (i / W) | 0;
      const acc = [0, 0, 0];
      for (const ox of offs) {
        for (const oy of offs) {
          const X = px + ox, Y = py + oy;
          const w = N[2][0] * X + N[2][1] * Y + N[2][2];
          const u = (N[0][0] * X + N[0][1] * Y + N[0][2]) / w;
          const v = (N[1][0] * X + N[1][1] * Y + N[1][2]) / w;
          for (let ch = 0; ch < 3; ch++) acc[ch] += sample(u, v, ch);
        }
      }
      // keep the photo's rim shading: multiply by its brightness
      const shade = mask[i] ? 1 : d[i * 4] / 255;
      for (let ch = 0; ch < 3; ch++) d[i * 4 + ch] = (acc[ch] / 9) * shade;
    }
    ctx.putImageData(out, 0, 0);
    return canvas.toDataURL('image/png');
  },
  { laptopSrc: dataUrl(laptopPath), screenSrc: dataUrl(screenPath) },
);
await browser.close();

const tmp = join(mkdtempSync(join(tmpdir(), 'hero-laptop-')), 'hero.png');
writeFileSync(tmp, Buffer.from(png.split(',')[1], 'base64'));
// 1800px for desktop retina, 1000px for phones (srcSet in RevampHero).
for (const [width, path] of [[1800, outPath], [1000, outPath.replace('.webp', '-1000.webp')]]) {
  execFileSync('cwebp', ['-quiet', '-q', '90', '-m', '6', '-sharp_yuv', '-alpha_q', '100', '-resize', String(width), '0', tmp, '-o', path]);
  console.log(`wrote ${path}`);
}
