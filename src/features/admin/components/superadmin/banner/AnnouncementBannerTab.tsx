import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import TabToggle from '../../../../../components/common/TabToggle';
import ImageUploadField from '../ImageUploadField';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import { ApiError, ConflictError, apiGetAnnouncementBanner, apiPutAnnouncementBanner } from '../../../../../lib/adminApi';
import {
  BANNER_ANGLES, BANNER_LIMITS, BANNER_PRESETS, DEFAULT_BANNER, bannerBackground, bannerContrast, bannerState, normalizeHex,
  resolveTextTone, type BannerState,
} from '../../../../../lib/announcementBanner';
import type { AnnouncementBanner, AnnouncementBannerDocument, BannerTextTone } from '../../../../../types/announcementBanner';
import AnnouncementBannerView from '../../../../announcement-banner/AnnouncementBannerView';
import { useAnnouncementBannerStore } from '../../../../announcement-banner/announcementBannerStore';

// Admin › Marketing › Top Banner: the strip shown above the header on every
// page (src/features/announcement-banner). One document, saved whole (CAS on
// updatedAt). Live preview at the top follows the draft, desktop or phone.

const INPUT = 'w-full box-border h-10 px-3 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15';
const LABEL = 'block mb-1 text-xs font-medium text-ld-graphite';
const HINT = 'm-0 mt-1 text-[11px] text-ld-fog';

