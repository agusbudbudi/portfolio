import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Copy, ExternalLink, X } from 'lucide-react';
import { GlassBankIcon, GlassFintechIcon, GlassQrisIcon, type GlassIconProps } from '../../../components/illustration/GlassProgramIcons';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../../hooks/useMediaQuery';
import { PAYMENT_METHOD_LABELS, formatRupiah } from '../../../lib/portfolioReview';
import type { PaymentMethodKind, ReviewPaymentMethod } from '../../../types/portfolioReview';

// Where the learner pays: the chosen method's details (account number with a
// copy button, or the static QRIS image) and "Ganti metode", which opens a
// modal listing every method the admin set up (bottom sheet on phones).

const KIND_ICON: Record<PaymentMethodKind, React.FC<GlassIconProps>> = {
  bank: GlassBankIcon,
  ewallet: GlassFintechIcon,
  qris: GlassQrisIcon,
};

const KIND_TILE = 'bg-[#f6fbff] ring-1 ring-[#e4f0fd]';

const MethodSummary: React.FC<{ method: ReviewPaymentMethod }> = ({ method }) => {
  const Icon = KIND_ICON[method.kind];
  return (
    <span className="flex items-center gap-3 min-w-0">
      <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${KIND_TILE}`}><Icon size={28} /></span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ld-onyx truncate">{method.name}</span>
        <span className="block text-xs text-ld-slate truncate">
          {PAYMENT_METHOD_LABELS[method.kind]}{method.kind !== 'qris' && method.accountName ? ` · a.n. ${method.accountName}` : ''}
        </span>
      </span>
    </span>
  );
};

const MethodModal: React.FC<{ methods: ReviewPaymentMethod[]; selectedId: string; onPick: (id: string) => void; onClose: () => void }> = ({ methods, selectedId, onPick, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const sheet = useIsMobileSheet();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-[1000] flex ${sheet ? 'items-end' : 'items-center justify-center p-4'}`}>
      <div className="absolute inset-0 bg-ld-midnight/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-method-title"
        className={`relative w-full bg-white shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] ${sheet ? 'rounded-t-2xl max-h-[85vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]' : 'max-w-md rounded-2xl'}`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-ld-frost">
          <h2 id="payment-method-title" className="m-0 text-base font-semibold text-ld-onyx">Pilih metode pembayaran</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="w-9 h-9 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-ld-cloud">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <fieldset className="m-0 p-4 border-none flex flex-col gap-2.5">
          <legend className="sr-only">Metode pembayaran</legend>
          {methods.map((m) => {
            const active = m.id === selectedId;
            return (
              <label key={m.id} className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-ld-violet ${active ? 'border-ld-violet bg-[#f5faff]' : 'border-ld-frost hover:border-ld-ash'}`}>
                <input type="radio" name="payment-method" className="sr-only" checked={active} onChange={() => { onPick(m.id); onClose(); }} />
                <span className="flex-1 min-w-0"><MethodSummary method={m} /></span>
                <span aria-hidden="true" className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ${active ? 'bg-ld-violet text-white' : 'border-2 border-ld-ash'}`}>
                  {active && <Check size={12} strokeWidth={3} />}
                </span>
              </label>
            );
          })}
        </fieldset>
      </div>
    </div>
  );
};

interface Props {
  methods: ReviewPaymentMethod[];
  selectedId: string;
  onSelect: (id: string) => void;
  price: number;
}

const PaymentMethodPicker: React.FC<Props> = ({ methods, selectedId, onSelect, price }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const method = methods.find((m) => m.id === selectedId) ?? methods[0];
  if (!method) return <p className="m-0 text-sm text-ld-fog">Belum ada metode pembayaran.</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-ld-cloud px-4 py-3">
        <span className="text-sm text-ld-slate">Nominal transfer</span>
        <span className="text-xl font-bold text-ld-onyx">{formatRupiah(price)}</span>
      </div>

      <div className="rounded-xl border border-ld-frost overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="w-full flex items-center justify-between gap-3 px-4 py-3 border-none bg-white text-left cursor-pointer hover:bg-ld-cloud/60 font-[inherit]"
        >
          <MethodSummary method={method} />
          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ld-violet shrink-0">
            {methods.length > 1 ? 'Ganti metode' : 'Detail'}<ChevronRight size={15} aria-hidden="true" />
          </span>
        </button>

        <div className="px-4 py-3.5 border-t border-ld-frost bg-white">
          {method.kind === 'qris' && method.imageUrl ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img src={method.imageUrl} alt={`QRIS ${method.name}`} className="w-48 h-48 object-contain rounded-lg border border-ld-frost bg-white p-2" />
              <div className="text-[13px] text-ld-slate leading-relaxed">
                <p className="m-0">Scan QRIS ini dari aplikasi bank atau e-wallet mana pun, lalu bayar sesuai nominal.</p>
                <a href={method.imageUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-ld-violet">
                  <ExternalLink size={14} aria-hidden="true" />Buka gambar QRIS
                </a>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 text-xs text-ld-slate">{method.kind === 'ewallet' ? 'Nomor e-wallet' : 'Nomor rekening'}</p>
                <p className="m-0 mt-0.5 text-lg font-semibold text-ld-onyx tracking-wide">{method.accountNumber}</p>
                <p className="m-0 text-xs text-ld-slate">a.n. {method.accountName}</p>
              </div>
              <button
                type="button"
                onClick={() => { navigator.clipboard?.writeText((method.accountNumber ?? '').replace(/[\s-]/g, '')).then(() => setCopied(true)).catch(() => {}); }}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-ld-frost bg-white text-[13px] font-medium text-ld-graphite cursor-pointer hover:bg-ld-cloud shrink-0"
              >
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          )}
        </div>
      </div>

      {open && <MethodModal methods={methods} selectedId={method.id} onPick={(id) => { onSelect(id); setCopied(false); }} onClose={() => setOpen(false)} />}
    </div>
  );
};

export default PaymentMethodPicker;
