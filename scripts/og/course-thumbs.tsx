/* eslint-disable react-refresh/only-export-components -- Node build script, never loaded by Vite (no HMR). */
// Generates 1280×720 (16:9, matches the QA Library card's aspect-video)
// thumbnails for every article of a QA Course content folder, in the same
// brand language as build.tsx (docs/DESIGN.md tokens, Inter, pixel mosaic).
// Left: brand + course name, module chip, article title, outlined lesson box.
// Right: a per-article visual (VISUALS_BY_FILE) over a soft pixel mosaic tinted
// per module, falling back to a visual per module name / number.
//
// Usage: npm run course:thumbs -- content/qa-course/fintech-qa-ready
// Output: <dir>/thumbnails/<NN>-<slug>.png per article, plus
// <dir>/thumbnails/course.png when the folder has a course.json (uploaded by
// `npm run publish:course`). Add --course to render only course.png (for a
// course whose articles already have thumbnails).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright';
import { QaCourseIcon, QaLibraryIcon, QaSimulatorIcon } from '../../src/components/illustration/ProductIcons';
import type { CourseFile } from '../lib/courseContent';
import { QA_COURSE_LEVEL_LABEL } from '../../src/types/qaCourse';

const ROOT = resolve(import.meta.dirname, '../..');
const W = 1280;
const H = 720;

const dataUri = (rel: string, mime: string) =>
  `data:${mime};base64,${readFileSync(resolve(ROOT, rel)).toString('base64')}`;
const FONT_INTER = dataUri('public/fonts/inter-latin-var.3100e775.woff2', 'font/woff2');
const FONT_MONO = dataUri('public/fonts/ibm-plex-mono-latin-400.08949f72.woff2', 'font/woff2');
const LOGO = dataUri('public/shared/img/mentor-logo.webp', 'image/webp');

const T = {
  white: '#ffffff', cloud: '#f6f8fa', frost: '#eceff3', ash: '#cdd2d9', fog: '#a4abb8',
  steel: '#818898', slate: '#666d80', graphite: '#36394a', onyx: '#1a1b25',
  violet: '#3b9eff', lavender: '#c9e4ff', lilac: '#e3f2ff',
  green: '#10b981', greenBg: '#ecfdf5', greenText: '#047857',
  amber: '#f59e0b', amberBg: '#fffbeb', amberText: '#b45309', red: '#ef4444', redBg: '#fef2f2', redText: '#b91c1c',
};
const SHADOW = '0 24px 50px -16px rgba(39,40,53,0.25)';
const MONO = "'Plex Mono', ui-monospace, monospace";

