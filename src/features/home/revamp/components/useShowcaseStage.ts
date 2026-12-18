import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

// Shared plumbing of the landing product-slider illustrations: a fixed design
// stage (e.g. 480 × 420) scaled down to the panel width, and a loop counter
// that ticks every `loopSeconds` while the stage is in view (a new value
// remounts the animated tree, replaying every delay). Reduced motion: no loop.
export function useShowcaseStage(stageWidth: number, loopSeconds: number) {
  const reduce = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / stageWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageWidth]);

  const inView = useInView(box, { amount: 0.4 });
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setCycle((c) => c + 1), loopSeconds * 1000);
    return () => window.clearTimeout(t);
  }, [cycle, inView, reduce, loopSeconds]);

  return { box, scale, cycle, inView, reduce, state: reduce || inView ? 'show' : 'hidden' } as const;
}
