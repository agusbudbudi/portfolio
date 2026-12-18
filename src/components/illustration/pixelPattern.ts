// The brand pixel-mosaic layout, shared by <PixelMosaic> and
// scripts/email/pixel-header.ts (the PNG in the email header).
// B strongest, W mid, P faintest. 12 cols × 9 rows, dense toward top-right.
export const PIXEL_PATTERN = [
  '......PWWBB.',
  '....P.WBBWBB',
  '.....PWWBBWB',
  '...P..PWBWBB',
  '......PPWWBW',
  '....P...PWWB',
  '.........PWW',
  '.......P..PW',
  '...........P',
];

// Small version (8 cols × 6 rows, ~20 tiles) for tight corners, e.g. beside card copy.
export const PIXEL_PATTERN_SMALL = [
  '...PWWBB',
  '....WBBW',
  '..P.PWBB',
  '.....WBW',
  '......PB',
  '.......W',
];
