import React from 'react';
import { Bug, ClipboardList, Code2, FileSearch, Flag, ListChecks, Play, Server, UserCheck } from 'lucide-react';

// Agentic QA case study at a glance: eight agents along the STLC, handing each
// other JSON contracts, with QA review gates, and two eval results. Numbers
// match the Agentic QA entry in ../caseStudies.ts. Light panel (cloud → lilac);
// the dashed flow animates only when motion is allowed.

const GREEN = '#2EA043';
const VIOLET = '#3b9eff';

type Agent = { label: string; Icon: typeof Play; x: number; y: number; review?: boolean };

// Serpentine path: left to right on top, right to left below.
const AGENTS: Agent[] = [
  { label: 'Requirements', Icon: FileSearch, x: 64, y: 78, review: true },
  { label: 'Test plan', Icon: ClipboardList, x: 208, y: 78, review: true },
  { label: 'Test cases', Icon: ListChecks, x: 352, y: 78, review: true },
  { label: 'Scripts', Icon: Code2, x: 496, y: 78, review: true },
  { label: 'Environment', Icon: Server, x: 496, y: 214 },
  { label: 'Run & triage', Icon: Play, x: 352, y: 214 },
  { label: 'Defects', Icon: Bug, x: 208, y: 214, review: true },
  { label: 'Closure', Icon: Flag, x: 64, y: 214, review: true },
];

const FLOW = 'M64 78 H496 C556 78 556 214 496 214 H64';

const Ring: React.FC<{ share: number; color: string }> = ({ share, color }) => (
  <svg viewBox="0 0 36 36" className="w-11 h-11 flex-shrink-0 -rotate-90" aria-hidden="true">
    <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-ld-frost)" strokeWidth="4" />
    <circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${share * 94.2} 94.2`} />
  </svg>
);

/** `compact`: the agent chain only, sized for a 16:9 card thumbnail (no header, no stat cards). */
const AgentsVisual: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div
    className={`h-full bg-gradient-to-br from-ld-cloud to-ld-lilac flex flex-col ${compact ? 'px-[6%] py-4 justify-center' : 'p-6 sm:p-8 gap-5'}`}
  >
    {!compact && (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-ld-slate tracking-[0.08em]">18 AGENTS · ONE PER STLC PHASE</span>
      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-ld-slate">
        <UserCheck size={13} className="text-[#2EA043]" /> QA review gate
      </span>
    </div>
    )}

    <svg viewBox="0 0 560 280" className="w-full h-auto" role="img" aria-label="Agents from requirements to closure, passing JSON contracts, with QA review gates">
      <defs>
        <filter id="aqa-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#3b9eff" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Base track + animated contract flow */}
      <path d={FLOW} fill="none" stroke="var(--color-ld-canvas)" strokeWidth="12" strokeLinecap="round" />
      <path
        d={FLOW}
        fill="none"
        stroke={VIOLET}
        strokeWidth="2"
        strokeDasharray="4 8"
        strokeLinecap="round"
        className="motion-safe:animate-[dash-flow_1.6s_linear_infinite]"
      />

      {/* JSON contract chips between some agents */}
      {[
        { x: 136, y: 78 },
        { x: 424, y: 78 },
        { x: 424, y: 214 },
        { x: 136, y: 214 },
      ].map((c) => (
        <g key={`${c.x}-${c.y}`} transform={`translate(${c.x - 17} ${c.y - 10})`}>
          <rect width="34" height="20" rx="6" fill="#36394a" />
          <text x="17" y="14" textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace" fill="#c9e4ff">
            {'{ }'}
          </text>
        </g>
      ))}

      {AGENTS.map(({ label, Icon, x, y, review }) => (
        <g key={label}>
          <circle cx={x} cy={y} r="25" fill="var(--color-ld-canvas)" stroke={VIOLET} strokeOpacity="0.45" strokeWidth="1.5" filter="url(#aqa-shadow)" />
          <Icon x={x - 10} y={y - 10} width={20} height={20} color={VIOLET} strokeWidth={1.75} />
          {review && (
            <g transform={`translate(${x + 14} ${y - 26})`}>
              <circle cx="6" cy="6" r="8" fill="var(--color-ld-canvas)" />
              <circle cx="6" cy="6" r="6" fill={GREEN} />
              <path d="M3.4 6.2 L5.3 8 L8.8 4.3" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          <text x={x} y={y + 44} textAnchor="middle" fontSize="13.5" fontWeight="500" fill="var(--color-ld-graphite)">
            {label}
          </text>
        </g>
      ))}
    </svg>

    {!compact && (
    <div className="mt-auto grid grid-cols-2 gap-3">
      <div className="p-4 bg-ld-canvas ring-1 ring-ld-frost rounded-[10px] flex items-center gap-3">
        <Ring share={0.98} color={GREEN} />
        <span className="flex flex-col gap-0.5">
          <span className="text-[24px] leading-none font-semibold text-ld-graphite">98%</span>
          <span className="text-[11px] text-ld-steel">TEST CASES ACCEPTED</span>
        </span>
      </div>
      <div className="p-4 bg-ld-canvas ring-1 ring-ld-frost rounded-[10px] flex items-center gap-3">
        <Ring share={0.8} color={VIOLET} />
        <span className="flex flex-col gap-0.5">
          <span className="text-[24px] leading-none font-semibold text-ld-graphite">80%</span>
          <span className="text-[11px] text-ld-steel">REQUIREMENT PRECISION</span>
        </span>
      </div>
    </div>
    )}
  </div>
);

export default AgentsVisual;
