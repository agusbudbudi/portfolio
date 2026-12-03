import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, UnauthorizedError } from '../../../lib/adminApi';
import {
  apiDeleteCommunityMessage, apiEditCommunityMessage, apiGetCommunityChanges, apiGetCommunityThread, apiGetCommunityTimeline,
  apiPinCommunityMessage, apiPreviewCommunityMessage, apiReactToCommunityMessage, apiReportCommunityMessage, apiSendCommunityMessage,
} from '../../../lib/communityApi';
import { draftKey, mergeMessages, type MessageMap } from '../../../lib/communityChat';
import { firstLink } from '../../../lib/messageFormat';
import { subscribeCommunity } from '../../../lib/communityTransport';
import { track } from '../../../lib/analytics';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import type { CommunityMessage, CommunityTimeline } from '../../../types/community';

export interface OutboxItem {
  clientId: string;
  body: string;
  threadRootId: number | null;
  failed: boolean;
}

interface ChatState {
  status: 'loading' | 'ready' | 'error';
  messages: MessageMap;
  /** Oldest timeline id loaded; 0 once the whole history is in. */
  floorId: number;
  hasMore: boolean;
}

const EMPTY: ChatState = { status: 'loading', messages: new Map(), floorId: 0, hasMore: false };

const fromPage = (page: CommunityTimeline): ChatState => ({
  status: 'ready',
  messages: mergeMessages(new Map(), page.messages),
  floorId: page.hasMore ? page.messages[0].id : 0,
  hasMore: page.hasMore,
});

function restoreDraft(key: string, body: string) {
  try {
    const current = localStorage.getItem(key);
    localStorage.setItem(key, current ? `${body}\n${current}` : body);
  } catch {
    // Storage blocked: nothing to restore into.
  }
}

