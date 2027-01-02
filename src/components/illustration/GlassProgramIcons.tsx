import React, { useId } from 'react';

// Duotone icons of the Mentor.QA programs, made to sit on glass surfaces
// (components/common/glass.ts). Two layers of the brand blue: a translucent
// back layer that lets the glass show through, a solid gradient front layer,
// plus white details. No tile of their own: the glass is the tile.
// The flat brand set (ProductIcons.tsx) stays the icon everywhere else.
// 48×48 viewBox; decorative (aria-hidden), pair with a visible label.

/**
 * Optional colour family replacing the brand blue (e.g. to match a coloured
 * tile): `from`/`to` = front gradient, `light` = translucent back layer and
 * solid accent strokes. Passed down as CSS variables, so only the parts that
 * read them (gradient, LIGHT, ACCENT) change; white details and other fixed
 * colours stay.
 */
export interface DuoHue { from: string; to: string; light: string }

export interface GlassIconProps { size?: number; className?: string; hue?: DuoHue }

// SVG presentation attributes can't read CSS variables, so these go through `style`.
const LIGHT = { style: { fill: 'var(--duo-light, #3b9eff)' }, fillOpacity: 0.26 } as const;
const ACCENT: React.CSSProperties = { stroke: 'var(--duo-accent, #2f8ff0)' };

const Duo: React.FC<GlassIconProps & { children: (g: string) => React.ReactNode }> = ({ size = 40, className, hue, children }) => {
  const id = useId().replace(/:/g, '');
  const g = `url(#${id})`;
  const vars = hue
    ? ({ '--duo-from': hue.from, '--duo-to': hue.to, '--duo-light': hue.light, '--duo-accent': hue.to } as React.CSSProperties)
    : undefined;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} style={vars} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--duo-from, #6cbcff)' }} />
          <stop offset="1" style={{ stopColor: 'var(--duo-to, #1f87e6)' }} />
        </linearGradient>
      </defs>
      {children(g)}
    </svg>
  );
};

/** QA Course: mortarboard. */
export const GlassCourseIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M11 24v9.5c0 2 5.8 5.5 13 5.5s13-3.5 13-5.5V24" {...LIGHT} />
        <path d="M24 8 4 17.5 24 27l20-9.5z" fill={g} />
        <path d="M24 12.5 13.5 17.5" stroke="#fff" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
        {/* solid colour: a gradient with objectBoundingBox can't paint a straight line */}
        <path d="M40 19.5V31" style={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="40" cy="33" r="2.6" fill={g} />
      </>
    )}
  </Duo>
);

/** QA Simulator: lab flask with liquid. */
export const GlassSimulatorIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M19.5 7h9v11.5l10 17.6A4.6 4.6 0 0 1 34.5 43h-21a4.6 4.6 0 0 1-4-6.9l10-17.6z" {...LIGHT} />
        <path d="M13.8 29h20.4l4.3 7.1A4.6 4.6 0 0 1 34.5 43h-21a4.6 4.6 0 0 1-4-6.9z" fill={g} />
        <rect x="16.5" y="4" width="15" height="4.5" rx="2.25" fill={g} />
        <circle cx="19.5" cy="35.5" r="2.1" fill="#fff" fillOpacity="0.85" />
        <circle cx="26" cy="38.5" r="1.4" fill="#fff" fillOpacity="0.7" />
      </>
    )}
  </Duo>
);

/** QA Library: books on a shelf. */
export const GlassLibraryIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="7" y="11" width="9" height="30" rx="2" {...LIGHT} />
        <rect x="30" y="11" width="9" height="30" rx="2" transform="rotate(-12 34.5 26)" {...LIGHT} />
        <rect x="18" y="6" width="10" height="35" rx="2" fill={g} />
        <rect x="20.5" y="11" width="5" height="2" rx="1" fill="#fff" fillOpacity="0.8" />
        <rect x="20.5" y="34" width="5" height="2" rx="1" fill="#fff" fillOpacity="0.8" />
        <rect x="5" y="41" width="38" height="3.5" rx="1.75" fill={g} />
      </>
    )}
  </Duo>
);

/** Portfolio QA: profile card with a verified badge. */
export const GlassPortfolioIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="4" y="8" width="38" height="30" rx="5" {...LIGHT} />
        <circle cx="16" cy="19.5" r="5" fill={g} />
        <path d="M8.5 32a7.5 6 0 0 1 15 0z" fill={g} />
        <rect x="27" y="16" width="10" height="3" rx="1.5" fill={g} />
        <rect x="27" y="22" width="7" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
        <circle cx="38" cy="37" r="7" fill={g} />
        <path d="M34.8 37.2l2.2 2.2 4.2-4.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Mentoring 1-on-1: two chat bubbles. */
