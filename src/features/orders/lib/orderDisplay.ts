// Display helpers shared by the Pesanan list and the order detail page.
import { CalendarCheck, ClipboardCheck, Layers, Package, type LucideIcon } from 'lucide-react';
import type { OrderStepTone } from '../../../lib/orders';
import type { Order, ProductOffer } from '../../../types/commerce';

export const OFFER_ICON: Record<ProductOffer, LucideIcon> = {
  kit: Package,
  portfolio_review: ClipboardCheck,
  mentoring: CalendarCheck,
  bundle: Layers,
};

export const OFFER_LABEL: Record<ProductOffer, string> = {
  kit: 'Kit digital',
  portfolio_review: 'Review Portfolio',
  mentoring: 'Sesi mentoring 1:1',
  bundle: 'Paket bundling',
};

export const TONE_TEXT: Record<OrderStepTone, string> = {
  action: 'text-ld-violet font-semibold',
  problem: 'text-red-700 font-semibold',
  waiting: 'text-ld-graphite',
  done: 'text-emerald-700',
  ended: 'text-ld-slate',
};

export const productLabel = (o: Order) => (o.snapshot.variantLabel ? `${o.snapshot.productName} · ${o.snapshot.variantLabel}` : o.snapshot.productName);

