import React, { useRef, useState } from 'react';

const THREAD_WIDTH_DEFAULT = 400;
const MIN_WIDTH = 320;
const MAX_WIDTH = 720;
/** The main conversation never gets narrower than this. */
const TIMELINE_MIN_WIDTH = 360;
const KEY_STEP = 24;
const STORAGE_KEY = 'community-thread-width';

function readWidth(): number {
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    return stored >= MIN_WIDTH && stored <= MAX_WIDTH ? stored : THREAD_WIDTH_DEFAULT;
  } catch {
    return THREAD_WIDTH_DEFAULT;
  }
}

function saveWidth(width: number) {
  try { localStorage.setItem(STORAGE_KEY, String(width)); } catch { /* storage blocked */ }
}

// eslint-disable-next-line react-refresh/only-export-components
export function useThreadWidth() {
  const [width, setWidth] = useState(readWidth);
  return { width, setWidth };
}

/**
 * Slack-style drag handle on the thread panel's left border (lg and up).
 * Drag, use the arrow keys, or double-click to reset.
 */
const ThreadResizer: React.FC<{ width: number; onChange: (width: number) => void }> = ({ width, onChange }) => {
  const [dragging, setDragging] = useState(false);
  const latest = useRef(width);

  // `panel` is the thread aside; its parent holds both columns.
  const apply = (next: number, panel: HTMLElement) => {
    const available = (panel.parentElement?.clientWidth ?? Infinity) - TIMELINE_MIN_WIDTH;
    latest.current = Math.round(Math.max(MIN_WIDTH, Math.min(next, MAX_WIDTH, available)));
    onChange(latest.current);
  };
  const commit = (next: number, panel: HTMLElement) => {
    apply(next, panel);
    saveWidth(latest.current);
  };
  const stop = () => {
    if (!dragging) return;
    setDragging(false);
    saveWidth(latest.current);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Ubah lebar thread"
      aria-valuenow={width}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault(); // no text selection while dragging
        e.currentTarget.setPointerCapture(e.pointerId);
        latest.current = width;
        setDragging(true);
      }}
      onPointerMove={(e) => {
        const panel = e.currentTarget.parentElement;
        if (dragging && panel) apply(panel.getBoundingClientRect().right - e.clientX, panel);
      }}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      onDoubleClick={(e) => commit(THREAD_WIDTH_DEFAULT, e.currentTarget.parentElement!)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const panel = e.currentTarget.parentElement!;
        // The handle is on the left edge, so moving left widens the panel.
        commit(panel.offsetWidth + (e.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP), panel);
      }}
      className="group/resize hidden lg:flex absolute inset-y-0 -left-1 z-20 w-2 justify-center cursor-col-resize touch-none outline-none"
    >
      <span
        aria-hidden="true"
        className={`h-full w-0.5 transition-colors group-hover/resize:bg-ld-violet group-focus-visible/resize:bg-ld-violet ${dragging ? 'bg-ld-violet' : 'bg-transparent'}`}
      />
    </div>
  );
};

export default ThreadResizer;
