import { create } from 'zustand';
import {
  apiCancelCommunityRequest, apiGetCommunity, apiJoinCommunity, apiLeaveCommunity, apiMarkCommunitySeen,
  apiSetCommunityVisibility,
} from '../lib/communityApi';
import { ApiError, UnauthorizedError } from '../lib/adminApi';
import { useAdminAuthStore } from './useAdminAuthStore';
import type { CommunityInfo, CommunityVisibility } from '../types/community';

type Result = { ok: true } | { ok: false; reason: string };

interface CommunityState {
  info: CommunityInfo | null;
  /** Account `info` belongs to, so a second login never sees the first one's status. */
  ownerId: string | null;
  loadError: string | null;
  load: () => Promise<void>;
  join: (answer: string) => Promise<Result>;
  cancel: () => Promise<Result>;
  leave: () => Promise<Result>;
  markSeen: (lastReadId?: number) => Promise<Result>;
  setVisibility: (visibility: CommunityVisibility) => Promise<Result>;
}

export const useCommunityStore = create<CommunityState>((set, get) => {
  async function run(call: (token: string) => Promise<CommunityInfo>): Promise<Result> {
    const { token, user, expire } = useAdminAuthStore.getState();
    if (!token || !user) return { ok: false, reason: 'Sesi berakhir, silakan login ulang.' };
    if (get().ownerId !== user.id) set({ info: null, ownerId: user.id, loadError: null });
    try {
      const info = await call(token);
      if (get().ownerId === user.id) set({ info, loadError: null });
      return { ok: true };
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        expire(token);
        return { ok: false, reason: 'Sesi berakhir, silakan login ulang.' };
      }
      // The row changed elsewhere (approved, banned...): show the current state.
      if (err instanceof ApiError && err.status === 409) await run(apiGetCommunity);
      return { ok: false, reason: err instanceof Error ? err.message : 'Terjadi kesalahan.' };
    }
  }

  return {
    info: null,
    ownerId: null,
    loadError: null,
    load: async () => {
      const result = await run(apiGetCommunity);
      if (!result.ok) set({ loadError: result.reason });
    },
    join: (answer) => run((token) => apiJoinCommunity(token, answer)),
    cancel: () => run(apiCancelCommunityRequest),
    leave: () => run(apiLeaveCommunity),
    markSeen: (lastReadId) => run((token) => apiMarkCommunitySeen(token, lastReadId)),
    setVisibility: (visibility) => run((token) => apiSetCommunityVisibility(token, visibility)),
  };
});
