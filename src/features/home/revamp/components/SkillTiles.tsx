import React from 'react';
import { Link } from 'react-router-dom';
import { GLASS_FRAME } from '../../../../components/common/glass';
import {
  GlassCertificateIcon,
  GlassChartIcon,
  GlassCourseIcon,
  GlassLibraryIcon,
  GlassMentoringIcon,
  GlassPortfolioIcon,
  GlassSimulatorIcon,
  type DuoHue,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import CtaLink, { PRIMARY_CTA } from './CtaLink';

// "Belajar apa aja" band: the Mentor.QA programs as tiles scattered around
// the headline (desktop), a row of chips on phones. Each tile links to its
// program. Icons: the duotone set (GlassProgramIcons), recoloured per tile.
//
// Spread (after the reference collage): tiles hug the edges and corners, one
// centred above the headline, one inner tile upper-left; the middle stays open.
// Layout after a product-collage hero: tiles of a few sizes, the icon fills
// the tile (no visible label: it shows on hover/focus, and is the link's
// accessible name), scattered across the full section width.
//
// Colour: every tile is one hue family (pastel tile, icon in the deeper tones
// of the same hue), so tile and icon read as one object
// instead of a blue icon on a random pastel.
//
// tileStyle flat (default): soft solid tiles as above, no shadow.
// tileStyle glass: liquid glass frame over the translucent pastel (/?tiles=glass).

export type TileStyle = 'flat' | 'glass';

interface Tile {
  label: string;
  to: string;
  Icon: React.FC<GlassIconProps>;
  /** position in the section (desktop): x in %, y in px from the top, so the
   *  section height only trims the space under the tiles */
  pos: string;
  /** size relative to the base tile (1 = clamp(104px, 8.5vw, 144px)) */
  scale: number;
  /** tile pastel */
  bg: string;
  /** icon colours, same hue, deeper */
  hue: DuoHue;
}

const TILES: Tile[] = [
  { label: 'QA Course', to: '/courses', Icon: GlassCourseIcon, pos: 'left-[4.5%] top-[30px]', scale: 1.1, bg: '#eceaff', hue: { from: '#a79fff', to: '#5a4ee0', light: '#6c63ff' } },
  { label: 'QA Library', to: '/qa-library', Icon: GlassLibraryIcon, pos: 'left-[18%] top-[144px]', scale: 0.75, bg: '#fff0de', hue: { from: '#ffbd6e', to: '#ea7410', light: '#ff9a3d' } },
  { label: 'Mentoring', to: '/mentoring', Icon: GlassMentoringIcon, pos: 'left-[9%] top-[454px]', scale: 1.0, bg: '#e8f7d9', hue: { from: '#94d970', to: '#3c9a27', light: '#5cb83c' } },
  { label: 'QA Simulator', to: '/qa-simulator', Icon: GlassSimulatorIcon, pos: 'left-1/2 -translate-x-1/2 top-[60px]', scale: 1.0, bg: '#ddf5ec', hue: { from: '#5ed4ae', to: '#0e9473', light: '#1fb889' } },
  { label: 'Portfolio QA', to: '/portfolio', Icon: GlassPortfolioIcon, pos: 'right-[8%] top-[68px]', scale: 1.05, bg: '#ffe7e7', hue: { from: '#ff9d9d', to: '#de3f47', light: '#f0616a' } },
  { label: 'Career Path', to: '/career-path', Icon: GlassChartIcon, pos: 'right-[3%] top-[356px]', scale: 0.95, bg: '#e3f1ff', hue: { from: '#6cbcff', to: '#1f87e6', light: '#3b9eff' } },
  { label: 'Sertifikat', to: '/c', Icon: GlassCertificateIcon, pos: 'right-[16%] top-[470px]', scale: 1.05, bg: '#fff4cf', hue: { from: '#ffd255', to: '#d98f00', light: '#f5b301' } },
];

// Tiles differ in size (scale) but share one proportion: radius 22%, icon 64%.
const tileWidth = (scale: number) => `calc(clamp(104px, 8.5vw, 144px) * ${scale})`;

const surface = (style: TileStyle, t: Tile): { className: string; style: React.CSSProperties } =>
  style === 'glass'
    ? { className: GLASS_FRAME, style: { background: `linear-gradient(135deg, ${t.bg}f2, ${t.bg}b3)` } }
    : {
        className: '',
        // lit from the top; no border or shadow
        style: { background: `linear-gradient(160deg, #ffffff 0%, ${t.bg} 55%)` },
      };


const SkillTiles: React.FC<{ tileStyle?: TileStyle }> = ({ tileStyle = 'flat' }) => (
  // plain white, so the coloured tiles carry the section
  <section id="latihan" className="relative overflow-hidden scroll-mt-16 font-ld-sans bg-white">
    {TILES.map((t) => {
      const s = surface(tileStyle, t);
      return (
        <div key={t.label} className={`hidden lg:block absolute z-10 ${t.pos}`} style={{ width: tileWidth(t.scale) }}>
            <Link
              to={t.to}
              aria-label={t.label}
              style={s.style}
              className={`${s.className} group relative flex w-full aspect-square rounded-[22%] items-center justify-center no-underline transition-transform duration-300 hover:-translate-y-1.5 hover:scale-[1.03] focus-visible:-translate-y-1.5`}
            >
              <t.Icon size={96} hue={t.hue} className="w-[64%] h-auto" />
              {/* label on hover/focus, under the tile */}
              <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap rounded-full bg-ld-midnight px-2.5 py-1 text-xs font-semibold text-white opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
                {t.label}
              </span>
            </Link>
        </div>
      );
    })}

    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-20 lg:pt-56 lg:pb-0 min-h-[480px] lg:min-h-[650px] flex flex-col items-center justify-center lg:justify-start text-center gap-5">
      <h2 className="m-0 max-w-[860px] font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(52px,4.4vw,66px)] leading-[1.02] tracking-[-0.025em] text-ld-graphite">
        Belajar apa aja,
        <br />{' '}
        <span className="text-ld-violet">langsung dipraktikkan</span>
      </h2>
      <p className="m-0 max-w-[480px] text-base sm:text-lg text-ld-slate leading-relaxed">
        Dari membaca PRD sampai keputusan rilis. Semua skill yang ditanyakan di interview QA, dilatih di satu tempat.
      </p>
      <ul className="lg:hidden m-0 p-0 list-none flex flex-wrap justify-center gap-2">
        {TILES.map((t) => {
          const s = surface(tileStyle, t);
          return (
            <li key={t.label}>
              <Link
                to={t.to}
                style={s.style}
                className={`${s.className} relative inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 text-xs font-semibold text-ld-graphite no-underline`}
              >
                <t.Icon size={26} hue={t.hue} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <CtaLink to={PRIMARY_CTA.to} tone="ghost" className="mt-3">{PRIMARY_CTA.label}</CtaLink>
    </div>
  </section>
);

export default SkillTiles;
