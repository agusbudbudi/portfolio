// Pure order rules, shared by the API and the app (see src/types/commerce.ts).
// Runtime imports keep the .js extension so the API (Node ESM) can load them.
import type { InterviewWindow, Order, OrderStatus, Product, ProductOffer } from '../types/commerce';
import { PAYMENT_WINDOW_HOURS } from './portfolioReview.js';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'awaiting_payment', 'payment_submitted', 'payment_rejected', 'paid', 'fulfilled', 'expired', 'cancelled', 'refunded',
];

/** Statuses that hold the buyer's one-per-user slot (products with maxPerUser = 1). */
export const ORDER_HOLDING_STATUSES: readonly OrderStatus[] = ['awaiting_payment', 'payment_submitted', 'payment_rejected', 'paid', 'fulfilled'];
/** The buyer can upload a (new) transfer proof. */
export const ORDER_UPLOAD_STATUSES: readonly OrderStatus[] = ['awaiting_payment', 'payment_rejected'];
/** Payment confirmed: the buyer owns what they bought. */
export const ORDER_PAID_STATUSES: readonly OrderStatus[] = ['paid', 'fulfilled'];
/** The buyer may cancel (before an admin confirmed the payment). */
export const ORDER_CANCELLABLE_STATUSES: readonly OrderStatus[] = ['awaiting_payment', 'payment_submitted', 'payment_rejected'];

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  awaiting_payment: ['payment_submitted', 'paid', 'expired', 'cancelled'],
  payment_submitted: ['paid', 'payment_rejected', 'cancelled', 'refunded'],
  payment_rejected: ['payment_submitted', 'paid', 'expired', 'cancelled'],
  paid: ['fulfilled', 'refunded'],
  fulfilled: ['refunded'],
  expired: ['paid'], // money that arrives late is never lost track of
  cancelled: ['refunded'], // paid, then cancelled before the admin confirmed: refund
  refunded: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: 'Menunggu pembayaran',
  payment_submitted: 'Bukti sedang dicek',
  payment_rejected: 'Bukti ditolak',
  paid: 'Lunas',
  fulfilled: 'Selesai',
  expired: 'Kedaluwarsa',
  cancelled: 'Dibatalkan',
  refunded: 'Dana dikembalikan',
};

export const INTERVIEW_WINDOW_LABELS: Record<InterviewWindow, string> = {
  this_week: 'Minggu ini',
  within_month: 'Dalam 1 bulan',
  one_to_three_months: '1 sampai 3 bulan lagi',
  not_scheduled: 'Belum ada jadwal',
};

export function isInterviewWindow(value: unknown): value is InterviewWindow {
  return typeof value === 'string' && value in INTERVIEW_WINDOW_LABELS;
}

/** Own orders, or a mirrored booking (ord_bk_ + booking id). */
export const ORDER_ID_PATTERN = /^ord_(?:[a-z0-9]{12,40}|bk_[A-Za-z0-9]{6,40})$/;
const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newOrderId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return `ord_${Array.from(random(14), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')}`;
}

/** Mirrored mentoring bookings: order id = BOOKING_ORDER_PREFIX + booking id. */
export const BOOKING_ORDER_PREFIX = 'ord_bk_';

/** Short code people quote on WhatsApp or in a transfer note: ord_k2m9x… → MQA-K2M9X4 (a booking keeps its own id). */
export function orderCode(id: string): string {
  if (id.startsWith(BOOKING_ORDER_PREFIX)) return id.slice(BOOKING_ORDER_PREFIX.length).toUpperCase();
  return `MQA-${id.replace(/^ord_/, '').slice(0, 6).toUpperCase()}`;
}

/** Orders whose payment and delivery another flow owns (Portfolio Review, mentoring booking). */
export function isMirroredOrder(order: Pick<Order, 'fulfillment'>): boolean {
  return order.fulfillment !== 'digital_delivery';
}

// A mentoring booking has no payment step here: booked = waiting for the mentor
// (stored as payment_submitted), confirmed = paid, completed = fulfilled.
const BOOKING_STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  payment_submitted: 'Menunggu konfirmasi',
  paid: 'Terkonfirmasi',
  fulfilled: 'Sesi selesai',
};

export function orderStatusLabel(order: Pick<Order, 'status' | 'fulfillment'>): string {
  return (order.fulfillment === 'mentoring_booking' && BOOKING_STATUS_LABELS[order.status]) || ORDER_STATUS_LABELS[order.status];
}