export const GlassMentoringIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M5 10a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H14l-6 5v-5.6A5 5 0 0 1 5 19z" {...LIGHT} />
        <path d="M15 21a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v10a5 5 0 0 1-3 4.6V42l-6.5-5.5H20a5 5 0 0 1-5-5z" fill={g} />
        <circle cx="22.5" cy="26.3" r="1.9" fill="#fff" />
        <circle cx="29" cy="26.3" r="1.9" fill="#fff" />
        <circle cx="35.5" cy="26.3" r="1.9" fill="#fff" />
      </>
    )}
  </Duo>
);

/** Certificate of completion: document with a seal and ribbon. */
export const GlassCertificateIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="4" y="7" width="38" height="28" rx="4" {...LIGHT} />
        <rect x="10" y="14" width="18" height="3" rx="1.5" fill={g} />
        <rect x="10" y="20" width="12" height="2.6" rx="1.3" fill={g} fillOpacity="0.55" />
        <path d="M30 33v12l4-3 4 3V33z" fill={g} fillOpacity="0.7" />
        <circle cx="34" cy="29" r="8" fill={g} />
        <circle cx="34" cy="29" r="4.5" fill="none" stroke="#fff" strokeWidth="1.6" strokeOpacity="0.9" />
      </>
    )}
  </Duo>
);

/** Own link: two chain links (portfolio URL). */
export const GlassLinkIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="5" y="24" width="26" height="13" rx="6.5" transform="rotate(-45 18 30.5)" fill="none" stroke="#3b9eff" strokeOpacity="0.45" strokeWidth="4.5" />
        <rect x="17" y="11" width="26" height="13" rx="6.5" transform="rotate(-45 30 17.5)" fill="none" stroke={g} strokeWidth="4.5" />
      </>
    )}
  </Duo>
);

/** PRD / requirement document with a highlighted line. */
export const GlassDocIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M11 5h18l9 9v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" {...LIGHT} />
        <path d="M29 5v6a3 3 0 0 0 3 3h6z" fill={g} />
        <rect x="14" y="20" width="18" height="3.2" rx="1.6" fill={g} />
        <rect x="14" y="27" width="20" height="3.2" rx="1.6" fill="#f5b301" fillOpacity="0.8" />
        <rect x="14" y="34" width="12" height="3.2" rx="1.6" fill={g} fillOpacity="0.55" />
      </>
    )}
  </Duo>
);

/** CV / resume: a page with the person's photo and text lines. */
export const GlassCvIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M11 5h18l9 9v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" {...LIGHT} />
        <path d="M29 5v6a3 3 0 0 0 3 3h6z" fill={g} />
        <circle cx="18.5" cy="17.5" r="4.6" fill={g} />
        <path d="M11.5 29a7 7 0 0 1 14 0z" fill={g} />
        <rect x="28" y="20" width="6" height="2.8" rx="1.4" fill={g} fillOpacity="0.55" />
        <rect x="13" y="33" width="20" height="2.8" rx="1.4" fill={g} />
        <rect x="13" y="38" width="13" height="2.8" rx="1.4" fill={g} fillOpacity="0.55" />
      </>
    )}
  </Duo>
);

/** Test case checklist on a clipboard. */
export const GlassChecklistIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="8" y="8" width="32" height="36" rx="5" {...LIGHT} />
        <rect x="17" y="4" width="14" height="8" rx="3" fill={g} />
        <path d="M14 22l3 3 5-5.5M14 33l3 3 5-5.5" fill="none" style={ACCENT} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="26" y="21" width="9" height="3" rx="1.5" fill={g} />
        <rect x="26" y="32" width="9" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
      </>
    )}
  </Duo>
);

// Eyes and mouth of the agent: white by default, a dark colour when the head is light.
const FACE: React.CSSProperties = { fill: 'var(--duo-face, #fff)' };

