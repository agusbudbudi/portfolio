import React from 'react';

export type DomainKind = 'health' | 'fintech' | 'travel' | 'insurance' | 'banking' | 'edutech' | 'itsm';

// One system for every mark, on a 64×64 grid:
//   - main object inside 10–50, white fill, 2.5px violet line, one lavender
//     or violet area for depth;
//   - one honey badge, always at (47,47) r7, ringed in white so it sits
//     cleanly on the object, with a white glyph that names the domain.
const BODY = 'fill-white stroke-ld-violet';
const DEPTH = 'fill-ld-lavender';
const SOLID = 'fill-ld-violet';
const STROKE = 'stroke-ld-violet';
const body = { strokeWidth: 2.5, strokeLinejoin: 'round' } as const;
const line = { fill: 'none', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const glyphLine = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'stroke-white' } as const;

const Badge: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <g>
    <circle cx="47" cy="47" r="9.5" className="fill-white" />
    <circle cx="47" cy="47" r="7.5" className="fill-ld-honey stroke-ld-honey-deep" strokeWidth={1.5} />
    {children}
  </g>
);

const ICONS: Record<DomainKind, React.ReactNode> = {
  // Heart with a pulse; badge: medical plus.
  health: (
    <>
      <path d="M30 48S11 38.5 11 25.5A9.5 9.5 0 0 1 30 19.8a9.5 9.5 0 0 1 19 5.7C49 38.5 30 48 30 48z" className={BODY} {...body} />
      <ellipse cx="19" cy="22.5" rx="3.6" ry="2.6" transform="rotate(-35 19 22.5)" className={DEPTH} />
      <path d="M17 30h6l3-6 5 12 3-6h6" className={STROKE} {...line} />
      <Badge>
        <path d="M47 43.5v7M43.5 47h7" {...glyphLine} />
      </Badge>
    </>
  ),
  // Payment card; badge: growth arrow.
  fintech: (
    <>
      <rect x="9" y="15" width="42" height="29" rx="5" className={BODY} {...body} />
      <rect x="10.25" y="22" width="39.5" height="6" className={SOLID} />
      <rect x="15" y="33" width="9" height="5" rx="1.5" className={DEPTH} />
      <path d="M28 35.5h7" className={STROKE} {...line} />
      <Badge>
        <path d="M43.5 49.5l3-3 2 2 3.5-3.5M49 45h3v3" {...glyphLine} />
      </Badge>
    </>
  ),
  // Suitcase; badge: map pin.
  travel: (
    <>
      <path d="M24 21v-3.5a2.5 2.5 0 0 1 2.5-2.5h7a2.5 2.5 0 0 1 2.5 2.5V21" className={STROKE} {...line} />
      <rect x="11" y="21" width="38" height="26" rx="5" className={BODY} {...body} />
      <rect x="12.25" y="22.25" width="9" height="23.5" rx="3.75" className={DEPTH} />
      <path d="M21.5 21v26M38.5 21v26" className={STROKE} {...line} />
      <Badge>
        <path d="M47 51.5s-3.6-3.4-3.6-6.2a3.6 3.6 0 0 1 7.2 0c0 2.8-3.6 6.2-3.6 6.2z" {...glyphLine} />
      </Badge>
    </>
  ),
  // Shield, half-tinted; badge: check.
  insurance: (
    <>
      <path d="M30 9.5l17 6.3v12.7C47 39.6 39.8 47.3 30 51.5 20.2 47.3 13 39.6 13 28.5V15.8z" className={BODY} {...body} />
      <path d="M30 11v39c-8.6-3.9-15.5-11-15.5-21.4V16.8z" className={DEPTH} />
      <path d="M30 9.5l17 6.3v12.7C47 39.6 39.8 47.3 30 51.5 20.2 47.3 13 39.6 13 28.5V15.8z" className={`fill-none ${STROKE}`} {...body} />
      <Badge>
        <path d="M43.8 47.2l2.2 2.2 4.4-4.6" {...glyphLine} />
      </Badge>
    </>
  ),
  // Bank building; badge: coin.
  banking: (
    <>
      <path d="M9.5 24.5L30 12l20.5 12.5z" className={BODY} {...body} />
      <circle cx="30" cy="19.8" r="2.6" className={SOLID} />
      <path d="M16.5 28v11.5M25 28v11.5M35 28v11.5M43.5 28v11.5" className={STROKE} {...line} />
      <rect x="10" y="40.5" width="40" height="6.5" rx="2" className={`${DEPTH} ${STROKE}`} {...body} />
      <Badge>
        <circle cx="47" cy="47" r="3.2" {...glyphLine} />
      </Badge>
    </>
  ),
  // Open book; badge: star.
  edutech: (
    <>
      <path d="M30 19.5c-4.5-4-11.5-5-19-4.3v28c7.5-.7 14.5.3 19 4.3z" className={`${DEPTH} ${STROKE}`} {...body} />
      <path d="M30 19.5c4.5-4 11.5-5 19-4.3v28c-7.5-.7-14.5.3-19 4.3z" className={BODY} {...body} />
      <path d="M30 19.5v28" className={STROKE} {...line} />
      <path d="M35.5 25c3-1.4 6.4-1.8 9-1.6M35.5 31c3-1.4 6.4-1.8 9-1.6" className={STROKE} {...line} strokeWidth={2} />
      <Badge>
        <path
          d="M47 42.6l1.4 2.9 3.1.5-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.5z"
          className="fill-white"
        />
      </Badge>
    </>
  ),
  // Service ticket with notches; badge: check.
  itsm: (
    <>
      <path
        d="M13 16h34a3 3 0 0 1 3 3v6.5a4.5 4.5 0 0 0 0 9V41a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-6.5a4.5 4.5 0 0 0 0-9V19a3 3 0 0 1 3-3z"
        className={BODY}
        {...body}
      />
      <path d="M38 17.5v25" className={STROKE} {...line} strokeWidth={2} strokeDasharray="2.5 3.5" />
      <rect x="15.5" y="22" width="17" height="6" rx="2" className={DEPTH} />
      <path d="M16.5 34.5h9" className={STROKE} {...line} />
      <Badge>
        <path d="M43.8 47.2l2.2 2.2 4.4-4.6" {...glyphLine} />
      </Badge>
    </>
  ),
};

const DomainIcon: React.FC<{ kind: DomainKind; className?: string }> = ({ kind, className }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    {ICONS[kind]}
  </svg>
);

export default DomainIcon;
