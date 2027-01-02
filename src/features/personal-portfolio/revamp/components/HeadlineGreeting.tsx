import React, { useEffect, useRef, useState } from 'react';
import { OPEN_TO } from '../data';

// Lines the photo in the hero headline "says", one per opening, in this order.
// Facts only (they repeat the page). No em dash.
const GREETINGS = [
  "Hi, I'm Agus! I find the bugs before your users do.",
  'I once cut a 3-hour sanity run to 30 minutes. Still proud of that one.',
  '98% of the test cases my AI agents draft get accepted in review.',
  // Only while the hero's "Open to" pill is shown (OPEN_TO.show).
  ...(OPEN_TO.show ? [`Open to ${OPEN_TO.role} roles in ${OPEN_TO.location}. Say hi?`] : []),
];

const TYPE_MS = 28;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Speech bubble above the headline photo (tail bottom-left) that types its line out,
 * then keeps a blinking caret. Mount it fresh (new `key`) for every opening so it starts from
 * the first letter. Decorative: hidden from screen readers (it sits inside the h1).
 */
const GreetingBubble: React.FC<{ text: string }> = ({ text }) => {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? text.length : 0));

  useEffect(() => {
    if (shown >= text.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS);
    return () => window.clearTimeout(id);
  }, [shown, text.length]);

  return (
    <span
      aria-hidden="true"
      className="pp-bubble pp-glass absolute z-10 bottom-full left-0 mb-3 w-[min(240px,72vw)] px-4 py-3 rounded-2xl rounded-bl-md text-left text-[14px] leading-snug font-normal tracking-normal text-white/90 pointer-events-none"
    >
      {/* Invisible full text keeps the bubble its final size while it types. */}
      <span className="invisible">{text}</span>
      <span className="absolute inset-0 px-4 py-3">
        {text.slice(0, shown)}
        <span className="pp-caret inline-block w-[2px] h-[1em] -mb-[0.15em] ml-[1px] bg-[var(--pp-ink)]" />
      </span>
    </span>
  );
};

/**
 * Open state for the photo: open while a mouse hovers it; a tap (touch, pen) opens it
 * for a few seconds. `count` changes on every opening (bubble key + next line).
 */
function useGreeting() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const pointer = useRef('mouse');

  const show = () => {
    window.clearTimeout(timer.current);
    if (!open) setCount((c) => c + 1);
    setOpen(true);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      pointer.current = e.pointerType;
    },
    onPointerEnter: (e: React.PointerEvent) => {
      pointer.current = e.pointerType;
      if (e.pointerType === 'mouse') show();
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') hide();
    },
    onClick: () => {
      // Touch: no hover, so a tap opens it and it closes by itself. A mouse click changes nothing.
      if (pointer.current === 'mouse') return;
      show();
      timer.current = window.setTimeout(() => setOpen(false), 6000);
    },
  };

  return { open, text: GREETINGS[(count - 1 + GREETINGS.length) % GREETINGS.length], count, handlers };
}

/**
 * Wraps the headline photo tile: hover (tap on phones) shows a typed greeting above it.
 * `className` goes on the wrapper, which must be the inline box sized like the tile;
 * the tile inside clips to its corners, so the bubble lives out here.
 */
const HeadlineGreeting: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const { open, text, count, handlers } = useGreeting();
  return (
    <span className={`relative ${className}`} {...handlers}>
      {children}
      {open && <GreetingBubble key={count} text={text} />}
    </span>
  );
};

export default HeadlineGreeting;
