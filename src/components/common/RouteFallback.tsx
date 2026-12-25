import React, { useEffect, useState } from 'react';

const DELAY_MS = 300;

/**
 * Suspense fallback for a page's code chunk. Shows nothing for the first
 * 300ms (most chunks arrive by then, so the page goes straight to its own
 * skeleton instead of spinner → skeleton → content), then a thin bar along
 * the top of the viewport. Keeps the content area's height so the footer
 * doesn't jump up meanwhile.
 */
const RouteFallback: React.FC<{ className?: string }> = ({ className = 'min-h-screen' }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setVisible(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={className} role="status" aria-label="Memuat halaman…" aria-busy="true">
      {visible && (
        <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[1200] h-0.5 overflow-hidden bg-ld-lilac/60">
          <div className="h-full w-1/4 bg-ld-violet motion-safe:animate-[route-progress_1.1s_ease-in-out_infinite] motion-reduce:w-full motion-reduce:opacity-60" />
        </div>
      )}
    </div>
  );
};

export default RouteFallback;
