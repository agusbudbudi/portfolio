// FAQ managed from the admin CMS (Admin > Content > FAQ). One list feeds the
// public /faq page and the FAQ section of every landing page: a published FAQ
// shows on /faq under its category, and on each landing listed in `landings`.

export const FAQ_CATEGORIES = ['umum', 'qa-course', 'qa-simulator', 'portfolio', 'mentoring', 'produk'] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export const FAQ_CATEGORY_LABEL: Record<FaqCategory, string> = {
  umum: 'Umum',
  'qa-course': 'QA Course',
  'qa-simulator': 'QA Simulator',
  portfolio: 'Portfolio QA',
  mentoring: 'Mentoring',
  produk: 'Produk & pembelian',
};

/** Fixed landing pages that render a managed FAQ section. */
export const FAQ_LANDINGS = ['home', 'courses', 'qa-simulator', 'portfolio', 'mentoring', 'programs', 'produk'] as const;
export type StaticFaqLanding = (typeof FAQ_LANDINGS)[number];
/** A product page (/produk/:slug): `product:<product id>` (the id never changes, the slug may while draft). */
export type ProductFaqLanding = `product:${string}`;
export type FaqLanding = StaticFaqLanding | ProductFaqLanding;

export const PRODUCT_FAQ_LANDING_RE = /^product:[a-z0-9-]{1,60}$/;
export const productFaqLanding = (productId: string): ProductFaqLanding => `product:${productId}`;
export const isProductFaqLanding = (v: string): v is ProductFaqLanding => PRODUCT_FAQ_LANDING_RE.test(v);

export const FAQ_LANDING_META: Record<StaticFaqLanding, { label: string; path: string; faqAnchor: FaqCategory | null }> = {
  home: { label: 'Home', path: '/', faqAnchor: null },
  courses: { label: 'QA Course', path: '/courses', faqAnchor: 'qa-course' },
  'qa-simulator': { label: 'QA Simulator', path: '/qa-simulator', faqAnchor: 'qa-simulator' },
  portfolio: { label: 'Portfolio QA', path: '/portfolio', faqAnchor: 'portfolio' },
  mentoring: { label: 'Mentoring', path: '/mentoring', faqAnchor: 'mentoring' },
  programs: { label: 'Programs', path: '/programs', faqAnchor: null },
  produk: { label: 'Produk', path: '/produk', faqAnchor: 'produk' },
};

/** "Lihat semua FAQ" anchor for a landing (product pages link to the purchase category). */
export function faqLandingAnchor(landing: FaqLanding): FaqCategory | null {
  return isProductFaqLanding(landing) ? 'produk' : FAQ_LANDING_META[landing].faqAnchor;
}

/** Above this many FAQs on one landing the admin sees a warning (not a block). */
export const FAQ_LANDING_WARN_LIMIT = 8;

export const FAQ_LIMITS = {
  questionMin: 5,
  questionMax: 200,
  answerMin: 10,
  answerMax: 2000,
  slugMax: 80,
} as const;

export type FaqStatus = 'draft' | 'published';

/** What the admin edits. */
export interface FaqData {
  slug: string;
  category: FaqCategory;
  question: string;
  /** Light markdown: bold, italic, links, lists, inline code. No HTML. */
  answer: string;
  status: FaqStatus;
  landings: FaqLanding[];
}

export interface Faq extends FaqData {
  id: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/faqs: published FAQs only, no admin fields. */
export interface PublicFaq {
  slug: string;
  category: FaqCategory;
  question: string;
  answer: string;
  landings: FaqLanding[];
}

/** PATCH /api/faqs/admin/:id: the quick toggles on the admin list. */
export interface FaqPatch {
  status?: FaqStatus;
  landings?: FaqLanding[];
}
