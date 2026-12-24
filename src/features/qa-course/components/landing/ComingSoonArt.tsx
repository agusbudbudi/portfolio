import React from 'react';
import { Check } from 'lucide-react';
import {
  GlassApiIcon,
  GlassChatIcon,
  GlassRegressionIcon,
  GlassResumeIcon,
} from '../../../../components/illustration/GlassProgramIcons';

// Thumbnail slot art of the "Segera hadir" cards on /courses: a small scene of
// what each planned course is about, in the same 16:9 slot as the live
// course thumbnails. Pale brand-blue panel, white UI cards with soft shadows,
// duotone glass icons. Decorative (aria-hidden): the card body has the text.

const PANEL = 'relative w-full aspect-video overflow-hidden border-b border-dashed border-ld-ash bg-[linear-gradient(135deg,#e3f2ff_0%,#f3f9ff_55%,#ffffff_100%)]';
const UI_CARD = 'absolute rounded-xl bg-white border border-ld-frost shadow-[0_10px_24px_-12px_rgba(16,60,120,0.28)]';

// A few pixel tiles in the top-right corner, the brand mosaic in miniature.
const Tiles: React.FC = () => (
  <div className="absolute top-3 right-3 grid grid-cols-4 gap-1">
    {['', 'bg-ld-violet/10', 'bg-ld-violet/20', 'bg-ld-violet/10', '', '', 'bg-ld-violet/10', 'bg-ld-violet/20', '', '', '', 'bg-ld-violet/10'].map((tone, i) => (
      <span key={i} className={`w-2 h-2 rounded-[2px] ${tone}`} />
    ))}
  </div>
);

const Line: React.FC<{ className: string }> = ({ className }) => <span className={`block h-1.5 rounded-full ${className}`} />;

// API & Regression: a regression run behind an API request, with the response
// status chip.
const ApiRegressionArt: React.FC = () => (
  <>
    <div className={`${UI_CARD} left-[9%] top-[15%] w-[46%] p-2.5 -rotate-[5deg]`}>
      <div className="flex items-center gap-1.5">
        <GlassRegressionIcon size={20} className="shrink-0" />
        <span className="text-[10px] font-semibold text-ld-graphite">Regression</span>
        <span className="ml-auto text-[9px] text-ld-steel tabular-nums">24/30</span>
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        {['w-[80%]', 'w-[64%]', 'w-[72%]'].map((w, i) => (
          <span key={w} className="flex items-center gap-1.5">
            {i < 2 ? (
              <span className="flex w-3 h-3 shrink-0 items-center justify-center rounded-full bg-emerald-500"><Check size={8} strokeWidth={4} className="text-white" /></span>
            ) : (
              <span className="w-3 h-3 shrink-0 rounded-full border-2 border-ld-violet border-t-transparent" />
            )}
            <Line className={`${w} bg-ld-frost`} />
          </span>
        ))}
      </div>
      <span className="mt-2.5 block h-1 rounded-full bg-ld-frost overflow-hidden"><span className="block h-full w-[80%] bg-ld-violet" /></span>
    </div>

    <div className={`${UI_CARD} right-[9%] top-[30%] w-[50%] p-2.5 rotate-[3deg]`}>
      <div className="flex items-center gap-1.5">
        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold font-mono leading-none">POST</span>
        <span className="text-[10px] font-mono text-ld-graphite">/transfer</span>
      </div>
      <div className="mt-2 rounded-md bg-ld-cloud p-2 flex flex-col gap-1.5">
        {[['w-[30%]', 'w-[34%]'], ['w-[24%]', 'w-[44%]'], ['w-[36%]', 'w-[22%]']].map(([k, v]) => (
          <span key={k + v} className="flex items-center gap-1.5">
            <Line className={`${k} bg-ld-violet/35`} />
            <Line className={`${v} bg-ld-ash/70`} />
          </span>
        ))}
      </div>
    </div>

    <span className="absolute right-[7%] bottom-[9%] inline-flex items-center gap-1.5 rounded-full bg-white border border-ld-frost px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-[0_6px_14px_-8px_rgba(16,60,120,0.3)]">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      200 OK · 142 ms
    </span>
    <GlassApiIcon size={44} className="absolute left-[7%] bottom-[8%]" />
  </>
);

// Persiapan Interview: the interviewer's question, the learner's answer, and
// the portfolio they bring along.
const InterviewArt: React.FC = () => (
  <>
    <div className={`${UI_CARD} left-[8%] top-[14%] w-[52%] p-2.5 rounded-bl-sm`}>
      <div className="flex items-start gap-2">
        <GlassChatIcon size={22} className="shrink-0" />
        <span className="flex-1 flex flex-col gap-1.5 pt-1">
          <Line className="w-full bg-ld-ash/70" />
          <Line className="w-[70%] bg-ld-ash/70" />
        </span>
      </div>
    </div>

    <div className="absolute right-[10%] top-[40%] w-[44%] rounded-xl rounded-br-sm bg-ld-violet p-2.5 flex flex-col gap-1.5 shadow-[0_10px_24px_-12px_rgba(37,144,255,0.6)]">
      <Line className="w-full bg-white/70" />
      <Line className="w-[85%] bg-white/70" />
      <Line className="w-[55%] bg-white/70" />
    </div>

    <div className={`${UI_CARD} left-[12%] bottom-[9%] w-[40%] p-2 flex items-center gap-2 -rotate-[3deg]`}>
      <GlassResumeIcon size={26} className="shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block text-[10px] font-semibold text-ld-graphite leading-tight">Portfolio QA</span>
        <span className="mt-1 block h-1 rounded-full bg-ld-frost overflow-hidden"><span className="block h-full w-full bg-emerald-500" /></span>
      </span>
    </div>

    <span className="absolute right-[8%] bottom-[10%] inline-flex items-center gap-1 rounded-full bg-white border border-ld-frost px-2.5 py-1 text-[10px] font-semibold text-ld-violet shadow-[0_6px_14px_-8px_rgba(16,60,120,0.3)]">
      <Check size={11} strokeWidth={3} /> Siap interview
    </span>
  </>
);

const ART: Record<string, React.FC> = {
  'api-dan-regression': ApiRegressionArt,
  'persiapan-interview': InterviewArt,
};

const ComingSoonArt: React.FC<{ slug: string }> = ({ slug }) => {
  const Scene = ART[slug];
  return (
    <div aria-hidden="true" className={PANEL}>
      <Tiles />
      {Scene ? <Scene /> : <GlassApiIcon size={56} className="absolute inset-0 m-auto opacity-60" />}
    </div>
  );
};

export default ComingSoonArt;