const STATE_LABEL: Record<BannerState, { text: string; className: string }> = {
  live: { text: 'Sedang tayang', className: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  scheduled: { text: 'Terjadwal', className: 'bg-sky-50 text-sky-700 border-sky-100' },
  ended: { text: 'Jadwal berakhir', className: 'bg-amber-50 text-amber-800 border-amber-100' },
  incomplete: { text: 'Judul belum diisi', className: 'bg-amber-50 text-amber-800 border-amber-100' },
  hidden: { text: 'Disembunyikan', className: 'bg-ld-cloud text-ld-slate border-ld-frost' },
};

/** ISO → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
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

const Switch: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ld-violet ${checked ? 'bg-ld-violet' : 'bg-ld-ash'}`}
  >
    <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
  </button>
);

const Counter: React.FC<{ value?: string; max: number }> = ({ value, max }) => (
  <span className={`text-[11px] tabular-nums ${(value?.length ?? 0) > max ? 'text-red-500' : 'text-ld-fog'}`}>{value?.length ?? 0}/{max}</span>
);

const ColorField: React.FC<{ label: string; value: string; onChange: (hex: string) => void }> = ({ label, value, onChange }) => {
  // Typed text while editing; null = show the saved value.
  const [editing, setEditing] = useState<string | null>(null);
  const text = editing ?? value;
  return (
    <div>
      <span className={LABEL}>{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative w-10 h-10 shrink-0 rounded-lg border border-ld-frost overflow-hidden cursor-pointer" style={{ background: value }}>
          <span className="sr-only">Pilih {label.toLowerCase()}</span>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        </label>
        <input
          className={`${INPUT} font-mono uppercase`}
          value={text}
          maxLength={7}
          aria-label={`${label}, kode hex`}
          onChange={(e) => {
            setEditing(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex && e.target.value.replace('#', '').length === 6) onChange(hex);
          }}
          onBlur={() => {
            const hex = normalizeHex(text);
            if (hex) onChange(hex);
            setEditing(null);
          }}
        />
      </div>
    </div>
  );
};

const AnnouncementBannerTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const replaceLive = useAnnouncementBannerStore((s) => s.replace);
  const [loaded, setLoaded] = useState<AnnouncementBannerDocument | null>(null);
  const [draft, setDraft] = useState<AnnouncementBanner | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');

  const load = () => {
    setLoadError(null);
    apiGetAnnouncementBanner()
      .then((doc) => { setLoaded(doc); setDraft({ ...DEFAULT_BANNER, ...doc.banner }); })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Gagal memuat banner.'));
  };
  useEffect(load, []);

  const dirty = useMemo(() => !!draft && !!loaded && JSON.stringify(draft) !== JSON.stringify({ ...DEFAULT_BANNER, ...loaded.banner }), [draft, loaded]);

  if (loadError) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <p className="m-0 text-sm text-red-500">{loadError}</p>
        <button type="button" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5`} onClick={load}><RefreshCw size={14} />Coba lagi</button>
      </div>
    );
  }
  if (!draft || !loaded) return <LoadingState label="Memuat banner" />;

  const set = (patch: Partial<AnnouncementBanner>) => setDraft({ ...draft, ...patch });
  const state = bannerState(draft);
  const pill = STATE_LABEL[state];
  const tone = resolveTextTone(draft);
  const contrast = bannerContrast(draft, tone);
  const activePreset = BANNER_PRESETS.find((p) => p.from === draft.colorFrom && p.to === draft.colorTo)?.id;
  const solid = draft.colorFrom === draft.colorTo;

  const save = async () => {
    if (!token) return;
    setSaving(true);
    setErrors([]);
    try {
      const doc = await apiPutAnnouncementBanner(draft, loaded.updatedAt, token);
      setLoaded(doc);
      setDraft({ ...DEFAULT_BANNER, ...doc.banner });
      replaceLive(doc);
      showSnackbar('Banner tersimpan. Pengunjung melihatnya dalam ±1 menit.', 'success');
    } catch (err) {
      if (err instanceof ConflictError) {
        const current = err.current as AnnouncementBannerDocument;
        setLoaded(current);
        setDraft({ ...DEFAULT_BANNER, ...current.banner });
        showSnackbar('Banner diubah admin lain. Data terbaru dimuat, ulangi perubahanmu.', 'error');
      } else {
        if (err instanceof ApiError && err.errors?.length) setErrors(err.errors);
        showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      {/* Preview */}
      <Section
        title="Pratinjau"
        description="Tampil di atas header di semua halaman. Link di pratinjau tidak bisa diklik."
        actions={(
          <TabToggle
            label="Ukuran pratinjau"
            value={device}
            onChange={setDevice}
            animate={false}
            options={[{ value: 'desktop', label: 'Desktop' }, { value: 'phone', label: 'HP' }]}
          />
        )}
      >
        <div className="rounded-xl border border-ld-frost bg-ld-cloud p-3 md:p-4 overflow-hidden">
          <div className={`mx-auto overflow-hidden rounded-lg border border-ld-frost bg-white shadow-sm transition-[max-width] duration-300 ${device === 'phone' ? 'max-w-[375px]' : 'max-w-full'}`}>
            {draft.title.trim() ? (
              <AnnouncementBannerView banner={draft} preview onClose={() => {}} />
            ) : (
              <div className="min-h-10 flex items-center justify-center text-xs text-ld-fog" style={{ background: bannerBackground(draft) }}>
                <span className="px-2 py-0.5 rounded bg-white/80">Isi judul untuk melihat banner</span>
              </div>
            )}
            <div className="h-12 flex items-center gap-2 px-4 border-b border-ld-frost">
              <img src="/shared/img/mentor-logo-96.webp" alt="" width={20} height={20} className="w-5 h-5" />
              <span className="text-xs font-semibold text-ld-graphite">Mentor.QA</span>
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-ld-fog">
                {device === 'phone' ? <Smartphone size={12} /> : <Monitor size={12} />} Header situs
              </span>
            </div>
            <div className="h-16 bg-gradient-to-b from-ld-cloud to-white" />
          </div>
        </div>
      </Section>

      {/* Status */}
      <Section title="Tampilkan banner" description="Matikan untuk menyembunyikan banner tanpa menghapus isinya.">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Switch checked={draft.enabled} onChange={(v) => set({ enabled: v })} label="Tampilkan banner" />
            <span className="text-sm font-medium text-ld-onyx">{draft.enabled ? 'Tampil' : 'Disembunyikan'}</span>
          </div>
          <span className={`px-2.5 py-1 rounded-full border text-xs font-medium ${pill.className}`}>{pill.text}</span>
        </div>
        <p className={HINT}>Pengunjung yang menutup banner (tombol X) akan melihatnya lagi setiap kali kamu menyimpan perubahan.</p>
      </Section>

      {/* Content */}
      <Section title="Konten" description="Ikon, judul, subjudul dan link ajakan.">
        <div className="grid gap-4 md:grid-cols-[260px_1fr]">
          <ImageUploadField
            label="Ikon banner"
            value={draft.iconUrl}
            onChange={(url) => set({ iconUrl: url })}
            feature="banner"
            maxWidth={480}
            objectFit="contain"
            ratioHint="Latar transparan (PNG/WEBP). Tinggi tampil 40px (setinggi banner, tanpa padding), lebar mengikuti rasio"
          />
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between"><label htmlFor="bn-title" className={LABEL}>Judul</label><Counter value={draft.title} max={BANNER_LIMITS.title} /></div>
              <input id="bn-title" className={INPUT} value={draft.title} placeholder="Promo Akhir Tahun: semua QA Course gratis" onChange={(e) => set({ title: e.target.value })} />
            </div>
            <div>
              <div className="flex items-center justify-between"><label htmlFor="bn-sub" className={LABEL}>Subjudul (opsional)</label><Counter value={draft.subtitle} max={BANNER_LIMITS.subtitle} /></div>
              <input id="bn-sub" className={INPUT} value={draft.subtitle ?? ''} placeholder="Berlaku sampai 31 Desember" onChange={(e) => set({ subtitle: e.target.value || undefined })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,200px)_1fr]">
              <div>
                <div className="flex items-center justify-between"><label htmlFor="bn-cta" className={LABEL}>Teks link</label><Counter value={draft.ctaLabel} max={BANNER_LIMITS.ctaLabel} /></div>
                <input id="bn-cta" className={INPUT} value={draft.ctaLabel ?? ''} placeholder="Lihat promo" onChange={(e) => set({ ctaLabel: e.target.value || undefined })} />
              </div>
              <div>
                <label htmlFor="bn-url" className={LABEL}>URL link</label>
                <input id="bn-url" className={INPUT} value={draft.ctaUrl ?? ''} placeholder="/courses atau https://…" onChange={(e) => set({ ctaUrl: e.target.value || undefined })} />
                <p className={HINT}>Path (/courses) dibuka di tab yang sama, link https:// di tab baru. Kosongkan keduanya untuk banner tanpa link.</p>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Colours */}
      <Section
        title="Warna"
        description="Gradasi dari dua warna. Samakan keduanya untuk warna solid."
        actions={(
          <button type="button" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5`} onClick={() => set({ colorFrom: draft.colorTo, colorTo: draft.colorFrom })}>
            <ArrowLeftRight size={14} aria-hidden="true" />Tukar warna
          </button>
        )}
      >
        <div className="flex flex-col gap-5">
          <div>
            <span className={LABEL}>Preset</span>
            <div className="flex flex-wrap gap-2">
              {BANNER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.label}
                  aria-label={`Preset ${p.label}`}
                  aria-pressed={activePreset === p.id}
                  onClick={() => set({ colorFrom: p.from, colorTo: p.to })}
                  className={`w-16 h-9 rounded-lg cursor-pointer border-2 transition-shadow ${activePreset === p.id ? 'border-ld-violet shadow-[0_0_0_3px_rgba(37,144,255,0.2)]' : 'border-white shadow-[0_0_0_1px_var(--color-ld-frost)]'}`}
                  style={{ background: p.from === p.to ? p.from : `linear-gradient(90deg, ${p.from}, ${p.to})` }}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ColorField label="Warna kiri" value={draft.colorFrom} onChange={(hex) => set({ colorFrom: hex })} />
            <ColorField label="Warna kanan" value={draft.colorTo} onChange={(hex) => set({ colorTo: hex })} />
            <div>
              <span className={LABEL}>Arah gradasi</span>
              <Select
                aria-label="Arah gradasi"
                className={INPUT}
                disabled={solid}
                value={String(draft.angle)}
                onChange={(v) => set({ angle: Number(v) })}
                options={BANNER_ANGLES.map((a) => ({ value: String(a.value), label: a.label }))}
              />
            </div>
            <div>
              <span className={LABEL}>Warna teks</span>
              <Select
                aria-label="Warna teks"
                className={INPUT}
                value={draft.textTone}
                onChange={(v) => set({ textTone: v as BannerTextTone })}
                options={[
                  { value: 'auto', label: `Otomatis (${resolveTextTone({ ...draft, textTone: 'auto' }) === 'light' ? 'putih' : 'gelap'})` },
                  { value: 'light', label: 'Putih' },
                  { value: 'dark', label: 'Gelap' },
                ]}
              />
            </div>
          </div>
          <p className={`m-0 text-xs ${contrast >= 4.5 ? 'text-ld-slate' : 'text-amber-700'}`}>
            Kontras teks {contrast.toFixed(1)}:1{contrast >= 4.5 ? ', mudah dibaca.' : '. Di bawah 4.5:1, teks bisa sulit dibaca. Coba warna lebih gelap/terang atau ganti warna teks.'}
          </p>
        </div>
      </Section>

      {/* Schedule */}
      <Section title="Jadwal tayang (opsional)" description="Banner otomatis muncul dan hilang sesuai waktu ini. Kosongkan untuk tayang terus selama toggle aktif.">
        <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
          <div>
            <label htmlFor="bn-start" className={LABEL}>Mulai tayang</label>
            <input id="bn-start" type="datetime-local" className={INPUT} value={toLocalInput(draft.startsAt)} onChange={(e) => set({ startsAt: fromLocalInput(e.target.value) })} />
          </div>
          <div>
            <label htmlFor="bn-end" className={LABEL}>Selesai tayang</label>
            <input id="bn-end" type="datetime-local" className={INPUT} value={toLocalInput(draft.endsAt)} onChange={(e) => set({ endsAt: fromLocalInput(e.target.value) })} />
          </div>
        </div>
        <p className={HINT}>Waktu mengikuti zona waktu perangkatmu.</p>
      </Section>

      {errors.length > 0 && (
        <ul role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800 list-disc">
          {errors.map((e) => <li key={e} className="ml-3">{e}</li>)}
        </ul>
      )}

      <div className="fixed bottom-0 right-0 left-0 lg:left-56 z-30 flex items-center justify-between gap-3 border-t border-ld-frost bg-white/95 backdrop-blur px-4 md:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(16,24,40,0.12)]">
        <span className="text-xs text-ld-slate hidden sm:inline">{dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan tersimpan.'}</span>
        <div className="flex gap-2 w-full sm:w-auto">
          {dirty && (
            <button type="button" className={`${ADMIN_BTN_SECONDARY} flex-1 sm:flex-none`} onClick={() => setDraft({ ...DEFAULT_BANNER, ...loaded.banner })}>Batalkan</button>
          )}
          <button type="button" className={`${ADMIN_BTN_PRIMARY} flex-1 sm:flex-none`} disabled={saving || !dirty} onClick={save}>{saving ? 'Menyimpan…' : 'Simpan banner'}</button>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBannerTab;
