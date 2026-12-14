import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { PANEL_CLASS, TRIGGER_CLASS, useAnchoredPanel } from './useAnchoredPanel';

// Month + year picker for "YYYY-MM" values (work, study and certificate
// dates), replacing the native <input type="month">, which looks different in
// every browser and isn't supported by Safari desktop. Same look as the
// booking DateField: year header with chevron buttons, 3×4 month grid, Sky
// Blue selection. The panel is portalled like Select so cards don't clip it.

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const PANEL_H = 300;

const parse = (v?: string): { y: number; m: number } | null => {
  const match = /^(\d{4})-(\d{2})$/.exec(v ?? '');
  return match ? { y: Number(match[1]), m: Number(match[2]) - 1 } : null;
};
const toValue = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;

interface MonthPickerProps {
  /** "YYYY-MM" or "". */
  value: string;
  onChange: (value: string) => void;
  /** Earliest / latest selectable month, "YYYY-MM". */
  min?: string;
  max?: string;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  /** Offer "Hapus" (clear) in the panel. */
  clearable?: boolean;
  'aria-label'?: string;
}

const NAV_BTN =
  'w-8 h-8 flex items-center justify-center rounded-lg border bg-white border-ld-ash text-ld-slate hover:border-ld-violet hover:text-ld-violet cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-default disabled:hover:border-ld-ash disabled:hover:text-ld-slate';

const MonthPicker: React.FC<MonthPickerProps> = ({
  value, onChange, min, max, placeholder = 'Pilih bulan', invalid = false, disabled = false, clearable = false,
  'aria-label': ariaLabel,
}) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = parse(value);
  const now = new Date();
  const [year, setYear] = useState(selected?.y ?? now.getFullYear());
  const minP = parse(min);
  const maxP = parse(max) ?? { y: now.getFullYear() + 5, m: 11 };

  const close = useCallback(() => setOpen(false), []);
  const { pos, place } = useAnchoredPanel({ open, triggerRef, panelRef, panelHeight: PANEL_H, onOutsideClick: close });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = () => {
    if (disabled) return;
    if (!open) {
      setYear(selected?.y ?? now.getFullYear());
      place();
    }
    setOpen((v) => !v);
  };

  const outOfRange = (y: number, m: number) =>
    (minP && (y < minP.y || (y === minP.y && m < minP.m))) || y > maxP.y || (y === maxP.y && m > maxP.m);

  const pick = (m: number) => {
    onChange(toValue(year, m));
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={`${TRIGGER_CLASS} flex items-center gap-2.5 text-left cursor-pointer ${invalid ? 'border-red-300' : open ? 'border-ld-violet ring-2 ring-ld-lilac' : 'border-ld-frost'}`}
      >
        <Calendar size={16} className="shrink-0 text-ld-fog" />
        <span className={`flex-1 truncate ${selected ? 'text-ld-onyx' : 'text-ld-fog'}`}>
          {selected ? `${MONTHS_LONG[selected.m]} ${selected.y}` : placeholder}
        </span>
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Pilih bulan dan tahun"
          className={`${PANEL_CLASS} fixed p-3`}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: Math.max(pos.width, 264) }}
        >
          <div className="flex items-center justify-between mb-3">
            <button type="button" className={NAV_BTN} onClick={() => setYear((y) => y - 1)} disabled={!!minP && year <= minP.y} aria-label="Tahun sebelumnya">
              <ChevronLeft size={15} />
            </button>
            <span className="text-sm font-semibold text-ld-onyx tabular-nums">{year}</span>
            <button type="button" className={NAV_BTN} onClick={() => setYear((y) => y + 1)} disabled={year >= maxP.y} aria-label="Tahun berikutnya">
              <ChevronRight size={15} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS_SHORT.map((label, m) => {
              const isSelected = selected?.y === year && selected.m === m;
              const isNow = now.getFullYear() === year && now.getMonth() === m;
              const off = outOfRange(year, m);
              return (
                <button
                  key={label}
                  type="button"
                  disabled={off}
                  onClick={() => pick(m)}
                  aria-pressed={isSelected}
                  aria-label={`${MONTHS_LONG[m]} ${year}`}
                  className={`h-10 rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default disabled:text-ld-ash disabled:border-transparent disabled:bg-transparent ${
                    isSelected
                      ? 'bg-ld-violet border-ld-violet text-white font-semibold'
                      : isNow
                        ? 'bg-white border-ld-violet/50 text-ld-violet font-medium hover:bg-ld-lilac'
                        : 'bg-white border-transparent text-ld-graphite hover:bg-ld-lilac hover:text-ld-violet'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-ld-frost">
            {clearable && value ? (
              <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="p-0 border-none bg-transparent text-xs font-medium text-ld-steel hover:text-red-500 cursor-pointer">
                Hapus
              </button>
            ) : <span />}
            <button
              type="button"
              disabled={outOfRange(now.getFullYear(), now.getMonth())}
              onClick={() => { setYear(now.getFullYear()); onChange(toValue(now.getFullYear(), now.getMonth())); setOpen(false); }}
              className="p-0 border-none bg-transparent text-xs font-medium text-ld-violet hover:underline cursor-pointer disabled:text-ld-ash disabled:no-underline disabled:cursor-default"
            >
              Bulan ini
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default MonthPicker;
