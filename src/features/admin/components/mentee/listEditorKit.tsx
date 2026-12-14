import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, Plus, Trash2 } from 'lucide-react';
import { confirmAction } from '../../../../store/useConfirmStore';

// Building blocks for the portfolio list editors (experience, projects, …):
// entries collapse to a one-line summary so a long list stays scannable,
// one entry is open at a time, a new entry opens straight away and an entry
// with errors opens itself after a save attempt. State helpers live in
// listEditorState.ts.

export const LIST_INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx placeholder:text-ld-fog focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac disabled:bg-ld-cloud disabled:text-ld-fog';

interface EntryCardProps {
  /** Summary line; falls back to `placeholderTitle` while empty. */
  title: string;
  placeholderTitle: string;
  subtitle?: React.ReactNode;
  /** Logo / photo / thumbnail at the start of the summary row. */
  media?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  hasError?: boolean;
  /** Ask before deleting when the entry already has content. */
  confirmRemove?: boolean;
  noun: string;
  onRemove: () => void;
  /** Reorder buttons; `index`/`count` disable them at the ends. */
  onMove?: (delta: -1 | 1) => void;
  index?: number;
  count?: number;
  children: React.ReactNode;
}

const ICON_BTN = 'w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border-none bg-transparent cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed';

export const EntryCard: React.FC<EntryCardProps> = ({
  title, placeholderTitle, subtitle, media, open, onToggle, hasError, confirmRemove, noun, onRemove, onMove, index = 0, count = 0, children,
}) => {
  const remove = async () => {
    if (confirmRemove && !(await confirmAction({
      title: `Hapus ${noun} ini?`,
      description: `"${title || placeholderTitle}" akan dihapus dari portfolio setelah kamu menyimpan.`,
      confirmLabel: 'Hapus',
      variant: 'danger',
    }))) return;
    onRemove();
  };

  return (
    <div className={`rounded-xl border bg-white transition-colors ${hasError ? 'border-red-200' : open ? 'border-ld-violet/40 shadow-[0_0_0_3px_rgba(59,158,255,0.12)]' : 'border-ld-frost'}`}>
      <div className="flex items-center gap-3 pl-3.5 pr-2 py-2.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-center gap-3 p-0 border-none bg-transparent text-left cursor-pointer"
        >
          {media}
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-sm font-semibold ${title ? 'text-ld-onyx' : 'text-ld-steel'}`}>{title || placeholderTitle}</span>
            {(subtitle || hasError) && (
              <span className={`block truncate text-xs mt-0.5 ${hasError ? 'text-red-600' : 'text-ld-steel'}`}>
                {hasError ? <span className="inline-flex items-center gap-1"><CircleAlert size={12} /> Ada isian yang perlu dicek</span> : subtitle}
              </span>
            )}
          </span>
          <ChevronDown size={16} className={`shrink-0 text-ld-fog transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <span className="flex items-center">
          {onMove && count > 1 && (
            <>
              <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Pindahkan ${noun} ke atas`} className={`${ICON_BTN} text-ld-fog hover:text-ld-violet hover:bg-ld-cloud`}>
                <ArrowUp size={15} />
              </button>
              <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Pindahkan ${noun} ke bawah`} className={`${ICON_BTN} text-ld-fog hover:text-ld-violet hover:bg-ld-cloud`}>
                <ArrowDown size={15} />
              </button>
            </>
          )}
          <button type="button" onClick={remove} aria-label={`Hapus ${noun}`} className={`${ICON_BTN} text-ld-fog hover:text-red-500 hover:bg-red-50`}>
            <Trash2 size={15} />
          </button>
        </span>
      </div>
      {open && <div className="px-4 pb-4 pt-3 border-t border-ld-frost">{children}</div>}
    </div>
  );
};

/** Summary-row media: the uploaded logo / photo / cover, else the section's brand icon (40px, own tile). */
export const EntryMedia: React.FC<{ src?: string; icon: React.ReactNode; fit?: 'cover' | 'contain'; wide?: boolean }> = ({ src, icon, fit = 'cover', wide = false }) =>
  src ? (
    <span className={`${wide ? 'w-[60px]' : 'w-10'} h-10 shrink-0 rounded-[10px] overflow-hidden border border-ld-frost bg-white flex items-center justify-center`}>
      <img src={src} alt="" className={`w-full h-full ${fit === 'contain' ? 'object-contain p-1' : 'object-cover'}`} />
    </span>
  ) : (
    <span className="shrink-0 flex">{icon}</span>
  );

