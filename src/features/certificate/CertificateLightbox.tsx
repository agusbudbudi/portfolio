import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

// Full-size view of a certificate image: dark scrim, the image as large as
// the viewport allows, close on Esc, backdrop click or the X button.
// Portalled to <body>: a sticky or transformed ancestor (the public portfolio's
// certificate column) would otherwise trap it under the site header.

interface Props {
  src: string;
  alt: string;
  onClose: () => void;
}

const CertificateLightbox: React.FC<Props> = ({ src, alt, onClose }) => {
  const trapRef = useFocusTrap<HTMLDivElement>();
  const reduce = useReducedMotion();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  return createPortal(
    <motion.div
      ref={trapRef}
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau sertifikat"
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-ld-onyx/85 backdrop-blur-sm p-3 sm:p-8 font-ld-sans"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.15 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pratinjau"
        autoFocus
        className="absolute top-3 right-3 sm:top-5 sm:right-5 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white border-none cursor-pointer transition-colors"
      >
        <X size={20} />
      </button>
      <motion.img
        src={src}
        alt={alt}
        width={2246}
        height={1588}
        initial={reduce ? false : { scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 30, stiffness: 320 }}
        className="block max-w-full max-h-[calc(100dvh-96px)] w-auto h-auto rounded shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
      />
    </motion.div>,
    document.body,
  );
};

export default CertificateLightbox;
