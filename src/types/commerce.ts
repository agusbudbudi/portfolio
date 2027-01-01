// Products, orders, payments and entitlements: one commerce model for every
// paid thing (interview kit, Portfolio Review, mentoring, bundles). Shared by
// the API, the admin and the member dashboard; keep free of browser-only imports.
//
//   products ──< orders ──< payments (attempts: manual transfer proof, online checkout)
//                  └──> entitlements (what a paid order gives the buyer)
import type { PortfolioReviewStatus } from './portfolioReview';
import type { BookingStatus } from './mentoring';

/** How a paid order is delivered. A new product of an existing kind needs no code; a new kind needs a handler. */
export type ProductFulfillment =
  | 'digital_delivery' // kit, ebook: admin sends the link, entitlement granted on payment
  | 'portfolio_review' // the review flow owns payment and delivery; orders mirror it
  | 'mentoring_booking'; // paid booking (Release 3)

export type ProductStatus = 'draft' | 'active' | 'archived';

/** Analytics offer id (offer_viewed, purchase_confirmed): groups products in one funnel. */
export type ProductOffer = 'kit' | 'portfolio_review' | 'mentoring' | 'bundle';

export interface ProductVariant {
  /** Stable key, e.g. a simulator project id. */
  key: string;
  label: string;
  price: number;
}

/** Page copy the admin edits (Admin › Produk). Every field is optional so a product can start small. */
export interface ProductContent {
  headline?: string;
  subheadline?: string;
  /** "Yang kamu dapat" bullets. */
  includes?: string[];
  /** A real sample shown before the order button (PRD 1, B2). */
  sample?: { title: string; question: string; answer: string[] };
  /** Short trust lines under the price (refund, delivery, guarantee wording). */
  notes?: string[];
  ctaLabel?: string;
  /** Feature bullets on pricing cards (mentoring plans). */
  features?: string[];
  /** Asks the buyer for their interview date range (PRD 1, B9). */
  askInterviewWindow?: boolean;
  /** Recommended plan on pricing cards. */
  highlighted?: boolean;
  /** Gallery at the top of the product page: 16:9 WebP files in the public Blob store, first = cover. Max 10. */
  images?: ProductImage[];
  /** Ebook previews under the sample, two per row: cover + title + description. Max 6. */
  previews?: ProductPreview[];
  /** Heading of the preview section; empty = "Preview ebook di dalam kit". */
  previewsTitle?: string;
}

export interface ProductPreview {
  /** Cover image in the public Blob store (any ratio, shown uncropped). */
  url: string;
  /** Also the image's alt text. */
  title: string;
  description?: string;
}

export interface ProductImage {
  url: string;
  /** Describes the image for screen readers and Google Images. */
  alt: string;
}

