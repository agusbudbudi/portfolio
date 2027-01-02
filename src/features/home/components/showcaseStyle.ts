import { createContext, useContext } from 'react';
import { GLASS_SURFACE } from '../../../components/common/glass';

// Card surface of the landing product-slider art (revamp/components/*Showcase).
// Default: plain white card, no border, no shadow (the panel colour frames it). Inside <ShowcaseGlass.Provider
// value> (the landing product slider): the shared glass surface, no shadow.

const CARD_DEFAULT = 'bg-white';

export const ShowcaseGlass = createContext(false);

/** Classes for a showcase card (background, border, elevation). */
export function useShowcaseCard(): string {
  return useContext(ShowcaseGlass) ? GLASS_SURFACE : CARD_DEFAULT;
}
