import React from 'react';
import type { PartnershipGroup } from '../data/partnerships';

/** One audience image. All three stay mounted and cross-fade on tab change,
 *  so switching never shows an empty frame while an image loads. */
const PartnershipGroupArt: React.FC<{ group: PartnershipGroup; active: boolean }> = ({ group, active }) => (
  <img
    src={group.image}
    alt={group.imageAlt}
    aria-hidden={!active}
    width={900}
    height={900}
    decoding="async"
    className={`absolute transition-opacity duration-300 ease-out ${active ? 'opacity-100' : 'opacity-0'} ${
      group.imageKind === 'photo'
        ? 'inset-0 w-full h-full object-cover'
        : 'bottom-0 left-1/2 -translate-x-1/2 w-[96%] max-w-none h-auto'
    }`}
  />
);

export default PartnershipGroupArt;
