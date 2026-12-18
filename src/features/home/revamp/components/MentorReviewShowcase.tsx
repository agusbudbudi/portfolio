import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';
import { useShowcaseCard } from '../../components/showcaseStyle';
import { ShowcaseStage } from './showcaseKit';
import { pop, rise } from './showcaseMotion';

// Mentoring art for the landing product slider (simple, phone-friendly): the
// mentor comments on a test case and the missing boundary case is added.
// Mentor photo and name from the live config.

const T = { mark: 0.7, comment: 1.0, add: 2.0 };
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

const MentorReviewShowcase: React.FC = () => {
  const CARD = useShowcaseCard();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const firstName = mentor?.name.split(' ')[0] ?? 'Mentor';
  return (
    <ShowcaseStage loop={6}>
      {({ d }) => (
        <>
          {/* the test case under review */}
          <motion.div
            variants={{
              hidden: { backgroundColor: 'rgba(254,243,199,0)' },
              show: { backgroundColor: 'rgba(254,243,199,0.9)', transition: { duration: 0.3, delay: d(T.mark) } },
            }}
            className={`relative rounded-2xl ${CARD} px-4 py-3.5 flex items-center gap-3`}
          >
            <span className="font-ld-mono text-[11px] text-ld-steel">TC-02</span>
            <span className="flex-1 min-w-0 text-[14px] font-semibold text-ld-onyx">Voucher diskon diterapkan</span>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Positive</span>
          </motion.div>

          {/* mentor comment */}
          <motion.div variants={pop(d(T.comment))} className={`relative flex-1 origin-top-left rounded-2xl ${CARD} px-4 py-3 flex items-center gap-3`}>
            <img src={photo} alt="" width={40} height={40} className="w-10 h-10 shrink-0 rounded-full object-cover object-top ring-2 ring-white" />
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-ld-onyx">{firstName} · mentor</span>
              <span className="block mt-0.5 text-[14px] leading-snug text-ld-slate">Bagus! Tambah juga kasus diskon 100%, jadi totalnya Rp0.</span>
            </span>
          </motion.div>

          {/* the case added from the feedback */}
          <motion.div variants={rise(d(T.add))} className="relative rounded-2xl border-2 border-emerald-400 bg-emerald-50/90 px-4 py-3.5 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Plus size={14} strokeWidth={3.5} /></span>
            <span className="font-ld-mono text-[11px] text-emerald-700">TC-05</span>
            <span className="flex-1 min-w-0 text-[14px] font-semibold text-ld-onyx">Diskon 100%</span>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Boundary</span>
          </motion.div>
        </>
      )}
    </ShowcaseStage>
  );
};

export default MentorReviewShowcase;
