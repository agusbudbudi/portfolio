import type React from 'react';

// Background of the glass picture tiles (hero headline photo and robot, the heart in
// the recommendations heading, the header avatar). Inline, because .pp-glass sets its
// own background: glass sheen on top, violet glow behind the picture.
export const TILE_GLOW: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0) 50%), radial-gradient(circle at 50% 78%, rgba(124,109,255,0.8), rgba(124,109,255,0.12) 72%)',
};

/** Transparent cutout of my photo, used on the glass tiles. */
export const PROFILE_CUTOUT = '/personal-portfolio/img/profile/id-card-agus-cutout.webp';
