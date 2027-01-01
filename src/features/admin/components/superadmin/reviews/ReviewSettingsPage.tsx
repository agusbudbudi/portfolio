import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { useAdminMentorStore } from '../../../../../store/useAdminMentorStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import Checkbox from '../../../../../components/common/Checkbox';
import Select from '../../../../../components/common/Select';
import LoadingState from '../../../../../components/common/LoadingState';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import { ConflictError, apiUploadImage } from '../../../../../lib/adminApi';
import { fetchSimulatorIndex } from '../../../../qa-simulator/lib/simulatorApi';
import { fetchReviewSettings, saveReviewSettings } from '../../../../portfolio-review/lib/portfolioReviewApi';
import {
  DEFAULT_MENTOR_QUOTA, PAYMENT_METHOD_KINDS, PAYMENT_METHOD_LABELS, PAYMENT_METHODS_MAX, formatRupiah, newItemId, reviewsOpen,
} from '../../../../../lib/portfolioReview';
import type { PaymentMethodKind, PortfolioReviewSettings, ReviewPaymentMethod } from '../../../../../types/portfolioReview';
import type { SimulatorProjectSummary } from '../../../../../types/qaSimulator';
import PersonAvatar from '../../../../portfolio-review/components/PersonAvatar';

// Admin › Review Portfolio › Pengaturan, one section under another:
// 1. Harga per project: rows of (simulator project, price); add any project
//    from the simulator index, so a new project only needs a price here.
// 2. Pembayaran online (Mayar): on/off; confirmed automatically, no proof.
//    Needs MAYAR_API_KEY + MAYAR_WEBHOOK_TOKEN on the deployment.
// 3. Metode pembayaran: bank accounts, e-wallets and static QRIS images; the
//    learner picks one in a modal when uploading the transfer proof.
// 3. Mentor: cards with photo; tick who takes reviews and set their quota.

const INPUT = 'w-full box-border h-10 px-3 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15';
const LABEL = 'block mb-1 text-xs font-medium text-ld-graphite';
const QRIS_MAX_BYTES = 2 * 1024 * 1024;
const QRIS_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { const r = String(reader.result ?? ''); resolve(r.slice(r.indexOf(',') + 1)); };
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

const Section: React.FC<{ title: string; description: string; actions?: React.ReactNode; children: React.ReactNode }> = ({ title, description, actions, children }) => (
  <section className={ADMIN_CARD}>
    <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
      <div className="min-w-0">
        <h2 className="m-0 text-sm font-semibold text-ld-onyx">{title}</h2>
        <p className="m-0 text-xs text-ld-slate">{description}</p>
      </div>
      {actions}
    </div>
    <div className={ADMIN_CARD_BODY}>{children}</div>
  </section>
);

// ---- 1. prices ------------------------------------------------------------------

