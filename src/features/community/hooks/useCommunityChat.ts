import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, UnauthorizedError } from '../../../lib/adminApi';
import {
  apiDeleteCommunityMessage, apiGetCommunityChanges, apiGetCommunityThread, apiGetCommunityTimeline,
  apiPreviewCommunityMessage, apiReportCommunityMessage, apiSendCommunityMessage,
} from '../../../lib/communityApi';
import { firstLink, mergeMessages, type MessageMap } from '../../../lib/communityChat';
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

export function useCommunityChat() {
  const token = useAdminAuthStore((s) => s.token);
  const logout = useAdminAuthStore((s) => s.logout);
  const reloadInfo = useCommunityStore((s) => s.load);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [state, setState] = useState<ChatState>(EMPTY);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [mutedUntil, setMutedUntil] = useState<string | null>(null);
  const rev = useRef(0);

  // 401: the 24h session ended (drafts are kept in localStorage). 403: the
  // member was removed, so re-read the status and the room closes itself.
  const handleError = useCallback((err: unknown) => {
    if (err instanceof UnauthorizedError) logout();
    else if (err instanceof ApiError && (err.status === 403 || err.status === 404)) reloadInfo();
  }, [logout, reloadInfo]);

  const merge = useCallback((incoming: CommunityMessage[]) => {
    setState((s) => ({ ...s, messages: mergeMessages(s.messages, incoming) }));
    const delivered = new Set(incoming.map((m) => m.clientId).filter(Boolean));
    if (delivered.size) setOutbox((items) => items.filter((item) => !delivered.has(item.clientId)));
  }, []);

  const loadLatest = useCallback(async () => {
    if (!token) return;
    try {
      const page = await apiGetCommunityTimeline(token);
      rev.current = page.rev;
      setMutedUntil(page.mutedUntil ?? null);
      setState(fromPage(page));
    } catch (err) {
      setState((s) => (s.status === 'ready' ? s : { ...s, status: 'error' }));
      handleError(err);
    }
  }, [token, handleError]);

  const pull = useCallback(async () => {
    if (!token) return false;
    try {
      const changes = await apiGetCommunityChanges(token, rev.current);
      setNow(Date.now());
      if (changes.reset) {
        await loadLatest();
        return true;
      }
      rev.current = changes.rev;
      setMutedUntil(changes.mutedUntil ?? null);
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
      const page = await apiGetCommunityTimeline(token, state.floorId);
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
    if (!token) return;
    try {
      const { root, replies } = await apiGetCommunityThread(token, rootId);
      merge([root, ...replies]);
    } catch (err) {
      handleError(err);
      showSnackbar('Gagal memuat thread.', 'error');
    }
  }, [token, merge, handleError, showSnackbar]);

  // The same clientId is reused on retry, so the server never stores it twice.
  const deliver = useCallback(async (item: OutboxItem) => {
    if (!token) return;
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

  const remove = async (id: number) => {
    if (!token) return;
    try {
      const { message } = await apiDeleteCommunityMessage(token, id);
      merge([message]);
    } catch (err) {
      handleError(err);
      showSnackbar(err instanceof Error ? err.message : 'Gagal menghapus pesan.', 'error');
    }
  };

  const report = async (id: number, reason: string) => {
    if (!token) return;
    try {
      await apiReportCommunityMessage(token, id, reason);
      showSnackbar('Pesan dilaporkan ke admin.', 'success');
    } catch (err) {
      if (err instanceof UnauthorizedError) logout();
      else showSnackbar(err instanceof Error ? err.message : 'Gagal melaporkan pesan.', 'error');
    }
  };

  return { ...state, outbox, now, mutedUntil, report, loadingOlder, loadLatest, loadOlder, loadThread, send, retry: deliver, discard, remove };
}
