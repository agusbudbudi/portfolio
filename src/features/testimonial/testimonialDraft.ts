// The unsent form, kept for this tab only: Google login in an in-app browser
// (links opened from Instagram, Gmail, ...) and first-time onboarding both
// leave the page, and what was typed must still be there on return.

export interface TestimonialDraft {
  rating: number;
  text: string;
  role: string;
  name: string;
  consent: boolean;
}

export const EMPTY_DRAFT: TestimonialDraft = { rating: 5, text: '', role: '', name: '', consent: true };

const KEY = 'testimonial-draft';

export function readDraft(): TestimonialDraft {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<TestimonialDraft> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_DRAFT;
    const str = (v: unknown) => (typeof v === 'string' ? v : '');
    return {
      rating: typeof raw.rating === 'number' && raw.rating >= 1 ? raw.rating : EMPTY_DRAFT.rating,
      text: str(raw.text),
      role: str(raw.role),
      name: str(raw.name),
      consent: typeof raw.consent === 'boolean' ? raw.consent : EMPTY_DRAFT.consent,
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function writeDraft(draft: TestimonialDraft | null): void {
  try {
    if (draft) sessionStorage.setItem(KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the draft just doesn't survive leaving the page.
  }
}
