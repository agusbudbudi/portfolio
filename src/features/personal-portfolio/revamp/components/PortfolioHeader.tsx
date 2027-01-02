import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useHideOnScroll } from '../../../../hooks/useHideOnScroll';
import { ABOUT_PATH, PROJECTS_PATH } from '../data';
import { PROFILE_CUTOUT, TILE_GLOW } from '../tileStyles';

const HOME_PATH = '/personal-portfolio';

const NAV_LINKS = [
  { href: PROJECTS_PATH, label: 'Projects' },
  { href: ABOUT_PATH, label: 'About' },
  { href: `${HOME_PATH}#artifacts`, label: 'How I work' },
  { href: `${HOME_PATH}#teaching`, label: 'Mentoring' },
];

/**
 * Floating glass pill in a 68px band (the heroes pull themselves up under it
 * with -mt-[68px]). Slides away while the page scrolls down and comes back on
 * the first scroll up (useHideOnScroll); it stays put while the phone menu is open.
 */
const PortfolioHeader: React.FC<{ onContact: () => void }> = ({ onContact }) => {
  const { pathname, hash } = useLocation();
  const { hidden, atTop } = useHideOnScroll();
  const [open, setOpen] = useState(false);

  // Close the phone menu on navigation (during render, when the location changes) and on Escape.
  const navKey = pathname + hash;
  const [lastNavKey, setLastNavKey] = useState(navKey);
  if (lastNavKey !== navKey) {
    setLastNavKey(navKey);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) => href === pathname;
  const away = hidden && !open;

  return (
    <header
      className={`sticky top-0 z-40 h-[68px] px-3 sm:px-6 pt-1.5 transition-transform duration-300 ease-out ${
        away ? '-translate-y-[calc(100%+8px)]' : 'translate-y-0'
      }`}
    >
      <div
        className={`relative max-w-[1200px] mx-auto h-[56px] pl-2 pr-2 sm:pl-3 rounded-2xl border flex items-center justify-between gap-3 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 ${
          atTop && !open
            ? 'bg-white/[0.03] border-white/[0.08]'
            : 'bg-[#0b0b10]/75 border-white/[0.1] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.9)]'
        }`}
      >
        <Link to={HOME_PATH} className="flex items-center gap-2.5 pr-2 no-underline text-white font-semibold text-[19px] tracking-[-0.01em]">
          {/* My photo on the same glass tile as the hero headline, with the "available" dot. */}
          <span className="relative w-9 h-9 flex-shrink-0">
            <span className="pp-glass absolute inset-0 rounded-[10px] overflow-hidden" style={TILE_GLOW}>
              <img
                src={PROFILE_CUTOUT}
                alt=""
                width={72}
                height={72}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-top scale-[1.2] origin-top translate-y-[6%]"
              />
            </span>
            {/* "Available" status light: glowing dot with a slow pulse ring (still under reduced motion). */}
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5" aria-hidden="true">
              <span className="pp-status-pulse absolute inset-0 rounded-full bg-emerald-400" />
              <span className="absolute inset-0 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.55)]" />
            </span>
          </span>
          <span>
            Agus.<span className="pp-gradient-text">QA</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:flex items-center gap-7 lg:gap-10 absolute left-1/2 -translate-x-1/2">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              to={l.href}
              aria-current={isActive(l.href) ? 'page' : undefined}
              className={`h-10 inline-flex items-center text-[16px] tracking-[0.015em] no-underline whitespace-nowrap transition-colors ${
                isActive(l.href) ? 'text-white font-semibold' : 'text-white/65 hover:text-white'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Opens the contact sheet (WhatsApp, email, LinkedIn), owned by RevampLayout. */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onContact();
            }}
            aria-haspopup="dialog"
            className="h-10 px-5 inline-flex items-center rounded-[10px] border-none bg-ld-violet text-white text-[14px] font-medium cursor-pointer font-[inherit] transition-colors hover:bg-[var(--pp-accent-hover)]"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="pp-mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="md:hidden w-10 h-10 grid place-items-center rounded-[10px] border border-white/10 bg-transparent text-white cursor-pointer"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {open && (
          <nav
            id="pp-mobile-menu"
            aria-label="Main"
            className="md:hidden absolute left-0 right-0 top-[calc(100%+8px)] p-2 rounded-2xl border border-white/10 bg-[#0b0b10] shadow-[0_24px_48px_-16px_rgba(0,0,0,0.9)] flex flex-col"
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                to={l.href}
                aria-current={isActive(l.href) ? 'page' : undefined}
                className={`h-12 px-3 flex items-center rounded-xl text-[16px] no-underline ${
                  isActive(l.href) ? 'bg-white/10 text-white' : 'text-white/75'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
};

export default PortfolioHeader;
