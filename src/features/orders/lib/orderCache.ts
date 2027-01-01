// Pesanan data with the same stale-while-revalidate cache as the Review and
// QA Course tabs: what was loaded before renders at once and refreshes in the
// background. Kept free of the API module (it imports invalidateOrderData), so
// screens pass their loaders. Every order write, and every review or booking
// write (those are mirrored into Pesanan), calls invalidateOrderData().
import { createSwrCache } from '../../../lib/swrCache';
import type { Order, OrderDetail } from '../../../types/commerce';

const TTL_MS = 60_000;

/** Key: the session token. */
export const myOrdersCache = createSwrCache<Order[]>(TTL_MS);
/** Key: orderDetailKey(token, id). */
export const orderDetailCache = createSwrCache<OrderDetail>(TTL_MS);

export const orderDetailKey = (token: string, id: string) => `${token}:${id}`;

export function invalidateOrderData(): void {
  myOrdersCache.invalidate();
  orderDetailCache.invalidate();
}