/** AI agent: robot head with an antenna and a sparkle (agentic QA). Face colour: CSS var `--duo-face` (default white), for a light head; the eyes group has class `glass-agent-eyes` for an optional blink. */
export const GlassAgentIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        {/* translucent halo behind the head, offset down-left like the other duo icons */}
        <rect x="5" y="17" width="34" height="25" rx="10" {...LIGHT} />
        {/* antenna */}
        <path d="M24 15V9.5" style={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="24" cy="7.5" r="2.8" fill={g} />
        {/* ears */}
        <rect x="8" y="23" width="4" height="9" rx="2" fill={g} />
        <rect x="36" y="23" width="4" height="9" rx="2" fill={g} />
        {/* head */}
        <rect x="11" y="15" width="26" height="23" rx="8" fill={g} />
        {/* eyes with a catchlight each (class glass-agent-eyes: a page may animate a blink on it) */}
        <g className="glass-agent-eyes">
          <ellipse cx="19" cy="25.5" rx="2.9" ry="3.2" style={FACE} />
          <ellipse cx="29" cy="25.5" rx="2.9" ry="3.2" style={FACE} />
          <circle cx="20.1" cy="24.3" r="1.05" fill="#fff" />
          <circle cx="30.1" cy="24.3" r="1.05" fill="#fff" />
        </g>
        {/* small smile */}
        <path d="M20.5 31q3.5 2.6 7 0" fill="none" style={{ stroke: 'var(--duo-face, #fff)' }} strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" />
        {/* sparkle top right: the "AI" */}
        <path d="M40 4.5l1.3 3.2 3.2 1.3-3.2 1.3L40 13.5l-1.3-3.2-3.2-1.3 3.2-1.3z" fill={g} />
      </>
    )}
  </Duo>
);

/** Heart (recommendations, "loved"). */
export const GlassHeartIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        {/* translucent back heart, offset down-left like the other duo icons */}
        <path d="M20 43S5 34 5 22.5A8.5 8.5 0 0 1 20 17a8.5 8.5 0 0 1 15 5.5C35 34 20 43 20 43z" {...LIGHT} />
        <path d="M25 40S9 30.5 9 18.5A9 9 0 0 1 25 12.6a9 9 0 0 1 16 5.9C41 30.5 25 40 25 40z" fill={g} />
        {/* white shine on the upper left lobe */}
        <path d="M14.5 18.5a4.5 4.5 0 0 1 4.5-4" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
        {/* small sparkle top right */}
        <path d="M41 4.5l1.2 3 3 1.2-3 1.2L41 13l-1.2-3.1-3-1.2 3-1.2z" fill={g} />
      </>
    )}
  </Duo>
);

/** Bug found. */
export const GlassBugIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        {/* three mirrored leg pairs from the body's edge (up, out, down) + antennae */}
        <path
          d="M15 23l-6-4M14 29.5H7.5M15 36l-6 4M33 23l6-4M34 29.5h6.5M33 36l6 4M20.5 9.5 18 6M27.5 9.5 30 6"
          fill="none"
          style={{ stroke: 'var(--duo-light, #3b9eff)' }}
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M16 15a8 8 0 0 1 16 0z" fill={g} />
        <rect x="14" y="15" width="20" height="25" rx="10" fill={g} />
        <path d="M24 18v19" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
        <circle cx="19.5" cy="25" r="1.8" fill="#fff" fillOpacity="0.85" />
        <circle cx="28.5" cy="30" r="1.8" fill="#fff" fillOpacity="0.85" />
      </>
    )}
  </Duo>
);

/** Trophy (graduation). */
export const GlassTrophyIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M14 9H7v5a8 8 0 0 0 8 8M34 9h7v5a8 8 0 0 1-8 8" fill="none" style={{ stroke: 'var(--duo-light, #3b9eff)' }} strokeOpacity="0.45" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M13 6h22v11a11 11 0 0 1-22 0z" fill={g} />
        <rect x="21" y="27" width="6" height="8" fill={g} fillOpacity="0.7" />
        <rect x="14" y="35" width="20" height="7" rx="2.5" {...LIGHT} />
        <rect x="16" y="37.5" width="16" height="2" rx="1" fill={g} />
        <path d="M20 12.5l2.6 2.6 5-5.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Search (magnifier over a page). */
export const GlassSearchIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="21" cy="21" r="14" {...LIGHT} />
        <circle cx="21" cy="21" r="10" fill="none" stroke={g} strokeWidth="4" />
        <path d="M29 29l11 11" style={ACCENT} strokeWidth="5" strokeLinecap="round" />
        <path d="M16 18a6 6 0 0 1 5-4" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Growth chart (readiness going up). */
export const GlassChartIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="5" y="7" width="38" height="34" rx="6" {...LIGHT} />
        <rect x="11" y="28" width="6" height="8" rx="1.5" fill={g} fillOpacity="0.55" />
        <rect x="21" y="22" width="6" height="14" rx="1.5" fill={g} fillOpacity="0.75" />
        <rect x="31" y="15" width="6" height="21" rx="1.5" fill={g} />
        <path d="M10 22l9-7 7 4 11-8" fill="none" stroke="#10b981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Upload: a tray with an arrow going up into it (send a file). */
