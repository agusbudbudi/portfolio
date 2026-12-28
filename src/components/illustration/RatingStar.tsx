import React from 'react';
import { C } from './illustrationKit';

// Brand rating star: plump honey star with a graphite outline and a butter
// shine, in the same flat style as ProductIcons. With `mood` (1-5) it gets a
// face that matches the rating; without it (small sizes, tables) just the star.

const BODY =
  'M21.2 6.9a3.1 3.1 0 0 1 5.6 0l3.9 8a3.1 3.1 0 0 0 2.3 1.7l8.8 1.3a3.1 3.1 0 0 1 1.7 5.3l-6.3 6.2a3.1 3.1 0 0 0-.9 2.7l1.5 8.8a3.1 3.1 0 0 1-4.5 3.3l-7.9-4.1a3.1 3.1 0 0 0-2.8 0l-7.9 4.1a3.1 3.1 0 0 1-4.5-3.3l1.5-8.8a3.1 3.1 0 0 0-.9-2.7l-6.3-6.2a3.1 3.1 0 0 1 1.7-5.3l8.8-1.3a3.1 3.1 0 0 0 2.3-1.7z';

const MOUTH: Record<number, React.ReactNode> = {
  1: <path d="M20 31.4q4-3.6 8 0" />,
  2: <path d="M20.6 30h6.8" />,
  3: <path d="M20.6 29.2q3.4 2 6.8 0" />,
  4: <path d="M19.8 28.4q4.2 4.2 8.4 0" />,
  5: <path d="M19.2 28h9.6q-.6 5-4.8 5t-4.8-5z" fill={C.graphite} />,
};

interface RatingStarProps {
  size?: number;
  /** Filled (counts towards the rating) or empty. */
  on: boolean;
  mood?: number;
  className?: string;
}

const RatingStar: React.FC<RatingStarProps> = ({ size = 44, on, mood, className }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
    {/* Without a face the star is drawn small: no outline, it would only muddy it. */}
    <path d={BODY} fill={on ? C.honey : mood ? C.white : C.ash} stroke={on ? C.graphite : C.ash} strokeWidth={mood ? 2 : 0} strokeLinejoin="round" />
    {on && mood && (
      <>
        <path d="M11.6 21.6l5.2-.8q1.6-.3 2.4-1.8l1.6-3.2" fill="none" stroke={C.butter} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19.4" cy="24.6" r="1.7" fill={C.graphite} />
        <circle cx="28.6" cy="24.6" r="1.7" fill={C.graphite} />
        <g fill="none" stroke={C.graphite} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{MOUTH[mood]}</g>
      </>
    )}
  </svg>
);

export default RatingStar;