const PricesSection: React.FC<{ draft: PortfolioReviewSettings; setDraft: (d: PortfolioReviewSettings) => void; projects: SimulatorProjectSummary[] }> = ({ draft, setDraft, projects }) => {
  const rows = Object.entries(draft.prices);
  const title = (id: string) => projects.find((p) => p.id === id)?.title ?? id;
  const unpriced = projects.filter((p) => !(p.id in draft.prices));
  const setPrice = (id: string, value: string) => setDraft({ ...draft, prices: { ...draft.prices, [id]: Number(value) || 0 } });
  const changeProject = (from: string, to: string) => {
    const prices: Record<string, number> = {};
    for (const [id, price] of Object.entries(draft.prices)) prices[id === from ? to : id] = price;
    setDraft({ ...draft, prices });
  };
  const remove = (id: string) => {
    const prices = { ...draft.prices };
    delete prices[id];
    setDraft({ ...draft, prices });
  };

  return (
    <Section
      title="Harga per project"
      description="Hanya project yang punya harga yang bisa diajukan review. Project simulator baru cukup ditambahkan di sini."
      actions={unpriced.length > 0 && (
        <button type="button" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5`} onClick={() => setDraft({ ...draft, prices: { ...draft.prices, [unpriced[0].id]: 49000 } })}>
          <Plus size={14} aria-hidden="true" />Tambah project
        </button>
      )}
    >
      {rows.length === 0 ? (
        <p className="m-0 text-sm text-ld-fog">Belum ada project yang dijual.</p>
      ) : (
        <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
          {rows.map(([id, price]) => (
            <li key={id} className="grid grid-cols-[minmax(0,1fr)_160px_40px] gap-2.5 items-end">
              <div className="block min-w-0">
                <span className={LABEL} aria-hidden="true">Project</span>
                <Select
                  aria-label="Project"
                  value={id}
                  onChange={(v) => changeProject(id, v)}
                  options={[
                    { value: id, label: title(id) },
                    ...unpriced.map((p) => ({ value: p.id, label: `${p.title}${p.status === 'coming-soon' ? ' (segera)' : ''}` })),
                  ]}
                  className={INPUT}
                />
              </div>
              <label className="block">
                <span className={LABEL}>Harga (Rp)</span>
                <input type="number" min={1000} step={1000} inputMode="numeric" className={INPUT} value={price || ''} onChange={(e) => setPrice(id, e.target.value)} />
              </label>
              <button type="button" aria-label={`Hapus harga ${title(id)}`} onClick={() => remove(id)} className="h-10 w-10 flex items-center justify-center rounded-lg border border-ld-frost bg-white text-ld-steel cursor-pointer hover:text-red-600">
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && <p className="m-0 mt-3 text-xs text-ld-slate">Contoh tampilan untuk mentee: {formatRupiah(rows[0][1] || 0)}, termasuk 1x revisi.</p>}
    </Section>
  );
};

// ---- 2. payment methods ----------------------------------------------------------

const MethodEditor: React.FC<{
  method: ReviewPaymentMethod; index: number; token: string;
  onChange: (m: ReviewPaymentMethod) => void; onRemove: () => void;
}> = ({ method, index, token, onChange, onRemove }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!QRIS_TYPES.includes(file.type)) { showSnackbar('Gambar QRIS harus PNG, JPG atau WebP.', 'error'); return; }
    if (file.size > QRIS_MAX_BYTES) { showSnackbar('Ukuran gambar QRIS maksimal 2 MB.', 'error'); return; }
    setUploading(true);
    try {
      const { url } = await apiUploadImage({ filename: file.name, contentType: file.type, dataBase64: await readAsBase64(file), feature: 'payment' }, token);
      onChange({ ...method, imageUrl: url });
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal mengunggah QRIS.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <li className="rounded-xl border border-ld-frost p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label={`Jenis metode ${index + 1}`} className="inline-flex p-0.5 rounded-lg bg-ld-cloud border border-ld-frost">
          {PAYMENT_METHOD_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={method.kind === kind}
              onClick={() => onChange({ id: method.id, kind, name: method.name })}
              className={`h-8 px-3 rounded-md border-none text-[13px] cursor-pointer ${method.kind === kind ? 'bg-white text-ld-onyx font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.08)]' : 'bg-transparent text-ld-slate'}`}
            >
              {PAYMENT_METHOD_LABELS[kind]}
            </button>
          ))}
        </div>
        <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border-none bg-transparent text-[13px] text-red-600 cursor-pointer hover:bg-red-50">
          <Trash2 size={14} aria-hidden="true" />Hapus
        </button>
      </div>

      <label className="block">
        <span className={LABEL}>{method.kind === 'bank' ? 'Nama bank' : method.kind === 'ewallet' ? 'Nama e-wallet' : 'Nama QRIS'}</span>
        <input
          className={INPUT}
          maxLength={40}
          value={method.name}
          placeholder={method.kind === 'bank' ? 'Misal: BCA' : method.kind === 'ewallet' ? 'Misal: GoPay' : 'Misal: QRIS Mentor.QA'}
          onChange={(e) => onChange({ ...method, name: e.target.value })}
        />
      </label>

      {method.kind === 'qris' ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="w-28 h-28 rounded-lg border border-ld-frost bg-ld-cloud flex items-center justify-center overflow-hidden">
            {method.imageUrl ? <img src={method.imageUrl} alt={`QRIS ${method.name}`} className="w-full h-full object-contain bg-white" /> : <ImagePlus size={22} className="text-ld-fog" aria-hidden="true" />}
          </span>
          <div className="flex flex-col gap-1.5">
            <label className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5 self-start ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
              {uploading ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}
              {method.imageUrl ? 'Ganti gambar QRIS' : 'Unggah gambar QRIS'}
              <input type="file" accept={QRIS_TYPES.join(',')} className="sr-only" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <span className="text-xs text-ld-slate">QRIS statis, PNG/JPG/WebP maks 2 MB. Gambar ini publik agar bisa di-scan mentee.</span>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={LABEL}>{method.kind === 'ewallet' ? 'Nomor e-wallet' : 'Nomor rekening'}</span>
            <input className={INPUT} inputMode="numeric" maxLength={40} value={method.accountNumber ?? ''} onChange={(e) => onChange({ ...method, accountNumber: e.target.value })} />
          </label>
          <label className="block">
            <span className={LABEL}>Atas nama</span>
            <input className={INPUT} maxLength={80} value={method.accountName ?? ''} onChange={(e) => onChange({ ...method, accountName: e.target.value })} />
          </label>
        </div>
      )}
    </li>
  );
};

const PaymentSection: React.FC<{ draft: PortfolioReviewSettings; setDraft: (d: PortfolioReviewSettings) => void; token: string }> = ({ draft, setDraft, token }) => {
  const update = (i: number, m: ReviewPaymentMethod) => setDraft({ ...draft, paymentMethods: draft.paymentMethods.map((x, j) => (j === i ? m : x)) });
  const add = (kind: PaymentMethodKind) => setDraft({ ...draft, paymentMethods: [...draft.paymentMethods, { id: newItemId(), kind, name: '' }] });
  const remove = async (i: number) => {
    const m = draft.paymentMethods[i];
    if ((m.name || m.accountNumber || m.imageUrl) && !(await confirmAction({ title: 'Hapus metode pembayaran?', description: `${m.name || PAYMENT_METHOD_LABELS[m.kind]} tidak lagi ditawarkan ke mentee setelah disimpan.`, confirmLabel: 'Hapus' }))) return;
    setDraft({ ...draft, paymentMethods: draft.paymentMethods.filter((_, j) => j !== i) });
  };
  return (
    <Section
      title="Metode pembayaran"
      description="Transfer manual: mentee memilih salah satu saat mengunggah bukti, admin mengecek. Boleh kosong kalau pembayaran online aktif."
      actions={draft.paymentMethods.length < PAYMENT_METHODS_MAX && (
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHOD_KINDS.map((kind) => (
            <button key={kind} type="button" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5`} onClick={() => add(kind)}>
              <Plus size={14} aria-hidden="true" />{PAYMENT_METHOD_LABELS[kind]}
            </button>
          ))}
        </div>
      )}
    >
      {draft.paymentMethods.length === 0 ? (
        <p className="m-0 text-sm text-ld-fog">Belum ada metode pembayaran. Tambahkan rekening bank, e-wallet atau QRIS.</p>
      ) : (
        <ul className="m-0 p-0 list-none flex flex-col gap-3">
          {draft.paymentMethods.map((m, i) => (
            <MethodEditor key={m.id} method={m} index={i} token={token} onChange={(next) => update(i, next)} onRemove={() => { void remove(i); }} />
          ))}
        </ul>
      )}
    </Section>
  );
};