/** Full-width dashed "add" button under a list. */
export const AddEntryButton: React.FC<{ label: string; onAdd: () => void; className?: string }> = ({ label, onAdd, className = '' }) => (
  <button
    type="button"
    onClick={onAdd}
    className={`w-full flex items-center justify-center gap-2 h-12 rounded-xl border-[1.5px] border-dashed border-ld-ash bg-white text-sm font-medium text-ld-violet hover:border-ld-violet hover:bg-ld-lilac/30 cursor-pointer transition-colors ${className}`}
  >
    <Plus size={16} /> {label}
  </button>
);

/** Shown instead of an empty list: illustration, one line of guidance, one add button. */
export const EmptyList: React.FC<{ art: React.ReactNode; title: string; text: React.ReactNode; addLabel?: string; onAdd?: () => void }> = ({ art, title, text, addLabel, onAdd }) => (
  <div className="rounded-xl border border-ld-frost bg-gradient-to-b from-ld-cloud/70 to-white px-5 pt-6 pb-7 flex flex-col items-center text-center">
    {art}
    <p className="m-0 mt-4 text-[15px] font-semibold text-ld-onyx">{title}</p>
    <p className="m-0 mt-1.5 mx-auto max-w-md text-[13px] leading-relaxed text-ld-slate">{text}</p>
    {addLabel && onAdd && (
      <button
        type="button"
        onClick={onAdd}
        className="mt-5 inline-flex items-center gap-1.5 h-11 px-5 rounded-lg border-none bg-ld-midnight text-white text-[15px] font-medium cursor-pointer hover:bg-ld-onyx transition-colors"
      >
        <Plus size={16} /> {addLabel}
      </button>
    )}
  </div>
);

/** Collapsed group of optional fields; opens by itself when any of them is filled. */
export const OptionalDetails: React.FC<{
  summary: string;
  filled?: boolean;
  /** Keep it open (e.g. a required field inside has an error). */
  forceOpen?: boolean;
  /** Label after the summary; defaults to "(opsional)". */
  note?: string;
  children: React.ReactNode;
}> = ({ summary, filled = false, forceOpen = false, note = '(opsional)', children }) => {
  const [userOpen, setOpen] = useState(filled);
  const open = userOpen || forceOpen;
  return (
    <div className="rounded-lg bg-ld-cloud/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 border-none bg-transparent text-left text-xs font-medium text-ld-graphite cursor-pointer"
      >
        <span>{summary} {note && <span className="font-normal text-ld-steel">{note}</span>}</span>
        <ChevronDown size={15} className={`shrink-0 text-ld-fog transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3.5 pb-3.5">{children}</div>}
    </div>
  );
};

/** Tip + character count under a textarea. */
export const TextHint: React.FC<{ tip?: string; length: number; recommended?: number }> = ({ tip, length, recommended }) => (
  <span className="flex justify-between gap-3 mt-1.5 text-[11px] text-ld-fog">
    <span>{tip}</span>
    <span className={`shrink-0 tabular-nums ${recommended && length > recommended ? 'text-amber-600' : ''}`}>
      {length}{recommended ? ` / ${recommended}` : ''} karakter
    </span>
  </span>
);

/** Small heading inside an entry, separating groups of fields. */
export const FieldGroupLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-steel">{children}</p>
);


/** Text input with a leading icon or fixed prefix (e.g. "github.com/"). */
export const AffixInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { icon?: React.ReactNode; prefix?: string; invalid?: boolean }> = ({ icon, prefix, invalid, className = '', ...input }) => (
  <div className={`flex items-stretch rounded-lg border bg-white overflow-hidden focus-within:border-ld-violet focus-within:ring-2 focus-within:ring-ld-lilac ${invalid ? 'border-red-300' : 'border-ld-frost'} ${className}`}>
    {icon && <span className="flex items-center pl-3.5 text-ld-fog shrink-0">{icon}</span>}
    {prefix && <span className="flex items-center px-3 bg-ld-cloud border-r border-ld-frost text-sm text-ld-steel whitespace-nowrap shrink-0">{prefix}</span>}
    <input {...input} className={`flex-1 min-w-0 ${icon ? 'pl-2.5' : 'pl-3.5'} pr-3.5 py-2.5 border-none bg-transparent text-sm text-ld-onyx placeholder:text-ld-fog focus:outline-none`} />
  </div>
);
