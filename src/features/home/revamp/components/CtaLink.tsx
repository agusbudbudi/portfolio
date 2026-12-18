import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

// Buttons of the landing (docs/DESIGN.md button styles, 8px radius).
// - blue: the Blue Accent Button, one per viewport
// - ghost: white + Ash border
// - dark: Midnight fill (on the blue band)
// - light: white fill (on dark sections)
// - outlineLight: white outline (secondary action on dark sections)

/**
 * The one main path of the landing (/): QA Course for beginners (Junior QA Ready). Every
 * primary button on the page (hero, program band, free plan, final CTA) uses
 * it, so the page never points first-time visitors three ways. QA Simulator
 * is the secondary path for people who already know the basics.
 */
export const PRIMARY_CTA = { to: '/courses/junior-qa-ready', label: 'Mulai QA Course Gratis' } as const;

type Tone = 'blue' | 'ghost' | 'dark' | 'light' | 'outlineLight';

const TONE: Record<Tone, string> = {
  blue: 'bg-ld-violet text-white hover:bg-[#1f87e6]',
  ghost: 'border border-ld-ash bg-white text-ld-graphite hover:border-ld-steel',
  dark: 'bg-ld-midnight text-white hover:bg-ld-onyx',
  light: 'bg-white text-ld-graphite hover:bg-ld-lilac',
  outlineLight: 'border border-white/30 text-white hover:bg-white/10',
};

const SIZE = {
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
} as const;

const CtaLink: React.FC<{
  to: string;
  tone?: Tone;
  size?: keyof typeof SIZE;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ to, tone = 'blue', size = 'md', className = '', onClick, children }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`group inline-flex items-center justify-center gap-2 rounded-lg font-medium no-underline transition-colors ${TONE[tone]} ${SIZE[size]} ${className}`}
  >
    {children}
    <ArrowUpRight
      size={size === 'lg' ? 18 : 16}
      aria-hidden="true"
      className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
    />
  </Link>
);

export default CtaLink;
