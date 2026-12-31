import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { track } from '../../../lib/analytics';
import type { ProductImage } from '../../../types/commerce';

// Product page gallery: one large 16:9 image, moved only by the visitor
// (arrows, dots, thumbnails, swipe, ← →), never on its own. Click opens it full
// screen. Only the first image loads eagerly; the rest load lazily.

const ARROW = 'absolute top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ld-onyx shadow-[0_4px_14px_rgba(15,23,42,0.18)] cursor-pointer border-none transition-opacity hover:bg-white disabled:opacity-0';

function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) { if (dx < 0) onNext(); else onPrev(); }
    },
  };
}

const Lightbox: React.FC<{ images: ProductImage[]; index: number; onIndex: (i: number) => void; onClose: () => void }> = ({ images, index, onIndex, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const prev = useCallback(() => onIndex(Math.max(0, index - 1)), [index, onIndex]);
  const next = useCallback(() => onIndex(Math.min(images.length - 1, index + 1)), [index, images.length, onIndex]);
  const swipe = useSwipe(prev, next);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onClose, prev, next]);
  const im = images[index];
  return createPortal(
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Gambar produk" className="fixed inset-0 z-[1200] flex flex-col bg-ld-onyx/95 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex items-center justify-between text-sm text-white/80">
        <span className="tabular-nums">{index + 1} / {images.length}</span>
        <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer border-none bg-transparent"><X size={22} /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center touch-pan-y" {...swipe}>
        <img src={im.url} alt={im.alt} className="max-h-[calc(100dvh-8rem)] max-w-full rounded-lg object-contain select-none" draggable={false} />
        {images.length > 1 && (
          <>
            <button type="button" className={`${ARROW} left-2`} onClick={prev} disabled={index === 0} aria-label="Gambar sebelumnya"><ChevronLeft size={20} /></button>
            <button type="button" className={`${ARROW} right-2`} onClick={next} disabled={index === images.length - 1} aria-label="Gambar berikutnya"><ChevronRight size={20} /></button>
          </>
        )}
      </div>
      <p className="m-0 mt-3 text-center text-sm text-white/70">{im.alt}</p>
    </div>,
    document.body,
  );
};

const ProductGallery: React.FC<{ images: ProductImage[]; productId: string }> = ({ images, productId }) => {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const many = images.length > 1;
  const go = useCallback((i: number) => {
    const to = Math.max(0, Math.min(images.length - 1, i));
    setIndex(to);
    track('product_gallery_viewed', { product_id: productId, index: to });
  }, [images.length, productId]);
  const swipe = useSwipe(() => go(index - 1), () => go(index + 1));
  const im = images[index];

  return (
    <section aria-roledescription="carousel" aria-label="Gambar produk" className="-mx-4 sm:mx-0 flex flex-col gap-3">
      <div
        className="group relative aspect-video overflow-hidden sm:rounded-2xl bg-ld-cloud sm:ring-1 sm:ring-ld-frost touch-pan-y"
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(index - 1); if (e.key === 'ArrowRight') go(index + 1); }}
        {...swipe}
      >
        {images.map((x, i) => (
          <img
            key={x.url}
            src={x.url}
            alt={x.alt}
            width={1600}
            height={900}
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            decoding="async"
            draggable={false}
            aria-hidden={i !== index}
            className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-300 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <button type="button" onClick={() => setFull(true)} aria-label={`Perbesar gambar: ${im.alt}`} className="absolute inset-0 cursor-zoom-in border-none bg-transparent" />
        <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-ld-onyx opacity-0 transition-opacity group-hover:opacity-100"><Expand size={15} /></span>
        {many && (
          <>
            <button type="button" className={`${ARROW} left-3 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100`} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Gambar sebelumnya"><ChevronLeft size={20} /></button>
            <button type="button" className={`${ARROW} right-3 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100`} onClick={() => go(index + 1)} disabled={index === images.length - 1} aria-label="Gambar berikutnya"><ChevronRight size={20} /></button>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((x, i) => (
                <span key={x.url} aria-hidden="true" className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`} />
              ))}
            </div>
          </>
        )}
      </div>
      {many && (
        <ul className="m-0 px-4 sm:px-0 py-0 list-none flex gap-2 overflow-x-auto [scrollbar-width:thin]" aria-label="Pilih gambar">
          {images.map((x, i) => (
            <li key={x.url} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Gambar ${i + 1}: ${x.alt}`}
                aria-current={i === index ? 'true' : undefined}
                className={`block aspect-video w-24 overflow-hidden rounded-lg border-2 p-0 cursor-pointer bg-ld-cloud transition-colors ${i === index ? 'border-ld-violet' : 'border-transparent opacity-70 hover:opacity-100'}`}
              >
                <img src={x.url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {full && <Lightbox images={images} index={index} onIndex={go} onClose={() => setFull(false)} />}
    </section>
  );
};

export default ProductGallery;