// ---- 2. online payment ----------------------------------------------------------------

const OnlinePaymentSection: React.FC<{ draft: PortfolioReviewSettings; setDraft: (d: PortfolioReviewSettings) => void; available: boolean }> = ({ draft, setDraft, available }) => (
  <Section title="Pembayaran online (Mayar)" description="QRIS, virtual account dan e-wallet lewat halaman Mayar. Lunas terdeteksi otomatis, review langsung masuk antrian mentor tanpa cek bukti.">
    <div className="flex flex-col gap-3">
      <Checkbox checked={draft.onlinePayment} onChange={(on) => setDraft({ ...draft, onlinePayment: on })}>
        Tawarkan pembayaran online ke mentee
      </Checkbox>
      {!available && (
        <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          Belum aktif di server ini: isi env MAYAR_API_KEY, MAYAR_API_BASE dan MAYAR_WEBHOOK_TOKEN, lalu daftarkan URL webhook
          <span className="font-mono"> /api/payments/mayar/webhook/&lt;token&gt;</span> di Mayar. Sampai itu, mentee hanya melihat transfer manual.
        </p>
      )}
      {available && draft.onlinePayment && draft.paymentMethods.length > 0 && (
        <p className="m-0 text-xs text-ld-slate">Transfer manual tetap tersedia sebagai pilihan kedua.</p>
      )}
    </div>
  </Section>
);

// ---- 4. mentors --------------------------------------------------------------------

