/* eslint-disable react-refresh/only-export-components -- Node build script, never loaded by Vite (no HMR). */
// Glossy 1280×720 article thumbnails for a QA Course content folder: soft blue
// waves, a grid in the corner, title split at ":" (dark first part, blue rest),
// and a tilted, layered "3D" scene per article (SCENES_BY_FILE) on the right.
// Same Chrome/Playwright pipeline as course-thumbs.tsx; articles without a
// scene are skipped with a note.
//
// Usage: npm run course:thumbs:glossy -- <content-dir> [--only 07,08] [--out <dir>]
// Output: <out or dir/thumbnails>/<NN>-<slug>.png
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '../..');
const W = 1280;
const H = 720;

const dataUri = (rel: string, mime: string) =>
  `data:${mime};base64,${readFileSync(resolve(ROOT, rel)).toString('base64')}`;
const FONT_INTER = dataUri('public/fonts/inter-latin-var.3100e775.woff2', 'font/woff2');
const FONT_MONO = dataUri('public/fonts/ibm-plex-mono-latin-400.08949f72.woff2', 'font/woff2');
const LOGO = dataUri('public/shared/img/mentor-logo.webp', 'image/webp');

const C = {
  navy: '#0b1533', ink: '#1f2a44', slate: '#5b6478', muted: '#8a93a6',
  blue: '#1f6bff', blueMid: '#4b8dff', blueSoft: '#dbe9ff', blueTint: '#eaf2ff',
  green: '#16a34a', greenBg: '#dcfce7', greenText: '#15803d',
  white: '#ffffff', line: '#e6ecf5',
};
const MONO = "'Plex Mono', ui-monospace, monospace";

type Css = React.CSSProperties;
const row = (extra: Css = {}): Css => ({ display: 'flex', alignItems: 'center', ...extra });

// ── Glossy building blocks ──────────────────────────────────────────────────

const SHADOW_CARD = '0 2px 0 rgba(255,255,255,0.9) inset, 0 40px 60px -24px rgba(20,60,150,0.35), 0 12px 24px -10px rgba(20,60,150,0.18)';
const glass = (extra: Css = {}): Css => ({
  background: 'linear-gradient(180deg, #ffffff 0%, #f5f8fd 100%)',
  border: '1px solid rgba(255,255,255,0.9)', borderRadius: 26, boxShadow: SHADOW_CARD, ...extra,
});

/** Rounded glossy blue tile with a white glyph (e.g. </>). */
const GlossyTile: React.FC<{ size: number; style?: Css; children: React.ReactNode }> = ({ size, style, children }) => (
  <div style={{
    position: 'absolute', width: size, height: size, borderRadius: size * 0.24,
    background: 'linear-gradient(150deg, #8cc2ff 0%, #4b8dff 45%, #1f63e8 100%)',
    boxShadow: 'inset 0 4px 2px rgba(255,255,255,0.55), inset 0 -10px 18px rgba(10,40,140,0.35), 0 30px 40px -14px rgba(25,80,200,0.55)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', ...style,
  }}>
    <div style={{ position: 'absolute', inset: 6, borderRadius: size * 0.2, background: 'linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 45%)' }} />
    {children}
  </div>
);

const CodeGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.7} viewBox="0 0 100 70" style={{ position: 'relative', filter: 'drop-shadow(0 4px 3px rgba(10,40,140,0.35))' }}>
    <path d="M30 12 L8 35 L30 58 M70 12 L92 35 L70 58 M58 6 L42 64" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Glossy shield with a white check mark. */
const Shield: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg width={size} height={size * 1.1} viewBox="0 0 200 220" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 28px 26px rgba(25,80,200,0.4))', ...style }}>
    <defs>
      <linearGradient id="sh-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9ccaff" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
      <linearGradient id="sh-i" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#5ea0ff" /><stop offset="1" stopColor="#1f63e8" /></linearGradient>
      <linearGradient id="sh-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <path d="M100 6 L186 38 C186 120 156 182 100 214 C44 182 14 120 14 38 Z" fill="url(#sh-o)" />
    <path d="M100 26 L168 52 C166 118 142 168 100 194 C58 168 34 118 32 52 Z" fill="url(#sh-i)" />
    <path d="M100 26 L168 52 C167 80 160 104 150 124 C120 90 70 80 34 84 C33 74 32 63 32 52 Z" fill="url(#sh-g)" />
    <path d="M64 112 L92 140 L142 86" fill="none" stroke="#1546b8" strokeOpacity="0.35" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 6)" />
    <path d="M64 112 L92 140 L142 86" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Two stacked glossy cylinders (a database). */
const Database: React.FC<{ width: number; style?: Css }> = ({ width, style }) => {
  const disk = (y: number) => (
    <g key={y} transform={`translate(0 ${y})`}>
      <path d="M10 30 L10 78 C10 100 190 100 190 78 L190 30 Z" fill="url(#db-side)" />
      <ellipse cx="100" cy="30" rx="90" ry="22" fill="url(#db-top)" />
      <ellipse cx="100" cy="30" rx="90" ry="22" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
      {[34, 54, 74].map((x) => <circle key={x} cx={x} cy={64} r={6} fill="#fff" fillOpacity="0.9" />)}
    </g>
  );
  return (
    <svg width={width} height={width * 0.95} viewBox="0 0 200 190" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 26px 22px rgba(25,80,200,0.35))', ...style }}>
      <defs>
        <linearGradient id="db-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a7cf0" /><stop offset="0.35" stopColor="#6aa8ff" /><stop offset="1" stopColor="#1f5fd8" /></linearGradient>
        <linearGradient id="db-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4dfff" /><stop offset="1" stopColor="#7fb3ff" /></linearGradient>
      </defs>
      {disk(80)}
      {disk(0)}
    </svg>
  );
};

const CheckDot: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <span style={{ width: size, height: size, borderRadius: size, flexShrink: 0, background: 'linear-gradient(160deg, #34d36f, #129a46)', boxShadow: '0 6px 10px -4px rgba(18,154,70,0.6), inset 0 2px 1px rgba(255,255,255,0.4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 12 12"><path d="M2.4 6.3l2.4 2.4 4.8-5.2" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);

const TrafficLights = () => (
  <div style={row({ gap: 9 })}>
    {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
      <span key={c} style={{ width: 16, height: 16, borderRadius: 16, background: c, boxShadow: 'inset 0 -2px 2px rgba(0,0,0,0.15), inset 0 2px 1px rgba(255,255,255,0.5)' }} />
    ))}
  </div>
);

/** Browser-ish window: blue title bar with traffic lights, white glossy body. */
const Window: React.FC<{ style?: Css; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: 'absolute', ...glass({ padding: 0, overflow: 'hidden' }), ...style }}>
    <div style={{ height: 50, padding: '0 22px', display: 'flex', alignItems: 'center', background: 'linear-gradient(180deg, #5b9bff 0%, #2f74f0 100%)', boxShadow: 'inset 0 2px 1px rgba(255,255,255,0.35)' }}>
      <TrafficLights />
    </div>
    <div style={{ padding: '22px 26px 26px' }}>{children}</div>
  </div>
);

