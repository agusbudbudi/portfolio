import React from 'react';
import { motion, type Variants } from 'framer-motion';
import MentorMark from '../../../../components/illustration/MentorMark';

// Backdrop behind the two cut-outs in HeroSectionStage. Lives inside the
// 560:600 stage box (positioned in %), sits flush on its bottom edge and
// inherits the parent's `hidden` / `show` variants.
//
// 'arch'   tall brand-blue arch with two inner outlines (first version)
// 'pixel'  the arch built from square tiles that build up from the bottom and
//          dissolve at the edge, same language as PixelMosaic (DESIGN.md)
// 'blocks' same idea as 'pixel' with a few big tiles (3×4, plus one tile on the bottom left), some in a deeper
//          blue for texture, one light tile on the top corner
// 'blocks-sm' same as 'blocks' with smaller tiles (4-wide stack)
// 'circle' a big blue disc rising from the bottom edge, like a sun
// 'card'   a blue rounded panel tilted slightly, with an outline panel behind
// 'rings'  no fill: concentric outline rings over a soft blue glow
// 'logo'   the Mentor.QA "M" mark in faint white (a shade of the midnight bg, like the pixel mosaic), big, behind the heads and
//          shoulders (same placement as the home hero)
export type StageBackdropVariant = 'arch' | 'pixel' | 'blocks' | 'blocks-sm' | 'circle' | 'card' | 'rings' | 'logo';

const EASE = [0.16, 1, 0.3, 1] as const;

const grow: Variants = {
  hidden: { scaleY: 0.4, opacity: 0 },
  show: { scaleY: 1, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: 0.15 } },
};
const rise: Variants = {
  hidden: { y: 60, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: 0.15 } },
};

// ---- pixel arch geometry (computed once) ---------------------------------
const COLS = 14;
const ROWS = 15;
const R = COLS / 2; // semicircle radius in cells, centered at (R, R)

type Tile = { c: number; r: number; loose: boolean };
const TILES: Tile[] = (() => {
  const tiles: Tile[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c + 0.5;
      const y = r + 0.5;
      const d = y >= R ? Math.abs(x - R) : Math.hypot(x - R, y - R);
      if (d <= R - 0.35) tiles.push({ c, r, loose: false });
      // a few loose tiles just outside the edge, deterministic pattern
      else if (d <= R + 0.9 && (c * 7 + r * 3) % 4 === 0) tiles.push({ c, r, loose: true });
    }
  }
  return tiles;
})();

const tile = (r: number, loose: boolean): Variants => ({
  hidden: { opacity: 0, scale: 0.4 },
  show: {
    opacity: loose ? 0.45 : 1,
    scale: 1,
    transition: { duration: 0.4, ease: EASE, delay: 0.1 + (ROWS - 1 - r) * 0.035 },
  },
});

const PixelArch: React.FC = () => (
  <div
    className="absolute bottom-0 left-[6%] w-[88%] grid gap-[3px]"
    style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, aspectRatio: `${COLS} / ${ROWS}` }}
  >
    {TILES.map(({ c, r, loose }) => (
      <motion.span
        key={`${c}-${r}`}
        variants={tile(r, loose)}
        className={`rounded-[3px] ${loose ? 'bg-ld-lavender' : 'bg-ld-violet'}`}
        style={{ gridColumn: c + 1, gridRow: r + 1 }}
      />
    ))}
  </div>
);

// ---- big-tile arch: drawn as a map, one character per tile --------------
// '#' brand blue, '+' deeper blue, 'd' darkest blue, 'o' loose light tile, ' ' empty
// Each layout keeps the stack centred behind the two people; the extra
// bottom-left tile sits beside him.
type BlockLayout = { map: string[]; className: string };

const BLOCK_LAYOUTS: Record<'blocks' | 'blocks-sm', BlockLayout> = {
  // 3-wide stack, ~140px tiles on desktop
  blocks: {
    map: [
      '  #o',
      ' #+#',
      ' ###',
      'd+##',
    ],
    className: 'bottom-[4%] -left-[15%] w-[104%] gap-2.5 lg:gap-3',
  },
  // 4-wide stack, ~110px tiles on desktop. Top corners stay empty: the hero's
  // two annotation cards sit there (HeroSectionStage).
  'blocks-sm': {
    map: [
      '  ## ',
      ' #+##',
      ' ####',
      ' ##+#',
      '++###',
    ],
    className: 'bottom-[4%] -left-[13%] w-[105%] gap-2 lg:gap-2.5',
  },
};

