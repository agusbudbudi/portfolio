import React, { useState } from 'react';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { CARD_ACTION_PRIMARY } from '../../admin/components/shared/DashboardCardHeader';
import PaymentMethodPicker from '../../portfolio-review/components/PaymentMethodPicker';
import ProofDropzone from '../../portfolio-review/components/ProofDropzone';
import { PAYMENT_PROOF_MAX_BYTES, PAYMENT_PROOF_TYPES } from '../../../lib/portfolioReview';
import type { ReviewPaymentMethod } from '../../../types/portfolioReview';

// Manual transfer: pick a method (bank / e-wallet / QRIS from the review
// settings), upload the proof, name the sender. Shared by Portfolio Review and
// orders; the caller does the upload and the follow-up (snackbar, analytics).

interface Props {
  methods: ReviewPaymentMethod[];
  price: number;
  /** Deadline / what happens next, above the methods. */
  intro: React.ReactNode;
  /** Cancellation note under the form. */
  footnote?: React.ReactNode;
  onSubmit: (methodId: string, file: File, sender: string) => Promise<void>;
  id?: string;
}

const ManualTransferForm: React.FC<Props> = ({ methods, price, intro, footnote, onSubmit, id }) => {
  const user = useAdminAuthStore((s) => s.user);
  const [methodId, setMethodId] = useState(methods[0]?.id ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [sender, setSender] = useState(user?.name ?? '');
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = (f: File | undefined) => {
    setFileError(null);
    if (!f) return;
    if (!PAYMENT_PROOF_TYPES.includes(f.type)) { setFileError('File harus JPG, PNG, WebP atau PDF.'); return; }
    if (f.size > PAYMENT_PROOF_MAX_BYTES) { setFileError('Ukuran file maksimal 2 MB.'); return; }
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setFileError('Pilih file bukti transfer.'); return; }
    setBusy(true);
    try {
      await onSubmit(methodId, file, sender);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form id={id} onSubmit={submit} className="flex flex-col gap-4">
      <p className="m-0 text-sm text-ld-slate">{intro}</p>
      <PaymentMethodPicker methods={methods} selectedId={methodId} onSelect={setMethodId} price={price} />
      <ProofDropzone file={file} error={fileError} onPick={pick} onClear={() => { setFile(null); setFileError(null); }} />
      <label className="block">
        <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Nama pengirim <span className="text-red-600" aria-hidden="true">*</span></span>
        <input
          value={sender}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          onChange={(e) => setSender(e.target.value)}
          className="w-full box-border h-11 px-3.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15"
        />
        <span className="block mt-1.5 text-xs text-ld-slate">Sesuai nama di rekening atau e-wallet yang kamu pakai, supaya admin mudah mencocokkan transfer.</span>
      </label>
      {footnote && <p className="m-0 text-xs text-ld-slate leading-relaxed">{footnote}</p>}
      <button type="submit" className={`${CARD_ACTION_PRIMARY} justify-center`} disabled={busy || !methodId}>{busy ? 'Mengirim…' : 'Kirim bukti transfer'}</button>
    </form>
  );
};

export default ManualTransferForm;