// ── Scenes (right half, 620×600 box) ────────────────────────────────────────

const SCENE: Css = { position: 'relative', width: 620, height: 600 };
const TILT = 'perspective(1800px) rotateY(-14deg) rotateX(6deg) rotateZ(4deg)';

/** API: request window + response card, </> tile, shield, database. */
const ApiScene = () => (
  <div style={SCENE}>
    <GlossyTile size={138} style={{ right: 18, top: 8, transform: 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)' }}>
      <CodeGlyph size={86} />
    </GlossyTile>
    <Window style={{ left: 0, top: 70, width: 470, transform: TILT, transformOrigin: 'left center' }}>
      <div style={row({ gap: 14 })}>
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, fontSize: 22, color: C.white, background: 'linear-gradient(180deg, #3d86ff, #1559e0)', padding: '9px 16px', borderRadius: 10, boxShadow: '0 8px 14px -6px rgba(21,89,224,0.6)' }}>POST</span>
        <span style={{ flex: 1, fontFamily: MONO, fontSize: 19, color: C.ink, background: '#f1f4f9', padding: '10px 14px', borderRadius: 10 }}>/v1/bookings/{'{id}'}/pay</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 17, lineHeight: 1.75, color: C.ink, marginTop: 16 }}>
        <div>Authorization: Bearer ••••</div>
        <div>Idempotency-Key: 7f3c…8c11</div>
        <div style={{ marginTop: 6 }}>{'{ "method": "virtual_account" }'}</div>
      </div>
    </Window>
    <Shield size={170} style={{ right: -14, top: 196, transform: 'rotate(10deg)' }} />
    <Database width={150} style={{ left: 40, top: 402 }} />
    <div style={{ position: 'absolute', left: 150, top: 356, width: 430, ...glass({ padding: '24px 28px' }), transform: TILT }}>
      <div style={row({ gap: 14 })}>
        <span style={{ fontFamily: MONO, fontWeight: 600, fontSize: 22, color: C.greenText, background: C.greenBg, padding: '7px 14px', borderRadius: 10 }}>200 OK</span>
        <span style={{ fontFamily: MONO, fontSize: 18, color: C.muted }}>124 ms</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 18, lineHeight: 1.7, color: C.ink, marginTop: 14 }}>
        <div>{'"status": "waiting_payment",'}</div>
        <div>{'"total": 254000'}</div>
      </div>
      <div style={row({ gap: 12, marginTop: 16 })}>
        <CheckDot />
        <span style={{ fontSize: 19, color: C.ink }}>Side effect: 1 transaksi</span>
      </div>
    </div>
  </div>
);

/** Glossy padlock (auth). */
const Lock: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 160 184" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 26px 22px rgba(25,80,200,0.4))', ...style }}>
    <defs>
      <linearGradient id="lk-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c4dcff" /><stop offset="0.5" stopColor="#eef5ff" /><stop offset="1" stopColor="#8fb8f5" /></linearGradient>
      <linearGradient id="lk-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8cc2ff" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
      <linearGradient id="lk-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <path d="M40 84 L40 56 C40 12 120 12 120 56 L120 84" fill="none" stroke="url(#lk-s)" strokeWidth="20" strokeLinecap="round" />
    <rect x="10" y="74" width="140" height="106" rx="26" fill="url(#lk-b)" />
    <rect x="16" y="80" width="128" height="50" rx="22" fill="url(#lk-g)" />
    <circle cx="80" cy="118" r="14" fill="#fff" />
    <rect x="73" y="122" width="14" height="30" rx="7" fill="#fff" />
  </svg>
);

