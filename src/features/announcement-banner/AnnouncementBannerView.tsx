import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import type { AnnouncementBanner } from '../../types/announcementBanner';
import { bannerBackground, bannerCta, resolveTextTone } from '../../lib/announcementBanner';

// The banner strip itself, without data loading or dismiss state, so the
// admin editor can render the exact same thing as a live preview.
// Icon: full strip height (40px, no vertical padding), width from the uploaded file's own ratio (capped so a
// very wide file can't push the text out), transparent background kept.

interface Props {
  banner: AnnouncementBanner;
  onClose?: () => void;
  onCtaClick?: () => void;
  /** Admin preview: the CTA does not navigate. Layout follows the container width (@container), so a narrow box shows the phone layout. */
  preview?: boolean;
}

const AnnouncementBannerView = React.forwardRef<HTMLDivElement, Props>(({ banner, onClose, onCtaClick, preview }, ref) => {
  const tone = resolveTextTone(banner);
  const light = tone === 'light';
  const cta = bannerCta(banner);

  // Text link, not a button: underlined, thicker underline while the strip is hovered.
  // Phone: pushed to the right edge (before the X); desktop: right after the text, group centred.
  const ctaClass = `shrink-0 ml-auto @xl:ml-0 text-xs @xl:text-[13px] font-semibold whitespace-nowrap underline underline-offset-[3px] decoration-1 group-hover:decoration-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${
    light ? 'text-white decoration-white/70 focus-visible:outline-white' : 'text-ld-onyx decoration-ld-onyx/60 focus-visible:outline-ld-onyx'
  }`;
  const ctaInner = cta?.label;
  // Stretched link: the whole strip is the click area (one link for screen
  // readers and analytics); the X sits above it with z-10.
  const linkClass = `${ctaClass} after:content-[''] after:absolute after:inset-0 after:cursor-pointer`;

  let ctaEl: React.ReactNode = null;
  if (cta) {
    if (preview) ctaEl = <span className={ctaClass}>{ctaInner}</span>;
    else if (cta.internal) ctaEl = <Link to={cta.url} onClick={onCtaClick} className={linkClass}>{ctaInner}</Link>;
    else ctaEl = <a href={cta.url} target="_blank" rel="noopener noreferrer" onClick={onCtaClick} className={linkClass}>{ctaInner}</a>;
  }

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Pengumuman"
      className={`@container group relative w-full font-ld-sans print:hidden ${light ? 'text-white' : 'text-ld-onyx'}`}
      style={{ background: bannerBackground(banner) }}
    >
      <div className="max-w-[1200px] mx-auto pl-4 pr-10 @xl:px-12 min-h-10 flex items-center @xl:justify-center gap-2.5">
        {banner.iconUrl && (
          <img
            src={banner.iconUrl}
            alt=""
            height={40}
            className="h-10 w-auto max-w-[110px] @xl:max-w-[160px] object-contain shrink-0"
          />
        )}
        <div className="min-w-0 py-1.5 @xl:text-center @xl:flex @xl:items-baseline @xl:gap-2">
          <p className="m-0 text-[13px] @xl:text-sm font-semibold leading-tight line-clamp-2 @xl:line-clamp-1">{banner.title}</p>
          {banner.subtitle && (
            <p className={`m-0 text-xs @xl:text-[13px] leading-tight line-clamp-1 ${light ? 'text-white/85' : 'text-ld-onyx/75'}`}>{banner.subtitle}</p>
          )}
        </div>
        {ctaEl}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pengumuman"
          className={`absolute z-10 right-1.5 @xl:right-3 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-full bg-transparent border-none cursor-pointer transition-colors ${
            light ? 'text-white/80 hover:text-white hover:bg-white/15' : 'text-ld-onyx/70 hover:text-ld-onyx hover:bg-black/5'
          }`}
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
AnnouncementBannerView.displayName = 'AnnouncementBannerView';

export default AnnouncementBannerView;
