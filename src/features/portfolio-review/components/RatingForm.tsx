import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { RATING_COMMENT_MAX } from '../../../lib/portfolioReview';

// 1-5 stars + optional comment. Honey tokens are reserved for ratings
// (docs/DESIGN.md), so the stars use ld-honey.

interface Props {
  submitLabel: string;
  busy: boolean;
  onSubmit: (rating: number, comment: string) => void;
  onCancel?: () => void;
}

const LABELS = ['', 'Kurang membantu', 'Cukup', 'Membantu', 'Sangat membantu', 'Luar biasa'];

const RatingForm: React.FC<Props> = ({ submitLabel, busy, onSubmit, onCancel }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (rating) onSubmit(rating, comment); }}
      className="flex flex-col gap-3"
    >
      <fieldset className="m-0 p-0 border-none">
        <legend className="mb-1.5 text-sm font-semibold text-ld-onyx">Seberapa membantu review ini?</legend>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only peer" />
              <span className="sr-only">{n} bintang, {LABELS[n]}</span>
              <Star
                size={28}
                aria-hidden="true"
                className={`peer-focus-visible:outline-2 peer-focus-visible:outline-ld-violet rounded ${n <= rating ? 'fill-ld-honey text-ld-honey' : 'text-ld-ash'}`}
              />
            </label>
          ))}
          {rating > 0 && <span className="ml-2 text-xs text-ld-slate">{LABELS[rating]}</span>}
        </div>
      </fieldset>
      <label className="block">
        <span className="block mb-1 text-xs text-ld-graphite">Komentar untuk mentor (opsional)</span>
        <textarea
          rows={3}
          maxLength={RATING_COMMENT_MAX}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full box-border px-3 py-2 rounded-lg border border-ld-frost text-[13px] text-ld-onyx font-[inherit] resize-y focus:outline-2 focus:outline-ld-violet"
        />
      </label>
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" onClick={onCancel} className="h-10 px-3.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer">Batal</button>}
        <button type="submit" disabled={!rating || busy} className="h-10 px-4 rounded-lg border-none bg-ld-midnight text-sm font-medium text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
          {busy ? 'Menyimpan…' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default RatingForm;
