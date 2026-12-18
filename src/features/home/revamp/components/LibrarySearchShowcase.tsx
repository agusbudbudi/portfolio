import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark } from 'lucide-react';
import { GlassChecklistIcon, GlassDocIcon, GlassSearchIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useShowcaseCard } from '../../components/showcaseStyle';
import { ShowcaseStage } from './showcaseKit';
import { pop, rise } from './showcaseMotion';

// QA Library art for the landing product slider (simple, phone-friendly): "test
// case" is typed into the search, two matching articles appear with the query
// highlighted, and the first one is saved.

const QUERY = 'test case';
const T = { results: 1.4, saved: 2.4 };

const Typed: React.FC<{ run: boolean; reduce: boolean }> = ({ run, reduce }) => {
  const [n, setN] = useState(reduce ? QUERY.length : 0);
  useEffect(() => {
    if (!run || reduce) return;
    const ts = Array.from({ length: QUERY.length }, (_, i) => window.setTimeout(() => setN(i + 1), 300 + i * 100));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [run, reduce]);
  return n ? <span className="text-ld-onyx">{QUERY.slice(0, n)}</span> : <span className="text-ld-fog">Cari artikel QA</span>;
};

const RESULTS = [
  { Icon: GlassChecklistIcon, pre: 'Menulis ', post: ' yang Jelas', cat: 'Test Design · 5 menit', saved: true },
  { Icon: GlassDocIcon, pre: 'Test Scenario vs ', post: '', cat: 'Test Design · 4 menit', saved: false },
];

const LibrarySearchShowcase: React.FC = () => {
  const CARD = useShowcaseCard();
  return (
    <ShowcaseStage loop={6}>
      {({ d, reduce, inView }) => (
        <>
          <div className={`relative rounded-2xl ${CARD} h-14 shrink-0 px-4 flex items-center gap-3 text-[15px]`}>
            <GlassSearchIcon size={26} className="shrink-0" />
            <Typed run={inView} reduce={reduce} />
          </div>
          {RESULTS.map((r, i) => (
            <motion.div key={r.pre} variants={rise(d(T.results + i * 0.12))} className={`relative flex-1 rounded-2xl ${CARD} px-4 flex items-center gap-3`}>
              <span className="w-12 h-12 shrink-0 rounded-xl bg-white flex items-center justify-center"><r.Icon size={34} /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-[15px] font-semibold leading-snug text-ld-onyx">
                  {r.pre}
                  <mark className="bg-amber-100 text-ld-onyx rounded-sm px-0.5">Test Case</mark>
                  {r.post}
                </span>
                <span className="block mt-0.5 text-[11.5px] font-semibold text-ld-violet">{r.cat}</span>
              </span>
              {r.saved && (
                <motion.span variants={pop(d(T.saved))} className="w-8 h-8 shrink-0 rounded-full bg-ld-onyx text-white flex items-center justify-center">
                  <Bookmark size={14} fill="currentColor" />
                </motion.span>
              )}
            </motion.div>
          ))}
        </>
      )}
    </ShowcaseStage>
  );
};

export default LibrarySearchShowcase;