/** Unpaid orders expire 48h after creation, or after a rejected proof (same window as Portfolio Review). */
export function orderPaymentDeadline(fromIso: string): string {
  return new Date(Date.parse(fromIso) + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
}

/** One-per-user slot key; null when the product has no limit. Freed when the order ends. */
export function orderActiveKey(product: Pick<Product, 'id' | 'maxPerUser'>, userId: string, variantKey: string): string | null {
  return product.maxPerUser === 1 ? `${userId}:${product.id}:${variantKey}` : null;
}

export type SaleState = 'draft' | 'upcoming' | 'preorder' | 'open' | 'closed';

/** Can a new order be placed now, and is it a pre-order? */
export function productSaleState(
  product: Pick<Product, 'status' | 'saleStartsAt' | 'saleEndsAt' | 'preorderUntil'>,
  nowMs: number,
): SaleState {
  if (product.status !== 'active') return product.status === 'draft' ? 'draft' : 'closed';
  if (product.saleStartsAt && nowMs < Date.parse(product.saleStartsAt)) return 'upcoming';
  if (product.saleEndsAt && nowMs >= Date.parse(product.saleEndsAt)) return 'closed';
  if (product.preorderUntil && nowMs < Date.parse(product.preorderUntil)) return 'preorder';
  return 'open';
}

export function canOrder(state: SaleState): boolean {
  return state === 'preorder' || state === 'open';
}

/** Price of a product, or of one of its variants (null = unknown variant). */
export function productPrice(product: Pick<Product, 'price' | 'variants'>, variantKey: string): number | null {
  if (!variantKey) return product.variants.length ? null : product.price;
  return product.variants.find((v) => v.key === variantKey)?.price ?? null;
}

/** Lowest price shown as "Mulai Rp…" (variants) or the price itself. */
export function lowestPrice(product: Pick<Product, 'price' | 'variants'>): number {
  return product.variants.length ? Math.min(...product.variants.map((v) => v.price)) : product.price;
}

export type OrderStepTone = 'action' | 'waiting' | 'done' | 'ended' | 'problem';

/** When a paid kit opens: on the pre-order delivery date, else right after the payment is confirmed. */
export function kitAccessText(s: { preorder: boolean; deliveryDate: string | null }): string {
  return s.preorder && s.deliveryDate
    ? `Kit bisa dibuka di menu Kit Saya mulai ${formatDateWib(s.deliveryDate)}, dan link-nya kami kirim ke emailmu.`
    : 'Kit sudah bisa dibuka di menu Kit Saya.';
}

/** What happens next, for the buyer (Pesanan list and detail). */
export function orderNextStep(order: Pick<Order, 'status' | 'snapshot' | 'fulfillment' | 'expiresAt'>): { tone: OrderStepTone; text: string } {
  if (order.fulfillment === 'mentoring_booking') {
    if (order.status === 'payment_submitted') return { tone: 'waiting', text: 'Menunggu mentor mengonfirmasi jadwal.' };
    if (order.status === 'paid') return { tone: 'waiting', text: 'Jadwal dikonfirmasi. Sampai ketemu di sesi.' };
    if (order.status === 'fulfilled') return { tone: 'done', text: 'Sesi mentoring selesai.' };
    if (order.status === 'cancelled') return { tone: 'ended', text: 'Booking dibatalkan.' };
  }
  switch (order.status) {
    case 'awaiting_payment':
      return { tone: 'action', text: 'Transfer lalu upload bukti pembayaran.' };
    case 'payment_rejected':
      return { tone: 'problem', text: 'Bukti ditolak. Upload ulang bukti yang benar.' };
    case 'payment_submitted':
      return { tone: 'waiting', text: 'Admin mengecek bukti transfer, biasanya dalam 12 jam.' };
    case 'paid':
      if (order.fulfillment === 'digital_delivery' && order.snapshot.hasKit) {
        return { tone: 'waiting', text: `Pembayaran dikonfirmasi. ${kitAccessText(order.snapshot)}` };
      }
      if (order.fulfillment === 'digital_delivery') {
        return {
          tone: 'waiting',
          text: order.snapshot.preorder && order.snapshot.deliveryDate
            ? `Pembayaran dikonfirmasi. Dikirim ke email akunmu paling lambat ${formatDateWib(order.snapshot.deliveryDate)}.`
            : 'Pembayaran dikonfirmasi. Dikirim ke email akunmu dalam 1 hari kerja.',
        };
      }
      return { tone: 'waiting', text: 'Pembayaran dikonfirmasi. Sedang diproses.' };
    case 'fulfilled':
      if (order.fulfillment === 'digital_delivery' && order.snapshot.hasKit) return { tone: 'done', text: 'Kit bisa dibuka di menu Kit Saya. Link-nya juga sudah dikirim ke emailmu.' };
      return { tone: 'done', text: order.fulfillment === 'digital_delivery' ? 'Sudah dikirim ke email akunmu.' : 'Selesai.' };
    case 'expired':
      return { tone: 'ended', text: 'Batas waktu pembayaran lewat. Kamu bisa membuat pesanan baru.' };
    case 'cancelled':
      return { tone: 'ended', text: 'Pesanan dibatalkan.' };
    case 'refunded':
      return { tone: 'ended', text: 'Dana sudah dikembalikan.' };
  }
}

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** "2027-02-01" → "1 Februari 2027". */
export function formatDateWib(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** Analytics properties every order event carries. */
export function orderEventProps(order: Pick<Order, 'productId' | 'offer' | 'amount' | 'variantKey' | 'snapshot'>) {
  return {
    product_id: order.productId,
    offer: order.offer as ProductOffer,
    amount: order.amount,
    currency: 'IDR',
    variant: order.variantKey || null,
    preorder: order.snapshot.preorder,
  };
}
