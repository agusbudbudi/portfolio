import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { GlassCertificateIcon, GlassLinkIcon, GlassSimulatorIcon } from '../../../../components/illustration/GlassProgramIcons';
import { GLASS_DARK } from '../../../../components/common/glass';
import { useShowcaseCard } from '../../components/showcaseStyle';
import { ShowcaseStage } from './showcaseKit';
import { pop, rise } from './showcaseMotion';

// Portfolio QA art for the landing product slider (simple, phone-friendly): the
// learner's public portfolio fills in (a QA Simulator case study, the
// certificate) and goes Live at its own link.

const T = { study: 0.6, cert: 1.2, live: 1.9 };
const PHOTO = '/qa-simulator/team/reza-firmansyah.webp';

const PortfolioBuildShowcase: React.FC = () => {
  const CARD = useShowcaseCard();
  return (
    <ShowcaseStage loop={6}>
      {({ d }) => (
        <>
          {/* profile + link */}
          <div className={`relative rounded-2xl ${CARD} p-4 flex items-center gap-3`}>
            <img src={PHOTO} alt="" width={48} height={48} className="w-12 h-12 shrink-0 rounded-full object-cover object-top ring-4 ring-white" />
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-1.5">
                <span className="text-[16px] font-semibold text-ld-onyx">Rizky Ramadhan</span>
                <span className="w-4 h-4 rounded-full bg-ld-violet text-white flex items-center justify-center"><Check size={10} strokeWidth={3.5} /></span>
              </span>
              <span className="flex items-center gap-1 text-[11.5px] text-ld-slate">
                <GlassLinkIcon size={14} /> mentorqa.com/portfolio/rizky
              </span>
            </span>
            <motion.span
              variants={{
                hidden: { backgroundColor: '#eceff3', color: '#818898' },
                show: { backgroundColor: '#10b981', color: '#ffffff', transition: { duration: 0.3, delay: d(T.live) } },
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" /> Live
            </motion.span>
          </div>

          {/* case study */}
          <motion.div variants={rise(d(T.study))} className={`relative flex-1 rounded-2xl ${CARD} px-4 flex items-center gap-3`}>
            <span className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-teal-50 to-emerald-100 flex items-center justify-center"><GlassSimulatorIcon size={34} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-widest text-teal-700">Studi kasus</span>
              <span className="block text-[15px] font-semibold text-ld-onyx">SplitBill</span>
              <span className="block text-[12px] text-ld-slate">12 test case · 4 bug report</span>
            </span>
          </motion.div>

          {/* certificate */}
          <motion.div variants={pop(d(T.cert))} className={`relative flex-1 rounded-2xl ${GLASS_DARK} px-4 flex items-center gap-3`}>
            <span className="w-12 h-12 shrink-0 rounded-xl bg-white flex items-center justify-center"><GlassCertificateIcon size={34} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-white">Sertifikat QA Course</span>
              <span className="block text-[12px] text-white/60">Terverifikasi di mentorqa.com/c</span>
            </span>
          </motion.div>
        </>
      )}
    </ShowcaseStage>
  );
};

export default PortfolioBuildShowcase;
