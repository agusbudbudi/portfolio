import React, { useState } from 'react';
import { X } from 'lucide-react';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';

// Page banner for the member dashboard (QA Course, QA Simulator, Review Mentor,
// Mentoring, …): white on the left where the copy sits, fading into the primary
// blue on the right behind the illustration and the brand pixel mosaic.
//
// It sits flush under the dashboard header and runs the full width of the main
// column: the negative margins cancel MemberDashboard's `main` padding
// (p-4 md:p-6), so render it as the first child of a tab. With `dismissKey`
// it gets a close button; the dismissal is remembered on this browser (a key
// per banner, include a status in it when the banner should come back after
// that status changes).

interface DashboardBannerProps {
  title: React.ReactNode;
  description: React.ReactNode;
  /** Optional buttons/links under the description. */
  actions?: React.ReactNode;
  /** Right-side art, sized by the banner (hidden below md). */
  illustration?: React.ReactNode;
  /** Makes the banner closable; remembered in localStorage under this key. */
  dismissKey?: string;
}

const STORAGE_PREFIX = 'dashboard-banner-dismissed:';

function readDismissed(key: string | undefined): boolean {
  if (!key) return false;
  try { return localStorage.getItem(STORAGE_PREFIX + key) === '1'; } catch { return false; }
}

const DashboardBanner: React.FC<DashboardBannerProps> = ({ title, description, actions, illustration, dismissKey }) => {
  const [dismissed, setDismissed] = useState<{ key: string | undefined; value: boolean }>(() => ({ key: dismissKey, value: readDismissed(dismissKey) }));
  // A different key (e.g. a new status) is judged on its own.
  const hidden = dismissed.key === dismissKey ? dismissed.value : readDismissed(dismissKey);
  if (hidden) return null;

  const close = () => {
    if (!dismissKey) return;
    try { localStorage.setItem(STORAGE_PREFIX + dismissKey, '1'); } catch { /* hidden for this visit only */ }
    setDismissed({ key: dismissKey, value: true });
  };

  return (
    <section className="relative overflow-hidden -mx-3 md:-mx-4 -mt-3 md:-mt-4 border-b border-ld-frost/70 bg-[linear-gradient(100deg,#ffffff_0%,#ffffff_45%,var(--color-ld-lilac)_70%,var(--color-ld-violet)_100%)]">
      <PixelMosaic variant="white" className="absolute -top-2 right-12 opacity-70" style={{ width: 'min(26%, 130px)' }} />
      <div className={`relative grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-3 px-3 md:px-4 py-3 ${dismissKey ? 'pr-12 md:pr-14' : ''}`}>
        <div className="min-w-0">
          <p className="m-0 font-ld-display text-[15px] font-semibold tracking-[-0.01em] leading-snug text-ld-onyx">{title}</p>
          <div className="m-0 mt-0.5 text-[13px] text-ld-slate leading-snug max-w-[860px]">{description}</div>
          {actions && <div className="mt-2.5 flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {illustration && <div className="hidden md:block w-[104px] -my-5 [&>svg]:w-full [&>svg]:h-auto">{illustration}</div>}
      </div>
      {dismissKey && (
        <button
          type="button"
          onClick={close}
          aria-label="Tutup banner"
          className="absolute top-1/2 -translate-y-1/2 right-2 md:right-3 w-8 h-8 rounded-full border-none bg-transparent text-white/80 flex items-center justify-center cursor-pointer transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <X size={16} strokeWidth={2.25} aria-hidden="true" />
        </button>
      )}
    </section>
  );
};

export default DashboardBanner;
