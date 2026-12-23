// QA Simulator answer keys are split in two: the first FREE_ANSWER_KEY_ITEMS
// items of each assignment ship in the public simulator JSON
// (public/qa-simulator/config/<project>.json), the full key stays on the server
// (content/qa-simulator/answer-keys/<project>.json) and is served by
// GET /api/simulator/answer-key/:projectId only to a learner with a paid
// Portfolio Review of that project. `npm run sync:answer-keys` writes the
// public part from the full file; a test keeps both in sync.
// Shared by the API, the script and the app: keep it free of browser imports.
import type { FullAnswerKey, PublicAnswerKey } from '../types/qaSimulator.js';

export const FREE_ANSWER_KEY_ITEMS = 3;

/** Full keys of one project, by assignment id. */
export type ProjectAnswerKeys = Record<string, FullAnswerKey>;

export function publicAnswerKey(full: FullAnswerKey): PublicAnswerKey {
  const items = full.items.slice(0, FREE_ANSWER_KEY_ITEMS);
  const locked = full.items.slice(FREE_ANSWER_KEY_ITEMS);
  const out: PublicAnswerKey = { ...(full.intro ? { intro: full.intro } : {}), items };
  if (locked.length > 0) {
    out.lockedCount = locked.length;
    out.teaser = { title: locked[0].title, ...(locked[0].tag ? { tag: locked[0].tag } : {}) };
  }
  return out;
}

/** Total items of a key, locked ones included. */
export function answerKeyTotal(key: PublicAnswerKey | undefined): number {
  return key ? key.items.length + (key.lockedCount ?? 0) : 0;
}
