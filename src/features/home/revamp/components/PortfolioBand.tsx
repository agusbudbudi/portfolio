import React from 'react';
import { useSearchParams } from 'react-router-dom';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { GlassLinkIcon } from '../../../../components/illustration/GlassProgramIcons';
import CtaLink from './CtaLink';

// Dark band: proof of work. Every finished project becomes a case study on the
// learner's public portfolio, and finishing a program issues a verifiable
// certificate. The images are the real certificate template rendered with
// sample data (scripts/home/render-sample-certificates.ts), then baked into
// curved sheets (scripts/home/compose-curved-certificates.mjs).

// Baked by scripts/home/compose-curved-certificates.mjs (transparent webp).
// concave (default): outer edges curl towards the viewer, like a curved monitor.
// book (?cert=book, saved earlier version): curling into the middle like an open book.
// concave: a QA Course case study page (left) + the QA Course certificate (right).
// book: the QA Simulator certificate (left) + the QA Course certificate (right).
type CertStyle = 'concave' | 'book';
type SheetName = 'simulator' | 'course' | 'casestudy';
const CERT_FILES: Record<CertStyle, { suffix: string; height: number; left: SheetName; right: SheetName }> = {
  concave: { suffix: 'concave', height: 1179, left: 'casestudy', right: 'course' },
  book: { suffix: 'curved', height: 1250, left: 'simulator', right: 'course' },
};
const SHEET_ALT: Record<SheetName, string> = {
  simulator: 'Contoh sertifikat QA Simulator SplitBill dari Mentor.QA',
  course: 'Contoh sertifikat QA Course Junior QA Ready dari Mentor.QA',
  casestudy: 'Contoh studi kasus QA Course Junior QA Ready: kurikulum yang diselesaikan dan status lulus',
};

const CurvedCert: React.FC<{ name: SheetName; alt: string; style: CertStyle }> = ({ name, alt, style }) => {
  const { suffix, height } = CERT_FILES[style];
  return (
  <img
    src={`/shared/img/home/certificate-${name}-${suffix}-1600.webp`}
    srcSet={`/shared/img/home/certificate-${name}-${suffix}-800.webp 800w, /shared/img/home/certificate-${name}-${suffix}-1600.webp 1600w`}
    sizes="min(47vw, 880px)"
    alt={alt}
    width={1600}
    height={height}
    loading="lazy"
    decoding="async"
    className="block w-[49%] h-auto"
  />
  );
};

const PortfolioBand: React.FC = () => {
  const [params] = useSearchParams();
  const certStyle: CertStyle = params.get('cert') === 'book' ? 'book' : 'concave';
  return (
  <section id="portfolio" className="relative overflow-hidden bg-ld-onyx text-white scroll-mt-16 font-ld-sans">
    <PixelMosaic variant="white" className="absolute top-10 right-6 lg:right-12 opacity-60" style={{ width: 'min(36%, 320px)' }} />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full bg-ld-violet/25 blur-3xl" />
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-20 lg:py-28 flex flex-col items-center text-center gap-6">
      <p className="m-0 inline-flex items-center gap-2.5 text-base sm:text-lg font-semibold text-ld-lavender">
        <GlassLinkIcon size={30} />
        Portfolio online dengan link sendiri
      </p>
      <h2 className="m-0 max-w-[1000px] font-semibold text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.1] tracking-[-0.025em]">
        Portfolio QA Engineer dan sertifikat
        <br className="hidden sm:block" />
        <span className="text-ld-lavender"> yang bisa dicek recruiter</span>
      </h2>
      <p className="m-0 max-w-[860px] text-base sm:text-lg text-ld-fog leading-relaxed">
        Project di QA Simulator dan QA Course otomatis jadi studi kasus di portfolio online kamu, lengkap dengan sertifikat
        Mentor.QA berkode verifikasi untuk CV dan LinkedIn.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <CtaLink to="/portfolio" tone="light" size="lg">Lihat Contoh Portfolio</CtaLink>
        <CtaLink to="/c" tone="outlineLight" size="lg">Cek Keaslian Sertifikat</CtaLink>
      </div>

      {/* two real certificates (sample data) side by side, curved (see CERT_FILES).
          Breaks out of the 1200px container: ~96% of the viewport, centred by the
          column's items-center (the section clips any overflow). */}
      <div className="shrink-0 w-[96vw] max-w-[1800px] mt-8 sm:mt-12 flex justify-center gap-[1%]">
        <CurvedCert name={CERT_FILES[certStyle].left} style={certStyle} alt={SHEET_ALT[CERT_FILES[certStyle].left]} />
        <CurvedCert name={CERT_FILES[certStyle].right} style={certStyle} alt={SHEET_ALT[CERT_FILES[certStyle].right]} />
      </div>
    </div>
  </section>
  );
};

export default PortfolioBand;
