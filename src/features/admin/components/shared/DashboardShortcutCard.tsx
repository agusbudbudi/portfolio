import React from 'react';
import { ArrowRight } from 'lucide-react';

// Clickable summary card on the member dashboard home (Portfolio, Booking,
// …). Same anatomy as DashboardCard — brand icon, eyebrow, display title +
// badge — then a body slot and a full-width footer CTA, so sibling cards
// line up in height and structure regardless of their state.
// The whole card is clickable through one real <button> stretched over it
// (not a role="button" wrapper), so a nested action in the body is a sibling
// rather than a button inside a button. Nested actions need
// `relative z-10 pointer-events-auto` to sit above the stretched button.

interface DashboardShortcutCardProps {
  icon: React.ReactNode;
  eyebrow: string;
  title: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
  ctaLabel: string;
  onOpen: () => void;
}

const DashboardShortcutCard: React.FC<DashboardShortcutCardProps> = ({ icon, eyebrow, title, badge, children, ctaLabel, onOpen }) => (
  <div className="group relative flex flex-col rounded-xl border border-ld-frost/70 bg-white overflow-hidden text-left shadow-[0_4px_18px_rgba(30,27,75,0.035)] transition-all duration-300 hover:shadow-md hover:border-ld-violet hover:-translate-y-0.5">
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${eyebrow}: ${ctaLabel}`}
      className="absolute inset-0 z-0 w-full h-full p-0 m-0 rounded-xl bg-transparent border-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ld-violet"
    />
    <div className="relative z-[1] pointer-events-none flex items-center gap-3.5 px-4 pt-4 md:px-5 md:pt-5">
      <span className="shrink-0 flex">{icon}</span>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="text-[13px] text-ld-slate">{eyebrow}</span>
        <span className="flex items-center gap-2 min-w-0">
          <span className="font-ld-display font-semibold text-lg tracking-[-0.02em] text-ld-onyx truncate group-hover:text-ld-violet transition-colors">{title}</span>
          {badge}
        </span>
      </div>
    </div>
    <div className="relative z-[1] pointer-events-none flex-1 px-4 py-4 md:px-5">{children}</div>
    <div aria-hidden="true" className="relative z-[1] pointer-events-none flex items-center justify-between gap-2 px-4 py-3 md:px-5 border-t border-ld-frost text-sm font-semibold text-ld-violet">
      {ctaLabel}
      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
    </div>
  </div>
);

export default DashboardShortcutCard;
