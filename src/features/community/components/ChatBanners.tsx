// Strips above the timeline: the pinned message and the welcome note.
import React from 'react';
import { Pin, X } from 'lucide-react';
import { plainText } from '../../../lib/messageFormat';
import type { CommunityMessage } from '../../../types/community';
import WavingHandIllustration from './WavingHandIllustration';

const CLOSE = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-slate cursor-pointer hover:bg-white';

export const PinnedBar: React.FC<{ message: CommunityMessage; onOpen: () => void; onUnpin?: () => void }> = ({ message, onOpen, onUnpin }) => (
  <div className="shrink-0 flex items-center gap-2 pl-5 pr-3 py-1.5 bg-ld-cloud border-0 border-b border-solid border-ld-frost/60">
    <Pin size={14} className="shrink-0 text-ld-violet" aria-hidden="true" />
    <button type="button" onClick={onOpen} className="flex-1 min-w-0 min-h-9 truncate border-none bg-transparent p-0 text-left text-[13px] text-ld-graphite cursor-pointer">
      <span className="sr-only">Pesan di-pin, buka: </span>
      <strong className="font-semibold text-ld-onyx">{message.author.name}</strong> · {plainText(message.body)}
    </button>
    {onUnpin && <button type="button" onClick={onUnpin} className={CLOSE} aria-label="Lepas pin" title="Lepas pin"><X size={14} /></button>}
  </div>
);

// Phones: a band touching the top, left and right edges. Wider screens: an
// inset card with everything on one row.
export const WelcomeCard: React.FC<{ onIntroduce: () => void; onClose: () => void }> = ({ onIntroduce, onClose }) => (
  <section aria-label="Sambutan" className="shrink-0 flex items-start sm:items-center gap-3 border-0 border-b border-solid border-ld-lavender bg-ld-lilac/50 py-3 pl-4 pr-1.5 sm:mx-5 sm:mt-3 sm:rounded-lg sm:border sm:py-2 sm:pl-3">
    <WavingHandIllustration className="w-9 h-9 shrink-0" />
    <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
      <div className="flex-1 min-w-0">
        <p className="m-0 text-sm font-semibold leading-snug text-ld-onyx">Selamat datang di Mentor.QA Community!</p>
        <p className="m-0 mt-0.5 text-[13px] leading-snug text-ld-slate">Mulai dengan perkenalan: background kamu dan yang ingin didiskusikan.</p>
      </div>
      <button type="button" onClick={onIntroduce} className="self-start sm:self-auto shrink-0 min-h-9 px-3 rounded-lg border-none bg-ld-violet hover:bg-[#1f87e6] text-white text-[13px] font-medium cursor-pointer">
        Tulis perkenalan
      </button>
    </div>
    <button type="button" onClick={onClose} className={CLOSE} aria-label="Tutup sambutan"><X size={14} /></button>
  </section>
);