/** Glossy clipboard checklist glyph for a GlossyTile. */
const ChecklistGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'relative', overflow: 'visible', filter: 'drop-shadow(0 4px 3px rgba(10,40,140,0.35))' }}>
    {[18, 46, 74].map((y) => (
      <g key={y}>
        <path d={`M10 ${y} l7 7 l12 -13`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M44 ${y + 1} L90 ${y + 1}`} stroke="#fff" strokeOpacity="0.9" strokeWidth="9" strokeLinecap="round" />
      </g>
    ))}
  </svg>
);

const STATUS_STYLE: Record<string, [string, string]> = {
  2: [C.greenBg, C.greenText], 4: ['#fee2e2', '#b91c1c'],
};
const Status: React.FC<{ code: string; size?: number }> = ({ code, size = 17 }) => {
  const [bg, fg] = STATUS_STYLE[code[0]] ?? ['#fef3c7', '#b45309'];
  return <span style={{ fontFamily: MONO, fontWeight: 600, fontSize: size, color: fg, background: bg, padding: '5px 11px', borderRadius: 9 }}>{code}</span>;
};

/** API test case: table of the four categories, a 400 response, lock + checklist tile. */
const ApiTestCaseScene = () => {
  const rows: [string, string, string, string][] = [
    ['TC-01', 'Positif', 'data valid', '201'],
    ['TC-02', 'Validasi', 'passengers: 0', '400'],
    ['TC-03', 'Auth', 'tanpa token', '401'],
    ['TC-04', 'Bisnis', 'kursi habis', '409'],
  ];
  return (
    <div style={SCENE}>
      <Window style={{ left: 0, top: 58, width: 490, transform: TILT, transformOrigin: 'left center' }}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 10 })}>
          <span style={{ fontSize: 23, fontWeight: 800, color: C.navy, letterSpacing: -0.4 }}>API Test Case</span>
          <span style={{ fontFamily: MONO, fontSize: 16, color: C.muted }}>POST /bookings</span>
        </div>
        {rows.map(([id, cat, req, code], i) => (
          <div key={id} style={row({ gap: 14, padding: '9px 0', borderTop: i === 0 ? 'none' : `1px solid ${C.line}` })}>
            <span style={{ fontFamily: MONO, fontSize: 15, color: C.muted, width: 54 }}>{id}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.blue, background: C.blueTint, padding: '4px 10px', borderRadius: 8, width: 84, textAlign: 'center' }}>{cat}</span>
            <span style={{ flex: 1, fontFamily: MONO, fontSize: 16, color: C.ink }}>{req}</span>
            <Status code={code} />
          </div>
        ))}
      </Window>
      <GlossyTile size={132} style={{ right: 20, top: 0, transform: 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)' }}>
        <ChecklistGlyph size={78} />
      </GlossyTile>
      <Lock size={112} style={{ left: 10, top: 440, transform: 'rotate(-10deg)' }} />
      <div style={{ position: 'absolute', left: 190, top: 418, width: 400, ...glass({ padding: '22px 26px' }), transform: TILT }}>
        <div style={row({ gap: 12 })}>
          <Status code="400 Bad Request" size={20} />
          <span style={{ fontFamily: MONO, fontSize: 17, color: C.muted }}>TC-02</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 18, lineHeight: 1.7, color: C.ink, marginTop: 12 }}>
          <div>{'"field": "passengers",'}</div>
          <div>{'"message": "minimal 1"'}</div>
        </div>
        <div style={row({ gap: 12, marginTop: 14 })}>
          <CheckDot />
          <span style={{ fontSize: 19, color: C.ink }}>Expected = Actual</span>
        </div>
      </div>
    </div>
  );
};

/** Glossy magnifying glass (reading with a risk lens). */
const Magnifier: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 26px 22px rgba(25,80,200,0.4))', ...style }}>
    <defs>
      <linearGradient id="mg-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9ccaff" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
      <radialGradient id="mg-g" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffffff" stopOpacity="0.85" /><stop offset="0.6" stopColor="#dcebff" stopOpacity="0.45" /><stop offset="1" stopColor="#b9d6ff" stopOpacity="0.35" /></radialGradient>
      <linearGradient id="mg-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1a55d6" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
    </defs>
    <path d="M128 128 L182 182" stroke="url(#mg-h)" strokeWidth="30" strokeLinecap="round" />
    <circle cx="82" cy="82" r="66" fill="url(#mg-g)" stroke="url(#mg-r)" strokeWidth="20" />
    <path d="M44 66 C52 44 70 34 90 32" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity="0.9" />
  </svg>
);

/** Glossy amber warning triangle. */
const Warning: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg width={size} height={size * 0.9} viewBox="0 0 200 180" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 24px 20px rgba(200,110,10,0.4))', ...style }}>
    <defs>
      <linearGradient id="wr" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#ffd56a" /><stop offset="0.55" stopColor="#ffab1f" /><stop offset="1" stopColor="#e07b00" /></linearGradient>
      <linearGradient id="wr-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <path d="M86 18 C92 7 108 7 114 18 L192 152 C198 163 190 174 178 174 L22 174 C10 174 2 163 8 152 Z" fill="url(#wr)" />
    <path d="M86 18 C92 7 108 7 114 18 L150 80 C120 70 80 72 52 86 Z" fill="url(#wr-g)" />
    <rect x="89" y="60" width="22" height="62" rx="11" fill="#fff" />
    <circle cx="100" cy="146" r="12" fill="#fff" />
  </svg>
);

/** Glossy speech bubble with a check (aligned with PM and dev). */
const Bubble: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg width={size} height={size * 0.9} viewBox="0 0 200 180" style={{ position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 24px 20px rgba(25,80,200,0.4))', ...style }}>
    <defs>
      <linearGradient id="bb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8cc2ff" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
      <linearGradient id="bb-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <path d="M40 8 L160 8 C182 8 196 22 196 44 L196 104 C196 126 182 140 160 140 L84 140 L44 174 L50 140 L40 140 C18 140 4 126 4 104 L4 44 C4 22 18 8 40 8 Z" fill="url(#bb)" />
    <path d="M40 14 L160 14 C178 14 190 26 190 44 L190 64 C140 50 60 50 10 70 L10 44 C10 26 22 14 40 14 Z" fill="url(#bb-g)" />
    <path d="M66 76 L90 100 L136 52" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** White text glyph for a GlossyTile (e.g. "Rp"). */
const TextGlyph: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <span style={{ position: 'relative', fontSize: size, fontWeight: 800, letterSpacing: -1.5, color: C.white, textShadow: '0 4px 4px rgba(10,40,140,0.35)' }}>{text}</span>
);

const ClockGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'relative', overflow: 'visible', filter: 'drop-shadow(0 4px 3px rgba(10,40,140,0.35))' }}>
    <circle cx="50" cy="50" r="38" fill="none" stroke="#fff" strokeWidth="10" />
    <path d="M50 28 L50 52 L66 62" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DocGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'relative', overflow: 'visible', filter: 'drop-shadow(0 4px 3px rgba(10,40,140,0.35))' }}>
    <path d="M22 8 L62 8 L80 26 L80 92 L22 92 Z" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
    {[42, 58, 74].map((y, i) => <path key={y} d={`M34 ${y} L${i === 2 ? 56 : 68} ${y}`} stroke="#fff" strokeWidth="8" strokeLinecap="round" />)}
  </svg>
);

const Lbl: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: C.muted }}>{children}</div>
);
const Bar: React.FC<{ w: number; c?: string }> = ({ w, c = '#e3e9f3' }) => (
  <span style={{ display: 'block', height: 11, width: w, borderRadius: 6, background: c }} />
);
const QMark = () => (
  <span style={{ width: 30, height: 30, borderRadius: 30, flexShrink: 0, background: 'linear-gradient(160deg, #ffc44d, #f08c00)', boxShadow: '0 6px 10px -4px rgba(240,140,0,0.6), inset 0 2px 1px rgba(255,255,255,0.45)', color: C.white, fontSize: 18, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>?</span>
);
const XDot = () => (
  <span style={{ width: 30, height: 30, borderRadius: 30, flexShrink: 0, background: 'linear-gradient(160deg, #ff7a7a, #dc2626)', boxShadow: '0 6px 10px -4px rgba(220,38,38,0.6), inset 0 2px 1px rgba(255,255,255,0.4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="14" height="14" viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
  </span>
);

/** L1 PRD with a risk lens: PRD window with a highlighted number, magnifier, three questions. */
const PrdRiskScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 470, transform: TILT, transformOrigin: 'left center' }}>
      <div style={row({ justifyContent: 'space-between', marginBottom: 16 })}>
        <span style={{ fontSize: 23, fontWeight: 800, color: C.navy, letterSpacing: -0.4 }}>PRD · Top Up Saldo</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '5px 10px', borderRadius: 8 }}>Review QA</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        <Bar w={380} /><Bar w={330} />
        <div style={row({ gap: 10 })}>
          <span style={{ fontSize: 18, fontWeight: 700, color: C.navy, background: '#fde68a', padding: '4px 10px', borderRadius: 8 }}>Minimal top up Rp 10.000</span>
          <Bar w={90} />
        </div>
        <Bar w={360} /><Bar w={250} />
      </div>
      <div style={row({ gap: 10, marginTop: 18 })}>
        {['Uang', 'Keamanan', 'Regulasi'].map((l) => (
          <span key={l} style={{ fontSize: 15, fontWeight: 700, color: C.blue, background: C.blueTint, padding: '6px 12px', borderRadius: 9 }}>Lensa {l}</span>
        ))}
      </div>
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)' }}>
      <TextGlyph text="Rp" size={52} />
    </GlossyTile>
    <Magnifier size={150} style={{ left: 6, top: 392, transform: 'rotate(-6deg)' }} />
    <div style={{ position: 'absolute', left: 190, top: 380, width: 400, ...glass({ padding: '20px 24px' }), transform: TILT }}>
      <Lbl>Setiap angka butuh 3 jawaban</Lbl>
      {([['Batasnya berapa?', 'ok'], ['Inklusif atau tidak?', 'q'], ['Kalau dilanggar?', 'q']] as const).map(([t, s]) => (
        <div key={t} style={row({ gap: 12, marginTop: 12 })}>
          {s === 'ok' ? <CheckDot size={30} /> : <QMark />}
          <span style={{ fontSize: 19, color: C.ink }}>{t}</span>
        </div>
      ))}
    </div>
  </div>
);

/** L2 Missing failure cases: status flow window, warning triangle, failure list. */
const FailureCaseScene = () => {
  const pill = (t: string, bg: string, fg: string) => (
    <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: fg, background: bg, padding: '6px 11px', borderRadius: 9, whiteSpace: 'nowrap' }}>{t}</span>
  );
  const arrow = <span style={{ color: C.muted, fontSize: 18 }}>→</span>;
  return (
    <div style={SCENE}>
      <Window style={{ left: 0, top: 58, width: 480, transform: TILT, transformOrigin: 'left center' }}>
        <div style={row({ justifyContent: 'space-between', marginBottom: 18 })}>
          <span style={{ fontSize: 23, fontWeight: 800, color: C.navy, letterSpacing: -0.4 }}>Status transaksi</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#b91c1c', background: '#fee2e2', padding: '5px 10px', borderRadius: 8 }}>Happy path only?</span>
        </div>
        <div style={row({ gap: 10 })}>
          {pill('dibuat', '#eef1f7', C.ink)}{arrow}{pill('menunggu', C.blueTint, C.blue)}{arrow}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pill('berhasil', C.greenBg, C.greenText)}
            {pill('gagal', '#fee2e2', '#b91c1c')}
            {pill('kedaluwarsa', '#fef3c7', '#b45309')}
          </div>
        </div>
      </Window>
      <GlossyTile size={126} style={{ right: 22, top: 0, transform: 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)' }}>
        <ClockGlyph size={70} />
      </GlossyTile>
      <Warning size={150} style={{ left: 8, top: 400, transform: 'rotate(-8deg)' }} />
      <div style={{ position: 'absolute', left: 190, top: 360, width: 400, ...glass({ padding: '20px 24px' }), transform: TILT }}>
        <Lbl>Kasus gagal</Lbl>
        {['Saldo tidak cukup', 'Bank tidak merespons', 'Tombol bayar ditekan 2x'].map((t) => (
          <div key={t} style={row({ gap: 12, marginTop: 12 })}>
            <XDot />
            <span style={{ fontSize: 19, color: C.ink }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** L3 Feature summary: one-page summary window, speech bubble, fact vs assumption card. */
const SummaryScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 460, transform: TILT, transformOrigin: 'left center' }}>
      <div style={row({ justifyContent: 'space-between', marginBottom: 10 })}>
        <span style={{ fontSize: 23, fontWeight: 800, color: C.navy, letterSpacing: -0.4 }}>Ringkasan Fitur</span>
        <span style={{ fontFamily: MONO, fontSize: 15, color: C.muted }}>1 halaman</span>
      </div>
      {['Tujuan', 'Aktor', 'Alur utama', 'Aturan bisnis', 'Asumsi'].map((t, i) => (
        <div key={t} style={row({ gap: 14, padding: '7px 0', borderTop: i === 0 ? 'none' : `1px solid ${C.line}` })}>
          <span style={{ width: 28, height: 28, borderRadius: 28, flexShrink: 0, background: C.blueTint, color: C.blue, fontSize: 15, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
          <span style={{ fontSize: 18, fontWeight: 600, color: C.ink, width: 190, whiteSpace: 'nowrap' }}>{t}</span>
          <Bar w={i === 4 ? 60 : 130 - i * 12} />
        </div>
      ))}
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)' }}>
      <DocGlyph size={72} />
    </GlossyTile>
    <Bubble size={146} style={{ left: 4, top: 430, transform: 'rotate(-6deg)' }} />
    <div style={{ position: 'absolute', left: 180, top: 418, width: 410, ...glass({ padding: '20px 24px' }), transform: TILT }}>
      <div style={row({ gap: 12 })}>
        <span style={{ fontSize: 14, fontWeight: 800, color: C.greenText, background: C.greenBg, padding: '5px 10px', borderRadius: 8, width: 82, textAlign: 'center' }}>FAKTA</span>
        <span style={{ fontSize: 17, color: C.ink }}>Kursi ditahan 30 menit</span>
      </div>
      <div style={row({ gap: 12, marginTop: 14 })}>
        <span style={{ fontSize: 14, fontWeight: 800, color: '#b45309', background: '#fef3c7', padding: '5px 10px', borderRadius: 8, width: 82, textAlign: 'center' }}>ASUMSI</span>
        <span style={{ fontSize: 17, color: C.ink }}>Harga sudah termasuk pajak</span>
      </div>
      <div style={row({ gap: 12, marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.line}` })}>
        <CheckDot size={30} />
        <span style={{ fontSize: 18, color: C.ink }}>Persepsi sama dengan PM & dev</span>
      </div>
    </div>
  </div>
);