const BLOCK_CLASS: Record<string, string> = {
  '#': 'bg-ld-violet',
  '+': 'bg-[#1f87e6]',
  d: 'bg-[#0d5aad]',
  o: 'bg-ld-lavender',
};

const blockTile = (r: number, rows: number, loose: boolean): Variants => ({
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: loose ? 0.5 : 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE, delay: 0.1 + (rows - 1 - r) * 0.11 },
  },
});

const BlockArch: React.FC<{ layout: BlockLayout }> = ({ layout }) => {
  const cols = Math.max(...layout.map.map((row) => row.length));
  const rows = layout.map.length;
  const tiles = layout.map.flatMap((row, r) =>
    [...row].flatMap((ch, c) => (ch === ' ' ? [] : [{ c, r, ch }])),
  );
  return (
    <div
      className={`absolute grid ${layout.className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}
    >
      {tiles.map(({ c, r, ch }) => (
        <motion.span
          key={`${c}-${r}`}
          variants={blockTile(r, rows, ch === 'o')}
          className={`rounded-lg lg:rounded-xl ${BLOCK_CLASS[ch]}`}
          style={{ gridColumn: c + 1, gridRow: r + 1 }}
        />
      ))}
    </div>
  );
};

const HeroStageBackdrop: React.FC<{ variant: StageBackdropVariant }> = ({ variant }) => {
  if (variant === 'pixel') return <PixelArch />;
  if (variant === 'blocks' || variant === 'blocks-sm') return <BlockArch layout={BLOCK_LAYOUTS[variant]} />;

  if (variant === 'logo') {
    return (
      <motion.div variants={rise} className="absolute left-1/2 lg:left-[54%] -translate-x-1/2 top-[-4%] lg:top-[-8%] w-[100%] lg:w-[118%]">
        <MentorMark className="block w-full h-auto text-white opacity-[0.04]" />
      </motion.div>
    );
  }

  if (variant === 'circle') {
    return (
      <motion.div
        variants={rise}
        className="absolute left-1/2 -translate-x-1/2 top-[14%] w-[96%] aspect-square rounded-full bg-ld-violet overflow-hidden"
      >
        <div className="absolute inset-[9%] rounded-full border border-white/20" />
        <div className="absolute inset-[20%] rounded-full border border-white/15" />
      </motion.div>
    );
  }

  if (variant === 'card') {
    return (
      <>
        <motion.div
          variants={rise}
          className="absolute bottom-0 left-[10%] w-[80%] h-[78%] rounded-[40px] border border-white/20 rotate-[5deg] origin-bottom"
        />
        <motion.div
          variants={rise}
          className="absolute bottom-0 left-[10%] w-[80%] h-[78%] rounded-[40px] bg-ld-violet -rotate-[4deg] origin-bottom"
        />
      </>
    );
  }

  if (variant === 'rings') {
    return (
      <motion.div variants={rise} className="absolute inset-x-0 bottom-0 top-[6%]">
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[-30%] w-[110%] aspect-square rounded-full bg-[radial-gradient(closest-side,rgba(59,158,255,0.45),rgba(59,158,255,0))]" />
        {[100, 76, 52].map((w) => (
          <div
            key={w}
            className="absolute left-1/2 -translate-x-1/2 rounded-full border border-ld-violet/60"
            style={{ width: `${w}%`, aspectRatio: '1', bottom: `-${w / 2 - 18}%` }}
          />
        ))}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={grow}
      className="absolute bottom-0 left-[7.1%] w-[85.8%] h-[83.4%] origin-bottom rounded-t-full bg-ld-violet overflow-hidden"
    >
      <div className="absolute inset-x-[12%] top-[10%] bottom-0 rounded-t-full border border-white/20 border-b-0" />
      <div className="absolute inset-x-[26%] top-[22%] bottom-0 rounded-t-full border border-white/15 border-b-0" />
    </motion.div>
  );
};

export default HeroStageBackdrop;
