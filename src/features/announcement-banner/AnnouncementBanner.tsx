import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isBannerLive } from '../../lib/announcementBanner';
import { track } from '../../lib/analytics';
import AnnouncementBannerView from './AnnouncementBannerView';
import { bannerVersion, useAnnouncementBannerStore } from './announcementBannerStore';

// Site-wide top banner, mounted once in App above every layout.
//
// Placement: the strip is fixed at the top, with an in-flow spacer of the
// same height so the page starts below it. As soon as the page scrolls it
// slides up (CSS transform transition) and comes back at the very top.
// Fixed headers sit under it via the CSS variable --top-banner-offset (strip
// height while shown, 0 once slid away) and animate `top` with the same
// 300ms. A state change + CSS transition instead of following every scroll
// event: on phones scroll events lag the compositor during momentum scrolling,
// so a scroll-linked header visibly trailed the page. Sticky headers
// (dashboards, course/simulator shells) need nothing: the strip is gone by
// the time they stick.
//
// Data: GET /api/admin-config/announcement-banner (edge-cached ~60s), read
// once per page load. The last response is kept in localStorage so a return
// visit renders the strip on the first paint instead of shifting the page.
// Closing it stores the document's updatedAt: a new admin save shows it again.

const OFFSET_VAR = '--top-banner-offset';
// Pages where a site strip doesn't belong: the simulator sandboxes are fake
// apps under test.
const HIDDEN_PREFIXES = ['/qa-simulator/sandbox/'];

// Scrolled further than this = strip slides away.
const COLLAPSE_AT = 4;

function setOffset(px: number) {
  document.documentElement.style.setProperty(OFFSET_VAR, `${Math.max(0, Math.round(px))}px`);
}

const AnnouncementBanner: React.FC = () => {
  const { doc, dismissed, load, dismiss, setHeight } = useAnnouncementBannerStore();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const [height, setLocalHeight] = useState(0);
  const [collapsed, setCollapsed] = useState(() => typeof window !== 'undefined' && window.scrollY > COLLAPSE_AT);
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

  // Measure the strip (before paint, so the spacer never flashes at 0) and
  // follow the scroll position only to flip `collapsed`.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!visible || !el) {
      setHeight(0);
      return;
    }
    const measure = () => {
      setLocalHeight(el.offsetHeight);
      setHeight(el.offsetHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    const onScroll = () => setCollapsed(window.scrollY > COLLAPSE_AT);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      setHeight(0);
    };
  }, [visible, setHeight]);

  const shown = visible && !collapsed;
  useLayoutEffect(() => {
    setOffset(shown ? height : 0);
  }, [shown, height]);
  useEffect(() => () => setOffset(0), []);

  if (!visible || !doc) return null;
  const props = { id: bannerVersion(doc), title: doc.banner.title };

  return (
    <>
      <div aria-hidden="true" className="print:hidden" style={{ height }} />
      <div
        inert={collapsed}
        className={`fixed inset-x-0 top-0 z-[1001] print:hidden transition-transform duration-300 ease-out motion-reduce:transition-none ${
          collapsed ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <AnnouncementBannerView
          ref={ref}
          banner={doc.banner}
          onCtaClick={() => track('announcement_banner_clicked', { ...props, url: doc.banner.ctaUrl ?? '', path: pathname })}
          onClose={() => {
            track('announcement_banner_dismissed', { ...props, path: pathname });
            dismiss(bannerVersion(doc));
          }}
        />
      </div>
    </>
  );
};

export default AnnouncementBanner;