// ── More glossy objects & tile glyphs ───────────────────────────────────────

const objSvg = (size: number, ratio: number, style?: Css, shadow = 'rgba(25,80,200,0.4)'): React.SVGProps<SVGSVGElement> => ({
  width: size, height: size * ratio,
  style: { position: 'absolute', overflow: 'visible', filter: `drop-shadow(0 24px 20px ${shadow})`, ...style },
});
const glyphSvg = (size: number): React.SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: '0 0 100 100',
  style: { position: 'relative', overflow: 'visible', filter: 'drop-shadow(0 4px 3px rgba(10,40,140,0.35))' },
});
/** Shared blue gloss gradients; ids are prefixed per object so each SVG stays self-contained. */
const BlueDefs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8cc2ff" /><stop offset="0.5" stopColor="#4b8dff" /><stop offset="1" stopColor="#1a55d6" /></linearGradient>
    <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
  </defs>
);

const CalendarGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg {...glyphSvg(size)}>
    <rect x="12" y="18" width="76" height="70" rx="12" fill="none" stroke="#fff" strokeWidth="8" />
    <path d="M12 40 L88 40 M32 8 L32 26 M68 8 L68 26" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
    {[[32, 58], [50, 58], [68, 58], [32, 74], [50, 74]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#fff" />)}
  </svg>
);
const LayersGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg {...glyphSvg(size)}>
    <path d="M50 12 L90 32 L50 52 L10 32 Z" fill="#fff" />
    <path d="M14 50 L50 68 L86 50 M14 68 L50 86 L86 68" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const RefreshGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg {...glyphSvg(size)}>
    <path d="M80 42 A32 32 0 0 0 22 36 M20 58 A32 32 0 0 0 78 64" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    <path d="M84 20 L82 44 L58 40 M16 80 L18 56 L42 60" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const BoltGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg {...glyphSvg(size)}>
    <path d="M58 6 L20 56 L46 56 L40 94 L80 40 L54 40 Z" fill="#fff" strokeLinejoin="round" stroke="#fff" strokeWidth="4" />
  </svg>
);

