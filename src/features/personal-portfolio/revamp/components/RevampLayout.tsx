import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Download } from 'lucide-react';
import LoadingState from '../../../../components/common/LoadingState';
import { CV_URL } from '../data';
import { FooterCard } from './kit';
import PortfolioHeader from './PortfolioHeader';
import ContactSheet from './ContactSheet';
import '../theme.css';

// The app-wide ScrollToTop leaves hash links alone, and the page is a lazy
// chunk, so "/personal-portfolio#work" from the case study has to wait for
// its target to mount before scrolling to it. A hash on the page already open
// glides there (smooth); arriving from another page jumps straight to it.
function useScrollToHash() {
  // `key` changes on every navigation, so clicking the same hash link twice still scrolls.
  const { pathname, hash, key } = useLocation();
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    const samePage = lastPath.current === pathname;
    lastPath.current = pathname;
    if (!hash) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = samePage && !reduce ? 'smooth' : 'auto';
    let frame = 0;
    let tries = 0;
    const tryScroll = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior });
      else if (tries++ < 60) frame = requestAnimationFrame(tryScroll);
    };
    tryScroll();
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, key]);
}

/** Plain <a href="#id"> links go through the router too, so they get the same smooth scroll. */
function useHashLinkClicks() {
  const navigate = useNavigate();
  return (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a[href^="#"]');
    const href = a?.getAttribute('href');
    if (!href || href.length < 2) return;
    e.preventDefault();
    navigate({ hash: href });
  };
}

// Floating pill bottom right (butternut "Try For Free"): shows once the hero
// is scrolled past, so it never sits on top of the hero's own buttons.
function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    // Hidden again near the bottom: the footer card has its own CV button.
    const onScroll = () =>
      setPast(window.scrollY > px && window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [px]);
  return past;
}

const RevampLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useScrollToHash();
  const onHashLinkClick = useHashLinkClicks();
  const showPill = useScrolledPast(640);
  const [contactOpen, setContactOpen] = useState(false);
  return (
  // pp-dark: the dark theme tokens of ../theme.css, scoped to this layout only.
  <div className="pp-dark min-h-screen flex flex-col bg-ld-cloud text-ld-graphite font-ld-sans" onClick={onHashLinkClick}>
    <PortfolioHeader onContact={() => setContactOpen(true)} />
    <main className="flex-grow">
      <Suspense fallback={<LoadingState className="min-h-[60vh]" />}>{children}</Suspense>
    </main>
    <FooterCard onContact={() => setContactOpen(true)} />
    {contactOpen && <ContactSheet onClose={() => setContactOpen(false)} />}
    <a
      href={CV_URL}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={showPill ? 0 : -1}
      aria-hidden={!showPill}
      className={`fixed z-30 right-4 sm:right-8 bottom-5 sm:bottom-8 h-11 px-5 inline-flex items-center gap-2 rounded-full bg-ld-violet text-white text-[14px] font-medium no-underline shadow-[0_12px_32px_-8px_rgba(124,109,255,0.7)] transition-all duration-300 hover:bg-[var(--pp-accent-hover)] ${
        showPill ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      Download CV <Download size={16} />
    </a>
  </div>
  );
};

export default RevampLayout;
