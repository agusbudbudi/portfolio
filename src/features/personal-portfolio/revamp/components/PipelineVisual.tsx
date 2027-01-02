import React from 'react';

// Diri Care case study at a glance: a Cypress run in the browser, its Allure
// report, the Google Chat message, then the sanity cycle before/after. Numbers
// from ../data/experience.json. Light panel (cloud → lilac), used on the home
// and projects pages.

const GREEN = '#2EA043';
const RED = '#E5534B';
const HONEY = '#F5B301';
const VIOLET = '#3b9eff';
const TOOLS = '/personal-portfolio/img/tools';

// Spec rows in the mock runner: one failure, so the report isn't a fake 100%.
const SPECS: { w: number; ok: boolean }[] = [
  { w: 112, ok: true },
  { w: 92, ok: true },
  { w: 124, ok: true },
  { w: 84, ok: false },
  { w: 104, ok: true },
  { w: 96, ok: true },
];

// Donut segments (share of the ring): passed / failed / broken.
const RING = 2 * Math.PI * 40;
const SEGMENTS = [
  { share: 0.95, color: GREEN },
  { share: 0.03, color: RED },
  { share: 0.02, color: HONEY },
].map((seg, i, all) => ({
  ...seg,
  len: seg.share * RING,
  start: all.slice(0, i).reduce((sum, s) => sum + s.share * RING, 0),
}));

