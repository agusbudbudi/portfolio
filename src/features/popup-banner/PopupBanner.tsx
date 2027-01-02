import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { isPopupLive, popupAllowedOn } from '../../lib/popupBanner';
import { track } from '../../lib/analytics';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import PopupBannerView from './PopupBannerView';
import { popupVersion, usePopupBannerStore } from './popupBannerStore';

// First-visit popup banner, mounted once in App. Shows the admin's promo image
// (Admin › Marketing › Popup Banner) in a modal over the page, once per
// browser per saved version: it counts as seen the moment it opens, so a
// reload never brings it back; a new admin save shows it once more.
//
// Timing: it waits for this page load's fetch (a cached copy could be a popup
// the admin already switched off), then SHOW_DELAY_MS so the page paints
// first, and preloads the image so the card never opens empty. Not on work
// areas, legal pages or portfolios (POPUP_HIDDEN_PREFIXES). Closes with X, the
// backdrop or Esc; a click on the image follows its link.

const SHOW_DELAY_MS = 1500;

type CloseMethod = 'close' | 'backdrop' | 'escape' | 'navigate';

const PopupBanner: React.FC = () => {
  const { doc, fresh, seen, load, markSeen } = usePopupBannerStore();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  // Path the popup opened on (null = closed). Open only while still on it, so
  // leaving the page (a link elsewhere, Back) closes it.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn !== null && openedOn === pathname;
  const shownRef = useRef(false);
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  useEffect(() => { load(); }, [load]);

  const version = doc ? popupVersion(doc) : null;
  const candidate = fresh && !!doc && isPopupLive(doc.popup) && seen !== version && popupAllowedOn(pathname);

  // Open once per page load: after the delay and once the image has loaded.
  useEffect(() => {
    if (!candidate || shownRef.current || !doc?.popup.imageUrl || !version) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        shownRef.current = true;
        setOpenedOn(window.location.pathname);
        markSeen(version);
        track('popup_banner_viewed', { id: version, path: window.location.pathname });
      };
      img.src = doc.popup.imageUrl!;
    }, SHOW_DELAY_MS);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [candidate, doc, version, markSeen]);

  const close = (method: CloseMethod) => {
    setOpenedOn(null);
    if (method !== 'navigate' && version) track('popup_banner_dismissed', { id: version, method, path: pathname });
  };

  // Esc + page scroll lock while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close('escape'); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const popup = doc?.popup;
  return (
    <AnimatePresence>
      {open && popup && (
        <motion.div
          key="popup-banner"
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-ld-onyx/60 p-6 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.2 }}
          onClick={(e) => { if (e.target === e.currentTarget) close('backdrop'); }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={popup.imageAlt || 'Promo Mentor.QA'}
            className="outline-none"
            initial={reduce ? false : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <PopupBannerView
              popup={popup}
              maxWidth="min(calc(100vw - 48px), 480px)"
              maxHeight="min(80dvh, 720px)"
              onClose={() => close('close')}
              onClick={() => {
                if (version) track('popup_banner_clicked', { id: version, url: popup.linkUrl ?? '', path: pathname });
                close('navigate');
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PopupBanner;
