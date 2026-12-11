// BookingPage – /mentoring/booking shell: config loading/error, then the 3-step BookingWizard
// (full width: its stepper is a band sticking right under the site header).
import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useConfig } from '../../../hooks/useConfig';
import LoadingState from '../../../components/common/LoadingState';
import BookingWizard from '../components/booking/BookingWizard';

const BookingPage: React.FC = () => {
  const { config, loading, error, retry } = useConfig();

  return (
    // min-h-dvh: a short step (no footer on this page) still fills the window with grey.
    <div className="min-h-dvh pt-16 pb-16 font-ld-sans bg-ld-cloud">
      {/* The stepper explains the page; the heading stays for screen readers and SEO. */}
      <h1 className="sr-only">Booking Sesi Mentoring</h1>

      {/* Loading State */}
      {loading && <LoadingState label="Memuat konfigurasi mentoring…" className="py-24 max-w-[1200px] mx-auto px-4 sm:px-6" />}

      {/* Config Error State */}
      {!loading && error && (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col items-center gap-4 py-24 text-center" role="alert">
          <p className="text-ld-slate">{error}</p>
          <button
            id="config-retry-btn"
            type="button"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-ld-violet hover:bg-[#1f87e6] text-white rounded-lg text-sm font-medium cursor-pointer transition-colors border-none"
            onClick={retry}
          >
            <RefreshCw size={16} />
            Coba Lagi
          </button>
        </div>
      )}

      {/* Main Form */}
      {!loading && !error && config && (
        <BookingWizard config={config} />
      )}
    </div>
  );
};

export default BookingPage;
