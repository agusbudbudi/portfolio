import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isBannerLive } from '../../lib/announcementBanner';
import { track } from '../../lib/analytics';
import AnnouncementBannerView from './AnnouncementBannerView';
import { bannerVersion, useAnnouncementBannerStore } from './announcementBannerStore';

// Site-wide top banner, mounted once in App above every layout.
//
// Placement: the strip sits in normal flow at the very top of the page, so it
// pushes the content down and scrolls away with it. Fixed headers can't see
// it, so this component publishes how much of it is still on screen as the
// CSS variable --top-banner-offset (max(0, height - scrollY)); fixed headers
// use `top-[var(--top-banner-offset,0px)]`. Sticky headers (dashboards,
// course/simulator shells) need nothing: they stick at 0 once it is gone.
//
// Data: GET /api/admin-config/announcement-banner (edge-cached ~60s), read
// once per page load. The last response is kept in localStorage so a return
// visit renders the strip on the first paint instead of shifting the page.
// Closing it stores the document's updatedAt: a new admin save shows it again.

const OFFSET_VAR = '--top-banner-offset';
// Pages where a site strip doesn't belong: the simulator sandboxes are fake
// apps under test.
const HIDDEN_PREFIXES = ['/qa-simulator/sandbox/'];

function setOffset(px: number) {
  document.documentElement.style.setProperty(OFFSET_VAR, `${Math.max(0, Math.round(px))}px`);
}

const AnnouncementBanner: React.FC = () => {
  const { doc, dismissed, load, dismiss, setHeight } = useAnnouncementBannerStore();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  // Re-check the schedule now and then so a banner that starts or ends while
  // the tab is open appears / disappears without a reload.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const visible = !!doc
    && isBannerLive(doc.banner, now)
    && dismissed !== bannerVersion(doc)
    && !HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  // Keep --top-banner-offset in step with the strip's height and the scroll.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!visible || !el) {
      setOffset(0);
      setHeight(0);
      return;
    }
    let height = el.offsetHeight;
    // Written straight from the scroll event (not deferred to the next frame)
    // so the header moves in the same frame as the page.
    const update = () => setOffset(height - window.scrollY);
    const observer = new ResizeObserver(() => { height = el.offsetHeight; setHeight(height); update(); });
    observer.observe(el);
    setHeight(height);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      setOffset(0);
      setHeight(0);
    };
  }, [visible, setHeight]);

  if (!visible || !doc) return null;
  const props = { id: bannerVersion(doc), title: doc.banner.title };

  return (
    <AnnouncementBannerView
      ref={ref}
      banner={doc.banner}
      onCtaClick={() => track('announcement_banner_clicked', { ...props, url: doc.banner.ctaUrl ?? '', path: pathname })}
      onClose={() => {
        track('announcement_banner_dismissed', { ...props, path: pathname });
        dismiss(bannerVersion(doc));
      }}
    />
  );
};

export default AnnouncementBanner;
