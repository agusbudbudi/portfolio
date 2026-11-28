import { useCallback, useRef, useState } from 'react';
import { useReducedMotion, type TargetAndTransition, type Transition } from 'framer-motion';
import { useIsMobileSheet } from './useMediaQuery';

/**
 * Shared open/close motion for dialogs that become bottom sheets below 640px.
 * Same feel as ConfirmationDialog: below sm the panel slides up from the bottom
 * on a spring; from sm up it fades and scales in. Closing plays the reverse and
 * only then calls the close callback, so the parent needs no <AnimatePresence>.
 *
 * Usage: spread `overlay` on the scrim <motion.div>, `panel` on the panel
 * <motion.div>, and call `close` (not `onClose`) from Esc, the backdrop and
 * the close buttons; it is safe as an onClick handler. `closeWith(fn)` runs
 * `fn` instead of `onClose` once the exit has played (e.g. "snooze" vs "done"). Reduced motion: no slide, no scale,
 * and the callback runs straight away.
 */

const SPRING: Transition = { type: 'spring', damping: 32, stiffness: 380 };
/** Exit is a short ease-in tween: a spring would linger while the sheet is already gone. */
const EXIT: Transition = { duration: 0.2, ease: [0.4, 0, 1, 1] };
const INSTANT: Transition = { duration: 0 };

export function useSheetMotion(onClose: () => void) {
  const sheet = useIsMobileSheet();
  const reduce = useReducedMotion() ?? false;
  const [closing, setClosing] = useState(false);
  const after = useRef<() => void>(onClose);

  const closeWith = useCallback((fn: () => void) => {
    if (reduce) { fn(); return; }
    after.current = fn;
    setClosing(true);
  }, [reduce]);
  const close = useCallback(() => closeWith(onClose), [closeWith, onClose]);

  const hidden: TargetAndTransition = reduce
    ? { opacity: 0 }
    : sheet ? { y: '100%' } : { opacity: 0, y: 12, scale: 0.97 };
  const shown: TargetAndTransition = reduce
    ? { opacity: 1 }
    : sheet ? { y: 0 } : { opacity: 1, y: 0, scale: 1 };

  const overlay = {
    initial: { opacity: 0 },
    animate: { opacity: closing ? 0 : 1 },
    transition: reduce ? INSTANT : { duration: closing ? 0.2 : 0.15, ease: 'easeOut' as const },
  };

  const panel = {
    initial: hidden,
    animate: closing ? hidden : shown,
    transition: reduce ? INSTANT : closing ? EXIT : SPRING,
    onAnimationComplete: () => { if (closing) after.current(); },
  };

  return { close, closeWith, closing, sheet, overlay, panel };
}
