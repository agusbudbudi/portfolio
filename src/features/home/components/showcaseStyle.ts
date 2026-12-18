import { createContext, useContext } from 'react';
import { GLASS_SURFACE } from '../../../components/common/glass';

// Card surface of the landing product-slider art (revamp/components/*Showcase).
// Default: white card with a soft drop shadow. Inside <ShowcaseGlass.Provider
// value> (the landing product slider): the shared glass surface, no shadow.

const CARD_DEFAULT = 'bg-white border border-ld-frost shadow-[0_18px_40px_-12px_rgba(39,40,53,0.2)]';

export const ShowcaseGlass = createContext(false);

/** Classes for a showcase card (background, border, elevation). */
export function useShowcaseCard(): string {
  return useContext(ShowcaseGlass) ? GLASS_SURFACE : CARD_DEFAULT;
}
