import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { apiCheckSlug } from '../../../../../lib/adminApi';
import { isValidSlug } from '../../../../../lib/portfolioValidation';

export type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

/**
 * Debounced live availability check for a portfolio slug. `currentSlug` is
 * the record's own slug (always available to it); `recordId` excludes that
 * record from the check.
 */
export function useSlugCheck(slug: string, currentSlug?: string | null, recordId?: string): { status: SlugStatus; hint: React.ReactNode } {
  // Known without asking the server.
  const localStatus: SlugStatus | null =
    !slug ? 'idle'
      : !isValidSlug(slug) ? 'invalid'
        : currentSlug && slug === currentSlug ? 'available'
          : null;
  // Last server answer; only counts while it is for the current slug.
  const [result, setResult] = useState<{ slug: string; available: boolean | null } | null>(null);

  useEffect(() => {
    if (localStatus) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { available } = await apiCheckSlug(slug, recordId);
        if (!cancelled) setResult({ slug, available });
      } catch {
        if (!cancelled) setResult({ slug, available: null });
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [slug, localStatus, recordId]);

  const status: SlugStatus = localStatus
    ?? (result?.slug !== slug ? 'checking' : result.available === null ? 'idle' : result.available ? 'available' : 'taken');

  const hint = {
    idle: null,
    checking: <span className="inline-flex items-center gap-1 text-ld-fog"><Loader2 size={12} className="animate-spin" /> Mengecek…</span>,
    available: <span className="inline-flex items-center gap-1 text-green-600"><CheckCircle2 size={12} /> Tersedia</span>,
    taken: <span className="inline-flex items-center gap-1 text-red-500"><XCircle size={12} /> Sudah dipakai</span>,
    invalid: <span className="inline-flex items-center gap-1 text-red-500"><XCircle size={12} /> Format tidak valid</span>,
  }[status];

  return { status, hint };
}
