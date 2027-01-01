import React from 'react';
import { MessageSquareText } from 'lucide-react';
import RatingStar from '../../../../components/illustration/RatingStar';

// Art for the Portfolio Review card on /produk: two floating cards of what the
// buyer gets back (the mentor's note on a test case, the rubric score), meant
// for the top-left corner of the card's panel. Honey = feedback & rating
// (docs/DESIGN.md). Built from HTML so the text stays crisp; decorative only.

const ReviewCardIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div aria-hidden="true" className={`relative select-none ${className}`}>
    {/* the mentor's note on one test case */}
    <div className="relative w-[250px] rounded-2xl rounded-tl-md bg-white p-4 shadow-[0_18px_40px_-16px_rgba(30,27,75,0.35)] ring-1 ring-ld-frost sm:w-[270px]">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ld-midnight text-white">
          <MessageSquareText size={14} />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold text-ld-onyx">Catatan mentor</span>
          <span className="block text-[11px] text-ld-steel">TC-07 · Expected result</span>
        </span>
      </div>
      <p className="m-0 mt-2.5 border-l-2 border-ld-honey pl-2.5 text-[13px] leading-snug text-ld-graphite">
        Tambahkan pembulatan saat Rp100.000 dibagi 3, supaya totalnya tetap pas.
      </p>
    </div>

    {/* rubric score, tucked under the note's lower right */}
    <div className="relative -mt-3 ml-auto -mr-7 w-fit rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_14px_30px_-14px_rgba(30,27,75,0.35)] ring-1 ring-ld-frost">
      <span className="block text-[11px] font-medium text-ld-steel">Skor rubric</span>
      <span className="mt-1 flex items-center gap-1.5">
        <span className="flex">
          {[1, 2, 3, 4, 5].map((n) => <RatingStar key={n} size={16} on={n <= 4} />)}
        </span>
        <span className="text-sm font-semibold tabular-nums text-ld-onyx">4/5</span>
      </span>
    </div>
  </div>
);

export default ReviewCardIllustration;