export const GlassUploadIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M6 26h9l3 5h12l3-5h9v10a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" {...LIGHT} />
        <path d="M24 6 14.5 16H20v11h8V16h5.5z" fill={g} />
        <path d="M24 10.5 18.6 16" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Bank: a building with columns under a roof (bank transfer). */
export const GlassBankIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M24 5 5 15v4h38v-4z" fill={g} />
        <rect x="8" y="22" width="32" height="16" rx="2" {...LIGHT} />
        <path d="M13 23v14M21 23v14M27 23v14M35 23v14" style={ACCENT} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="5" y="39" width="38" height="5" rx="2.5" fill={g} />
        <circle cx="24" cy="13" r="2" fill="#fff" fillOpacity="0.85" />
      </>
    )}
  </Duo>
);

/** QRIS: a QR code with three finder squares. */
export const GlassQrisIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="5" y="5" width="38" height="38" rx="8" {...LIGHT} />
        <rect x="10" y="10" width="11" height="11" rx="2.5" fill={g} />
        <rect x="27" y="10" width="11" height="11" rx="2.5" fill={g} />
        <rect x="10" y="27" width="11" height="11" rx="2.5" fill={g} />
        <rect x="13.5" y="13.5" width="4" height="4" rx="1" fill="#fff" />
        <rect x="30.5" y="13.5" width="4" height="4" rx="1" fill="#fff" />
        <rect x="13.5" y="30.5" width="4" height="4" rx="1" fill="#fff" />
        <path d="M27 27h4v4h-4zM34 27h4v4h-4zM30.5 31h4v4h-4zM27 35h4v3h-4zM34 34.5h4v3.5h-4z" fill={g} />
      </>
    )}
  </Duo>
);

/** Clock (duration). */
export const GlassClockIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="19" {...LIGHT} />
        <circle cx="24" cy="24" r="13" fill={g} />
        <path d="M24 17v7.5l5 3" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Calendar (a date: submitted, due). */
export const GlassCalendarIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="5" y="10" width="38" height="33" rx="8" {...LIGHT} />
        <rect x="10" y="15" width="28" height="23" rx="5" fill={g} />
        <path d="M17 8v8M31 8v8" fill="none" style={ACCENT} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M10 22h28" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />
        <circle cx="18" cy="29" r="2.2" fill="#fff" />
        <circle cx="24" cy="29" r="2.2" fill="#fff" fillOpacity="0.7" />
        <circle cx="30" cy="29" r="2.2" fill="#fff" fillOpacity="0.7" />
      </>
    )}
  </Duo>
);

/** Stacked layers (phases). */
export const GlassLayersIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M24 30 5 21l19-9 19 9z" {...LIGHT} />
        <path d="M24 38 5 29l5-2.4 14 6.6 14-6.6 5 2.4z" {...LIGHT} />
        <path d="M24 26 5 17 24 8l19 9z" fill={g} />
        <path d="M24 12.5 14 17" stroke="#fff" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/**
 * QA career: briefcase with a "passed" check badge (landing hero eyebrow).
 * tone "white": the same two layers in white (translucent back, solid front)
 * with blue details, for blue surfaces where the brand blues would vanish.
 */
export const GlassCareerIcon: React.FC<GlassIconProps & { tone?: 'blue' | 'white' }> = ({ tone = 'blue', ...p }) => {
  const white = tone === 'white';
  const ink = '#2590ff';
  return (
    <Duo {...p}>
      {(g) => (
        <>
          <path d="M17.5 13.5V10a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v3.5" fill="none" stroke={white ? '#fff' : '#2f8ff0'} strokeWidth="3" strokeLinecap="round" />
          <rect x="4" y="13" width="40" height="28" rx="5" {...(white ? { fill: '#fff', fillOpacity: 0.4 } : LIGHT)} />
          <path d="M9 13h30a5 5 0 0 1 5 5v8H4v-8a5 5 0 0 1 5-5z" fill={white ? '#fff' : g} />
          <rect x="20.5" y="23" width="7" height="6" rx="1.5" fill={white ? ink : '#fff'} fillOpacity={white ? 1 : 0.9} />
          <circle cx="36" cy="37" r="8" fill={white ? '#fff' : g} stroke={white ? ink : '#fff'} strokeWidth="2.5" />
          <path d="M32.4 37.2l2.6 2.6 4.8-5" fill="none" stroke={white ? ink : '#fff'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Duo>
  );
};

/** Fintech domain: phone with a Rupiah coin. */
export const GlassFintechIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="5" y="3" width="21" height="40" rx="5" {...LIGHT} />
        <rect x="9.5" y="9" width="12" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
        <rect x="9.5" y="15" width="8" height="2.6" rx="1.3" fill={g} fillOpacity="0.55" />
        <circle cx="30" cy="29" r="14" fill={g} />
        <text x="30" y="34" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="14" fontWeight="800" fill="#fff" letterSpacing="-0.3">Rp</text>
      </>
    )}
  </Duo>
);

