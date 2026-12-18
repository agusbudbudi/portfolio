// iOS-style liquid glass surface (any radius: the rim inherits it).
// - GLASS_FRAME: strong blur + saturate, a specular rim (1px gradient ring via
//   mask, bright top-left fading to blue), an inner top highlight and a soft
//   blue inner glow on the bottom-right. No outer shadow. No fill.
// - GLASS_SURFACE: the frame + the default translucent white fill.
// - GLASS_TINT: tinted fills (pastels of the QA Simulator project thumbnails,
//   projectMockupMap.ts) to pair with GLASS_FRAME instead of the white fill.
// Used by HeroBadge tone="glass", the landing hero avatar ring, the landing step
// slideshow frame and the landing program tiles. Not positioned: add `relative`
// (or absolute/fixed) where used, the rim is an absolute ::before.
export const GLASS_FRAME =
  'isolate backdrop-blur-[18px] backdrop-saturate-[1.8] ' +
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(255,255,255,0.35),inset_0_0_14px_rgba(255,255,255,0.5),inset_-3px_-3px_8px_-2px_rgba(59,158,255,0.28)] ' +
  'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px ' +
  'before:bg-[linear-gradient(135deg,#fff,rgba(255,255,255,0.15)_45%,rgba(59,158,255,0.22))] ' +
  'before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]';

export const GLASS_SURFACE =
  `${GLASS_FRAME} bg-[linear-gradient(135deg,rgba(255,255,255,0.9),rgba(255,255,255,0.62))]`;

export const GLASS_TINT = {
  /** SplitBill thumbnail: teal-50 → emerald-100 */
  teal: 'bg-gradient-to-br from-teal-50/95 to-emerald-100/80',
  /** DompetKu thumbnail: indigo-50 → violet-100 */
  indigo: 'bg-gradient-to-br from-indigo-50/95 to-violet-100/80',
  /** TokoKita thumbnail: orange-50 → amber-100 */
  orange: 'bg-gradient-to-br from-orange-50/95 to-amber-100/80',
} as const;

export type GlassTint = keyof typeof GLASS_TINT;

/**
 * Dark glass for dark chips/bars on top of a light glass surface: almost opaque
 * graphite (a see-through dark over white only turns grey and dull), a soft
 * sheen on the upper half and a light rim, so it reads as glass but keeps a
 * deep, clean colour. No outer shadow.
 */
export const GLASS_DARK =
  'backdrop-blur-[18px] ' +
  'bg-[linear-gradient(180deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0)_55%),linear-gradient(135deg,rgba(39,40,53,0.97),rgba(26,27,37,0.92))] ' +
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.1)]';
