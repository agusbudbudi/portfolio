import { useCallback, useState } from 'react';
import { apiSendEmailBatch } from '../../../../../lib/emailCampaignApi';
import { UnauthorizedError } from '../../../../../lib/adminApi';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import type { EmailCampaign } from '../../../../../types/emailCampaign';

/**
 * Drives a campaign's batched send: calls /send until nothing is queued or a
 * batch reports an error (rate limit, quota). Each call is one batch on the
 * server, so the page shows progress and can be resumed after a stop.
 */
export function useEmailSending(onUpdate: (campaign: EmailCampaign) => void) {
  // Keyed by campaign: one campaign's progress or error must not show on another.
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const setError = useCallback((id: string, message: string | null) => {
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });
  }, []);

  const run = useCallback(async (id: string): Promise<EmailCampaign | null> => {
    const token = useAdminAuthStore.getState().token;
    if (!token) {
      useAdminAuthStore.getState().logout();
      return null;
    }
    setSendingId(id);
    setError(id, null);
    let last: EmailCampaign | null = null;
    try {
      // Upper bound so a server bug can never loop forever.
      for (let i = 0; i < 1000; i++) {
        const result = await apiSendEmailBatch(id, token);
        last = result.campaign;
        onUpdate(result.campaign);
        if (result.error) {
          setError(id, result.error);
          break;
        }
        if (result.remaining === 0) break;
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) useAdminAuthStore.getState().logout();
      else setError(id, err instanceof Error ? err.message : 'Gagal mengirim.');
    } finally {
      setSendingId(null);
    }
    return last;
  }, [onUpdate, setError]);

  return {
    run,
    /** Any campaign is sending: only one send loop runs at a time. */
    busy: sendingId !== null,
    isSending: (id: string) => sendingId === id,
    errorFor: (id: string) => errors[id] ?? null,
  };
}