const Target: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg {...objSvg(size, 1, style)} viewBox="0 0 200 200">
    <BlueDefs id="tg" />
    <circle cx="100" cy="100" r="92" fill="url(#tg-b)" />
    <circle cx="100" cy="100" r="66" fill="#fff" />
    <circle cx="100" cy="100" r="44" fill="url(#tg-b)" />
    <circle cx="100" cy="100" r="20" fill="#fff" />
    <ellipse cx="100" cy="56" rx="70" ry="38" fill="url(#tg-g)" />
    <path d="M100 100 L176 24" stroke="#1546b8" strokeWidth="9" strokeLinecap="round" />
    <path d="M168 14 L188 12 L186 32 L172 30 Z" fill="#ffab1f" />
    <circle cx="100" cy="100" r="7" fill="#1546b8" />
  </svg>
);

const Gauge: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg {...objSvg(size, 0.75, style)} viewBox="0 0 200 150">
    <defs>
      <linearGradient id="gg-arc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22c55e" /><stop offset="0.5" stopColor="#fbbf24" /><stop offset="1" stopColor="#ef4444" /></linearGradient>
    </defs>
    <BlueDefs id="gg" />
    <path d="M10 130 A90 90 0 0 1 190 130 L190 146 L10 146 Z" fill="url(#gg-b)" />
    <path d="M34 130 A66 66 0 0 1 166 130" fill="none" stroke="url(#gg-arc)" strokeWidth="18" strokeLinecap="round" />
    <path d="M16 112 A86 86 0 0 1 184 112 C140 80 60 80 16 112 Z" fill="url(#gg-g)" />
    <path d="M100 130 L150 82" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
    <circle cx="100" cy="130" r="12" fill="#fff" />
  </svg>
);

const Flag: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg {...objSvg(size, 1.1, style)} viewBox="0 0 180 200">
    <BlueDefs id="fl" />
    <rect x="20" y="10" width="14" height="186" rx="7" fill="#c4d6f0" />
    <path d="M34 20 C70 4 100 36 140 22 C150 19 160 16 170 12 L170 112 C130 128 100 96 64 110 C52 114 42 118 34 120 Z" fill="url(#fl-b)" />
    <path d="M34 20 C70 4 100 36 140 22 C150 19 160 16 170 12 L170 50 C130 64 90 36 34 58 Z" fill="url(#fl-g)" />
    <path d="M78 66 L96 84 L130 48" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Bug: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg {...objSvg(size, 1, style, 'rgba(200,40,40,0.35)')} viewBox="0 0 200 200">
    <defs>
      <linearGradient id="bug-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9a9a" /><stop offset="0.5" stopColor="#ef4444" /><stop offset="1" stopColor="#b91c1c" /></linearGradient>
      <linearGradient id="bug-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    {[[-1, 90], [-1, 120], [-1, 150], [1, 90], [1, 120], [1, 150]].map(([d, y]) => (
      <path key={`${d}${y}`} d={`M${100 + d * 40} ${y} L${100 + d * 82} ${y + (y - 120) * 0.5 - 6}`} stroke="#7f1d1d" strokeWidth="9" strokeLinecap="round" />
    ))}
    <path d="M78 46 L62 22 M122 46 L138 22" stroke="#7f1d1d" strokeWidth="8" strokeLinecap="round" />
    <circle cx="100" cy="62" r="30" fill="#7f1d1d" />
    <ellipse cx="100" cy="128" rx="58" ry="66" fill="url(#bug-b)" />
    <path d="M100 66 L100 192" stroke="#7f1d1d" strokeOpacity="0.5" strokeWidth="5" />
    <ellipse cx="86" cy="98" rx="34" ry="24" fill="url(#bug-g)" />
    {[[78, 118], [124, 108], [82, 156], [120, 150]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill="#7f1d1d" fillOpacity="0.55" />)}
  </svg>
);

const Rocket: React.FC<{ size: number; style?: Css }> = ({ size, style }) => (
  <svg {...objSvg(size, 1, style)} viewBox="0 0 200 200">
    <defs>
      <linearGradient id="rk-body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e6efff" /><stop offset="0.45" stopColor="#ffffff" /><stop offset="1" stopColor="#a9c6f2" /></linearGradient>
      <linearGradient id="rk-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd56a" /><stop offset="1" stopColor="#f97316" /></linearGradient>
    </defs>
    <BlueDefs id="rk" />
    <g transform="rotate(40 100 100)">
      <path d="M86 150 C80 172 100 196 100 196 C100 196 120 172 114 150 Z" fill="url(#rk-fire)" />
      <path d="M70 120 L44 150 L50 112 Z M130 120 L156 150 L150 112 Z" fill="url(#rk-b)" />
      <path d="M100 6 C136 34 140 90 130 150 L70 150 C60 90 64 34 100 6 Z" fill="url(#rk-body)" />
      <path d="M100 6 C116 18 126 34 132 52 L68 52 C74 34 84 18 100 6 Z" fill="url(#rk-b)" />
      <circle cx="100" cy="88" r="18" fill="url(#rk-b)" stroke="#fff" strokeWidth="6" />
      <path d="M78 150 L122 150 L118 162 L82 162 Z" fill="#1a55d6" />
    </g>
  </svg>
);

// ── Remaining scenes ────────────────────────────────────────────────────────

const TILE_TILT = 'perspective(800px) rotateY(-22deg) rotateX(12deg) rotateZ(-6deg)';
const chip = (t: string, bg: string, fg: string, extra: Css = {}) => (
  <span style={{ fontSize: 14, fontWeight: 800, color: fg, background: bg, padding: '5px 10px', borderRadius: 8, whiteSpace: 'nowrap', ...extra }}>{t}</span>
);
const AMBER: [string, string] = ['#fef3c7', '#b45309'];
const RED: [string, string] = ['#fee2e2', '#b91c1c'];
const GREEN: [string, string] = [C.greenBg, C.greenText];
const WinTitle: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
  <div style={row({ justifyContent: 'space-between', marginBottom: 14 })}>
    <span style={{ fontSize: 23, fontWeight: 800, color: C.navy, letterSpacing: -0.4 }}>{title}</span>
    {right}
  </div>
);

