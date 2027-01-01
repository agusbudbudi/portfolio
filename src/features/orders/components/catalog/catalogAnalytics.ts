import { track } from '../../../../lib/analytics';

// /produk events (offer_viewed per group is sent by useOfferViewed).

export type CatalogCtaPlacement = 'hero' | 'compare' | 'free' | 'faq' | 'final';
export type CatalogCtaTarget = 'group' | 'qa_course' | 'qa_simulator' | 'whatsapp' | 'compare' | 'faq';

export function trackCatalogCta(placement: CatalogCtaPlacement, target: CatalogCtaTarget, extra: Record<string, string | number | boolean> = {}) {
  track('product_catalog_cta_clicked', { placement, target, ...extra });
}

export function trackCatalogCard(props: { product_id: string; offer: string; position: number; owned: boolean }) {
  track('product_catalog_card_clicked', props);
}
