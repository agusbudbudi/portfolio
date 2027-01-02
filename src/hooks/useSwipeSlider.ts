import { useRef, useState } from 'react';
import type React from 'react';

// Touch swipe for transform sliders (one slide per view, moved with
// translateX(-at * 100%)). The track follows the finger while dragging
// (`dragX`, px; put `touch-pan-y` on the viewport so vertical page scroll stays
// with the browser), the edges resist, and on release a long enough horizontal
// swipe steps one slide. A gesture that starts vertical is left alone.

/** Smallest swipe that changes slide, in px (or 15% of the viewport, if larger). */
export const SWIPE_MIN_PX = 40;
/** Movement before the gesture is locked to one axis. */
const AXIS_LOCK_PX = 8;

/** Slide step for a finished swipe: 1 = next, -1 = previous, 0 = stay. */
export function swipeStep(dx: number, dy: number, width: number): -1 | 0 | 1 {
  const min = Math.max(SWIPE_MIN_PX, width * 0.15);
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

/** Drag offset shown while swiping: a third of the movement past either end. */
export function dragOffset(dx: number, atStart: boolean, atEnd: boolean): number {
  if ((atStart && dx > 0) || (atEnd && dx < 0)) return dx / 3;
  return dx;
}

interface Options {
  atStart: boolean;
  atEnd: boolean;
  onStep: (step: -1 | 1) => void;
}

export function useSwipeSlider({ atStart, atEnd, onStep }: Options) {
  const start = useRef<{ x: number; y: number; axis: 'x' | 'y' | null } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    start.current = null;
    setDragging(false);
    setDragX(0);
  };

  const bind = {
    onTouchStart: (e: React.TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY, axis: null };
    },
    onTouchMove: (e: React.TouchEvent) => {
      const s = start.current;
      if (!s) return;
      const t = e.touches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (!s.axis) {
        if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
        s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (s.axis === 'x') setDragging(true);
      }
      if (s.axis === 'x') setDragX(dragOffset(dx, atStart, atEnd));
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      if (s?.axis === 'x') {
        const t = e.changedTouches[0];
        const step = swipeStep(t.clientX - s.x, t.clientY - s.y, e.currentTarget.clientWidth);
        if ((step === 1 && !atEnd) || (step === -1 && !atStart)) onStep(step);
      }
      reset();
    },
    onTouchCancel: reset,
  };

  return { bind, dragX, dragging };
}
