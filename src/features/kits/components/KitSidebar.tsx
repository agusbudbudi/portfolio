import React, { useState } from 'react';
import { Check, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { GlassIconProps } from '../../../components/illustration/GlassProgramIcons';

// The left menu of a kit section (SplitBill phases and tasks, interview
// question modes): sticky under the section tabs, groups as an accordion with
// their items as a sub menu, collapsible on desktop to widen the content.

/** Smooth open/close (grid rows 0fr → 1fr). Closed content stays mounted but inert. */
export const Collapse: React.FC<{ open: boolean; children: React.ReactNode }> = ({ open, children }) => (
  <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} inert={!open}>
    <div className={`min-h-0 overflow-hidden transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}>{children}</div>
  </div>
);

/** Round tick: done / not done. */
export const DoneMark: React.FC<{ done: boolean; size?: number }> = ({ done, size = 20 }) => (
  <span
    aria-hidden="true"
    style={{ width: size, height: size }}
    className={`inline-flex shrink-0 items-center justify-center rounded-full border transition-colors ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ld-ash bg-white text-transparent'}`}
  >
    <Check size={size * 0.62} strokeWidth={3} />
  </span>
);

export const KitSidebarLayout: React.FC<{
  /** Small heading inside the menu, e.g. "Isi project". */
  title: string;
  /** Accessible name of the menu. */
  label: string;
  nav: React.ReactNode;
  children: React.ReactNode;
  /** Scroll target id for "next" buttons. */
  anchorId?: string;
}> = ({ title, label, nav, children, anchorId }) => {
  const [navOpen, setNavOpen] = useState(true);
  return (
    <div id={anchorId} className={`scroll-mt-[132px] grid gap-4 ${navOpen ? 'lg:grid-cols-[240px_minmax(0,1fr)]' : 'lg:grid-cols-[44px_minmax(0,1fr)]'}`}>
      <aside className="self-start lg:sticky lg:top-[132px]" aria-label={label}>
        {navOpen ? (
          <nav className="rounded-xl border border-ld-frost bg-white p-2 lg:max-h-[calc(100dvh-160px)] lg:overflow-y-auto">
            <div className="flex items-center justify-between gap-2 px-2 pb-1.5">
              <span className="text-xs font-medium text-ld-steel">{title}</span>
              <button type="button" onClick={() => setNavOpen(false)} aria-label="Sembunyikan menu" className="hidden lg:inline-flex rounded-md p-1.5 text-ld-fog hover:bg-ld-cloud hover:text-ld-graphite cursor-pointer border-none bg-transparent">
                <PanelLeftClose size={16} />
              </button>
            </div>
            <ol className="m-0 p-0 list-none flex flex-col gap-1">{nav}</ol>
          </nav>
        ) : (
          <button type="button" onClick={() => setNavOpen(true)} aria-label={`Tampilkan menu: ${label}`} className="hidden lg:flex h-11 w-11 items-center justify-center rounded-xl border border-ld-frost bg-white text-ld-graphite hover:border-ld-ash cursor-pointer">
            <PanelLeftOpen size={18} />
          </button>
        )}
      </aside>
      <div className="min-w-0 flex flex-col gap-4">{children}</div>
    </div>
  );
};

/** One accordion group (one line: icon + title). Without children it acts as a single menu entry. */
export const SidebarGroup: React.FC<{
  icon: React.FC<GlassIconProps>;
  title: string;
  current?: boolean;
  /** Everything in the group is done: a small tick instead of a second line. */
  done?: boolean;
  expanded?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}> = ({ icon, title, current, done, expanded = false, onClick, children }) => (
  <li>
    <button
      type="button"
      aria-expanded={children ? expanded : undefined}
      aria-current={!children && current ? 'true' : undefined}
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left cursor-pointer border-none transition-colors ${current ? 'bg-ld-cloud' : 'bg-transparent hover:bg-ld-cloud/70'}`}
    >
      {React.createElement(icon, { size: 20, className: 'shrink-0' })}
      <span className={`flex-1 min-w-0 text-[13px] leading-snug ${current ? 'font-medium text-ld-onyx' : 'text-ld-graphite'}`}>{title}</span>
      {done && <Check size={14} strokeWidth={2.5} className="shrink-0 text-emerald-500" aria-label="Selesai" />}
      {children && <ChevronDown size={14} className={`shrink-0 text-ld-fog transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />}
    </button>
    {children && (
      <Collapse open={expanded}>
        <ul className="m-0 mt-1 mb-1.5 ml-[17px] p-0 list-none flex flex-col gap-px">{children}</ul>
      </Collapse>
    )}
  </li>
);

/** A sub item: left border marks the active one; a quiet tick when done, nothing otherwise. */
export const SidebarItem: React.FC<{ active: boolean; done: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, done, onClick, children }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={`w-full flex items-start gap-1.5 border-l-2 border-y-0 border-r-0 rounded-r-md py-1.5 pl-3 pr-2 text-left text-[12.5px] cursor-pointer transition-colors ${active ? 'border-l-ld-violet bg-ld-lilac/40' : 'border-l-ld-frost bg-transparent hover:bg-ld-cloud'}`}
    >
      <span className={`line-clamp-2 flex-1 leading-snug ${active ? 'font-medium text-ld-onyx' : 'text-ld-slate'}`}>{children}</span>
      {done && <Check size={13} strokeWidth={2.5} className="mt-0.5 shrink-0 text-emerald-500" aria-label="Sudah" />}
    </button>
  </li>
);