export function useCommunityChat() {
  const token = useAdminAuthStore((s) => s.token);
  const expire = useAdminAuthStore((s) => s.expire);
  const reloadInfo = useCommunityStore((s) => s.load);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [state, setState] = useState<ChatState>(EMPTY);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [mutedUntil, setMutedUntil] = useState<string | null>(null);
  const [pinned, setPinned] = useState<CommunityMessage | null>(null);
  // Decided once, when the room opens: undefined = not loaded yet, null = nothing unread.
  const [firstUnreadId, setFirstUnreadId] = useState<number | null | undefined>(undefined);
  const [latestId, setLatestId] = useState(0);
  // Bumped on each full (re)load, so an open thread refetches itself.
  const [generation, setGeneration] = useState(0);
  // The same count for loadOlder, which must not merge into a reloaded list.
  const loads = useRef(0);
  const mounted = useRef(true);
  const unsent = useRef<OutboxItem[]>([]);
  // A poll that started before a local pin change must not undo it.
  const pinVersion = useRef(0);
  const rev = useRef(0);

  // 401: the 24h session ended (drafts are kept in localStorage). 403: the
  // member was removed, so re-read the status and the room closes itself.
  const handleError = useCallback((err: unknown) => {
    if (err instanceof UnauthorizedError) expire(token ?? '');
    else if (err instanceof ApiError && (err.status === 403 || err.status === 404)) reloadInfo();
  }, [token, expire, reloadInfo]);

  const merge = useCallback((incoming: CommunityMessage[]) => {
    setState((s) => ({ ...s, messages: mergeMessages(s.messages, incoming) }));
    const delivered = new Set(incoming.map((m) => m.clientId).filter(Boolean));
    if (delivered.size) setOutbox((items) => items.filter((item) => !delivered.has(item.clientId)));
  }, []);

  const loadLatest = useCallback(async () => {
    if (!token) return;
    try {
      const version = pinVersion.current;
      const page = await apiGetCommunityTimeline(token);
      rev.current = page.rev;
      setMutedUntil(page.mutedUntil ?? null);
      if (version === pinVersion.current) setPinned(page.pinned ?? null);
      setFirstUnreadId((current) => (current === undefined ? page.firstUnreadId ?? null : current));
      setLatestId(page.latestId ?? 0);
      loads.current += 1;
      setState(fromPage(page));
      setGeneration((g) => g + 1);
    } catch (err) {
      setState((s) => (s.status === 'ready' ? s : { ...s, status: 'error' }));
      handleError(err);
    }
  }, [token, handleError]);

  const pull = useCallback(async () => {
    if (!token) return false;
    try {
      const version = pinVersion.current;
      const changes = await apiGetCommunityChanges(token, rev.current);
      setNow(Date.now());
      if (changes.reset) {
        await loadLatest();
        return true;
      }
      rev.current = changes.rev;
      setMutedUntil(changes.mutedUntil ?? null);
      if (version === pinVersion.current) setPinned(changes.pinned ?? null);
      merge(changes.messages);
      return changes.messages.length > 0;
    } catch (err) {
      handleError(err);
      throw err;
    }
  }, [token, loadLatest, merge, handleError]);

  const ready = state.status === 'ready';
  useEffect(() => {
    loadLatest();
  }, [loadLatest]);
  useEffect(() => (ready ? subscribeCommunity(pull) : undefined), [ready, pull]);

  const loadOlder = async () => {
    if (!token || loadingOlder || !state.hasMore) return;
    setLoadingOlder(true);
    try {
      const load = loads.current;
      const page = await apiGetCommunityTimeline(token, state.floorId);
      // The list was reloaded meanwhile: this page would leave a gap behind it.
      if (load !== loads.current) return;
      setState((s) => ({
        ...s,
        messages: mergeMessages(s.messages, page.messages),
        floorId: page.hasMore ? page.messages[0].id : 0,
        hasMore: page.hasMore,
      }));
    } catch (err) {
      handleError(err);
      showSnackbar('Gagal memuat pesan sebelumnya.', 'error');
    } finally {
      setLoadingOlder(false);
    }
  };

  const loadThread = useCallback(async (rootId: number) => {
    if (!token) return false;
    try {
      const { root, replies } = await apiGetCommunityThread(token, rootId);
      merge([root, ...replies]);
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }, [token, merge, handleError]);

  // The same clientId is reused on retry, so the server never stores it twice.
  const deliver = useCallback(async (item: OutboxItem) => {
    if (!token) return;
    const userId = useAdminAuthStore.getState().user?.id ?? '';
    setOutbox((items) => items.map((i) => (i.clientId === item.clientId ? { ...i, failed: false } : i)));
    try {
      const { message } = await apiSendCommunityMessage(token, item.body, item.clientId, item.threadRootId);
      merge([message]);
      track('community_message_sent', { thread: item.threadRootId !== null });
      // Preview arrives afterwards; if it fails the link stays a plain link.
      if (firstLink(message.body) && !message.linkPreview) {
        apiPreviewCommunityMessage(token, message.id).then((r) => merge([r.message]), () => {});
      }
    } catch (err) {
      // The outbox lives with the room. If it is gone, or about to be (logout),
      // hand the text back to the composer's saved draft.
      if (!mounted.current || err instanceof UnauthorizedError) restoreDraft(draftKey(userId, item.threadRootId), item.body);
      setOutbox((items) => items.map((i) => (i.clientId === item.clientId ? { ...i, failed: true } : i)));
      // 429 = too fast, 403 = muted or removed: say why.
      if (err instanceof ApiError && (err.status === 429 || err.status === 403)) showSnackbar(err.message, 'warning');
      handleError(err);
    }
  }, [token, merge, handleError, showSnackbar]);

  const send = (body: string, threadRootId: number | null) => {
    const item: OutboxItem = { clientId: crypto.randomUUID(), body, threadRootId, failed: false };
    setOutbox((items) => [...items, item]);
    deliver(item);
  };

  const discard = (clientId: string) => setOutbox((items) => items.filter((i) => i.clientId !== clientId));

  // Leaving the room with failed sends keeps their text as drafts.
  useEffect(() => { unsent.current = outbox.filter((i) => i.failed); }, [outbox]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const userId = useAdminAuthStore.getState().user?.id;
      if (!userId) return;
      // Newest first, because each one is put in front of the last.
      [...unsent.current].reverse().forEach((i) => restoreDraft(draftKey(userId, i.threadRootId), i.body));
      unsent.current = [];
    };
  }, []);

  const remove = async (id: number) => {
    if (!token) return;
    try {
      const { message } = await apiDeleteCommunityMessage(token, id);
      merge([message]);
      pinVersion.current += 1;
      setPinned((current) => (current?.id === id ? null : current));
    } catch (err) {
      handleError(err);
      showSnackbar(err instanceof Error ? err.message : 'Gagal menghapus pesan.', 'error');
    }
  };

  /** False when it failed, so the editor stays open with the text. */
  const edit = async (id: number, body: string) => {
    if (!token) return false;
    try {
      const { message } = await apiEditCommunityMessage(token, id, body);
      merge([message]);
      pinVersion.current += 1;
      setPinned((current) => (current?.id === id ? message : current));
      if (firstLink(message.body) && !message.linkPreview) {
        apiPreviewCommunityMessage(token, id).then((r) => merge([r.message]), () => {});
      }
      return true;
    } catch (err) {
      handleError(err);
      showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.', 'error');
      return false;
    }
  };

  const report = async (id: number, reason: string) => {
    if (!token) return;
    try {
      await apiReportCommunityMessage(token, id, reason);
      showSnackbar('Pesan dilaporkan ke admin.', 'success');
    } catch (err) {
      if (err instanceof UnauthorizedError) expire(token);
      else showSnackbar(err instanceof Error ? err.message : 'Gagal melaporkan pesan.', 'error');
    }
  };

  const react = async (id: number, emoji: string, on: boolean) => {
    if (!token) return;
    try {
      merge([(await apiReactToCommunityMessage(token, id, emoji, on)).message]);
    } catch (err) {
      handleError(err);
      showSnackbar(err instanceof Error ? err.message : 'Gagal memberi reaksi.', 'error');
    }
  };

  const setPin = async (id: number, pin: boolean) => {
    if (!token) return;
    try {
      const result = await apiPinCommunityMessage(token, id, pin);
      pinVersion.current += 1;
      setPinned(result.pinned);
    } catch (err) {
      handleError(err);
      showSnackbar(err instanceof Error ? err.message : 'Gagal mengubah pin.', 'error');
    }
  };

  return { ...state, outbox, now, mutedUntil, pinned, firstUnreadId, latestId, generation, react, setPin, report, loadingOlder, loadLatest, loadOlder, loadThread, send, retry: deliver, discard, remove, edit };
}
