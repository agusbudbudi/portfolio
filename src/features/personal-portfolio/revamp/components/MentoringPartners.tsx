import React from 'react';
import { COLLABORATIONS, MENTORING_PLATFORMS, type Partner } from '../data';

const PartnerChip: React.FC<{ p: Partner }> = ({ p }) => (
  <li>
    <a
      href={p.href}
      target="_blank"
      rel="noopener noreferrer"
      title={p.name}
      // Logos keep a white tile: some are dark text that would vanish on the dark page.
      className={`h-14 px-5 flex items-center rounded-lg ${p.logo ? 'bg-white' : 'bg-ld-canvas'} ring-1 ring-ld-frost no-underline pp-glow`}
    >
      {p.logo ? (
        <img src={p.logo} alt={p.name} loading="lazy" decoding="async" className="h-7 w-auto max-w-[140px] object-contain" />
      ) : (
        <span className="text-lg font-semibold tracking-[-0.01em] text-ld-graphite">{p.name}</span>
      )}
    </a>
  </li>
);

const Group: React.FC<{ title: string; partners: Partner[] }> = ({ title, partners }) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
    <span className="text-[13px] text-ld-steel flex-shrink-0">{title}</span>
    <ul className="m-0 p-0 list-none flex flex-wrap gap-3">
      {partners.map((p) => (
        <PartnerChip key={p.name} p={p} />
      ))}
    </ul>
  </div>
);

/** Compact strip under the Mentor.QA band: where else I mentor, and brand work. */
const MentoringPartners: React.FC = () => (
  <section className="max-w-[1100px] mx-auto px-3 sm:px-6">
    {/* Logo strip under the offer cards, centred like the reference's trust rows. */}
    <div className="py-8 border-y border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-center gap-6 lg:gap-14">
      <Group title="Also mentoring at" partners={MENTORING_PLATFORMS} />
      <Group title="Brand collaboration" partners={COLLABORATIONS} />
    </div>
  </section>
);

export default MentoringPartners;
