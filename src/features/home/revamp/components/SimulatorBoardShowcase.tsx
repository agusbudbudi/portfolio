import React from 'react';
import { motion } from 'framer-motion';
import { Check, ShieldAlert } from 'lucide-react';
import { GlassBugIcon, GlassChecklistIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useShowcaseCard } from '../../components/showcaseStyle';
import { ShowcaseStage } from './showcaseKit';
import { EASE, pop } from './showcaseMotion';

// QA Simulator art for the landing product slider (simple, phone-friendly): two
// sprint tickets tested by the learner. SB-21 passes, SB-24 hits BUG-014 (the
// bug used across the page) and the release flips to No-Go.

const T = { pass: 0.9, bug: 1.8, gate: 2.5 };
const DEV = '/qa-simulator/team/dimas-arya.webp';

const SimulatorBoardShowcase: React.FC = () => {
  const CARD = useShowcaseCard();
  return (
    <ShowcaseStage loop={6}>
      {({ d }) => (
        <>
          {/* SB-21: passes */}
          <div className={`relative flex-1 rounded-2xl ${CARD} px-4 flex items-center gap-3`}>
            <span className="w-11 h-11 shrink-0 rounded-xl bg-white flex items-center justify-center"><GlassChecklistIcon size={32} /></span>
            <span className="flex-1 min-w-0">
              <span className="block font-ld-mono text-[11px] text-ld-steel">SB-21 · Sprint 14</span>
              <span className="block text-[15px] font-semibold text-ld-onyx">Diskon ke subtotal</span>
            </span>
            <motion.span variants={pop(d(T.pass))} className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[12px] font-semibold text-white">
              <Check size={13} strokeWidth={3.5} /> Passed
            </motion.span>
          </div>

          {/* SB-24: bug found */}
          <motion.div
            variants={{
              hidden: { boxShadow: 'inset 0 0 0 0px rgba(225,29,72,0)' },
              show: { boxShadow: 'inset 0 0 0 2px rgba(225,29,72,1)', transition: { duration: 0.3, delay: d(T.bug) } },
            }}
            className={`relative flex-1 rounded-2xl ${CARD} px-4 flex items-center gap-3`}
          >
            <span className="w-11 h-11 shrink-0 rounded-xl bg-white flex items-center justify-center"><GlassBugIcon size={32} /></span>
            <span className="flex-1 min-w-0">
              <span className="block font-ld-mono text-[11px] text-ld-steel">SB-24 · Sprint 14</span>
              <span className="block text-[15px] font-semibold text-ld-onyx">Service charge 5%</span>
            </span>
            <img src={DEV} alt="" width={28} height={28} className="w-7 h-7 rounded-full object-cover ring-2 ring-white" />
            <motion.span variants={pop(d(T.bug + 0.1))} className="absolute -top-3 right-4 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              BUG-014 · High
            </motion.span>
          </motion.div>

          {/* release gate */}
          <div className={`relative rounded-2xl ${CARD} px-4 py-3.5 flex items-center gap-3`}>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-semibold text-ld-onyx">Siap rilis?</span>
              <span className="mt-2 block h-2 rounded-full bg-ld-frost overflow-hidden">
                <motion.span
                  variants={{ hidden: { width: '20%' }, show: { width: '66%', transition: { duration: 0.6, ease: EASE, delay: d(T.pass + 0.2) } } }}
                  className="block h-full rounded-full bg-emerald-500"
                />
              </span>
            </span>
            <motion.span
              variants={{
                hidden: { backgroundColor: '#eceff3', color: '#818898' },
                show: { backgroundColor: '#e11d48', color: '#ffffff', transition: { duration: 0.3, delay: d(T.gate) } },
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold"
            >
              <ShieldAlert size={15} /> No-Go
            </motion.span>
          </div>
        </>
      )}
    </ShowcaseStage>
  );
};

export default SimulatorBoardShowcase;
