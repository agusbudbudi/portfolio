import React from 'react';
import {
  GlassBookIcon,
  GlassChartIcon,
  GlassPortfolioIcon,
  GlassSimulatorIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';

// Rail right under the /career-path hero, same rhythm as the /mentoring
// FactRail: four across on desktop, 2×2 on phones, white with a hairline
// bottom border. Each item = duotone icon + the step + one short caption.

const VALUES: { label: string; caption: string; icon: React.FC<GlassIconProps> }[] = [
  { label: 'Learn', caption: 'Materi terarah di QA Course', icon: GlassBookIcon },
  { label: 'Practice', caption: 'Simulasi kerja QA dengan project nyata', icon: GlassSimulatorIcon },
  { label: 'Build', caption: 'Portfolio yang siap dikirim ke recruiter', icon: GlassPortfolioIcon },
  { label: 'Grow', caption: 'Mentoring 1-on-1 bareng praktisi', icon: GlassChartIcon },
];

const ValueRail: React.FC = () => (
  <section aria-label="Yang bisa kamu lakukan" className="bg-white border-b border-ld-frost font-ld-sans">
    <ul className="m-0 list-none max-w-[1200px] mx-auto px-4 sm:px-6 py-6 lg:py-8 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-6">
      {VALUES.map(({ label, caption, icon: Icon }) => (
        <li key={label} className="flex items-start gap-3">
          <Icon size={40} className="shrink-0" />
          <span className="flex flex-col gap-1">
            <span className="text-lg sm:text-xl font-semibold tracking-[-0.02em] leading-tight text-ld-onyx">{label}</span>
            <span className="text-[13px] sm:text-sm leading-snug text-ld-slate">{caption}</span>
          </span>
        </li>
      ))}
    </ul>
  </section>
);

export default ValueRail;