const MentorsSection: React.FC<{ draft: PortfolioReviewSettings; setDraft: (d: PortfolioReviewSettings) => void }> = ({ draft, setDraft }) => {
  const mentors = useAdminMentorStore((s) => s.mentors);
  const verified = useMemo(() => mentors.filter((m) => m.verificationStatus === 'verified'), [mentors]);
  const slot = (id: string) => draft.mentors.find((m) => m.mentorId === id);
  return (
    <Section title="Mentor yang menerima review" description="Kuota = jumlah review yang dibayar dan belum selesai sekaligus. Mentor harus terhubung ke akun login.">
      {verified.length === 0 ? (
        <p className="m-0 text-sm text-ld-fog">Belum ada mentor terverifikasi.</p>
      ) : (
        <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {verified.map((m) => {
            const s = slot(m.id);
            const canReview = !!m.userId;
            return (
              <li key={m.id} className={`rounded-xl border p-4 flex flex-col gap-3 transition-colors ${s ? 'border-ld-violet bg-[#f8fbff]' : 'border-ld-frost bg-white'}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <PersonAvatar name={m.name} src={m.avatar} size={48} />
                  <div className="min-w-0">
                    <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{m.name}</p>
                    <p className="m-0 text-xs text-ld-slate line-clamp-2">{m.bio}</p>
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-ld-frost/70">
                  <Checkbox
                    checked={!!s}
                    disabled={!canReview && !s}
                    onChange={(on) => setDraft({
                      ...draft,
                      mentors: on ? [...draft.mentors, { mentorId: m.id, quota: DEFAULT_MENTOR_QUOTA }] : draft.mentors.filter((x) => x.mentorId !== m.id),
                    })}
                  >
                    Menerima review
                  </Checkbox>
                  {s && (
                    <label className="flex items-center gap-1.5 text-xs text-ld-slate">
                      Kuota
                      <input
                        type="number"
                        min={1}
                        max={50}
                        className="w-16 h-8 px-2 rounded-md border border-ld-frost text-sm"
                        value={s.quota}
                        onChange={(e) => setDraft({ ...draft, mentors: draft.mentors.map((x) => (x.mentorId === m.id ? { ...x, quota: Number(e.target.value) } : x)) })}
                      />
                    </label>
                  )}
                </div>
                {!canReview && <p className="m-0 -mt-1 text-xs text-amber-700">Belum terhubung ke akun login, tidak bisa membuka antrian.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
};

// ---- page ------------------------------------------------------------------------------

const ReviewSettingsPage: React.FC<{ token: string }> = ({ token }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [draft, setDraft] = useState<PortfolioReviewSettings | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  const [projects, setProjects] = useState<SimulatorProjectSummary[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    fetchReviewSettings(token).then((r) => { setDraft(r.settings); setUpdatedAt(r.updatedAt); setOnlineAvailable(r.onlineAvailable); }).catch(() => setDraft(null));
    fetchSimulatorIndex().then((i) => setProjects(i.projects)).catch(() => {});
  }, [token]);

  if (!draft) return <LoadingState label="Memuat pengaturan" />;

  const save = async () => {
    setSaving(true);
    setErrors([]);
    try {
      const r = await saveReviewSettings(draft, updatedAt, token);
      setDraft(r.settings);
      setUpdatedAt(r.updatedAt);
      setOnlineAvailable(r.onlineAvailable);
      showSnackbar('Pengaturan review tersimpan.', 'success');
    } catch (err) {
      if (err instanceof ConflictError) {
        showSnackbar('Pengaturan diubah admin lain. Data terbaru dimuat, ulangi perubahanmu.', 'error');
        const current = err.current as { settings: PortfolioReviewSettings; updatedAt: string | null };
        setDraft(current.settings);
        setUpdatedAt(current.updatedAt);
      } else {
        const list = (err as { errors?: string[] }).errors;
        if (list?.length) setErrors(list);
        showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  // What learners get: online payment counts only once the server is configured.
  const open = reviewsOpen({ ...draft, onlinePayment: draft.onlinePayment && onlineAvailable });
  const ways = [draft.onlinePayment && onlineAvailable ? 'bayar online' : '', draft.paymentMethods.length > 0 ? `${draft.paymentMethods.length} metode transfer` : ''].filter(Boolean).join(' + ');
  return (
    <div className="flex flex-col gap-4 pb-24">
      <p className={`m-0 rounded-xl px-4 py-3 text-sm ${open ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-amber-50 text-amber-900 border border-amber-100'}`}>
        {open
          ? `Pengajuan review dibuka · ${Object.keys(draft.prices).length} project · ${ways} · ${draft.mentors.length} mentor.`
          : 'Pengajuan review belum dibuka: aktifkan pembayaran online atau tambahkan metode transfer, dan pilih minimal satu mentor.'}
      </p>
      <PricesSection draft={draft} setDraft={setDraft} projects={projects} />
      <OnlinePaymentSection draft={draft} setDraft={setDraft} available={onlineAvailable} />
      <PaymentSection draft={draft} setDraft={setDraft} token={token} />
      <MentorsSection draft={draft} setDraft={setDraft} />

      {errors.length > 0 && (
        <ul role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800 list-disc">
          {errors.map((e) => <li key={e} className="ml-3">{e}</li>)}
        </ul>
      )}

      {/* Always on screen: fixed to the viewport bottom across the main column (the admin sidebar is w-56 from lg). */}
      <div className="fixed bottom-0 right-0 left-0 lg:left-56 z-30 flex items-center justify-between gap-3 border-t border-ld-frost bg-white/95 backdrop-blur px-4 md:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(16,24,40,0.12)]">
        <span className="text-xs text-ld-slate hidden sm:inline">Perubahan berlaku untuk pengajuan baru setelah disimpan.</span>
        <button type="button" className={`${ADMIN_BTN_PRIMARY} w-full sm:w-auto`} disabled={saving} onClick={save}>{saving ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
      </div>
    </div>
  );
};

export default ReviewSettingsPage;
