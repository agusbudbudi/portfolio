import React from 'react';
import { REACTIONS } from '../../../lib/community';
import type { CommunityReaction } from '../../../types/community';

/** The fixed set of emoji, used by the hover tray and the long-press sheet. */
export const ReactionPicker: React.FC<{ reactions: CommunityReaction[]; onPick: (emoji: string, on: boolean) => void; large?: boolean }> = ({ reactions, onPick, large }) => (
  <div role="group" aria-label="Pilih reaksi" className="flex justify-between gap-0.5">
    {REACTIONS.map((emoji) => {
      const mine = reactions.some((r) => r.emoji === emoji && r.mine);
      return (
        <button
          key={emoji}
          type="button"
          aria-label={`Reaksi ${emoji}`}
          aria-pressed={mine}
          onClick={() => onPick(emoji, !mine)}
          className={`${large ? 'w-11 h-11 text-2xl' : 'w-9 h-9 text-lg'} flex items-center justify-center rounded-lg border-none cursor-pointer leading-none hover:bg-ld-lilac ${mine ? 'bg-ld-lilac' : 'bg-transparent'}`}
        >
          {emoji}
        </button>
      );
    })}
  </div>
);

/** Counts under a message. Tapping one adds or takes back your own. */
export const ReactionBar: React.FC<{ reactions: CommunityReaction[]; onPick?: (emoji: string, on: boolean) => void }> = ({ reactions, onPick }) =>
  reactions.length === 0 ? null : (
    <div className="flex flex-wrap gap-1">
      {reactions.map((r) => (
        <button
          key={r.emoji}
          type="button"
          disabled={!onPick}
          aria-pressed={r.mine}
          aria-label={`${r.emoji} ${r.count}: ${r.names.join(', ')}`}
          title={r.names.join(', ')}
          onClick={() => onPick?.(r.emoji, !r.mine)}
          // Presses on a reaction must not start the row's long press.
          onPointerDown={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-1 min-h-7 px-2 rounded-full border text-xs font-semibold leading-none cursor-pointer disabled:cursor-default ${
            r.mine ? 'border-ld-violet bg-ld-lilac text-ld-violet' : 'border-ld-frost bg-ld-cloud text-ld-graphite hover:border-ld-ash'
          }`}
        >
          <span className="text-sm" aria-hidden="true">{r.emoji}</span>
          {r.count}
        </button>
      ))}
    </div>
  );
