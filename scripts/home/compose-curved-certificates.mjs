// Bakes the two sample certificates of the /home portfolio band into curved
// sheets, with perspective and a soft shade on the bend. Two styles:
// - book (default): flat at the outer edge, curling AWAY from the viewer
//   towards the middle, like the pages of an open book
// - concave: flat in the middle, the outer edges curling TOWARDS the viewer,
//   like a curved monitor
//
//   node scripts/home/compose-curved-certificates.mjs [book|concave]
//
// Inputs (scripts/home/assets/, 2246 × 1588): cert-simulator.png (book, left)
// and cert-course.png (right sheet in both styles), rendered by
// scripts/home/render-sample-certificates.ts; cert-casestudy.png (concave, left),
// a crop of page 1 of a QA Course case study PDF ("Portfolio QA - … - SplitBill"),
// rasterised with sips, learner name replaced with the sample name.
// Output: public/shared/img/home/certificate-{name}-{curved|concave}-{800,1600}.webp
// Rendering runs in Chrome (Playwright, channel "chrome"); needs `cwebp`.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const outDir = join(root, 'public/shared/img/home');
const STYLE = process.argv[2] === 'concave' ? 'concave' : 'book';
// curl = the edge that bends; toward = it bends towards the viewer
const STYLES = {
  book: {
    suffix: 'curved',
    pages: [{ name: 'simulator', curl: 'right' }, { name: 'course', curl: 'left' }],
    opts: { maxAngle: 58, curlStart: 0.35, camera: 2.6, shade: 0.28, toward: false },
  },
  concave: {
    suffix: 'concave',
    // left sheet: a QA Course case study page; right sheet: the QA Course certificate
    pages: [{ name: 'casestudy', curl: 'left' }, { name: 'course', curl: 'right' }],
    // flat for the inner 10%, then a long, shallow bend over the remaining 90%
    opts: { maxAngle: 24, curlStart: 0.1, camera: 2.6, shade: 0.1, toward: true },
  },
};
const { suffix, pages: PAGES, opts: OPTS } = STYLES[STYLE];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const tmp = mkdtempSync(join(tmpdir(), 'curved-cert-'));

for (const { name, curl } of PAGES) {
  const src = `data:image/png;base64,${readFileSync(join(here, `assets/cert-${name}.png`)).toString('base64')}`;
  const png = await page.evaluate(
    async ({ src, curl, opts }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const W = img.width;
      const H = img.height;
      const sc = document.createElement('canvas');
      sc.width = W;
      sc.height = H;
      const sctx = sc.getContext('2d');
      // work as if the curl is on the right; mirror the input for a left curl
      if (curl === 'left') {
        sctx.translate(W, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(img, 0, 0);
      const s = sctx.getImageData(0, 0, W, H).data;

      // arc: flat until curlStart, then the angle grows quadratically to maxAngle
      const max = (opts.maxAngle * Math.PI) / 180;
      const D = opts.camera * W; // camera distance (px), centred on the sheet
      const dir = opts.toward ? -1 : 1; // depth sign: +1 away from the viewer
      const cx = W / 2;
      const cy = H / 2;
      const xs = new Float64Array(W + 1);
      const zs = new Float64Array(W + 1);
      const ang = new Float64Array(W + 1);
      for (let i = 1; i <= W; i++) {
        const t = Math.max(0, (i / W - opts.curlStart) / (1 - opts.curlStart));
        const a = max * t * t;
        ang[i] = a;
        xs[i] = xs[i - 1] + Math.cos(a);
        zs[i] = zs[i - 1] + dir * Math.sin(a);
      }
      const proj = (i) => D / (D + zs[i]);
      const px = (i) => cx + (xs[i] - cx) * proj(i);
      // a sheet bending towards the viewer grows: make room for it
      const maxK = Math.max(1, proj(W));
      const outH = Math.ceil(H * maxK) + 2;
      const oy = (outH - H) / 2;
      const outW = Math.ceil(px(W)) + 2;
      const out = new ImageData(outW, outH);
      const o = out.data;

      // for each output column, find the source column (px is monotonic)
      let i = 0;
      for (let X = 0; X < outW; X++) {
        while (i < W && px(i + 1) < X + 0.5) i++;
        if (i >= W) break;
        const sx = i;
        const k = proj(sx);
        const t = ang[sx] / max;
        const shade = 1 - opts.shade * t * t;
        for (let Y = 0; Y < outH; Y++) {
          const sy = cy + (Y - oy - cy) / k;
          if (sy < 0 || sy > H - 1) continue;
          const y0 = Math.floor(sy);
          const fy = sy - y0;
          const a = (y0 * W + sx) * 4;
          const b = (Math.min(H - 1, y0 + 1) * W + sx) * 4;
          const d = (Y * outW + X) * 4;
          for (let c = 0; c < 3; c++) o[d + c] = (s[a + c] * (1 - fy) + s[b + c] * fy) * shade;
          o[d + 3] = s[a + 3] * (1 - fy) + s[b + 3] * fy;
        }
      }

      const oc = document.createElement('canvas');
      oc.width = outW;
      oc.height = outH;
      const octx = oc.getContext('2d');
      const tmpc = document.createElement('canvas');
      tmpc.width = outW;
      tmpc.height = outH;
      tmpc.getContext('2d').putImageData(out, 0, 0);
      if (curl === 'left') {
        octx.translate(outW, 0);
        octx.scale(-1, 1);
      }
      octx.drawImage(tmpc, 0, 0);
      return oc.toDataURL('image/png');
    },
    { src, curl, opts: OPTS },
  );
  const file = join(tmp, `${name}.png`);
  writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
  for (const width of [1600, 800]) {
    const dest = join(outDir, `certificate-${name}-${suffix}-${width}.webp`);
    execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '6', '-sharp_yuv', '-alpha_q', '100', '-resize', String(width), '0', file, '-o', dest]);
    console.log(`wrote ${dest}`);
  }
}
await browser.close();
