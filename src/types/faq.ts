// FAQ managed from the admin CMS (Admin > Content > FAQ). One list feeds the
// public /faq page and the FAQ section of every landing page: a published FAQ
// shows on /faq under its category, and on each landing listed in `landings`.

export const FAQ_CATEGORIES = ['umum', 'qa-course', 'qa-simulator', 'portfolio', 'mentoring', 'interview-kit'] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export const FAQ_CATEGORY_LABEL: Record<FaqCategory, string> = {
  umum: 'Umum',
  'qa-course': 'QA Course',
  'qa-simulator': 'QA Simulator',
  portfolio: 'Portfolio QA',
  mentoring: 'Mentoring',
  'interview-kit': 'QA Interview Kit',
};

/** Landing pages that render a managed FAQ section. */
export const FAQ_LANDINGS = ['home', 'courses', 'qa-simulator', 'portfolio', 'mentoring', 'programs', 'interview-kit'] as const;
export type FaqLanding = (typeof FAQ_LANDINGS)[number];

export const FAQ_LANDING_META: Record<FaqLanding, { label: string; path: string; faqAnchor: FaqCategory | null }> = {
  home: { label: 'Home', path: '/', faqAnchor: null },
  courses: { label: 'QA Course', path: '/courses', faqAnchor: 'qa-course' },
  'qa-simulator': { label: 'QA Simulator', path: '/qa-simulator', faqAnchor: 'qa-simulator' },
  portfolio: { label: 'Portfolio QA', path: '/portfolio', faqAnchor: 'portfolio' },
  mentoring: { label: 'Mentoring', path: '/mentoring', faqAnchor: 'mentoring' },
  programs: { label: 'Programs', path: '/programs', faqAnchor: null },
  // Product page (src/features/orders/pages/ProductLandingPage, landing = product id).
  'interview-kit': { label: 'QA Interview Kit', path: '/kit-interview-qa', faqAnchor: 'interview-kit' },
};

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