/** E-commerce domain: shopping bag. */
export const GlassBagIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M17 17v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#3b9eff" strokeOpacity="0.45" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M9 15h30l-2 26a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill={g} />
        <path d="M17 22a7 7 0 0 0 14 0" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="2.4" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Generic app domain: app window. */
export const GlassAppIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="4" y="7" width="40" height="34" rx="6" {...LIGHT} />
        <path d="M4 13a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v3H4z" fill={g} />
        <rect x="10" y="22" width="14" height="13" rx="3" fill={g} fillOpacity="0.7" />
        <rect x="28" y="23" width="10" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
        <rect x="28" y="30" width="7" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
      </>
    )}
  </Duo>
);

/** Picks the domain icon from a domain label ("Fintech / …", "E-commerce / …"). */
export const GlassDomainIcon: React.FC<GlassIconProps & { domain: string }> = ({ domain, ...rest }) => {
  const d = domain.toLowerCase();
  if (/fintech|wallet|bank|pay/.test(d)) return <GlassFintechIcon {...rest} />;
  if (/commerce|marketplace|shop|retail/.test(d)) return <GlassBagIcon {...rest} />;
  return <GlassAppIcon {...rest} />;
};

/** Level: three bars, filled up to the level (1 Pemula, 2 Menengah, 3 Lanjutan). */
export const GlassLevelIcon: React.FC<GlassIconProps & { level: 1 | 2 | 3 }> = ({ level, ...p }) => (
  <Duo {...p}>
    {(g) => (
      <>
        {[{ x: 7, y: 28, h: 14 }, { x: 19.5, y: 18, h: 24 }, { x: 32, y: 7, h: 35 }].map((b, i) =>
          i < level
            ? <rect key={i} x={b.x} y={b.y} width="9" height={b.h} rx="3" fill={g} />
            : <rect key={i} x={b.x} y={b.y} width="9" height={b.h} rx="3" {...LIGHT} />
        )}
      </>
    )}
  </Duo>
);

/** Padlock (locked step). */
export const GlassLockIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#3b9eff" strokeOpacity="0.45" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="8" y="20" width="32" height="24" rx="6" fill={g} />
        <circle cx="24" cy="30" r="3.4" fill="#fff" fillOpacity="0.9" />
        <path d="M24 32v5" stroke="#fff" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Done: solid check badge. */
export const GlassCheckIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <circle cx="24" cy="24" r="15" fill={g} />
        <path d="M17.5 24.5l4.5 4.5 8.5-9" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** In progress: ring filled to `value` (0–1; a small arc shows even at 0). */
export const GlassProgressIcon: React.FC<GlassIconProps & { value?: number }> = ({ value = 0, ...p }) => {
  const r = 15;
  const len = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0.15, value));
  return (
    <Duo {...p}>
      {(g) => (
        <>
          <circle cx="24" cy="24" r="21" {...LIGHT} />
          <circle cx="24" cy="24" r={r} fill="#fff" fillOpacity="0.85" />
          <circle cx="24" cy="24" r={r} fill="none" stroke="#3b9eff" strokeOpacity="0.25" strokeWidth="5" />
          <circle
            cx="24" cy="24" r={r} fill="none" stroke={g} strokeWidth="5" strokeLinecap="round"
            strokeDasharray={`${v * len} ${len}`} transform="rotate(-90 24 24)"
          />
          <circle cx="24" cy="24" r="4" fill={g} />
        </>
      )}
    </Duo>
  );
};

/** Saved to the account: cloud with a check. */
export const GlassCloudIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="30" cy="19" r="12" {...LIGHT} />
        <path d="M14 39a9 9 0 0 1-1.5-17.9A11 11 0 0 1 34 20a9.5 9.5 0 0 1 1 19z" fill={g} />
        <path d="M18.5 29.5l3.5 3.5 7-7" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Saved on this browser: laptop. */
export const GlassDeviceIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="8" y="9" width="32" height="23" rx="4" fill={g} />
        <rect x="12" y="13" width="24" height="15" rx="2" fill="#fff" fillOpacity="0.35" />
        <path d="M3 35h42l-2.5 4.5a3 3 0 0 1-2.6 1.5H8.1a3 3 0 0 1-2.6-1.5z" {...LIGHT} />
      </>
    )}
  </Duo>
);

