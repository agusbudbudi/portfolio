import React, { useMemo } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

/**
 * Lesson reading progress, a line along the bottom edge of the course header.
 * Driven by framer-motion scroll values (no React re-render per scroll
 * event) and drawn with scaleX on the GPU; a soft spring smooths the jumps of
 * wheel and trackpad scrolling. Reduced motion follows the scroll directly.
 */
const ReadingProgressBar: React.FC<{ target: HTMLElement }> = ({ target }) => {
  const reduce = !!useReducedMotion();
  const ref = useMemo(() => ({ current: target }), [target]);
  // 0 when the article's top reaches the top of the viewport, 1 when its end
  // reaches the bottom (same reading as useReadingProgress).
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.35, restDelta: 0.0005 });

  return (
    <div aria-hidden="true" className="print:hidden fixed inset-x-0 top-14 z-[999] h-[3px] pointer-events-none">
      <motion.div
        className="h-full origin-left bg-ld-violet will-change-transform"
        style={{ scaleX: reduce ? scrollYProgress : smooth }}
      />
    </div>
  );
};

export default ReadingProgressBar;
