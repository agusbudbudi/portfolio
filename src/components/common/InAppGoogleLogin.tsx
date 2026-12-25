import React, { useState } from 'react';
import { startGoogleRedirect } from '../../lib/googleRedirectAuth';
import InAppBrowserNotice from './InAppBrowserNotice';
import GoogleLogo from '../illustration/GoogleLogo';

interface InAppGoogleLoginProps {
  /** Detected app name, e.g. "Threads". */
  appName: string;
  /** Same-site path to land on after login. Defaults to the current page. */
  returnTo?: string;
  /** Error from a failed redirect round trip; opens the fallback notice. */
  error?: string | null;
}

// Google sign-in for in-app browsers: a same-tab redirect instead of the GIS
// popup (which opens blank in these webviews). If that still fails, the user
// can open the page in a real browser.
const InAppGoogleLogin: React.FC<InAppGoogleLoginProps> = ({ appName, returnTo, error }) => {
  const [showFallback, setShowFallback] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

  const handleClick = () => {
    if (!clientId) return;
    setRedirecting(true);
    startGoogleRedirect(clientId, returnTo ?? `${window.location.pathname}${window.location.search}`);
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleClick}
        disabled={!clientId || redirecting}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#dadce0] bg-white text-sm font-medium text-[#3c4043] disabled:opacity-60"
      >
        {redirecting ? (
          <span className="h-4 w-4 rounded-full border-2 border-[#1a73e8] border-t-transparent animate-spin" />
        ) : (
          <GoogleLogo size={18} className="shrink-0" />
        )}
        <span>{redirecting ? 'Mengarahkan ke Google...' : 'Lanjutkan dengan Google'}</span>
      </button>

      {!clientId && <p className="m-0 mt-2 text-center text-xs text-red-500">VITE_GOOGLE_CLIENT_ID belum diset.</p>}
      {error && <p className="m-0 mt-2 text-center text-xs text-red-500">{error}</p>}

      {showFallback || error ? (
        <div className="mt-3">
          <InAppBrowserNotice appName={appName} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowFallback(true)}
          className="mx-auto mt-3 block bg-transparent text-xs text-ld-slate underline"
        >
          Login tidak berhasil? Buka di browser
        </button>
      )}
    </div>
  );
};

export default InAppGoogleLogin;