/** L4 One-page test plan: 8-part template grid, target, scope card. */
const TestPlanScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 470, transform: TILT, transformOrigin: 'left center' }}>
      <WinTitle title="Test Plan · Kode Bayar" right={<span style={{ fontFamily: MONO, fontSize: 15, color: C.muted }}>1 hal.</span>} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 14px' }}>
        {['Tujuan', 'Scope', 'Pendekatan', 'Environment', 'Data uji', 'Risiko', 'Jadwal', 'Entry / exit'].map((t, i) => (
          <div key={t} style={row({ gap: 10, background: i === 1 ? C.blueTint : '#f4f7fb', borderRadius: 10, padding: '8px 10px' })}>
            <span style={{ width: 24, height: 24, borderRadius: 24, flexShrink: 0, background: i === 1 ? C.blue : C.white, color: i === 1 ? C.white : C.blue, fontSize: 13, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
            <span style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{t}</span>
          </div>
        ))}
      </div>
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><CalendarGlyph size={70} /></GlossyTile>
    <Target size={140} style={{ left: 8, top: 420, transform: 'rotate(-6deg)' }} />
    <div style={{ position: 'absolute', left: 180, top: 400, width: 410, ...glass({ padding: '20px 24px' }), transform: TILT }}>
      <Lbl>Scope yang tegas</Lbl>
      <div style={row({ gap: 12, marginTop: 14 })}><CheckDot size={30} /><span style={{ fontSize: 18, color: C.ink }}>In: kode bayar, kedaluwarsa</span></div>
      <div style={row({ gap: 12, marginTop: 12 })}><XDot /><span style={{ fontSize: 18, color: C.ink }}>Out: refund (rilis berikutnya)</span></div>
    </div>
  </div>
);

/** L5 Risk-based testing: 3×3 likelihood × impact matrix, gauge, top risks. */
const RiskScene = () => {
  const tone = (s: number) => (s >= 6 ? RED : s >= 3 ? AMBER : GREEN);
  return (
    <div style={SCENE}>
      <Window style={{ left: 0, top: 58, width: 430, transform: TILT, transformOrigin: 'left center' }}>
        <WinTitle title="Matriks risiko" right={<span style={{ fontFamily: MONO, fontSize: 16, color: C.muted }}>L × I</span>} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {[3, 2, 1].flatMap((l) => [1, 2, 3].map((i) => {
            const s = l * i;
            const [bg, fg] = tone(s);
            return (
              <div key={`${l}${i}`} style={{ height: 50, borderRadius: 10, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 23, fontWeight: 800, color: fg, boxShadow: s === 9 ? `0 0 0 3px ${fg}` : 'none' }}>{s}</div>
            );
          }))}
        </div>
      </Window>
      <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><TextGlyph text="L×I" size={40} /></GlossyTile>
      <Gauge size={160} style={{ left: 0, top: 440, transform: 'rotate(-6deg)' }} />
      <div style={{ position: 'absolute', left: 190, top: 380, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
        <Lbl>Prioritas uji</Lbl>
        {([['R3', 'Konfirmasi bank telat', 9, RED, 'Tinggi'], ['R1', 'Tagihan ganda', 6, RED, 'Tinggi'], ['R5', 'Pesan error', 2, GREEN, 'Rendah']] as const).map(([id, t, s, [bg, fg], p]) => (
          <div key={id} style={row({ gap: 10, marginTop: 11 })}>
            <span style={{ fontFamily: MONO, fontSize: 15, color: C.muted, width: 28 }}>{id}</span>
            <span style={{ flex: 1, fontSize: 17, color: C.ink }}>{t}</span>
            <span style={{ fontSize: 17, fontWeight: 800, color: fg, width: 18, textAlign: 'right' }}>{s}</span>
            {chip(p, bg, fg, { width: 70, textAlign: 'center' })}
          </div>
        ))}
      </div>
    </div>
  );
};

/** L6 Entry/exit criteria and test levels: level pyramid, flag, exit checklist. */
const LevelsScene = () => {
  const levels: [string, number, string][] = [['End-to-end', 140, '#1a55d6'], ['UI', 210, '#2f74f0'], ['API', 280, '#4b8dff'], ['Unit', 350, '#7fb3ff']];
  return (
    <div style={SCENE}>
      <Window style={{ left: 0, top: 58, width: 460, transform: TILT, transformOrigin: 'left center' }}>
        <WinTitle title="Level pengujian" right={chip('API dulu', C.blueTint, C.blue)} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
          {levels.map(([t, w, c]) => (
            <div key={t} style={{ width: w, height: 40, borderRadius: 10, background: `linear-gradient(180deg, ${c}, ${c}dd)`, boxShadow: 'inset 0 2px 1px rgba(255,255,255,0.4)', color: C.white, fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', outline: t === 'API' ? '3px solid #ffab1f' : 'none', outlineOffset: 2 }}>{t}</div>
          ))}
        </div>
      </Window>
      <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><LayersGlyph size={72} /></GlossyTile>
      <Flag size={130} style={{ left: 20, top: 412, transform: 'rotate(-6deg)' }} />
      <div style={{ position: 'absolute', left: 190, top: 396, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
        <Lbl>Exit criteria</Lbl>
        {([['100% test prioritas tinggi', true], ['0 bug critical / high', true], ['Regression lulus', false]] as const).map(([t, ok]) => (
          <div key={t} style={row({ gap: 12, marginTop: 11 })}>
            {ok ? <CheckDot size={30} /> : <QMark />}
            <span style={{ fontSize: 18, color: C.ink }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** L9 Idempotency: the same request twice, one transaction, bug for the double charge. */
const IdempotencyScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 480, transform: TILT, transformOrigin: 'left center' }}>
      <WinTitle title="Request yang sama, 2x" right={chip('Retry', AMBER[0], AMBER[1])} />
      {['#1', '#2'].map((n) => (
        <div key={n} style={row({ gap: 12, padding: '10px 12px', marginTop: n === '#2' ? 10 : 0, background: '#f4f7fb', borderRadius: 12 })}>
          <span style={{ fontFamily: MONO, fontSize: 15, color: C.muted, width: 22 }}>{n}</span>
          <span style={{ fontSize: 14, fontWeight: 800, color: C.white, background: C.blue, padding: '4px 9px', borderRadius: 7 }}>POST</span>
          <div style={{ flex: 1, fontFamily: MONO, fontSize: 14, lineHeight: 1.45, color: C.ink }}>
            <div>/bookings/BK-90812/pay</div>
            <div style={{ color: C.slate }}>Idempotency-Key: 7f3c…</div>
          </div>
          <Status code="201" />
        </div>
      ))}
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><RefreshGlyph size={70} /></GlossyTile>
    <Bug size={136} style={{ left: 14, top: 428, transform: 'rotate(-14deg)' }} />
    <div style={{ position: 'absolute', left: 190, top: 386, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
      <Lbl>Side effect</Lbl>
      <div style={row({ gap: 14, marginTop: 10 })}>
        <span style={{ fontSize: 50, fontWeight: 800, color: C.navy, letterSpacing: -2 }}>1</span>
        <span style={{ fontSize: 18, color: C.ink, lineHeight: 1.3 }}>transaksi tercatat<br /><span style={{ color: C.slate }}>saldo terpotong 1x</span></span>
      </div>
      <div style={row({ gap: 12, marginTop: 8 })}><CheckDot size={30} /><span style={{ fontSize: 18, color: C.ink }}>Satu aksi, satu efek</span></div>
    </div>
  </div>
);

/** L10 Retest vs regression: release notes read with suspicion, magnifier, two questions. */
const ReleaseNotesScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 470, transform: TILT, transformOrigin: 'left center' }}>
      <WinTitle title="Release notes" right={<span style={{ fontFamily: MONO, fontSize: 15, color: C.muted }}>2.8.0-rc2</span>} />
      {([['BK-12', 'Maks kursi divalidasi', 'Retest', GREEN], ['BK-17', 'Rumus biaya layanan', 'Retest', GREEN], ['Baru', 'Pemilih tanggal', 'Regression', [C.blueTint, C.blue]], ['BK-19', 'Belum termasuk', 'Known issue', AMBER]] as const).map(([id, t, tag, [bg, fg]], i) => (
        <div key={id} style={row({ gap: 12, padding: '9px 0', borderTop: i === 0 ? 'none' : `1px solid ${C.line}` })}>
          <span style={{ fontFamily: MONO, fontSize: 15, color: C.muted, width: 56 }}>{id}</span>
          <span style={{ flex: 1, fontSize: 17, color: C.ink }}>{t}</span>
          {chip(tag, bg, fg)}
        </div>
      ))}
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><TextGlyph text="rc2" size={44} /></GlossyTile>
    <Magnifier size={140} style={{ left: 10, top: 430, transform: 'rotate(-6deg)' }} />
    <div style={{ position: 'absolute', left: 190, top: 400, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
      <div style={row({ gap: 12 })}>{chip('RETEST', ...GREEN, { width: 116, textAlign: 'center' })}<span style={{ fontSize: 18, color: C.ink }}>Bug-nya beres?</span></div>
      <div style={row({ gap: 12, marginTop: 14 })}>{chip('REGRESSION', C.blueTint, C.blue, { width: 116, textAlign: 'center' })}<span style={{ fontSize: 18, color: C.ink }}>Yang lama aman?</span></div>
    </div>
  </div>
);

/** L11 Regression suite: three layers, shield, run result. */
const RegressionSuiteScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 470, transform: TILT, transformOrigin: 'left center' }}>
      <WinTitle title="Regression suite" right={chip('rc2', C.blueTint, C.blue)} />
      {([['Smoke', 'menit', 8, 90, true], ['Terarah', 'jam', 42, 220, true], ['Full', 'hari', 210, 360, false]] as const).map(([t, d, n, w, on]) => (
        <div key={t} style={{ marginTop: 10 }}>
          <div style={row({ justifyContent: 'space-between', fontSize: 16, marginBottom: 5 })}>
            <span style={{ fontWeight: 700, color: on ? C.navy : C.muted }}>{t} <span style={{ fontWeight: 500, color: C.muted }}>· {d}</span></span>
            <span style={{ fontFamily: MONO, color: C.slate }}>{n} TC</span>
          </div>
          <span style={{ display: 'block', height: 14, width: w, borderRadius: 7, background: on ? 'linear-gradient(90deg, #4b8dff, #1a55d6)' : '#e3e9f3' }} />
        </div>
      ))}
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><BoltGlyph size={70} /></GlossyTile>
    <Shield size={130} style={{ left: 22, top: 418, transform: 'rotate(-8deg)' }} />
    <div style={{ position: 'absolute', left: 190, top: 390, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
      <div style={row({ justifyContent: 'space-between' })}>
        <Lbl>Hasil regression</Lbl>
        <span style={{ fontFamily: MONO, fontSize: 16, color: C.slate }}>48 / 50</span>
      </div>
      <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 12 }}>
        <span style={{ flex: 48, background: '#22c55e' }} /><span style={{ flex: 1, background: '#ef4444' }} /><span style={{ flex: 1, background: '#cbd5e1' }} />
      </div>
      <div style={row({ gap: 16, marginTop: 14, fontSize: 17, color: C.ink })}>
        <span style={row({ gap: 8 })}><CheckDot size={26} />48 pass</span>
        <span style={row({ gap: 8 })}><XDot />1 fail</span>
        <span style={{ color: C.slate }}>1 blocked</span>
      </div>
    </div>
  </div>
);

/** L12 Release sign-off: Go / Conditional Go / No-Go switch, conditions, rocket. */
const SignOffScene = () => (
  <div style={SCENE}>
    <Window style={{ left: 0, top: 58, width: 480, transform: TILT, transformOrigin: 'left center' }}>
      <WinTitle title="Sign-off rilis rc2" right={<span style={{ fontFamily: MONO, fontSize: 15, color: C.muted }}>QA</span>} />
      <div style={{ display: 'flex', background: '#f1f4f9', borderRadius: 12, padding: 4 }}>
        {['Go', 'Conditional Go', 'No-Go'].map((t) => (
          <span key={t} style={{ flex: t === 'Conditional Go' ? 1.6 : 1, textAlign: 'center', padding: '9px 0', fontSize: 16, fontWeight: 800, borderRadius: 9, color: t === 'Conditional Go' ? C.white : C.muted, background: t === 'Conditional Go' ? 'linear-gradient(180deg, #ffb53d, #f08c00)' : 'transparent', boxShadow: t === 'Conditional Go' ? '0 6px 12px -6px rgba(240,140,0,0.7)' : 'none' }}>{t}</span>
        ))}
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', color: C.muted, margin: '16px 0 4px' }}>Syarat</div>
      {['BK-24 di-fix sebelum Kamis 14.00', 'Rilis bertahap 10% user', 'Pantau error 2 jam pertama'].map((t) => (
        <div key={t} style={row({ gap: 10, marginTop: 7 })}>
          <span style={{ width: 8, height: 8, borderRadius: 8, background: '#f08c00' }} />
          <span style={{ fontSize: 16, color: C.ink }}>{t}</span>
        </div>
      ))}
    </Window>
    <GlossyTile size={126} style={{ right: 22, top: 0, transform: TILE_TILT }}><TextGlyph text="GO" size={48} /></GlossyTile>
    <Rocket size={150} style={{ left: 8, top: 420 }} />
    <div style={{ position: 'absolute', left: 190, top: 418, width: 400, ...glass({ padding: '18px 24px' }), transform: TILT }}>
      <Lbl>Rekomendasi QA</Lbl>
      <div style={{ fontSize: 30, fontWeight: 800, color: C.navy, letterSpacing: -0.8, marginTop: 6 }}>Conditional Go</div>
      <div style={row({ gap: 10, marginTop: 8 })}><CheckDot size={26} /><span style={{ fontSize: 17, color: C.ink }}>Exit criteria 4 / 5, tercatat</span></div>
    </div>
  </div>
);

/** Per-article scenes, keyed by file name without extension. */
const SCENES_BY_FILE: Partial<Record<string, React.FC>> = {
  '01-membaca-prd-fitur-uang-dengan-kacamata-risiko': PrdRiskScene,
  '02-kasus-gagal-yang-sering-hilang-dari-prd': FailureCaseScene,
  '03-menulis-ringkasan-pemahaman-fitur': SummaryScene,
  '04-test-plan-satu-halaman': TestPlanScene,
  '05-risk-based-testing-likelihood-impact': RiskScene,
  '06-entry-exit-criteria-dan-level-pengujian': LevelsScene,
  '07-dasar-http-untuk-qa': ApiScene,
  '08-menyusun-api-test-case': ApiTestCaseScene,
  '09-idempotency-side-effect-dan-bug-report-api': IdempotencyScene,
  '10-retest-vs-regression-dan-membaca-release-notes': ReleaseNotesScene,
  '11-memilih-regression-suite': RegressionSuiteScene,
  '12-release-sign-off-go-no-go': SignOffScene,
};

// ── Frame ───────────────────────────────────────────────────────────────────

interface Thumb { file: string; title: string; course: string; module: number; moduleName: string; lesson: number }

/** Soft blue waves and grid on the right, behind the scene. */
const Backdrop = () => (
  <>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f7faff" /><stop offset="0.5" stopColor="#f2f7ff" /><stop offset="1" stopColor="#e3eeff" /></linearGradient>
        <linearGradient id="w1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e6f0ff" /><stop offset="1" stopColor="#bcd7ff" /></linearGradient>
        <linearGradient id="w2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9dfff" /><stop offset="1" stopColor="#7fb0ff" /></linearGradient>
        <linearGradient id="w3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9cc4ff" /><stop offset="1" stopColor="#3f86ff" /></linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#bg)" />
      <path d={`M560 ${H} C600 520 520 300 700 160 C800 80 900 40 1000 0 L${W} 0 L${W} ${H} Z`} fill="url(#w1)" opacity="0.8" />
      <path d={`M760 ${H} C760 560 820 420 980 330 C1100 260 1200 200 ${W} 120 L${W} ${H} Z`} fill="url(#w2)" opacity="0.85" />
      <path d={`M980 ${H} C1020 640 1120 560 ${W} 520 L${W} ${H} Z`} fill="url(#w3)" opacity="0.9" />
      <path d={`M-80 ${H} C120 600 280 660 420 ${H} Z`} fill="#e7f0ff" opacity="0.7" />
      <ellipse cx="420" cy="320" rx="420" ry="300" fill="url(#glow)" />
    </svg>
    <div style={{
      position: 'absolute', right: 0, top: 0, width: 460, height: 340,
      backgroundImage: 'linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)',
      backgroundSize: '46px 46px',
      WebkitMaskImage: 'radial-gradient(ellipse at top right, #000 20%, transparent 72%)',
    }} />
  </>
);

const Frame: React.FC<{ t: Thumb; Scene: React.FC }> = ({ t, Scene }) => {
  // "Lead: rest" → lead big navy, rest smaller blue on its own lines.
  // No colon → first word navy, the rest blue, one size (e.g. "Menyusun API Test Case").
  const colon = t.title.indexOf(':');
  const lead = colon < 0 ? t.title.split(' ')[0] : t.title.slice(0, colon + 1);
  const rest = colon < 0 ? t.title.slice(lead.length).trim() : t.title.slice(colon + 1).trim();
  const leadSize = lead.length > 34 ? 58 : lead.length > 22 ? 66 : 78;
  // Long single words (e.g. "Dipertanggungjawabkan") can't wrap: cap the size so they fit 560px.
  const longestWord = Math.max(...t.title.split(/\s+/).map((w) => w.length));
  const fitWord = Math.floor(560 / (longestWord * 0.55));
  const restSize = Math.min(fitWord, colon < 0 ? (t.title.length > 50 ? 54 : t.title.length > 36 ? 60 : t.title.length > 26 ? 68 : 78) : rest.length > 40 ? 44 : rest.length > 28 ? 52 : 58);
  return (
    <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden', fontFamily: "'Inter', system-ui, sans-serif", color: C.navy }}>
      <Backdrop />
      <div style={{ position: 'absolute', left: 72, top: 58, bottom: 68, width: 620, display: 'flex', flexDirection: 'column' }}>
        <div style={row({ gap: 18 })}>
          <img src={LOGO} width={58} height={58} style={{ borderRadius: 14, boxShadow: '0 10px 18px -8px rgba(31,107,255,0.6)' }} />
          <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>Mentor<span style={{ color: C.blue }}>.QA</span></span>
          <span style={{ width: 2, height: 32, borderRadius: 2, background: '#c9d2e0' }} />
          <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.4, color: C.ink }}>{t.course}</span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
          <div style={row({ gap: 14 })}>
            <span style={{ background: 'linear-gradient(180deg, #2f78ff, #1559e0)', color: C.white, borderRadius: 8, padding: '9px 16px', fontSize: 24, fontWeight: 800, letterSpacing: 0.6, boxShadow: '0 8px 14px -8px rgba(21,89,224,0.7)' }}>MODUL {t.module}</span>
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.3, color: C.blue }}>{t.moduleName}</span>
          </div>
          <h1 style={{ margin: 0, maxWidth: 560, fontWeight: 800, letterSpacing: -2.2, lineHeight: 1.02 }}>
            {colon < 0 ? (
              <span style={{ display: 'block', fontSize: restSize }}>
                <span style={{ color: C.navy }}>{lead}</span> <span style={{ color: C.blue }}>{rest}</span>
              </span>
            ) : (
              <>
                <span style={{ display: 'block', fontSize: leadSize, color: C.navy }}>{lead}</span>
                {rest && <span style={{ display: 'block', fontSize: restSize, letterSpacing: -1.6, lineHeight: 1.08, marginTop: 8, color: C.blue }}>{rest}</span>}
              </>
            )}
          </h1>
        </div>
        <div style={{ display: 'flex' }}>
          <span style={{ background: 'rgba(255,255,255,0.7)', color: C.blue, border: `3px solid ${C.blue}`, borderRadius: 8, padding: '10px 26px', fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>Lesson {t.lesson}</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 640, top: 60, width: 620, height: 600 }}>
        <Scene />
      </div>
    </div>
  );
};

// ── Run ─────────────────────────────────────────────────────────────────────

function readThumbs(dir: string): Thumb[] {
  return readdirSync(dir).filter((f) => /^\d+.*\.md$/.test(f)).sort().map((f) => {
    const fm = readFileSync(join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const get = (k: string) => (fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1] ?? '').trim().replace(/^"(.*)"$/, '$1');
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
  const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const only = opt('--only')?.split(',').map((s) => s.trim()).filter(Boolean);
  const dirArg = argv.find((a, i) => !a.startsWith('--') && !['--only', '--out'].includes(argv[i - 1]));
  if (!dirArg) throw new Error('Usage: course:thumbs:glossy <content-dir> [--only 07,08] [--out <dir>]');
  const dir = resolve(dirArg);
  const out = resolve(opt('--out') ?? join(dir, 'thumbnails'));
  mkdirSync(out, { recursive: true });
  const thumbs = readThumbs(dir).filter((t) => !only || only.some((p) => t.file.startsWith(p)));
  const browser = await chromium.launch({ channel: process.env.OG_BROWSER_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const t of thumbs) {
    const Scene = SCENES_BY_FILE[t.file.replace(/\.png$/, '')];
    if (!Scene) { console.log('– skip (belum ada scene):', t.file); continue; }
    await page.setContent(html(renderToStaticMarkup(<Frame t={t} Scene={Scene} />)), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, t.file), clip: { x: 0, y: 0, width: W, height: H } });
    console.log('✓', join(out, t.file));
  }
  await browser.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