const Arrow: React.FC<{ x1: number; x2: number; y: number }> = ({ x1, x2, y }) => (
  <g>
    <path
      d={`M${x1} ${y} H${x2}`}
      stroke={VIOLET}
      strokeWidth="2"
      strokeDasharray="4 8"
      strokeLinecap="round"
      className="motion-safe:animate-[dash-flow_1.4s_linear_infinite]"
    />
    <path d={`M${x2 - 6} ${y - 5} L${x2} ${y} L${x2 - 6} ${y + 5}`} fill="none" stroke={VIOLET} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/** `compact`: the run illustration only, sized for a 16:9 card thumbnail. */
const PipelineVisual: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className={`h-full bg-gradient-to-br from-ld-cloud to-ld-lilac flex flex-col ${compact ? 'p-5 sm:p-6 gap-4 justify-center' : 'p-6 sm:p-8 gap-6'}`}>
    <span className="text-xs text-ld-slate tracking-[0.08em]">WEEKLY SANITY RUN IN CI</span>

    <svg viewBox="0 0 560 210" className="w-full h-auto" role="img" aria-label="Cypress specs run in CI, an Allure report with 95% passed, and a Google Chat message with the result">
      <defs>
        <filter id="pv-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.5" />
        </filter>
      </defs>

      {/* Browser running Cypress */}
      <g transform="translate(0 14)" filter="url(#pv-shadow)">
        <rect width="200" height="176" rx="12" fill="var(--color-ld-canvas)" stroke="var(--color-ld-frost)" />
        <circle cx="16" cy="16" r="4" fill={RED} opacity="0.8" />
        <circle cx="29" cy="16" r="4" fill={HONEY} opacity="0.8" />
        <circle cx="42" cy="16" r="4" fill={GREEN} opacity="0.8" />
        <image href={`${TOOLS}/cypress-logo.svg`} x="138" y="8" width="52" height="16" preserveAspectRatio="xMaxYMid meet" />
        <line x1="0" y1="32" x2="200" y2="32" stroke="var(--color-ld-frost)" />
        {SPECS.map((s, i) => {
          const y = 50 + i * 21;
          return (
            <g key={i}>
              <circle cx="20" cy={y} r="7" fill={s.ok ? GREEN : RED} />
              {s.ok ? (
                <path d={`M16.8 ${y} L19 ${y + 2.2} L23.2 ${y - 2.4}`} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d={`M17.5 ${y - 2.5} L22.5 ${y + 2.5} M22.5 ${y - 2.5} L17.5 ${y + 2.5}`} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              )}
              <rect x="36" y={y - 3.5} width={s.w} height="7" rx="3.5" fill={s.ok ? 'var(--color-ld-frost)' : 'var(--pp-bad-bg)'} />
            </g>
          );
        })}
      </g>

      <Arrow x1={208} x2={238} y={102} />

      {/* Allure report donut */}
      <g transform="translate(300 102)">
        <circle r="52" fill="var(--color-ld-canvas)" filter="url(#pv-shadow)" />
        <circle r="40" fill="none" stroke="var(--color-ld-frost)" strokeWidth="12" />
        {SEGMENTS.map((seg) => (
          <circle
            key={seg.color}
            r="40"
            fill="none"
            stroke={seg.color}
            strokeWidth="12"
            strokeDasharray={`${seg.len} ${RING - seg.len}`}
            strokeDashoffset={-seg.start}
            transform="rotate(-90)"
          />
        ))}
        <text y="2" textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--color-ld-graphite)">
          95%
        </text>
        <text y="18" textAnchor="middle" fontSize="9" fill="var(--color-ld-steel)" letterSpacing="0.6">
          PASSED
        </text>
        <image href={`${TOOLS}/allure-logo.webp`} x="-11" y="60" width="22" height="22" />
        <text y="96" textAnchor="middle" fontSize="11" fill="var(--color-ld-slate)">
          Allure report
        </text>
      </g>

      <Arrow x1={362} x2={392} y={102} />

      {/* Google Chat message */}
      <g transform="translate(400 38)" filter="url(#pv-shadow)">
        <rect width="160" height="128" rx="12" fill="var(--color-ld-canvas)" stroke="var(--color-ld-frost)" />
        <image href={`${TOOLS}/google-chat-logo.webp`} x="12" y="12" width="18" height="18" />
        <text x="38" y="25" fontSize="11" fontWeight="600" fill="var(--color-ld-graphite)">
          QA Bot
        </text>
        <text x="12" y="52" fontSize="10.5" fill="var(--color-ld-slate)">
          Sanity run finished
        </text>
        <g transform="translate(12 62)">
          <rect width="56" height="18" rx="9" fill="var(--pp-ok-bg)" />
          <text x="28" y="12.5" textAnchor="middle" fontSize="10" fill="var(--pp-ok-ink)">
            95% pass
          </text>
          <rect x="62" width="44" height="18" rx="9" fill="var(--pp-bad-bg)" />
          <text x="84" y="12.5" textAnchor="middle" fontSize="10" fill="var(--pp-bad-ink)">
            1 fail
          </text>
        </g>
        <rect x="12" y="94" width="136" height="22" rx="7" fill={VIOLET} />
        <text x="80" y="109" textAnchor="middle" fontSize="10.5" fill="#ffffff">
          Open Allure report
        </text>
      </g>
    </svg>

    {!compact && (
    <>
    <div className="flex flex-col gap-3">
      <span className="text-xs text-ld-slate tracking-[0.08em]">SANITY CYCLE</span>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-ld-slate">
          <span>Before · manual</span>
          <span>~180 min</span>
        </div>
        <div className="h-3 rounded bg-[#E5534B]" />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-ld-slate">
          <span>After · automated</span>
          <span>~30 min</span>
        </div>
        <div className="h-3 rounded bg-ld-canvas ring-1 ring-ld-frost">
          <div className="h-3 w-[17%] rounded bg-[#2EA043]" />
        </div>
      </div>
    </div>

    <div className="mt-auto grid grid-cols-2 gap-3">
      <div className="p-4 bg-ld-canvas ring-1 ring-ld-frost rounded-[10px] flex flex-col gap-1">
        <span className="text-[24px] leading-none font-semibold text-ld-graphite">89%</span>
        <span className="text-[11px] text-ld-steel">SANITY CASES AUTOMATED</span>
      </div>
      <div className="p-4 bg-ld-canvas ring-1 ring-ld-frost rounded-[10px] flex flex-col gap-1">
        <span className="text-[24px] leading-none font-semibold text-[var(--pp-ok-ink)]">95%</span>
        <span className="text-[11px] text-ld-steel">PASS RATE</span>
      </div>
    </div>
    </>
    )}
  </div>
);

export default PipelineVisual;
