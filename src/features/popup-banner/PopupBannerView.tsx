import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { popupLink } from '../../lib/popupBanner';
import type { PopupBanner } from '../../types/popupBanner';

// The popup card itself (image + close button), shared by the site popup and
// the admin preview. The image is shown whole at its own ratio, capped to the
// viewport; with a link the whole image is the link. `preview` = no link, no
// focus targets (the admin page stays usable around it).

interface Props {
  popup: PopupBanner;
  onClose: () => void;
  onClick?: () => void;
  preview?: boolean;
  /** Largest size of the image (site: viewport based; preview: the mock frame). */
  maxWidth: string;
  maxHeight: string;
}

const PopupBannerView: React.FC<Props> = ({ popup, onClose, onClick, preview, maxWidth, maxHeight }) => {
  const link = preview ? null : popupLink(popup);
  const image = (
    <img
      src={popup.imageUrl}
      alt={popup.imageAlt ?? ''}
      className="block h-auto w-auto rounded-2xl object-contain"
      style={{ maxWidth, maxHeight }}
      draggable={false}
    />
  );
  return (
    <div className="relative inline-block">
      {/* close first in the DOM: the focus trap focuses it on open, not the image link */}
      <button
        type="button"
        onClick={onClose}
        tabIndex={preview ? -1 : undefined}
        aria-label="Tutup"
        className="absolute -top-3 -right-3 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full border-none bg-white text-ld-onyx shadow-[0_4px_14px_rgba(13,13,18,0.25)] transition-colors hover:bg-ld-cloud focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X size={18} strokeWidth={2.5} aria-hidden="true" />
      </button>
      {link ? (
        link.internal ? (
          <Link to={link.url} onClick={onClick} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            {image}
          </Link>
        ) : (
          <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={onClick} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            {image}
          </a>
        )
      ) : image}
    </div>
  );
};

export default PopupBannerView;
