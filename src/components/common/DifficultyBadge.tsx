import React from 'react';

// Level pill shared by QA Simulator projects and QA Courses (same values):
// Difficulty pill: liquid glass over a translucent level tint, plus a 3-bar
// meter (1 Pemula, 2 Menengah, 3 Lanjutan). Same recipe as GLASS_FRAME
// (components/common/glass.ts) but the rim and inner glow take the level's
// colour instead of brand blue. Full class strings so Tailwind can see them.
const DIFFICULTY_STYLE = {
  beginner: {
    pill: 'bg-gradient-to-br from-emerald-50/95 to-emerald-100/70 text-emerald-700',
    frame:
    'isolate backdrop-blur-[18px] backdrop-saturate-[1.8] ' +
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(255,255,255,0.35),inset_0_0_14px_rgba(255,255,255,0.5),inset_-3px_-3px_8px_-2px_rgba(16,185,129,0.28)] ' +
    'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px ' +
    'before:bg-[linear-gradient(135deg,#fff,rgba(255,255,255,0.15)_45%,rgba(16,185,129,0.35))] ' +
    'before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]',
    bar: 'bg-emerald-500',
    level: 1,
  },
  intermediate: {
    pill: 'bg-gradient-to-br from-amber-50/95 to-amber-100/70 text-amber-800',
    frame:
    'isolate backdrop-blur-[18px] backdrop-saturate-[1.8] ' +
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(255,255,255,0.35),inset_0_0_14px_rgba(255,255,255,0.5),inset_-3px_-3px_8px_-2px_rgba(245,158,11,0.28)] ' +
    'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px ' +
    'before:bg-[linear-gradient(135deg,#fff,rgba(255,255,255,0.15)_45%,rgba(245,158,11,0.35))] ' +
    'before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]',
    bar: 'bg-amber-500',
    level: 2,
  },
  advanced: {
    pill: 'bg-gradient-to-br from-rose-50/95 to-rose-100/70 text-rose-700',
    frame:
    'isolate backdrop-blur-[18px] backdrop-saturate-[1.8] ' +
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(255,255,255,0.35),inset_0_0_14px_rgba(255,255,255,0.5),inset_-3px_-3px_8px_-2px_rgba(244,63,94,0.28)] ' +
    'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px ' +
    'before:bg-[linear-gradient(135deg,#fff,rgba(255,255,255,0.15)_45%,rgba(244,63,94,0.35))] ' +
    'before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]',
    bar: 'bg-rose-500',
    level: 3,
  },
} as const;

const LABEL = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' } as const;

const DifficultyBadge: React.FC<{ difficulty: keyof typeof DIFFICULTY_STYLE; className?: string }> = ({ difficulty, className = '' }) => {
  const d = DIFFICULTY_STYLE[difficulty];
  return (
    <span className={`${d.frame} relative inline-flex items-center gap-2 rounded-full py-1.5 pl-3 pr-3.5 text-xs font-semibold ${d.pill} ${className}`}>
      <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`w-[3px] rounded-full ${n <= d.level ? d.bar : 'bg-current opacity-20'}`} style={{ height: `${n * 4}px` }} />
        ))}
      </span>
      {LABEL[difficulty]}
    </span>
  );
};

export default DifficultyBadge;
