// /produk catalog rules: which products are listed, in which group, at which
// "from" price, and which ones the signed-in buyer already holds. Shared by the
// page and the crawler HTML (api/qa-library-og.ts); keep free of browser-only
// imports and keep runtime imports `.js` (the API runs as Node ESM).
import type { Order, ProductOffer, PublicProduct } from '../types/commerce';
import { lowestPrice, ORDER_HOLDING_STATUSES, productSaleState, type SaleState } from './orders.js';

/** Group order on the page: by need, not by product type. */
export const CATALOG_OFFER_ORDER: readonly ProductOffer[] = ['kit', 'portfolio_review', 'mentoring', 'bundle'];

/** Sale states worth listing: a closed sale would be a dead end. */
const LISTED_STATES: readonly SaleState[] = ['open', 'preorder', 'upcoming'];

export interface CatalogItem {
  product: PublicProduct;
  saleState: SaleState;
  /** Price shown on the card (IDR). */
  price: number;
  /** "Mulai" before the price: variants, or the review's price per project. */
  from: boolean;
}

export interface CatalogGroup {
  offer: ProductOffer;
  items: CatalogItem[];
  /** Lowest price in the group (comparison, hero facts). */
  fromPrice: number;
}

export interface CatalogOptions {
  nowMs: number;
  /**
   * Lowest Portfolio Review price from the review settings (the review flow owns
   * the price per project). null = reviews are not open: the card is left out.
   */
  reviewFrom: number | null;
}

/** Card price, or null when the product can't be bought from here right now. */
export function catalogPrice(product: Pick<PublicProduct, 'fulfillment' | 'price' | 'variants'>, reviewFrom: number | null): { price: number; from: boolean } | null {
  if (product.fulfillment === 'portfolio_review') return reviewFrom === null ? null : { price: reviewFrom, from: true };
  return { price: lowestPrice(product), from: product.variants.length > 1 };
}

/** Active, buyable (or soon buyable) products, grouped by offer in page order; empty groups dropped. */
export function buildCatalog(products: readonly PublicProduct[], { nowMs, reviewFrom }: CatalogOptions): CatalogGroup[] {
  const items: CatalogItem[] = [];
  for (const product of products) {
    const saleState = productSaleState(product, nowMs);
    if (!LISTED_STATES.includes(saleState)) continue;
    const price = catalogPrice(product, reviewFrom);
    if (!price) continue;
    items.push({ product, saleState, ...price });
  }
  items.sort((a, b) => a.product.sortOrder - b.product.sortOrder || a.product.name.localeCompare(b.product.name, 'id'));
  return CATALOG_OFFER_ORDER.flatMap((offer) => {
    const group = items.filter((i) => i.product.offer === offer);
    return group.length ? [{ offer, items: group, fromPrice: Math.min(...group.map((i) => i.price)) }] : [];
  });
}

/** Lowest price over the whole catalog (null when empty). */
export function catalogFromPrice(groups: readonly CatalogGroup[]): number | null {
  return groups.length ? Math.min(...groups.map((g) => g.fromPrice)) : null;
}

/**
 * Products limited to one per buyer that this account already holds
 * (awaiting payment, proof sent, rejected proof, paid, delivered), mapped to
 * the order id. Mirrored orders (reviews, bookings) are ignored: those products
 * can be bought again.
 */
export function heldOrders(orders: readonly Pick<Order, 'id' | 'productId' | 'status' | 'fulfillment'>[], products: readonly Pick<PublicProduct, 'id' | 'maxPerUser'>[]): Map<string, string> {
  const single = new Set(products.filter((p) => p.maxPerUser === 1).map((p) => p.id));
  const held = new Map<string, string>();
  for (const o of orders) {
    if (o.fulfillment !== 'digital_delivery' || !single.has(o.productId)) continue;
    if (!ORDER_HOLDING_STATUSES.includes(o.status)) continue;
    if (!held.has(o.productId)) held.set(o.productId, o.id);
  }
  return held;
}

/**
 * A card bullet cut to its point: the text before the first colon, comma or
 * parenthesis ("Satu project SplitBill yang dikerjakan lengkap: analisis PRD, ..."
 * → "Satu project SplitBill yang dikerjakan lengkap"). The full text stays on the product page.
 */
export function shortBullet(text: string): string {
  const cut = text.split(/\s*(?:[:(]|,\s)/)[0].trim();
  return cut.length >= 8 ? cut : text.trim();
}