type Css = React.CSSProperties;
const card = (extra: Css = {}): Css => ({
  background: T.white, border: `1px solid ${T.frost}`, borderRadius: 18, boxShadow: SHADOW, ...extra,
});
const row = (extra: Css = {}): Css => ({ display: 'flex', alignItems: 'center', ...extra });
const Pill: React.FC<{ bg: string; fg: string; children: React.ReactNode; style?: Css }> = ({ bg, fg, children, style }) => (
  <span style={{ background: bg, color: fg, borderRadius: 8, padding: '5px 11px', fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', ...style }}>{children}</span>
);
const Check: React.FC<{ size?: number; bg?: string }> = ({ size = 24, bg = T.green }) => (
  <span style={{ width: size, height: size, borderRadius: size, background: bg, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);
const Cross: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <span style={{ width: size, height: size, borderRadius: size, background: T.red, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
  </span>
);

const PATTERN = ['......PWWBB.', '....P.WBBWBB', '.....PWWBBWB', '...P..PWBWBB', '......PPWWBW', '....P...PWWB', '.........PWW', '.......P..PW', '...........P'];
const Mosaic: React.FC<{ style: Css; cell?: number }> = ({ style, cell = 26 }) => (
  <div style={{ position: 'absolute', display: 'grid', gridTemplateColumns: `repeat(12, ${cell}px)`, gap: 5, ...style }}>
    {PATTERN.flatMap((r, y) => [...r].map((ch, x) => (
      <span key={`${x}-${y}`} style={{ width: cell, height: cell, borderRadius: 3, background: ch === 'B' ? T.violet : ch === 'W' ? T.lavender : ch === 'P' ? T.lilac : 'transparent' }} />
    )))}
  </div>
);

// ── Module visuals ──────────────────────────────────────────────────────────

/** Module 1: PRD page with risky sentences flagged. */
const RequirementVisual = () => {
  const lines: [number, 'risk' | 'ok' | null][] = [[92, null], [78, 'risk'], [85, null], [64, 'risk'], [88, 'ok'], [70, null]];
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 400, padding: 26 })}>
        <div style={row({ justifyContent: 'space-between' })}>
          <span style={{ fontFamily: MONO, fontSize: 15, color: T.steel }}>PRD · Pembayaran</span>
          <Pill bg={T.amberBg} fg={T.amberText} style={{ fontSize: 13 }}>Review QA</Pill>
        </div>
        <div style={{ fontSize: 22, fontWeight: 600, color: T.onyx, margin: '14px 0 18px' }}>Acceptance criteria</div>
        {lines.map(([w, flag], i) => (
          <div key={i} style={row({ gap: 12, marginBottom: 14 })}>
            <span style={{ fontFamily: MONO, fontSize: 13, color: T.fog, width: 34 }}>AC{i + 1}</span>
            <span style={{ height: 11, borderRadius: 6, width: `${w}%`, background: flag === 'risk' ? '#fde68a' : T.frost }} />
            {flag === 'risk' && <span style={{ width: 10, height: 10, borderRadius: 10, background: T.amber, flexShrink: 0 }} />}
          </div>
        ))}
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 300, padding: '16px 18px' })}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 10 }}>Temuan</div>
        {[['Batas nominal?', T.amberText], ['Kalau bank telat?', T.amberText], ['Klik bayar 2x?', T.redText]].map(([t, c]) => (
          <div key={t} style={row({ gap: 10, marginTop: 8 })}>
            <span style={{ width: 8, height: 8, borderRadius: 8, background: c }} />
            <span style={{ fontSize: 17, color: T.graphite }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Module 2: likelihood × impact matrix. */
const TestPlanVisual = () => {
  const color = (s: number) => (s >= 6 ? [T.redBg, T.redText] : s >= 3 ? [T.amberBg, T.amberText] : [T.greenBg, T.greenText]);
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 420, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 16 })}>
          <span style={{ fontSize: 21, fontWeight: 600, color: T.onyx }}>Analisis risiko</span>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.steel }}>L × I</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {[3, 2, 1].flatMap((l) => [1, 2, 3].map((i) => {
            const s = l * i;
            const [bg, fg] = color(s);
            return (
              <div key={`${l}${i}`} style={{ height: 70, borderRadius: 10, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 600, color: fg }}>{s}</div>
            );
          }))}
        </div>
        <div style={row({ justifyContent: 'space-between', marginTop: 12, fontSize: 13, color: T.steel })}>
          <span>Impact →</span><span>Likelihood ↑</span>
        </div>
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 280, padding: '16px 18px' })}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 6 }}>Exit criteria</div>
        {['Test prioritas tinggi lulus', '0 bug critical / high', 'Regression lulus'].map((t, i) => (
          <div key={t} style={row({ gap: 10, marginTop: 9 })}>
            <Check size={22} bg={i < 2 ? T.green : T.ash} />
            <span style={{ fontSize: 16, color: T.graphite }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Module 3: request / response pair. */
const ApiVisual = () => (
  <div style={{ position: 'relative', width: 520, height: 470 }}>
    <div style={card({ position: 'absolute', left: 0, top: 0, width: 440, padding: 22, fontFamily: MONO })}>
      <div style={row({ gap: 10, marginBottom: 14 })}>
        <Pill bg={T.violet} fg={T.white} style={{ fontFamily: MONO, fontSize: 14 }}>POST</Pill>
        <span style={{ fontSize: 17, color: T.graphite }}>/v1/bookings/{'{id}'}/pay</span>
      </div>
      <div style={{ fontSize: 15, lineHeight: 1.7, color: T.slate }}>
        <div><span style={{ color: T.steel }}>Authorization:</span> Bearer ••••</div>
        <div><span style={{ color: T.steel }}>Idempotency-Key:</span> 7f3c…8c11</div>
        <div style={{ marginTop: 6, color: T.graphite }}>{'{ "method": "virtual_account" }'}</div>
      </div>
    </div>
    <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 380, padding: 22, fontFamily: MONO })}>
      <div style={row({ gap: 10, marginBottom: 12 })}>
        <Pill bg={T.greenBg} fg={T.greenText} style={{ fontFamily: MONO, fontSize: 14 }}>200 OK</Pill>
        <span style={{ fontSize: 14, color: T.steel }}>124 ms</span>
      </div>
      <div style={{ fontSize: 15, lineHeight: 1.7, color: T.graphite }}>
        <div>{'"status": "waiting_payment",'}</div>
        <div>{'"total": 254000'}</div>
      </div>
      <div style={row({ gap: 8, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.frost}`, fontFamily: "'Inter', sans-serif" })}>
        <Check size={20} />
        <span style={{ fontSize: 15, color: T.slate }}>Side effect: 1 transaksi</span>
      </div>
    </div>
  </div>
);

/** Module 4: regression results + Go / No-Go. */
const RegressionVisual = () => {
  const rows: [string, 'pass' | 'fail' | 'blocked'][] = [['Smoke', 'pass'], ['Cari jadwal', 'fail'], ['Isi data', 'pass'], ['Pembayaran', 'pass'], ['Riwayat', 'blocked']];
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 400, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 12 })}>
          <span style={{ fontSize: 21, fontWeight: 600, color: T.onyx }}>Regression rc2</span>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.steel }}>32 / 34</span>
        </div>
        {rows.map(([t, s]) => (
          <div key={t} style={row({ gap: 12, padding: '10px 0', borderTop: `1px solid ${T.frost}` })}>
            {s === 'pass' ? <Check size={22} /> : s === 'fail' ? <Cross size={22} /> : <span style={{ width: 22, height: 22, borderRadius: 22, background: T.ash, flexShrink: 0 }} />}
            <span style={{ flex: 1, fontSize: 17, color: T.graphite }}>{t}</span>
            <span style={{ fontSize: 14, color: s === 'fail' ? T.redText : T.steel, textTransform: 'capitalize' }}>{s}</span>
          </div>
        ))}
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 270, padding: '18px 20px' })}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase' }}>Rekomendasi</div>
        <div style={{ fontSize: 26, fontWeight: 600, color: T.onyx, marginTop: 8 }}>Conditional Go</div>
        <div style={{ fontSize: 15, color: T.slate, marginTop: 4 }}>Fix BK-24 sebelum rilis</div>
      </div>
    </div>
  );
};

/** Design Review: design spec vs build values. */
const DesignReviewVisual = () => {
  const rows: [string, string, string, boolean][] = [['Tinggi tombol', '48', '44', false], ['Radius', '12', '12', true], ['Kontras teks', '5.0:1', '2.1:1', false], ['Label harga', '/ malam', '(kosong)', false]];
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 430, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 12 })}>
          <span style={{ fontSize: 21, fontWeight: 600, color: T.onyx }}>Desain vs build</span>
          <Pill bg={T.amberBg} fg={T.amberText} style={{ fontSize: 13 }}>Design QA</Pill>
        </div>
        <div style={row({ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.2, textTransform: 'uppercase', padding: '6px 0' })}>
          <span style={{ flex: 1 }}>Elemen</span><span style={{ width: 90 }}>Desain</span><span style={{ width: 90 }}>Build</span>
        </div>
        {rows.map(([el, d, b, ok]) => (
          <div key={el} style={row({ padding: '11px 0', borderTop: `1px solid ${T.frost}`, fontSize: 16 })}>
            <span style={{ flex: 1, color: T.graphite }}>{el}</span>
            <span style={{ width: 90, fontFamily: MONO, fontSize: 14, color: T.slate }}>{d}</span>
            <span style={{ width: 90, fontFamily: MONO, fontSize: 14, color: ok ? T.greenText : T.redText }}>{b}</span>
          </div>
        ))}
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 280, padding: '16px 18px' })}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 6 }}>State</div>
        {[['Default', true], ['Loading', false], ['Error', false]].map(([t, ok]) => (
          <div key={t as string} style={row({ gap: 10, marginTop: 9 })}>
            {ok ? <Check size={22} /> : <span style={{ width: 22, height: 22, borderRadius: 22, border: `2px dashed ${T.ash}`, flexShrink: 0 }} />}
            <span style={{ fontSize: 16, color: T.graphite }}>{t as string}</span>
            {!ok && <span style={{ fontSize: 14, color: T.amberText, marginLeft: 'auto' }}>belum didesain</span>}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Voucher Testing: decision table + recomputed total. */
const VoucherVisual = () => {
  const rules: [string, string, string, 'ok' | 'no'][] = [['R1', 'Ya', 'Daftar', 'ok'], ['R2', 'Ya', 'Kode', 'ok'], ['R3', 'Tidak', 'Daftar', 'no'], ['R4', 'Tidak', 'Kode', 'no']];
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 420, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 10 })}>
          <span style={{ fontSize: 21, fontWeight: 600, color: T.onyx }}>Decision table</span>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.steel }}>promo</span>
        </div>
        <div style={row({ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.2, textTransform: 'uppercase', padding: '6px 0' })}>
          <span style={{ width: 54 }}>Rule</span><span style={{ width: 90 }}>Syarat</span><span style={{ flex: 1 }}>Jalan masuk</span><span>Hasil</span>
        </div>
        {rules.map(([r, s, j, h]) => (
          <div key={r} style={row({ padding: '10px 0', borderTop: `1px solid ${T.frost}`, fontSize: 16, color: T.graphite })}>
            <span style={{ width: 54, fontFamily: MONO, fontSize: 14, color: T.slate }}>{r}</span>
            <span style={{ width: 90 }}>{s}</span>
            <span style={{ flex: 1 }}>{j}</span>
            {h === 'ok' ? <Check size={22} /> : <Cross size={22} />}
          </div>
        ))}
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 290, padding: '16px 18px', fontFamily: MONO })}>
        {[['Kamar', '1.200.000'], ['Pajak', '180.000'], ['Promo', '−200.000']].map(([k, v]) => (
          <div key={k} style={row({ justifyContent: 'space-between', fontSize: 15, color: T.slate, marginTop: 6 })}><span>{k}</span><span>{v}</span></div>
        ))}
        <div style={row({ justifyContent: 'space-between', fontSize: 17, fontWeight: 600, color: T.onyx, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.frost}` })}>
          <span>Total</span><span>1.180.000</span>
        </div>
      </div>
    </div>
  );
};

