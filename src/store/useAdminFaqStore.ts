import { create } from 'zustand';
import type { Faq, FaqCategory, FaqData, FaqPatch } from '../types/faq';
import {
  apiCreateFaq, apiDeleteFaq, apiListFaqsAdmin, apiPatchFaq, apiReorderFaqs, apiUpdateFaq,
  ApiError, ConflictError, UnauthorizedError,
} from '../lib/adminApi';
import { compareFaqs } from '../lib/faqValidation';
import { useAdminAuthStore } from './useAdminAuthStore';
import { dedupeInFlight, markStale, type InFlightHolder } from '../lib/dedupeInFlight';

export type ActionResult = { ok: boolean; reason?: string };

// Admin > Content > FAQ. The list is small (tens of rows): every write
// returns the saved row (or the whole list for a reorder) and is merged in
// place; a CAS conflict reloads the list.
interface AdminFaqState {
  faqs: Faq[];
  loading: boolean;
  loaded: boolean;
  loadError: string | null;
  load: () => Promise<void>;
  save: (id: string | null, data: FaqData) => Promise<ActionResult>;
  patch: (faq: Faq, patch: FaqPatch) => Promise<ActionResult>;
  move: (faq: Faq, direction: -1 | 1) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
}

const SESSION_ENDED = 'Sesi berakhir, silakan login ulang.';
const CONFLICT = 'FAQ ini baru saja diubah di tempat lain. Data sudah dimuat ulang, coba lagi.';

function requireToken(): string | null {
  const token = useAdminAuthStore.getState().token;
  if (!token) useAdminAuthStore.getState().logout();
  return token;
}

const loadRef: InFlightHolder<void> = { promise: null, rerun: false };

export const useAdminFaqStore = create<AdminFaqState>((set, get) => {
  const upsertLocal = (faq: Faq) => {
    const rest = get().faqs.filter((f) => f.id !== faq.id);
    set({ faqs: [...rest, faq].sort(compareFaqs) });
  };

  const run = async (fallback: string, fn: (token: string) => Promise<void>): Promise<ActionResult> => {
    const token = requireToken();
    if (!token) return { ok: false, reason: SESSION_ENDED };
    try {
      await fn(token);
      return { ok: true };
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        useAdminAuthStore.getState().logout();
        return { ok: false, reason: SESSION_ENDED };
      }
      if (err instanceof ConflictError) {
        markStale(loadRef);
        await get().load();
        return { ok: false, reason: CONFLICT };
      }
      if (err instanceof ApiError && err.errors?.length) return { ok: false, reason: err.errors.join(' ') };
      return { ok: false, reason: err instanceof Error ? err.message : fallback };
    }
  };

  return {
    faqs: [],
    loading: true,
    loaded: false,
    loadError: null,

    load: () => dedupeInFlight(loadRef, async () => {
      const token = requireToken();
      if (!token) return;
      set({ loading: true, loadError: null });
      try {
        const { faqs } = await apiListFaqsAdmin(token);
        set({ faqs: [...faqs].sort(compareFaqs), loaded: true });
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          useAdminAuthStore.getState().logout();
          return;
        }
        set({ loadError: err instanceof Error ? err.message : 'Gagal memuat FAQ.' });
      } finally {
        set({ loading: false });
      }
    }),

    save: (id, data) => run('Gagal menyimpan FAQ.', async (token) => {
      if (id) {
        const current = get().faqs.find((f) => f.id === id);
        if (!current) throw new Error('FAQ sudah tidak ada. Muat ulang halaman.');
        upsertLocal(await apiUpdateFaq(id, data, current.updatedAt, token));
      } else {
        upsertLocal(await apiCreateFaq(data, token));
      }
    }),

    patch: (faq, patch) => run('Gagal menyimpan FAQ.', async (token) => {
      upsertLocal(await apiPatchFaq(faq.id, patch, faq.updatedAt, token));
    }),

    move: async (faq, direction) => {
      const result = await run('Gagal mengubah urutan.', async (token) => {
      const inCategory = get().faqs.filter((f) => f.category === faq.category);
      const from = inCategory.findIndex((f) => f.id === faq.id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= inCategory.length) return;
      const ids = inCategory.map((f) => f.id);
      [ids[from], ids[to]] = [ids[to], ids[from]];
      // Optimistic: swap now, the server's list replaces it.
      const order = new Map(ids.map((id, i) => [id, i]));
      set({
        faqs: get().faqs
          .map((f) => (f.category === faq.category ? { ...f, sortOrder: order.get(f.id)! } : f))
          .sort(compareFaqs),
      });
      const { faqs } = await apiReorderFaqs(faq.category as FaqCategory, ids, token);
      set({ faqs: [...faqs].sort(compareFaqs) });
      });
      // Undo the optimistic swap on any failure (a conflict already reloaded).
      if (!result.ok && result.reason !== CONFLICT) {
        markStale(loadRef);
        await get().load();
      }
      return result;
    },

    remove: (id) => run('Gagal menghapus FAQ.', async (token) => {
      await apiDeleteFaq(id, token);
      set({ faqs: get().faqs.filter((f) => f.id !== id) });
    }),
  };
});