/** Open book (context, key points). */
export const GlassBookIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M24 12c-5-3.5-11.5-4.3-19-2.8v28c7.5-1.5 14-.7 19 2.8z" {...LIGHT} />
        <path d="M24 12c5-3.5 11.5-4.3 19-2.8v28c-7.5-1.5-14-.7-19 2.8z" fill={g} />
        <path d="M29 17.5c3-1.2 6.5-1.5 9.5-1M29 23.5c3-1.2 6.5-1.5 9.5-1" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Chat bubbles (team messages). */
export const GlassChatIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M20 14h20a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4h-2v6l-7-6H20a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" {...LIGHT} />
        <path d="M8 6h22a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H17l-8 7v-7H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={g} />
        <circle cx="12.5" cy="16.5" r="2" fill="#fff" />
        <circle cx="19" cy="16.5" r="2" fill="#fff" />
        <circle cx="25.5" cy="16.5" r="2" fill="#fff" />
      </>
    )}
  </Duo>
);

/** Resume (clock inside a counter-clockwise arrow: welcome back). */
export const GlassResumeIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M7.6 21A18 18 0 1 1 9.3 35" fill="none" stroke="#3b9eff" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <path d="M3.6 20.2l7.8.9-4.3 5.6z" fill="#2f8ff0" strokeLinejoin="round" stroke="#2f8ff0" strokeWidth="1.6" />
        <circle cx="25" cy="25" r="12" fill={g} />
        <path d="M25 18.5v7l4.5 2.8" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Alert (something went wrong). */
export const GlassAlertIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <circle cx="24" cy="24" r="15" fill={g} />
        <path d="M24 16.5v9" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="24" cy="31" r="2.1" fill="#fff" />
      </>
    )}
  </Duo>
);


/** Praise: star badge. */
export const GlassStarIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <path d="M24 9.5l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8L24 31.9l-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4z" fill={g} strokeLinejoin="round" />
        <path d="M24 15.5l-2 4.2" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Free: gift box with a ribbon bow (pass a green hue for "Gratis"). */
export const GlassGiftIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="8" y="21" width="32" height="21" rx="3.5" {...LIGHT} />
        <rect x="5" y="14" width="38" height="9" rx="3" fill={g} />
        <rect x="21" y="14" width="6" height="28" fill={g} />
        <path d="M24 14c-2.5-5.5-9.5-7.5-11-3.5-1.2 3.2 4.5 3.9 11 3.5zM24 14c2.5-5.5 9.5-7.5 11-3.5 1.2 3.2-4.5 3.9-11 3.5z" fill={g} />
        <path d="M9.5 17.5h8" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Kit (paid content): a box with a band and a padlock tag. */
export const GlassKitIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="7" y="19" width="34" height="23" rx="3.5" {...LIGHT} />
        <rect x="5" y="11" width="38" height="10" rx="3" fill={g} />
        <rect x="16" y="11" width="6" height="31" fill={g} />
        <path d="M9.5 16h4" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
        <path d="M30 29.5v-3a4 4 0 0 1 8 0v3" fill="none" style={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="27" y="29" width="14" height="11" rx="2.8" fill={g} />
        <circle cx="34" cy="33.6" r="1.6" fill="#fff" />
        <path d="M34 34.5v2.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Test plan & risk: clipboard with a target (scope) and a risk flag. */
export const GlassTestPlanIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="7" y="8" width="30" height="36" rx="5" {...LIGHT} />
        <rect x="15" y="4" width="14" height="8" rx="3" fill={g} />
        <circle cx="22" cy="27" r="9" fill="none" stroke={g} strokeWidth="3.2" />
        <circle cx="22" cy="27" r="3.2" fill={g} />
        <path d="M37 20v22" style={ACCENT} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M37.8 20.5h7l-2.2 3.5 2.2 3.5h-7z" fill="#f5b301" fillOpacity="0.9" />
      </>
    )}
  </Duo>
);

/** API testing: request/response arrows inside code braces. */
export const GlassApiIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="4" y="8" width="40" height="32" rx="7" {...LIGHT} />
        <path d="M15 15c-3 0-4 1.5-4 4v2.5c0 1.5-1 2.5-2.5 2.5 1.5 0 2.5 1 2.5 2.5V29c0 2.5 1 4 4 4M33 15c3 0 4 1.5 4 4v2.5c0 1.5 1 2.5 2.5 2.5-1.5 0-2.5 1-2.5 2.5V29c0 2.5-1 4-4 4" fill="none" stroke={g} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 20.5h11.5m-3-3 3 3-3 3" fill="none" style={ACCENT} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M30 28.5H18.5m3 3-3-3 3-3" fill="none" stroke="#10b981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Design review: artboard (design vs build) with a pen nib. */