/** Release Readiness: p95 per endpoint vs target + decision. */
const ReleaseVisual = () => {
  const bars: [string, number, boolean][] = [['GET /hotels', 45, true], ['POST /promo', 130, false], ['POST /booking', 190, false]];
  return (
    <div style={{ position: 'relative', width: 500, height: 470 }}>
      <div style={card({ position: 'absolute', left: 0, top: 0, width: 420, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 14 })}>
          <span style={{ fontSize: 21, fontWeight: 600, color: T.onyx }}>Load test · p95</span>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.steel }}>target 1 s</span>
        </div>
        {bars.map(([ep, w, ok]) => (
          <div key={ep} style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: MONO, fontSize: 14, color: T.slate, marginBottom: 6 }}>{ep}</div>
            <div style={{ position: 'relative', height: 14, borderRadius: 7, background: T.frost }}>
              <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(w / 2, 100)}%`, borderRadius: 7, background: ok ? T.green : T.red }} />
              <span style={{ position: 'absolute', left: '50%', top: -4, bottom: -4, width: 2, background: T.onyx }} />
            </div>
          </div>
        ))}
      </div>
      <div style={card({ position: 'absolute', right: 0, bottom: 0, width: 270, padding: '18px 20px' })}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase' }}>Keputusan</div>
        <div style={{ fontSize: 26, fontWeight: 600, color: T.onyx, marginTop: 8 }}>Go bersyarat</div>
        <div style={{ fontSize: 15, color: T.slate, marginTop: 4 }}>Rollback: flag siap</div>
      </div>
    </div>
  );
};

const VISUALS: Record<number, React.FC> = { 1: RequirementVisual, 2: TestPlanVisual, 3: ApiVisual, 4: RegressionVisual };
/** Visuals picked by module name win over the module-number default (courses whose modules cover other topics). */
const VISUALS_BY_NAME: Record<string, React.FC> = {
  'Design Review': DesignReviewVisual,
  'Voucher Testing': VoucherVisual,
  'Release Readiness': ReleaseVisual,
};

// ── Junior QA Ready: one visual per lesson (460 × 440) ──────────────────────

const BOX: Css = { position: 'relative', width: 460, height: 440 };
const abs = (extra: Css): Css => card({ position: 'absolute', borderRadius: 16, boxSizing: 'border-box', ...extra });
const Lbl: React.FC<{ children: React.ReactNode; color?: string; style?: Css }> = ({ children, color = T.slate, style }) => (
  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.3, textTransform: 'uppercase', color, ...style }}>{children}</div>
);
const Num: React.FC<{ n: React.ReactNode; size?: number; bg?: string; fg?: string; style?: Css }> = ({ n, size = 24, bg = T.frost, fg = T.graphite, style }) => (
  <span style={{ width: size, height: size, borderRadius: size, flexShrink: 0, background: bg, color: fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: Math.round(size * 0.4), fontWeight: 700, ...style }}>{n}</span>
);
/** White floating callout with an ok (check) or warn (!) tile. */
const Badge: React.FC<{ tone?: 'ok' | 'warn'; style: Css; children: React.ReactNode }> = ({ tone = 'ok', style, children }) => (
  <div style={{ position: 'absolute', background: T.white, color: T.onyx, border: `1px solid ${T.frost}`, borderRadius: 16, padding: '8px 18px 8px 8px', fontSize: 17, fontWeight: 700, letterSpacing: -0.2, display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 20px 40px -14px rgba(39,40,53,0.35)', whiteSpace: 'nowrap', ...style }}>
    <span style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: tone === 'warn' ? '#fef3c7' : '#d1fae5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      {tone === 'warn'
        ? <svg width="18" height="18" viewBox="0 0 12 12"><path d="M6 2.5v4.2" fill="none" stroke={T.amberText} strokeWidth="1.8" strokeLinecap="round" /><circle cx="6" cy="9.2" r="0.9" fill={T.amberText} /></svg>
        : <svg width="18" height="18" viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke={T.greenText} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </span>
    {children}
  </div>
);

/** L1 Membaca PRD: PRD page with highlighted lines under a magnifier. */
const PrdReadVisual = () => {
  const lines: [number, boolean][] = [[100, false], [86, false], [92, false], [74, true], [95, false], [64, false], [82, true], [90, false], [58, false]];
  return (
    <div style={BOX}>
      <div style={abs({ left: 0, top: 10, width: 310, height: 410, padding: 24 })}>
        <div style={{ fontFamily: MONO, fontSize: 14, color: T.slate }}>PRD · Checkout</div>
        <div style={{ fontSize: 24, fontWeight: 800, color: T.onyx, margin: '8px 0 20px' }}>Pembayaran</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {lines.map(([w, hl], i) => <span key={i} style={{ display: 'block', height: hl ? 14 : 10, width: `${w}%`, borderRadius: 6, background: hl ? '#fde68a' : T.frost }} />)}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 196, top: 150, width: 210, height: 210, borderRadius: '50%', border: '12px solid #1257a8', background: T.white, boxShadow: '0 24px 50px -16px rgba(18,87,168,0.45)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Lbl color={T.amberText}>Ambigu</Lbl>
        <span style={{ fontSize: 19, fontWeight: 800, color: T.onyx, background: '#fde68a', padding: '4px 10px', borderRadius: 6 }}>Batas nominal?</span>
        <span style={{ fontSize: 13, color: T.slate }}>Min. &amp; maks. belum ada</span>
      </div>
      <div style={{ position: 'absolute', left: 370, top: 352, width: 84, height: 24, borderRadius: 12, background: '#1257a8', transform: 'rotate(45deg)', transformOrigin: '0 50%' }} />
      <Badge tone="warn" style={{ left: 168, top: 26 }}>3 hal perlu ditanyakan</Badge>
    </div>
  );
};

/** L2 Pertanyaan klarifikasi: QA ↔ PM chat thread. */
const ClarifyVisual = () => {
  const bubble = (mine: boolean): Css => ({
    background: mine ? '#1257a8' : T.cloud, color: mine ? T.white : T.onyx, border: mine ? 'none' : `1px solid ${T.frost}`,
    borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px', padding: '12px 16px', fontSize: 18, lineHeight: 1.35, fontWeight: 500,
  });
  return (
    <div style={BOX}>
      <div style={abs({ left: 0, top: 0, width: 460, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 })}>
        <div style={{ fontFamily: MONO, fontSize: 14, color: T.slate }}># tim-checkout</div>
        <div style={{ alignSelf: 'flex-end', maxWidth: 330, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <Lbl>QA</Lbl>
          <span style={bubble(true)}>Kalau stok habis saat bayar, user melihat apa?</span>
        </div>
        <div style={{ alignSelf: 'flex-start', maxWidth: 330, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Lbl>PM</Lbl>
          <span style={bubble(false)}>Muncul pesan “Stok habis”, item keluar dari keranjang.</span>
        </div>
        <span style={{ ...bubble(true), alignSelf: 'flex-end', maxWidth: 330 }}>Berlaku juga saat flash sale?</span>
        <div style={row({ gap: 6, paddingLeft: 4 })}>
          {[T.fog, T.ash, T.frost].map((c) => <span key={c} style={{ width: 8, height: 8, borderRadius: 8, background: c }} />)}
          <span style={{ fontSize: 14, color: T.slate, marginLeft: 6 }}>PM sedang mengetik…</span>
        </div>
      </div>
      <Badge style={{ left: 116, top: 382 }}>Spesifik · Langsung dijawab</Badge>
    </div>
  );
};

/** L3 Acceptance criteria: vague sentence struck out vs Given/When/Then. */
const AcceptanceVisual = () => (
  <div style={BOX}>
    <div style={abs({ left: 0, top: 20, width: 350, padding: '18px 20px' })}>
      <div style={row({ justifyContent: 'space-between' })}><Lbl color={T.redText}>Tidak bisa dites</Lbl><Cross size={24} /></div>
      <p style={{ margin: '10px 0 0', fontSize: 22, fontWeight: 600, color: T.slate, textDecoration: 'line-through', textDecorationColor: T.red }}>Checkout harus cepat.</p>
    </div>
    <div style={abs({ left: 40, top: 145, width: 420, padding: 22, border: `2px solid ${T.green}` })}>
      <div style={row({ justifyContent: 'space-between', marginBottom: 14 })}><Lbl color={T.greenText}>Bisa dites</Lbl><Check size={24} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontFamily: MONO, fontSize: 16, lineHeight: 1.35, color: T.graphite }}>
        {[['GIVEN', 'keranjang berisi 3 produk'], ['WHEN', 'user klik "Bayar"'], ['THEN', 'konfirmasi tampil ≤ 2 detik']].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 12 }}><span style={{ flex: '0 0 56px', color: '#1257a8' }}>{k}</span><span>{v}</span></div>
        ))}
      </div>
    </div>
    <Badge style={{ left: 116, top: 356 }}>Terukur · Jelas · Pass/Fail</Badge>
  </div>
);

/** L4 Scenario vs case: one scenario branching into three test cases. */
const ScenarioTreeVisual = () => {
  const line = (left: number, top: number, width: number, height: number) => <div style={{ position: 'absolute', left, top, width, height, background: T.fog }} />;
  const tcs: [number, string, string, boolean][] = [[3, 'TC-01', 'Email & password valid', true], [158, 'TC-02', 'Password salah', false], [314, 'TC-03', 'Akun terkunci', true]];
  return (
    <div style={BOX}>
      <div style={abs({ left: 90, top: 10, width: 280, padding: '18px 20px', border: '2px solid #047857' })}>
        <Lbl color={T.greenText}>Test scenario</Lbl>
        <div style={{ fontSize: 24, fontWeight: 800, color: T.onyx, marginTop: 6 }}>Login ke akun</div>
      </div>
      {line(229, 100, 2, 40)}{line(75, 140, 312, 2)}{line(75, 140, 2, 30)}{line(229, 140, 2, 30)}{line(385, 140, 2, 30)}
      {tcs.map(([left, id, name, pass]) => (
        <div key={id} style={abs({ left, top: 170, width: 144, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 })}>
          <span style={{ fontFamily: MONO, fontSize: 13, color: T.slate }}>{id}</span>
          <span style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25, minHeight: 42, color: T.onyx }}>{name}</span>
          <Pill bg={pass ? T.greenBg : T.redBg} fg={pass ? T.greenText : T.redText} style={{ alignSelf: 'flex-start', fontSize: 12, fontWeight: 800, padding: '3px 8px', borderRadius: 6 }}>{pass ? 'PASS' : 'FAIL'}</Pill>
        </div>
      ))}
      <Badge style={{ left: 110, top: 360 }}>1 scenario → 3 test case</Badge>
    </div>
  );
};

/** L5 EP & BVA: number line with three partitions and four boundary values. */
const BoundaryVisual = () => {
  const pins: [number, string, boolean][] = [[44, '16', false], [94, '17', true], [274, '60', true], [324, '61', false]];
  const parts: [string, string, string][] = [['Invalid', '#fecaca', T.redText], ['Valid', '#a7f3d0', T.greenText], ['Invalid', '#fecaca', T.redText]];
  return (
    <div style={BOX}>
      <div style={abs({ left: 0, top: 30, width: 460, padding: 24 })}>
        <div style={row({ justifyContent: 'space-between' })}>
          <span style={{ fontSize: 22, fontWeight: 800, color: T.onyx }}>Input umur</span>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.greenText }}>valid: 17–60</span>
        </div>
        <div style={{ position: 'relative', height: 150, marginTop: 10 }}>
          {pins.map(([left, n, ok]) => (
            <React.Fragment key={n}>
              <Num n={n} size={44} bg={ok ? T.green : T.red} fg={T.white} style={{ position: 'absolute', left, top: 30, fontSize: 17, fontWeight: 800 }} />
              <span style={{ position: 'absolute', left: left + 21, top: 74, width: 2, height: 22, background: ok ? T.green : T.red }} />
            </React.Fragment>
          ))}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 96, height: 16, display: 'flex', gap: 4 }}>
            {parts.map(([, bg], i) => <span key={i} style={{ flex: i === 1 ? '1 1 auto' : '0 0 87px', borderRadius: 8, background: bg }} />)}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 124, display: 'flex', gap: 4, fontSize: 14, fontWeight: 600 }}>
            {parts.map(([t, , c], i) => <span key={i} style={{ flex: i === 1 ? '1 1 auto' : '0 0 87px', textAlign: 'center', color: c }}>{t}</span>)}
          </div>
        </div>
      </div>
      <Badge style={{ left: 120, top: 320 }}>3 partisi · 4 nilai batas</Badge>
    </div>
  );
};

/** L6 Test case: one well-formed case with precondition, steps and expected result. */
const TestCaseVisual = () => (
  <div style={BOX}>
    <div style={abs({ left: 10, top: 0, width: 440, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 })}>
      <div style={row({ justifyContent: 'space-between' })}>
        <Pill bg={T.greenBg} fg={T.greenText} style={{ fontFamily: MONO, fontSize: 14, padding: '3px 8px', borderRadius: 6 }}>TC-07</Pill>
        <span style={{ fontSize: 14, color: T.slate }}>Prioritas: High</span>
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color: T.onyx }}>Bayar dengan saldo cukup</div>
      <div>
        <Lbl>Prekondisi</Lbl>
        <div style={{ fontSize: 16, marginTop: 4, color: T.graphite }}>User login, saldo Rp 100.000</div>
      </div>
      <div>
        <Lbl style={{ marginBottom: 8 }}>Langkah</Lbl>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 16, color: T.graphite }}>
          {['Buka keranjang', 'Klik "Bayar"', 'Masukkan PIN'].map((s, i) => <div key={s} style={row({ gap: 10 })}><Num n={i + 1} />{s}</div>)}
        </div>
      </div>
      <div style={row({ justifyContent: 'space-between', background: T.greenBg, border: '1px solid #a7f3d0', borderRadius: 10, padding: '12px 14px' })}>
        <div>
          <Lbl color={T.greenText}>Expected</Lbl>
          <div style={{ fontSize: 18, fontWeight: 700, color: T.onyx, marginTop: 2 }}>Status pesanan: Lunas</div>
        </div>
        <Check size={30} />
      </div>
    </div>
  </div>
);

/** L7 Exploratory: charter card, time-box ring and findings. */
const CharterVisual = () => (
  <div style={BOX}>
    <div style={abs({ left: 0, top: 40, width: 320, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 })}>
      <span style={{ fontFamily: MONO, fontSize: 14, color: T.amberText }}>CHARTER #3</span>
      {[['Explore', 'Fitur kode promo'], ['With', 'Promo kedaluwarsa'], ['To discover', 'Diskon yang masih terpakai']].map(([k, v]) => (
        <div key={k}><Lbl>{k}</Lbl><div style={{ fontSize: 19, fontWeight: 700, color: T.onyx, marginTop: 3 }}>{v}</div></div>
      ))}
    </div>
    <div style={abs({ left: 290, top: 0, width: 170, height: 170, borderRadius: 85, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
      <svg width="150" height="150" viewBox="0 0 150 150" style={{ position: 'absolute', left: 9, top: 9 }}>
        <circle cx="75" cy="75" r="64" fill="none" stroke="#fef0dc" strokeWidth="12" />
        <circle cx="75" cy="75" r="64" fill="none" stroke={T.amber} strokeWidth="12" strokeLinecap="round" strokeDasharray="402" strokeDashoffset="130" transform="rotate(-90 75 75)" />
      </svg>
      <div style={{ position: 'relative', textAlign: 'center' }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: T.onyx }}>31:20</div>
        <div style={{ fontSize: 13, color: T.slate }}>dari 45 menit</div>
      </div>
    </div>
    <div style={abs({ left: 120, top: 318, width: 340, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 })}>
      <div style={row({ gap: 10, fontSize: 17, fontWeight: 600, color: T.onyx })}><Num n="!" bg={T.red} fg={T.white} />Bug: diskon terpakai dua kali</div>
      <div style={row({ gap: 10, fontSize: 17, fontWeight: 600, color: T.onyx })}><Num n="?" bg={T.amber} fg={T.white} />Pertanyaan untuk PM: 1</div>
    </div>
  </div>
);

/** L8 Bug report: report card with annotated screenshot and expected vs actual. */
const BugReportVisual = () => {
  const bar = (w: number) => <span style={{ display: 'block', height: 9, width: w, borderRadius: 5, background: '#dfe3e8' }} />;
  return (
    <div style={BOX}>
      <div style={abs({ left: 0, top: 0, width: 390, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 })}>
        <div style={row({ justifyContent: 'space-between' })}>
          <span style={{ fontFamily: MONO, fontSize: 14, color: T.slate }}>BUG-112</span>
          <Pill bg={T.redBg} fg={T.redText} style={{ fontSize: 12, fontWeight: 800, padding: '3px 8px', borderRadius: 6 }}>CRITICAL</Pill>
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.25, color: T.onyx }}>Total harga salah hitung saat pakai 2 voucher</div>
        <div style={{ background: T.cloud, borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={row({ justifyContent: 'space-between' })}>{bar(120)}{bar(60)}</div>
          <div style={row({ justifyContent: 'space-between' })}>{bar(90)}{bar(50)}</div>
          <div style={row({ justifyContent: 'space-between' })}>
            <span style={{ fontSize: 15, fontWeight: 700, color: T.onyx }}>Total</span>
            <span style={{ fontSize: 16, fontWeight: 800, color: T.onyx, border: `3px solid ${T.red}`, borderRadius: 8, padding: '2px 8px' }}>Rp 85.000</span>
          </div>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 14, color: T.graphite, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span>1. Tambah 2 produk</span><span>2. Pakai voucher A + B</span><span>3. Lihat total</span>
        </div>
      </div>
      <div style={abs({ left: 210, top: 318, width: 250, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 })}>
        <div style={row({ gap: 10, fontSize: 16 })}><Check size={22} /><span style={{ color: T.slate, width: 72 }}>Expected</span><b style={{ color: T.onyx }}>Rp 70.000</b></div>
        <div style={row({ gap: 10, fontSize: 16 })}><Cross size={22} /><span style={{ color: T.slate, width: 72 }}>Actual</span><b style={{ color: T.onyx }}>Rp 85.000</b></div>
      </div>
    </div>
  );
};

/** L9 Severity vs priority: 2×2 matrix plus a Go / No-Go switch. */
const SeverityVisual = () => {
  const cells: [string, string, string, string, number][] = [
    ['Major · P2', '#fff8ee', T.amberText, T.amber, 0], ['Critical · P1', T.redBg, T.redText, T.red, 1],
    ['Minor · P3', '#f2fcf7', T.greenText, T.green, 3], ['Major · P2', '#fff8ee', T.amberText, T.amber, 2],
  ];
  return (
    <div style={BOX}>
      <div style={abs({ left: 0, top: 0, width: 320, padding: 20 })}>
        <div style={{ fontSize: 18, fontWeight: 800, color: T.onyx, marginBottom: 12 }}>Severity × Priority</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: 12, fontWeight: 700, letterSpacing: 1, color: T.slate, textAlign: 'center' }}>SEVERITY →</div>
          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {cells.map(([t, bg, fg, dot, n], i) => (
              <div key={i} style={{ height: 92, borderRadius: 10, background: bg, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: fg }}>{t}</span>
                <span style={row({ gap: 6 })}>{Array.from({ length: n }, (_, k) => <span key={k} style={{ width: 16, height: 16, borderRadius: 16, background: dot }} />)}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12, fontWeight: 700, letterSpacing: 1, color: T.slate, marginTop: 8 }}>PRIORITY →</div>
      </div>
      <div style={abs({ left: 150, top: 302, width: 310, padding: '18px 20px' })}>
        <Lbl>Rekomendasi · Rilis 2.4</Lbl>
        <div style={{ display: 'flex', background: T.cloud, borderRadius: 12, padding: 4, margin: '12px 0 10px' }}>
          <span style={{ flex: 1, textAlign: 'center', padding: '10px 0', fontSize: 20, fontWeight: 700, color: T.fog }}>Go</span>
          <span style={{ flex: 1, textAlign: 'center', padding: '10px 0', fontSize: 20, fontWeight: 800, color: T.white, background: T.red, borderRadius: 9 }}>No-Go</span>
        </div>
        <div style={{ fontSize: 14, color: T.slate }}>1 bug critical belum diperbaiki</div>
      </div>
    </div>
  );
};

/** Per-article visuals, keyed by file name without extension; these win over the module visuals. */
const VISUALS_BY_FILE: Partial<Record<string, React.FC>> = {
  '01-cara-membaca-prd-sebagai-qa': PrdReadVisual,
  '02-menulis-pertanyaan-klarifikasi': ClarifyVisual,
  '03-acceptance-criteria-yang-bisa-dites': AcceptanceVisual,
  '04-test-scenario-vs-test-case': ScenarioTreeVisual,
  '05-equivalence-partitioning-dan-boundary-value': BoundaryVisual,
  '06-menulis-test-case-yang-jelas': TestCaseVisual,
  '07-exploratory-testing-dengan-charter': CharterVisual,
  '08-anatomi-bug-report-yang-baik': BugReportVisual,
  '09-severity-vs-priority': SeverityVisual,
};

// ── Frame ───────────────────────────────────────────────────────────────────

interface Thumb { file: string; title: string; course: string; module: number; moduleName: string; lesson: number }

/** One colour family per module number: accent (text/fills, ≥4.5:1 on white), strip mid/soft, mosaic tints. */
const MODULE_PALETTE: Record<number, { accent: string; mid: string; soft: string; px: [string, string, string] }> = {
  1: { accent: '#1257a8', mid: T.violet, soft: T.lavender, px: ['#d6eaff', '#e8f3ff', '#f3f9ff'] },
  2: { accent: '#047857', mid: T.green, soft: '#bdf3dd', px: ['#cff3e3', '#e5f8ef', '#f2fcf7'] },
  3: { accent: '#b45309', mid: T.amber, soft: '#fde3b8', px: ['#fde5c4', '#fef0dc', '#fff8ee'] },
  4: { accent: '#6d28d9', mid: '#8b5cf6', soft: '#ddd6fe', px: ['#e4dcfd', '#efeafe', '#f7f5ff'] },
};

/** The brand pixel mosaic, large and soft, tinted per module, behind the visual. */
const SoftMosaic: React.FC<{ px: [string, string, string] }> = ({ px }) => (
  <div style={{ position: 'absolute', right: 24, top: 72, display: 'grid', gridTemplateColumns: 'repeat(12, 48px)', gap: 8 }}>
    {PATTERN.flatMap((r, y) => [...r].map((ch, x) => (
      <span key={`${x}-${y}`} style={{ width: 48, height: 48, borderRadius: 6, background: ch === 'B' ? px[0] : ch === 'W' ? px[1] : ch === 'P' ? px[2] : 'transparent' }} />
    )))}
  </div>
);

const Frame: React.FC<{ t: Thumb }> = ({ t }) => {
  const p = MODULE_PALETTE[t.module] ?? MODULE_PALETTE[1];
  const LessonVisual = VISUALS_BY_FILE[t.file.replace(/\.png$/, '')];
  const Visual = LessonVisual ?? VISUALS_BY_NAME[t.moduleName] ?? VISUALS[t.module] ?? RequirementVisual;
  // Shrink for long titles, and for long single words that can't wrap
  // (Indonesian compounds like "Dipertanggungjawabkan") so they stay in the column.
  const longestWord = Math.max(...t.title.split(/\s+/).map((w) => w.length));
  const titleSize = Math.min(
    t.title.length > 48 ? 60 : t.title.length > 36 ? 66 : 80,
    longestWord > 18 ? 52 : longestWord > 15 ? 60 : 80,
  );
  return (
    <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden', background: T.white, fontFamily: "'Inter', system-ui, sans-serif", color: T.onyx }}>
      <SoftMosaic px={p.px} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 48, padding: '60px 72px 76px' }}>
        <div style={{ flex: '0 0 612px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={row({ gap: 18 })}>
            <img src={LOGO} width={60} height={60} style={{ borderRadius: 14 }} />
            <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -0.5 }}>Mentor.QA</span>
            <span style={{ width: 2, height: 32, borderRadius: 2, background: T.ash }} />
            <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.3, color: T.graphite }}>{t.course}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={row({ gap: 14 })}>
              <span style={{ background: p.accent, color: T.white, borderRadius: 6, padding: '9px 16px', fontSize: 24, fontWeight: 800, letterSpacing: 0.6 }}>MODUL {t.module}</span>
              <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.3, color: p.accent }}>{t.moduleName}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: titleSize, lineHeight: 1.03, fontWeight: 800, letterSpacing: -2 }}>{t.title}</h1>
          </div>
          <div style={{ display: 'flex' }}>
            <span style={{ background: T.white, color: p.accent, border: `3px solid ${p.accent}`, borderRadius: 6, padding: '12px 26px', fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>Lesson {t.lesson}</span>
          </div>
        </div>
        <div style={{ flex: '1 1 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {LessonVisual ? <Visual /> : <div style={{ transform: 'scale(0.9)' }}><Visual /></div>}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 12, display: 'flex' }}>
        <span style={{ flex: 1, background: p.accent }} />
        <span style={{ flex: 1, background: p.mid }} />
        <span style={{ flex: 1, background: p.soft }} />
      </div>
    </div>
  );
};


// ── Course thumbnail ────────────────────────────────────────────────────────
// Course card shows the title under the image; the courses drawer crops to the
// top-left (object-left-top, ~108px wide), so brand + course name sit there.

const CourseFrame: React.FC<{ c: CourseFile; projectTitle: string }> = ({ c, projectTitle }) => {
  const articleCount = c.modules.reduce((n, m) => n + m.articles.length, 0);
  const missionCount = c.modules.filter((m) => m.mission).length;
  return (
    <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden', background: T.white, fontFamily: "'Inter', system-ui, sans-serif", color: T.graphite }}>
      <div style={{ position: 'absolute', top: -280, right: -200, width: 820, height: 820, borderRadius: '50%', background: `radial-gradient(circle, ${T.lilac} 0%, rgba(227,242,255,0.55) 45%, rgba(255,255,255,0) 70%)` }} />
      <Mosaic style={{ right: 28, bottom: 24, opacity: 0.3, transform: 'scaleY(-1)' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 8, background: T.violet }} />

      <div style={{ position: 'absolute', left: 72, top: 64, bottom: 64, width: 560, display: 'flex', flexDirection: 'column' }}>
        <div style={row({ gap: 12 })}>
          <img src={LOGO} width={44} height={44} style={{ borderRadius: 10 }} />
          <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.5, color: T.graphite }}>Mentor<span style={{ color: T.violet }}>.QA</span></span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={row({ gap: 14 })}>
            <QaCourseIcon size={50} />
            <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: 2.2, textTransform: 'uppercase', color: T.graphite }}>QA Course</span>
            <Pill bg={T.lilac} fg={T.violet} style={{ fontSize: 15, letterSpacing: 1.2, textTransform: 'uppercase' }}>{QA_COURSE_LEVEL_LABEL[c.level]}</Pill>
          </div>
          <h1 style={{ margin: '24px 0 0', fontSize: 80, lineHeight: 1.02, fontWeight: 600, letterSpacing: -2.4, color: T.graphite }}>{c.title}</h1>
          <div style={row({ gap: 22, marginTop: 30, fontSize: 21, color: T.slate })}>
            <span>{c.modules.length} modul</span>
            <span style={{ width: 5, height: 5, borderRadius: 5, background: T.ash }} />
            <span>{articleCount} materi</span>
            <span style={{ width: 5, height: 5, borderRadius: 5, background: T.ash }} />
            <span>{missionCount} misi</span>
            <span style={{ width: 5, height: 5, borderRadius: 5, background: T.ash }} />
            <span>±{c.estimatedHours} jam</span>
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', left: 690, right: 64, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={card({ width: 470, padding: '22px 24px' })}>
          <div style={row({ justifyContent: 'space-between', marginBottom: 6 })}>
            <span style={{ fontSize: 13, fontWeight: 600, color: T.steel, letterSpacing: 1.4, textTransform: 'uppercase' }}>Kurikulum</span>
            <span style={row({ gap: 8, fontSize: 14, color: T.slate })}><QaSimulatorIcon size={22} /> {projectTitle}</span>
          </div>
          {c.modules.map((m, i) => (
            <div key={m.title} style={row({ gap: 16, padding: '14px 0', borderTop: i === 0 ? 'none' : `1px solid ${T.frost}` })}>
              <span style={{ width: 38, height: 38, borderRadius: 38, flexShrink: 0, background: i === 0 ? T.violet : T.lilac, color: i === 0 ? T.white : T.violet, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 600 }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 19, fontWeight: 600, color: T.onyx }}>{m.title}</div>
                <div style={row({ gap: 14, marginTop: 4, fontSize: 14, color: T.slate })}>
                  <span style={row({ gap: 6 })}><QaLibraryIcon size={18} /> {m.articles.length} materi</span>
                  {m.mission && <span style={row({ gap: 6 })}><QaSimulatorIcon size={18} /> 1 misi</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Run ─────────────────────────────────────────────────────────────────────

function readThumbs(dir: string): Thumb[] {
  return readdirSync(dir).filter((f) => /^\d+.*\.md$/.test(f)).sort().map((f) => {
    const fm = readFileSync(join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const get = (k: string) => (fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1] ?? '').trim().replace(/^"(.*)"$/, '$1');
    // "Fintech QA Ready · Modul 1 (Requirement) · Lesson 1"
    const m = get('course').match(/^(.*?)\s*·\s*Modul\s+(\d+)\s*\((.*?)\)\s*·\s*Lesson\s+(\d+)/);
    if (!m) throw new Error(`${f}: frontmatter "course" tidak sesuai format "<Course> · Modul N (Nama) · Lesson N"`);
    return { file: f.replace(/\.md$/, '.png'), title: get('title'), course: m[1], module: Number(m[2]), moduleName: m[3], lesson: Number(m[4]) };
  });
}

const html = (body: string) => `<!doctype html><html><head><meta charset="utf-8" />
<style>
@font-face { font-family: 'Inter'; src: url(${FONT_INTER}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Plex Mono'; src: url(${FONT_MONO}) format('woff2'); font-weight: 400; }
* { box-sizing: border-box; } html, body { margin: 0; -webkit-font-smoothing: antialiased; }
</style></head><body>${body}</body></html>`;

async function main() {
  const argv = process.argv.slice(2);
  const courseOnly = argv.includes('--course');
  const dirArg = argv.find((a) => !a.startsWith('--'));
  if (!dirArg) throw new Error('Usage: course:thumbs <content-dir> [--course]   (--course: only course.png)');
  const dir = resolve(dirArg);
  const out = join(dir, 'thumbnails');
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.OG_BROWSER_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const t of courseOnly ? [] : readThumbs(dir)) {
    await page.setContent(html(renderToStaticMarkup(<Frame t={t} />)), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, t.file), clip: { x: 0, y: 0, width: W, height: H } });
    console.log('✓', join(dirArg, 'thumbnails', t.file));
  }
  const coursePath = join(dir, 'course.json');
  if (existsSync(coursePath)) {
    const c = JSON.parse(readFileSync(coursePath, 'utf8')) as CourseFile;
    const projectId = c.modules.find((m) => m.mission)?.mission?.projectId;
    const project = projectId
      ? (JSON.parse(readFileSync(resolve(ROOT, 'public/qa-simulator/config', `${projectId}.json`), 'utf8')) as { product: string }).product
      : '';
    await page.setContent(html(renderToStaticMarkup(<CourseFrame c={c} projectTitle={project ? `Praktik di ${project}` : ''} />)), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, 'course.png'), clip: { x: 0, y: 0, width: W, height: H } });
    console.log('✓', join(dirArg, 'thumbnails', 'course.png'));
  }
  await browser.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
