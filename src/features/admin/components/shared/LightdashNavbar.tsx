import React, { useEffect, useRef, useState } from 'react';
import NewBadge from '../../../../components/common/NewBadge';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, LayoutDashboard, Menu, X } from 'lucide-react';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { ProductsMobileList, ProductsTrayPanel } from './ProductsTray';
import CoursesTrayPanel from '../../../qa-course/components/CoursesTrayPanel';
import { prefetchTrayCourses } from '../../../qa-course/lib/trayCourses';
import { prefetchCatalog } from '../../../orders/lib/catalogData';
import OnboardingBanner, { OnboardingBannerSpacer } from '../../../onboarding/components/OnboardingBanner';
import { useAnnouncementBannerStore } from '../../../announcement-banner/announcementBannerStore';

// Blue gradient heroes that make room for the onboarding strip themselves
// (a solid spacer colour can't match a gradient).
const SELF_PADDED_HERO_PATHS = new Set(['/qa-simulator', '/courses']);

const navLinks = [
  { label: 'Mentoring', to: '/mentoring' },
];

const portfolioLink = { label: 'Portfolio QA', to: '/portfolio' };
const qaLibraryLink = { label: 'QA Library', to: '/qa-library' };
const qaSimulatorLink = { label: 'QA Simulator', to: '/qa-simulator' };
const qaCourseLink = { label: 'QA Course', to: '/courses' };
// Paid catalog (/produk), right of the Program tray; prefix match also lights it on /produk/:slug.
const produkLink = { label: 'Produk', to: '/produk' };

// Desktop menu after the QA Course tray button, in order. NavLink matches by
// prefix, so /mentoring/booking highlights "Mentoring" and /qa-library/:slug
// highlights "QA Library".
const DESKTOP_LINKS: { label: string; to: string; badge?: string }[] = [
  qaSimulatorLink,
  portfolioLink,
  qaLibraryLink,
  ...navLinks,
];

// Primary header CTA. Signed out: Google sign-in (free) that returns to the
// current page. Signed in: shortcut to the user's dashboard.
const AuthCta: React.FC<{ mobile?: boolean; onNavigate?: () => void; inverted?: boolean }> = ({ mobile = false, onNavigate, inverted = false }) => {
  const user = useAdminAuthStore((s) => s.user);
  const { pathname, search } = useLocation();
  const base = `inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium no-underline transition-colors ${mobile ? 'w-full px-4 py-2.5' : 'px-4 py-2.5'}`;

  if (user) {
    return (
      <Link to="/dashboard" onClick={onNavigate} className={`${base} ${inverted ? 'border border-white/40 bg-white/10 text-white hover:bg-white/20' : 'border border-ld-ash bg-ld-canvas text-ld-graphite hover:border-ld-violet hover:text-ld-violet'}`}>
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" width={20} height={20} className="w-5 h-5 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <LayoutDashboard size={15} />
        )}
        Dashboard
      </Link>
    );
  }

  return (
    <Link
      to={`/login?redirect=${encodeURIComponent(pathname + search)}`}
      onClick={onNavigate}
      className={`${base} group ${inverted ? 'bg-white text-ld-violet hover:bg-ld-lilac' : 'bg-ld-violet text-white hover:bg-[#1f87e6]'}`}
      aria-label="Masuk atau daftar gratis dengan Google"
    >
      Mulai Gratis
      <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
};

type TrayKey = 'program' | 'courses';

const LightdashNavbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Desktop trays under the header: "Program" (all products) or "QA Course"
  // (course list + landing link). One open at a time.
  const [tray, setTray] = useState<TrayKey | null>(null);
  const trayOpen = tray !== null;
  const trayRef = useRef<HTMLDivElement>(null);
  const trayBtnRefs = useRef<Record<TrayKey, HTMLButtonElement | null>>({ program: null, courses: null });
  const { pathname } = useLocation();

  const closeMenu = () => setIsMenuOpen(false);
  const closeTray = () => setTray(null);
  const toggleTray = (key: TrayKey) => setTray((v) => (v === key ? null : key));

  // Close on route change (adjusted during render, no effect), outside click,
  // or Escape (focus returns to the trigger).
  const [trayPath, setTrayPath] = useState(pathname);
  if (trayPath !== pathname) {
    setTrayPath(pathname);
    setTray(null);
  }
  useEffect(() => {
    if (!tray) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      const onTrigger = Object.values(trayBtnRefs.current).some((b) => b?.contains(t));
      if (!trayRef.current?.contains(t) && !onTrigger) setTray(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setTray(null); trayBtnRefs.current[tray]?.focus(); }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [tray]);
  // Prefetch the QA Course tray list once the page is idle (desktop only: the
  // tray is a desktop panel), so the first open rarely waits.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia('(min-width: 1024px)').matches) return;
    const run = () => { void prefetchTrayCourses().catch(() => {}); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run);
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(run, 2000);
    return () => window.clearTimeout(t);
  }, []);
  const coursesActive = tray === 'courses' || (tray === null && pathname.startsWith(qaCourseLink.to));
  const toggleMenu = () => setIsMenuOpen((v) => !v);

  // At the very top of a page the header has no bottom border; it appears once
  // the page scrolls (or a menu/tray opens, since those panels are white).
  // Pages whose hero starts with a full-colour band (/mentoring, /kerjasama:
  // midnight; "/": blue) also get a transparent, white-text header while at the top.
  // trailing slash ignored (/qa-simulator/ still matches the route)
  const path = pathname.replace(/\/+$/, '') || '/';
  const hasBlueHero = path === '/mentoring' || path === '/kerjasama' || path === '/produk' || path === '/' || path === '/qa-simulator' || path === '/courses' || path === '/career-path';
  // With the site top banner shown, the header slides up with it first and
  // turns white a little later, so the colour change doesn't land on top of
  // the movement.
  const bannerHeight = useAnnouncementBannerStore((s) => s.height);
  const [atTop, setAtTop] = useState(() => typeof window === 'undefined' || window.scrollY < 8);
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < bannerHeight + 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, bannerHeight]);
  const resting = atTop && !trayOpen && !isMenuOpen;
  const onBlue = hasBlueHero && resting;

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMenuOpen]);

  return (
    <>
      <header
        className={`print:hidden fixed top-[var(--top-banner-offset,0px)] left-0 w-full h-16 border-b z-[1000] font-ld-sans transition-[top,background-color,border-color,backdrop-filter] duration-300 ease-out ${
          onBlue
            ? 'bg-transparent border-transparent'
            : `bg-ld-canvas/90 backdrop-blur-md ${resting ? 'border-transparent' : 'border-ld-frost'}`
        }`}
      >
        <nav className="max-w-[1200px] mx-auto px-4 sm:px-6 h-full flex justify-between items-center">
          <Link to="/" className={`flex items-center gap-2 text-lg font-medium tracking-tight no-underline font-ld-display transition-colors ${onBlue ? 'text-white' : 'text-ld-graphite'}`} onClick={closeMenu}>
            <img
              src="/shared/img/mentor-logo-96.webp"
              alt="Mentor.QA"
              width={28}
              height={28}
              loading="eager"
              decoding="async"
              className={`w-7 h-7 object-contain rounded-md transition-shadow ${onBlue ? 'ring-2 ring-white/80' : ''}`}
            />
            <span>Mentor<span className={onBlue ? 'text-ld-lilac' : 'text-ld-violet'}>.QA</span></span>
          </Link>

          <div className="hidden lg:flex items-stretch gap-7 h-full">
            <button
              ref={(el) => { trayBtnRefs.current.program = el; }}
              type="button"
              onClick={() => toggleTray('program')}
              aria-expanded={tray === 'program'}
              aria-controls="products-tray"
              className={`relative inline-flex items-center gap-1 h-full bg-transparent border-none cursor-pointer text-sm font-medium transition-colors ${tray === 'program' ? 'text-ld-violet' : onBlue ? 'text-white/90 hover:text-white' : 'text-ld-graphite hover:text-ld-violet'}`}
            >
              Program
              <ChevronDown size={15} className={`transition-transform ${tray === 'program' ? 'rotate-180' : ''}`} />
              <span aria-hidden="true" className={`absolute left-0 right-0 -bottom-px h-0.5 rounded-full bg-ld-violet transition-opacity ${tray === 'program' ? 'opacity-100' : 'opacity-0'}`} />
            </button>
            <NavLink
              to={produkLink.to}
              // warm the page chunk and the catalog before the click
              onPointerEnter={prefetchCatalog}
              onFocus={prefetchCatalog}
              className={({ isActive }) =>
                `relative inline-flex items-center h-full text-sm font-medium no-underline transition-colors ${
                  onBlue
                    ? isActive ? 'text-white' : 'text-white/85 hover:text-white'
                    : isActive ? 'text-ld-violet' : 'text-ld-graphite hover:text-ld-violet'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {produkLink.label}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-px h-0.5 rounded-full transition-opacity ${onBlue ? 'bg-white' : 'bg-ld-violet'} ${isActive ? 'opacity-100' : 'opacity-0'}`}
                  />
                </>
              )}
            </NavLink>
            <button
              ref={(el) => { trayBtnRefs.current.courses = el; }}
              type="button"
              onClick={() => toggleTray('courses')}
              // warm the tray's course list before it opens
              onPointerEnter={() => { void prefetchTrayCourses().catch(() => {}); }}
              onFocus={() => { void prefetchTrayCourses().catch(() => {}); }}
              aria-expanded={tray === 'courses'}
              aria-controls="courses-tray"
              className={`relative inline-flex items-center gap-1.5 h-full bg-transparent border-none cursor-pointer text-sm font-medium transition-colors ${
                onBlue
                  ? coursesActive ? 'text-white' : 'text-white/85 hover:text-white'
                  : coursesActive ? 'text-ld-violet' : 'text-ld-graphite hover:text-ld-violet'
              }`}
            >
              {qaCourseLink.label}
              <NewBadge />
              <ChevronDown size={15} className={`-ml-0.5 transition-transform ${tray === 'courses' ? 'rotate-180' : ''}`} />
              <span aria-hidden="true" className={`absolute left-0 right-0 -bottom-px h-0.5 rounded-full transition-opacity ${onBlue ? 'bg-white' : 'bg-ld-violet'} ${coursesActive ? 'opacity-100' : 'opacity-0'}`} />
            </button>
            {DESKTOP_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 h-full text-sm font-medium no-underline transition-colors ${
                    onBlue
                      ? isActive ? 'text-white' : 'text-white/85 hover:text-white'
                      : isActive ? 'text-ld-violet' : 'text-ld-graphite hover:text-ld-violet'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {link.badge && (
                      <NewBadge>{link.badge}</NewBadge>
                    )}
                    {/* active underline, flush with the header's bottom border */}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 -bottom-px h-0.5 rounded-full transition-opacity ${onBlue ? 'bg-white' : 'bg-ld-violet'} ${isActive ? 'opacity-100' : 'opacity-0'}`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2 sm:gap-3">
            <AuthCta inverted={onBlue} />
          </div>

          {/* Mobile hamburger */}
          <button
            className={`w-9 h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors lg:hidden ${onBlue ? 'border-white/40 bg-white/10 text-white hover:bg-white/20' : 'border-ld-ash bg-ld-canvas text-ld-graphite hover:border-ld-violet hover:text-ld-violet'}`}
            onClick={toggleMenu}
            aria-label="Toggle Menu"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isMenuOpen ? (
                <motion.span
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-center"
                >
                  <X size={20} />
                </motion.span>
              ) : (
                <motion.span
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-center"
                >
                  <Menu size={20} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </nav>
        {/* Guest invite to onboarding, hangs below the header bar */}
        <OnboardingBanner suppressed={trayOpen || isMenuOpen} dark={onBlue} />
        {/* Products tray (desktop) — hangs below the header bar */}
        <AnimatePresence>
          {tray && (
            <motion.div
              ref={trayRef}
              key="header-tray"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              className="hidden lg:block absolute left-0 right-0 top-full bg-ld-canvas border-b border-ld-frost shadow-[0_18px_40px_-20px_rgba(39,40,53,0.25)]"
            >
              {tray === 'program'
                ? <ProductsTrayPanel id="products-tray" onNavigate={closeTray} />
                : <CoursesTrayPanel id="courses-tray" onNavigate={closeTray} />}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {/* Pushes the page down while the onboarding strip shows (midnight on /mentoring,
          whose dark hero runs under the transparent header). Pages in
          SELF_PADDED_HERO_PATHS grow their hero's top padding instead, so their
          gradient band runs up under the header and strip with no flat seam. */}
      {!SELF_PADDED_HERO_PATHS.has(path) && <OnboardingBannerSpacer color={hasBlueHero ? '#272835' : undefined} />}
      <AnimatePresence>
        {trayOpen && (
          <motion.div
            key="tray-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="hidden lg:block fixed inset-0 top-[calc(4rem+var(--top-banner-offset,0px))] bg-ld-onyx/20 z-[999]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Mobile dropdown — rendered as sibling to header, outside its stacking context */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 top-[calc(4rem+var(--top-banner-offset,0px))] bg-black/50 z-[1001] lg:hidden"
              onClick={closeMenu}
            />

            <motion.div
              key="dropdown"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              className="fixed top-[calc(4rem+var(--top-banner-offset,0px))] left-0 w-full max-h-[calc(100dvh-4rem-var(--top-banner-offset,0px))] overflow-y-auto overscroll-contain bg-ld-canvas border-b border-ld-ash z-[1002] lg:hidden"
            >
              <div className="border-b border-ld-ash py-2">
                <p className="m-0 px-6 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Program</p>
                <ProductsMobileList onNavigate={closeMenu} />
              </div>
              <ul className="list-none m-0 p-0 divide-y divide-ld-ash">
                <motion.li initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
                  <NavLink
                    to={produkLink.to}
                    onClick={closeMenu}
                    onTouchStart={prefetchCatalog}
                    className={({ isActive }) => `flex items-center px-6 py-4 text-[15px] font-medium transition-colors duration-150 no-underline ${isActive ? 'text-ld-violet bg-ld-lilac/50 shadow-[inset_3px_0_0_#3b9eff]' : 'text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud'}`}
                  >
                    {produkLink.label}
                  </NavLink>
                </motion.li>
                <motion.li initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
                  <NavLink
                    to={qaSimulatorLink.to}
                    onClick={closeMenu}
                    className={({ isActive }) => `flex items-center gap-2 px-6 py-4 text-[15px] font-medium transition-colors duration-150 no-underline ${isActive ? 'text-ld-violet bg-ld-lilac/50 shadow-[inset_3px_0_0_#3b9eff]' : 'text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud'}`}
                  >
                    {qaSimulatorLink.label}
                    <NewBadge />
                  </NavLink>
                </motion.li>
                <motion.li initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.045, duration: 0.18 }}>
                  <NavLink
                    to={portfolioLink.to}
                    onClick={closeMenu}
                    className={({ isActive }) => `flex items-center px-6 py-4 text-[15px] font-medium transition-colors duration-150 no-underline ${isActive ? 'text-ld-violet bg-ld-lilac/50 shadow-[inset_3px_0_0_#3b9eff]' : 'text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud'}`}
                  >
                    {portfolioLink.label}
                  </NavLink>
                </motion.li>
                <motion.li initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.09, duration: 0.18 }}>
                  <NavLink
                    to={qaLibraryLink.to}
                    onClick={closeMenu}
                    className={({ isActive }) => `flex items-center px-6 py-4 text-[15px] font-medium transition-colors duration-150 no-underline ${isActive ? 'text-ld-violet bg-ld-lilac/50 shadow-[inset_3px_0_0_#3b9eff]' : 'text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud'}`}
                  >
                    {qaLibraryLink.label}
                  </NavLink>
                </motion.li>
                {navLinks.map((link, idx) => (
                  <motion.li
                    key={link.label}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (idx + 3) * 0.045, duration: 0.18 }}
                  >
                    <NavLink
                      to={link.to}
                      onClick={closeMenu}
                      className={({ isActive }) => `flex items-center px-6 py-4 text-[15px] font-medium transition-colors duration-150 no-underline ${isActive ? 'text-ld-violet bg-ld-lilac/50 shadow-[inset_3px_0_0_#3b9eff]' : 'text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud'}`}
                  >
                      {link.label}
                    </NavLink>
                  </motion.li>
                ))}
              </ul>

              <div className="px-6 py-4 border-t border-ld-ash bg-ld-cloud/60">
                <AuthCta mobile onNavigate={closeMenu} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default LightdashNavbar;