export const GlassDesignReviewIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="4" y="6" width="32" height="28" rx="5" {...LIGHT} />
        <rect x="9" y="11" width="13" height="9" rx="2" fill={g} fillOpacity="0.55" />
        <rect x="9" y="24" width="20" height="3" rx="1.5" fill={g} fillOpacity="0.55" />
        <path d="M33 20l9 9-11 13H25v-6z" fill={g} />
        <circle cx="30" cy="35" r="2.2" fill="#fff" fillOpacity="0.9" />
        <path d="M30 35l-5 7" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Voucher & pricing: ticket with side notches and a percent sign. */
export const GlassVoucherIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M5 13a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v6a5 5 0 0 0 0 10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-6a5 5 0 0 0 0-10z" {...LIGHT} />
        {/* % centred on the ticket (24, 24) */}
        <path d="M17.5 30.5l13-13" style={ACCENT} strokeWidth="3" strokeLinecap="round" />
        <circle cx="18.5" cy="18.5" r="3.2" fill={g} />
        <circle cx="29.5" cy="29.5" r="3.2" fill={g} />
      </>
    )}
  </Duo>
);

/** Release decision (Go / No-Go): rocket lifting off with a check. */
export const GlassReleaseIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <path d="M24 6c6 4.5 8 11 8 17v8H16v-8c0-6 2-12.5 8-17z" fill={g} />
        <path d="M16 25l-5 6v4h5M32 25l5 6v4h-5" fill={g} fillOpacity="0.6" />
        <path d="M20.5 36.5c0 3 1.6 5 3.5 6.5 1.9-1.5 3.5-3.5 3.5-6.5" fill="#f5b301" fillOpacity="0.9" />
        <path d="M20.5 21.5l2.5 2.5 4.5-5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Regression testing: two sync arrows going round (re-run) around a green check (passes again). */
export const GlassRegressionIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <path d="M11.2 21.5A13 13 0 0 1 34.6 16.4M36.8 26.5A13 13 0 0 1 13.4 31.6" fill="none" stroke={g} strokeWidth="3.4" strokeLinecap="round" />
        {/* solid colour: a gradient with objectBoundingBox can't paint a straight line */}
        <path d="M34.9 10.6v5.9H29M13.1 37.4v-5.9H19" fill="none" style={ACCENT} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19.6 24.6l3 3 5.6-6.2" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Needs fixing: warning triangle. */
export const GlassWarningIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <path d="M21.4 10.6a3 3 0 0 1 5.2 0l12.5 21.9a3 3 0 0 1-2.6 4.5H11.5a3 3 0 0 1-2.6-4.5z" fill={g} />
        <path d="M24 18.5v8" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="24" cy="31.6" r="2" fill="#fff" />
      </>
    )}
  </Duo>
);

/** Suggestion: light bulb. */
export const GlassBulbIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="20" r="19" {...LIGHT} />
        <path d="M24 7a12 12 0 0 0-7 21.8c1.2.9 2 2.3 2 3.8V34h10v-1.4c0-1.5.8-2.9 2-3.8A12 12 0 0 0 24 7z" fill={g} />
        <path d="M19.5 18a5 5 0 0 1 4.5-4.5" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M19.5 38.5h9M21 42.5h6" style={ACCENT} strokeWidth="2.6" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/** Redo: circular arrow badge. */
export const GlassRedoIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <circle cx="24" cy="24" r="15" fill={g} />
        <path d="M30.5 24a6.5 6.5 0 1 1-2-4.7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M29.6 14.8v5.4h-5.4" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Reviewed by a mentor: rosette seal with ribbon tails and a check. */
export const GlassReviewedSealIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <path d="M16 30l-4.5 15 5.5-2.6 3.4 5L25 33z" style={{ fill: 'var(--duo-accent, #2f8ff0)' }} fillOpacity="0.55" />
        <path d="M32 30l4.5 15-5.5-2.6-3.4 5L23 33z" style={{ fill: 'var(--duo-accent, #2f8ff0)' }} fillOpacity="0.8" />
        <polygon
          points="24.0,1.0 27.2,3.9 31.3,2.4 33.1,6.4 37.4,6.6 37.6,10.9 41.6,12.7 40.1,16.8 43.0,20.0 40.1,23.2 41.6,27.3 37.6,29.1 37.4,33.4 33.1,33.6 31.3,37.6 27.2,36.1 24.0,39.0 20.8,36.1 16.7,37.6 14.9,33.6 10.6,33.4 10.4,29.1 6.4,27.3 7.9,23.2 5.0,20.0 7.9,16.8 6.4,12.7 10.4,10.9 10.6,6.6 14.9,6.4 16.7,2.4 20.8,3.9"
          {...LIGHT}
          fillOpacity={0.4}
        />
        <circle cx="24" cy="20" r="12.5" fill={g} />
        <circle cx="24" cy="20" r="9.6" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
        <path d="M18.8 20.4l3.6 3.6 6.8-7.2" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Email: gradient envelope with a white flap, a second envelope behind. */
