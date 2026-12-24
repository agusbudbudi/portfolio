import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FEATURED_PROJECT_PATH } from './content';
import PortfolioIllustration from './PortfolioIllustration';
import { SIM_PORTFOLIO_CONTENTS } from '../../data/landingContent';
import { CurvedHeroEyebrow, MIDNIGHT_BAND_BG } from '../../../../components/common/CurvedHero';
import { trackSimLandingCta } from './landingAnalytics';
import {
  GlassBugIcon,
  GlassChatIcon,
  GlassDocIcon,
  GlassPortfolioIcon,
  GlassReleaseIcon,
} from '../../../../components/illustration/GlassProgramIcons';

// Dark band, same background as the /mentoring hero (MIDNIGHT_BAND_BG). The
// list says what is INSIDE the case study; how it is shared (public link, PDF,
// certificate) is SimFeaturesSection's job and the interview angle is
// SimSkillsSection's, so neither is repeated here.

// copy in data/landingContent.ts (shared with the crawler HTML); icons here
const CONTENT_ICONS = { context: GlassDocIcon, questions: GlassChatIcon, tests: GlassBugIcon, release: GlassReleaseIcon };
const CONTENTS = SIM_PORTFOLIO_CONTENTS.map((c) => ({ ...c, Icon: CONTENT_ICONS[c.id] }));

const SimPortfolioSection: React.FC = () => (
  <section id="portfolio" className={`relative overflow-hidden bg-ld-midnight ${MIDNIGHT_BAND_BG} py-16 md:py-24 scroll-mt-16 font-ld-sans`}>
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-16 items-center">
      <div className="order-2 lg:order-1">
        <PortfolioIllustration />
      </div>

      <div className="order-1 lg:order-2">
        <CurvedHeroEyebrow tone="midnight" className="mb-5" icon={<GlassPortfolioIcon size={20} />}>
          Bonus: portfolio studi kasus
        </CurvedHeroEyebrow>
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-white leading-[1.1]">
          Selesai simulasi, langsung punya <span className="text-ld-lavender">portfolio studi kasus QA</span>
        </h2>
        <p className="m-0 mt-4 text-base sm:text-lg text-white/70 leading-relaxed">
          Recruiter ingin melihat cara kamu berpikir, bukan daftar tools. Semua yang kamu kerjakan di simulasi otomatis tersusun jadi
          dokumen studi kasus, tanpa menyusun dari nol.
        </p>

        <p className="m-0 mt-8 mb-4 text-xs font-semibold uppercase tracking-widest text-white/50">Isi portfolio kamu</p>
        <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
          {CONTENTS.map(({ Icon, title, body }) => (
            <li key={title} className="flex gap-3.5">
              {/* brand duotone (same icons as the "Tugas di simulator" tiles) on a faint glass tile */}
              <span className="shrink-0 flex items-center justify-center w-12 h-12 rounded-xl bg-white/[0.07] border border-white/10">
                <Icon size={32} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-semibold text-white">{title}</h3>
                <p className="m-0 mt-1 text-sm text-white/65 leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-9 flex flex-col sm:flex-row gap-3">
          <Link
            to={FEATURED_PROJECT_PATH}
            onClick={() => trackSimLandingCta('portfolio', 'featured_project')}
            className="group inline-flex items-center justify-center gap-2 px-6 py-3 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] active:scale-[0.98] transition"
          >
            Mulai & dapatkan portfolionya <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/portfolio"
            onClick={() => trackSimLandingCta('portfolio', 'portfolio_qa')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-white/40 text-white text-sm font-medium rounded-lg no-underline hover:bg-white/10 hover:border-white active:scale-[0.98] transition"
          >
            Lengkapi dengan Portfolio QA
          </Link>
        </div>
      </div>
    </div>
  </section>
);

export default SimPortfolioSection;
