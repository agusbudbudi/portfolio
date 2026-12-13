import { useEffect, useMemo, useState } from 'react';
import type { FaqLanding, PublicFaq } from '../../../types/faq';
import { faqsForLanding } from '../../../lib/faqValidation';
import { FAQ_SNAPSHOT } from '../data/faqSnapshot';

export type FaqLoadState = 'loading' | 'ready' | 'fallback';

// One request per page load, shared by /faq and every landing: navigating
// between them reuses the list. A failed request falls back to the snapshot
// (and is retried on the next full page load).
type Loaded = { faqs: PublicFaq[]; state: Exclude<FaqLoadState, 'loading'> };
let cache: Loaded | null = null;
let inFlight: Promise<Loaded> | null = null;

function loadFaqs(): Promise<Loaded> {
  if (cache) return Promise.resolve(cache);
  if (!inFlight) {
    inFlight = fetch('/api/faqs')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ faqs: PublicFaq[] }>;
      })
      .then((body) => {
        if (!Array.isArray(body.faqs)) throw new Error('bad payload');
        return { faqs: body.faqs, state: 'ready' } as Loaded;
      })
      .catch((): Loaded => ({ faqs: FAQ_SNAPSHOT, state: 'fallback' }))
      .then((result: Loaded) => {
        cache = result;
        inFlight = null;
        return result;
      });
  }
  return inFlight;
}

/** All published FAQs in display order. */
export function useFaqs(): { faqs: PublicFaq[]; state: FaqLoadState } {
  const [result, setResult] = useState<Loaded | null>(cache);
  useEffect(() => {
    if (result) return;
    let alive = true;
    loadFaqs().then((r) => { if (alive) setResult(r); });
    return () => { alive = false; };
  }, [result]);
  return result ?? { faqs: [], state: 'loading' };
}

/** The FAQs one landing shows (toggled on for it in the admin), in display order. */
export function useLandingFaqs(landing: FaqLanding): { faqs: PublicFaq[]; state: FaqLoadState } {
  const { faqs, state } = useFaqs();
  const filtered = useMemo(() => faqsForLanding(faqs, landing), [faqs, landing]);
  return { faqs: filtered, state };
}
