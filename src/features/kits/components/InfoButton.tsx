import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import Markdown from '../../qa-simulator/components/Markdown';

// A small (i) next to a heading; the longer explanation opens in a modal, so
// the page stays compact. Esc, backdrop click and the close button dismiss it.

const InfoModal: React.FC<{ title: string; body: string; onClose: () => void }> = ({ title, body, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-ld-onyx/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.25)] sm:rounded-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ld-lilac text-ld-violet"><Info size={16} aria-hidden="true" /></span>
          <p className="m-0 flex-1 pt-1 text-base font-semibold text-ld-onyx">{title}</p>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-mr-1 -mt-1 rounded-md p-1.5 text-ld-fog hover:bg-ld-cloud hover:text-ld-graphite cursor-pointer border-none bg-transparent"><X size={18} /></button>
        </div>
        <Markdown className="mt-3 text-[15px] text-ld-slate">{body}</Markdown>
      </div>
    </div>,
    document.body,
  );
};

const InfoButton: React.FC<{ title: string; body: string; label?: string }> = ({ title, body, label }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ?? `Info: ${title}`}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ld-fog hover:bg-ld-cloud hover:text-ld-violet cursor-pointer border-none bg-transparent align-middle"
      >
        <Info size={16} aria-hidden="true" />
      </button>
      {open && <InfoModal title={title} body={body} onClose={() => setOpen(false)} />}
    </>
  );
};

export default InfoButton;