export const GlassMailIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="12" y="7" width="32" height="24" rx="5" {...LIGHT} />
        <rect x="4" y="15" width="34" height="25" rx="5" fill={g} />
        <path d="M8.5 20.5 21 29.5l12.5-9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Apply as mentor: a person in front of an ID card, with a plus badge. */
export const GlassMentorApplyIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <rect x="17" y="5" width="27" height="33" rx="5" {...LIGHT} />
        <path d="M30 13h8M30 18h6" fill="none" style={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="17" cy="18" r="7.5" fill={g} />
        <path d="M3.5 42a13.5 13.5 0 0 1 27 0z" fill={g} />
        <circle cx="36" cy="35" r="8" fill={g} stroke="#fff" strokeWidth="2.5" />
        <path d="M36 31v8M32 35h8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </>
    )}
  </Duo>
);

/**
 * Partnership (kerjasama): two people side by side (the partner behind,
 * translucent) with a "connected" badge, two linked dots (/kerjasama hero eyebrow).
 * tone "white": white layers with blue details, for blue surfaces.
 */
export const GlassPartnershipIcon: React.FC<GlassIconProps & { tone?: 'blue' | 'white' }> = ({ tone = 'blue', ...p }) => {
  const white = tone === 'white';
  const ink = '#2590ff';
  const back = white ? { fill: '#fff', fillOpacity: 0.4 } : LIGHT;
  return (
    <Duo {...p}>
      {(g) => (
        <>
          <circle cx="31" cy="14" r="6.5" {...back} />
          <path d="M19 37a12 12 0 0 1 24 0v1H19z" {...back} />
          <circle cx="17" cy="18" r="7.5" fill={white ? '#fff' : g} />
          <path d="M3.5 42a13.5 13.5 0 0 1 27 0z" fill={white ? '#fff' : g} />
          <circle cx="36" cy="36" r="8" fill={white ? '#fff' : g} stroke={white ? ink : '#fff'} strokeWidth="2.5" />
          <path d="M33 36h6" fill="none" stroke={white ? ink : '#fff'} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32.4" cy="36" r="2.1" fill={white ? ink : '#fff'} />
          <circle cx="39.6" cy="36" r="2.1" fill={white ? ink : '#fff'} />
        </>
      )}
    </Duo>
  );
};

/** Loop / next round: two arrows circling a "play" disc (a phase repeats, then the next opens). */
export const GlassLoopIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        <path d="M11.78 19.55A13 13 0 0 1 33.9 15.2M36.22 28.45A13 13 0 0 1 14.1 32.8" fill="none" stroke={g} strokeWidth="3.6" strokeLinecap="round" />
        {/* chevron arrowheads along the arc ends, solid colour (a gradient can't
            paint straight lines), like GlassRegressionIcon */}
        <path
          d="M34.2 10.1L33.9 15.2L28.8 14.9M13.8 37.9L14.1 32.8L19.2 33.1"
          fill="none"
          style={ACCENT}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="6.5" fill={g} />
        <path d="M22.4 21.2v5.6l4.6-2.8z" fill="#fff" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
      </>
    )}
  </Duo>
);

/** Start flag: where to begin (e.g. the recommended first project). */
export const GlassFlagIcon: React.FC<GlassIconProps> = (p) => (
  <Duo {...p}>
    {(g) => (
      <>
        <circle cx="24" cy="24" r="21" {...LIGHT} />
        {/* solid colour pole (a gradient can't paint a straight line) */}
        <path d="M16 41V9" fill="none" style={ACCENT} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M17.5 10.5c4.5-2.2 8.2 2.4 12.6.6 2-.8 3.6-1.2 5.4-1v15.4c-1.8-.2-3.4.2-5.4 1-4.4 1.8-8.1-2.8-12.6-.6z" fill={g} />
        <path d="M21.5 15.2c2.2-.5 4.2.7 6.2 1.2" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
  </Duo>
);
