import type { PhaseVerdict } from '../../../types/portfolioReview';

// Chip colours that carry the verdict's meaning, the same everywhere a phase
// verdict is shown (mentor workspace, recap, learner result): green = siap
// kerja, amber = hampir, red = perlu ulang.
export const VERDICT_CHIP: Record<PhaseVerdict, string> = {
  ready: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  almost: 'border-amber-200 bg-amber-50 text-amber-800',
  redo: 'border-red-200 bg-red-50 text-red-700',
};
