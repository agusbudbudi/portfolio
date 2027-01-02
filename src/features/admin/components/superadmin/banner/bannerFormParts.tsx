import React from 'react';
import { ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';

// Form pieces shared by the Marketing banner pages (Top Banner, Popup Banner).

export const INPUT = 'w-full box-border h-10 px-3 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15';
export const LABEL = 'block mb-1 text-xs font-medium text-ld-graphite';
export const HINT = 'm-0 mt-1 text-[11px] text-ld-fog';

export const Section: React.FC<{ title: string; description: string; actions?: React.ReactNode; children: React.ReactNode }> = ({ title, description, actions, children }) => (
  <section className={ADMIN_CARD}>
    <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
      <div className="min-w-0">
        <h2 className="m-0 text-sm font-semibold text-ld-onyx">{title}</h2>
        <p className="m-0 text-xs text-ld-slate">{description}</p>
      </div>
      {actions}
    </div>
    <div className={ADMIN_CARD_BODY}>{children}</div>
  </section>
);

export const Switch: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ld-violet ${checked ? 'bg-ld-violet' : 'bg-ld-ash'}`}
  >
    <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
  </button>
);

export const Counter: React.FC<{ value?: string; max: number }> = ({ value, max }) => (
  <span className={`text-[11px] tabular-nums ${(value?.length ?? 0) > max ? 'text-red-500' : 'text-ld-fog'}`}>{value?.length ?? 0}/{max}</span>
);
