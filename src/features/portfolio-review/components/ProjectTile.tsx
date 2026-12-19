import React from 'react';
import { PROJECT_MOCKUPS } from '../../qa-simulator/components/landing/projectMockupMap';

// Small square standing for a simulator project: the project's own panel
// colour (same as its "Pilih project" card) with the product's initials.

const ProjectTile: React.FC<{ projectId: string; product: string; size?: 'md' | 'lg' }> = ({ projectId, product, size = 'md' }) => {
  const bg = PROJECT_MOCKUPS[projectId]?.bg ?? 'bg-ld-lilac';
  const initials = product.replace(/[^A-Za-z ]/g, '').split(/(?=[A-Z])| /).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'QA';
  const box = size === 'lg' ? 'w-14 h-14 text-base rounded-xl' : 'w-12 h-12 text-sm rounded-[10px]';
  return (
    <span aria-hidden="true" className={`${box} ${bg} shrink-0 flex items-center justify-center font-bold text-ld-onyx/80 tracking-wide`}>
      {initials}
    </span>
  );
};

export default ProjectTile;