export interface Product {
  /** Stable key (orders, FAQ landing `product:<id>`, analytics). Never changes. */
  id: string;
  /** URL: /produk/<slug>. Editable only until the product is first published. */
  slug: string;
  name: string;
  offer: ProductOffer;
  fulfillment: ProductFulfillment;
  status: ProductStatus;
  /** IDR. */
  price: number;
  /** Struck-through original price, IDR (null = none). */
  compareAtPrice: number | null;
  /** Unit label on pricing cards ("/ sesi"). */
  unit: string | null;
  variants: ProductVariant[];
  /** 1 = one active or paid order per buyer (and variant); null = no limit. */
  maxPerUser: number | null;
  /** Orders accepted from / until (null = always). */
  saleStartsAt: string | null;
  saleEndsAt: string | null;
  /** Until this moment new orders are pre-orders (delivered on deliveryDate). */
  preorderUntil: string | null;
  /** YYYY-MM-DD, WIB. */
  deliveryDate: string | null;
  content: ProductContent;
  /** Private: the link sent to buyers on delivery (digital products). Never public. */
  deliveryUrl: string | null;
  /** Kit this product opens (Admin › Produk › Kit); null = delivery by `deliveryUrl`. */
  kitId: string | null;
  /** Search / link preview copy; null = name / subheadline. */
  seoTitle: string | null;
  seoDescription: string | null;
  /** Link preview image (https); null = the default image. */
  ogImageUrl: string | null;
  /** First time the product went active; locks the slug. */
  publishedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** What a public page gets: no delivery link. */
export type PublicProduct = Omit<Product, 'deliveryUrl'>;

export type OrderStatus =
  | 'awaiting_payment'
  | 'payment_submitted'
  | 'payment_rejected'
  | 'paid'
  | 'fulfilled'
  | 'expired'
  | 'cancelled'
  | 'refunded';

/** Frozen at order time: what was bought, at which price and terms (paid orders keep their terms). */
export interface OrderSnapshot {
  productName: string;
  variantLabel: string | null;
  price: number;
  preorder: boolean;
  deliveryDate: string | null;
  /** The product opens a kit (Kit Saya) instead of only sending a link. Absent on older orders. */
  hasKit?: boolean;
}

/** Buyer-provided extras, per product (PRD 1, B9: interview date range). */
export interface OrderDetails {
  interviewWindow?: InterviewWindow;
}

export type InterviewWindow = 'this_week' | 'within_month' | 'one_to_three_months' | 'not_scheduled';

/** Where the fulfilled thing lives (e.g. the portfolio_reviews row). */
export type OrderRefType = 'portfolio_review' | 'booking';

export interface Order {
  id: string;
  userId: string;
  productId: string;
  variantKey: string;
  offer: ProductOffer;
  fulfillment: ProductFulfillment;
  snapshot: OrderSnapshot;
  amount: number;
  status: OrderStatus;
  refType: OrderRefType | null;
  refId: string | null;
  source: string | null;
  details: OrderDetails;
  /** Unpaid orders expire at this moment. */
  expiresAt: string | null;
  rejectReason: string | null;
  paidAt: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  refundNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PaymentProvider = 'manual_transfer' | 'mayar';

/** Payment method the buyer picked (snapshot of the admin's settings). */
export interface PaymentMethodChoice {
  id: string;
  kind: string;
  name: string;
}

/** One payment attempt of an order, as the buyer and admin see it. */
export interface OrderPayment {
  id: string;
  provider: PaymentProvider;
  status: string;
  amount: number;
  method: PaymentMethodChoice | null;
  sender: string | null;
  hasProof: boolean;
  proofType: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  rejectReason: string | null;
  createdAt: string;
}

/**
 * What was bought, for the left side of the order detail page. Read live from
 * the product / review / booking the order points at (the snapshot only keeps
 * name and price). Null when that record is gone.
 */
export type OrderItem =
  | {
      kind: 'digital';
      /** Product page, null when the product is no longer public. */
      productSlug: string | null;
      subheadline: string | null;
      /** Kit Saya page of a non-draft kit this product opens. */
      kitSlug: string | null;
      /** YYYY-MM-DD while the kit is not open yet (pre-order), else null. */
      kitAvailableFrom: string | null;
    }
  | {
      kind: 'portfolio_review';
      reviewId: string;
      projectTitle: string;
      /** Simulator app name (e.g. SplitBill). */
      appName: string;
      mentorName: string;
      mentorAvatar: string | null;
      reviewStatus: PortfolioReviewStatus;
      /** Mentor deadline once paid. */
      slaDueAt: string | null;
      reviewedAt: string | null;
      /** The review flow owns payment: method and proof time come from it. */
      paymentMethodName: string | null;
      paymentSubmittedAt: string | null;
      paymentRejectReason: string | null;
    }
  | {
      kind: 'booking';
      bookingId: string;
      /** YYYY-MM-DD and HH:MM, WIB. */
      date: string;
      time: string;
      mentorName: string;
      mentorAvatar: string | null;
      /** Topic ids (labels come from the mentoring config). */
      topics: string[];
      notes: string;
      bookingStatus: BookingStatus;
    };

export interface OrderDetail extends Order {
  payments: OrderPayment[];
  /** Present on GET /api/orders/:id (and the admin detail); write endpoints leave it out. */
  item?: OrderItem | null;
}

/** Admin list row: the buyer's name and email are added. */
export interface AdminOrder extends Order {
  buyerName: string;
  buyerEmail: string;
  latestPayment: OrderPayment | null;
}

export interface Entitlement {
  id: string;
  userId: string;
  /** e.g. 'product:interview-kit', 'answer_key:splitbill', 'review_credit'. */
  kind: string;
  orderId: string;
  grantedAt: string;
  usedAt: string | null;
  revokedAt: string | null;
}
