import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import MadeWithArt from '../../../components/illustration/MadeWithArt';

/**
 * Banner above a publicly shared simulator portfolio: tells visitors
 * (recruiters, other learners) where the case study comes from and invites
 * them to try QA Simulator or start from QA Course.
 */
const MadeWithBanner: React.FC = () => (
  <section
    aria-label="Tentang QA Simulator"
    className="print:hidden mb-4 rounded-xl border border-ld-lavender bg-gradient-to-r from-ld-lilac to-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-3"
  >
    <MadeWithArt />
    <div className="flex-1 min-w-[200px]">
      <p className="m-0 text-sm font-semibold text-ld-onyx">Portfolio ini dibuat di QA Simulator</p>
      <p className="m-0 mt-1 text-xs text-ld-slate leading-relaxed">
        Simulasi kerja QA dengan PRD, tim, dan aplikasi staging sungguhan. Semua isinya dikerjakan sendiri oleh pemilik portfolio.
      </p>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Link
        to="/qa-simulator"
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors"
      >
        Coba QA Simulator <ArrowRight size={15} />
      </Link>
      <Link
        to="/courses"
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-ld-frost bg-white text-ld-graphite text-sm font-medium no-underline hover:border-ld-violet transition-colors"
      >
        Belajar dari nol
      </Link>
    </div>
  </section>
);

export default MadeWithBanner;
