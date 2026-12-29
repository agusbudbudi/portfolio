// Testimonials sent from /testimoni. Shared by the page, the admin tab and
// the /api functions; keep free of browser-only imports.

/** pending = waiting for an admin; approved = may be shown on landing pages (see showOnLanding); hidden = kept, never shown. */
export type TestimonialStatus = 'pending' | 'approved' | 'hidden';

export const TESTIMONIAL_LIMITS = {
  textMin: 20,
  textMax: 600,
  roleMax: 80,
} as const;

/** What the form sends. `name` is only read for guests; an account's name and email come from the server. */
export interface TestimonialInput {
  rating: number;
  text: string;
  role?: string;
  name?: string;
  /** May we show it publicly (name, role, rating, text)? */
  consent: boolean;
  /** Where the visitor came from (utm_source), e.g. "email". */
  source?: string;
}

/** Admin row. */
export interface Testimonial {
  id: string;
  /** null = sent as a guest. */
  userId: string | null;
  name: string;
  /** Accounts only. Never public. */
  email: string | null;
  /** The account's current Google photo; null for guests. */
  avatarUrl: string | null;
  role: string | null;
  rating: number;
  text: string;
  consent: boolean;
  status: TestimonialStatus;
  /** Admin's pick for the landing page. Only ever true while approved. */
  showOnLanding: boolean;
  source: string | null;
  /** When it was (last) sent; moderation doesn't change it. */
  createdAt: string;
  updatedAt: string;
}

/** Admin change: one or both. */
export interface TestimonialPatch {
  status?: TestimonialStatus;
  showOnLanding?: boolean;
}

/** GET /api/testimonials: what a landing page gets. No email, no ids. */
export interface PublicTestimonial {
  name: string;
  avatarUrl: string | null;
  role: string | null;
  rating: number;
  text: string;
}
