import React, { useEffect, useMemo, useState } from 'react';
import { ImageIcon, RefreshCw } from 'lucide-react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import LoadingState from '../../../../../components/common/LoadingState';
import TabToggle from '../../../../../components/common/TabToggle';
import ImageUploadField from '../ImageUploadField';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from '../../shared/adminCard';
import { ApiError, ConflictError, apiGetPopupBanner, apiPutPopupBanner } from '../../../../../lib/adminApi';
import { DEFAULT_POPUP, POPUP_LIMITS, popupState, type PopupState } from '../../../../../lib/popupBanner';
import type { PopupBanner, PopupBannerDocument } from '../../../../../types/popupBanner';
import PopupBannerView from '../../../../popup-banner/PopupBannerView';
import { Counter, HINT, INPUT, LABEL, Section, Switch } from './bannerFormParts';
import { fromLocalInput, toLocalInput } from './bannerDates';

// Admin › Marketing › Popup Banner: the promo image shown once in a modal the
// first time someone opens the site (src/features/popup-banner). One document,
// saved whole (CAS on updatedAt). Preview at the top follows the draft.

const STATE_LABEL: Record<PopupState, { text: string; className: string }> = {
  live: { text: 'Sedang tayang', className: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  scheduled: { text: 'Terjadwal', className: 'bg-sky-50 text-sky-700 border-sky-100' },
  ended: { text: 'Jadwal berakhir', className: 'bg-amber-50 text-amber-800 border-amber-100' },
  incomplete: { text: 'Gambar belum diunggah', className: 'bg-amber-50 text-amber-800 border-amber-100' },
  hidden: { text: 'Disembunyikan', className: 'bg-ld-cloud text-ld-slate border-ld-frost' },
};

const PopupBannerTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [loaded, setLoaded] = useState<PopupBannerDocument | null>(null);
  const [draft, setDraft] = useState<PopupBanner | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');

  const load = () => {
    setLoadError(null);
    apiGetPopupBanner()
      .then((doc) => { setLoaded(doc); setDraft({ ...DEFAULT_POPUP, ...doc.popup }); })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Gagal memuat popup.'));
  };
  useEffect(load, []);

  const dirty = useMemo(() => !!draft && !!loaded && JSON.stringify(draft) !== JSON.stringify({ ...DEFAULT_POPUP, ...loaded.popup }), [draft, loaded]);

  if (loadError) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <p className="m-0 text-sm text-red-500">{loadError}</p>
        <button type="button" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5`} onClick={load}><RefreshCw size={14} />Coba lagi</button>
      </div>
    );
  }
  if (!draft || !loaded) return <LoadingState label="Memuat popup" />;

  const set = (patch: Partial<PopupBanner>) => setDraft({ ...draft, ...patch });
  const pill = STATE_LABEL[popupState(draft)];

  const save = async () => {
    if (!token) return;
    setSaving(true);
    setErrors([]);
    try {
      const doc = await apiPutPopupBanner(draft, loaded.updatedAt, token);
      setLoaded(doc);
      setDraft({ ...DEFAULT_POPUP, ...doc.popup });
      showSnackbar('Popup tersimpan. Pengunjung melihatnya dalam ±1 menit.', 'success');
    } catch (err) {
      if (err instanceof ConflictError) {
        const current = err.current as PopupBannerDocument;
        setLoaded(current);
        setDraft({ ...DEFAULT_POPUP, ...current.popup });
        showSnackbar('Popup diubah admin lain. Data terbaru dimuat, ulangi perubahanmu.', 'error');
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
      {/* Preview: a dimmed page with the popup on top, desktop or phone width */}
      <Section
        title="Pratinjau"
        description="Muncul sekali di tengah layar saat pengunjung pertama kali membuka situs. Link di pratinjau tidak bisa diklik."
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
          <div className={`relative mx-auto overflow-hidden rounded-lg border border-ld-frost bg-white transition-[max-width] duration-300 ${device === 'phone' ? 'max-w-[375px] h-[560px]' : 'max-w-full h-[480px]'}`}>
            {/* fake page under the overlay */}
            <div aria-hidden="true" className="absolute inset-0 flex flex-col">
              <div className="h-12 flex items-center gap-2 px-4 border-b border-ld-frost">
                <img src="/shared/img/mentor-logo-96.webp" alt="" width={20} height={20} className="w-5 h-5" />
                <span className="text-xs font-semibold text-ld-graphite">Mentor.QA</span>
              </div>
              <div className="flex-1 bg-gradient-to-b from-ld-lilac/60 to-white p-6 flex flex-col gap-3">
                <span className="block h-5 w-2/3 rounded bg-ld-frost" />
                <span className="block h-3 w-1/2 rounded bg-ld-frost" />
                <span className="block h-3 w-3/5 rounded bg-ld-frost" />
              </div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-ld-onyx/60 p-6">
              {draft.imageUrl ? (
                <PopupBannerView
                  popup={draft}
                  preview
                  onClose={() => {}}
                  maxWidth={device === 'phone' ? '300px' : '360px'}
                  maxHeight={device === 'phone' ? '460px' : '400px'}
                />
              ) : (
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/90 px-4 py-3 text-xs text-ld-slate">
                  <ImageIcon size={16} aria-hidden="true" /> Unggah gambar untuk melihat popup
                </span>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* Status */}
      <Section title="Tampilkan popup" description="Matikan untuk menyembunyikan popup tanpa menghapus isinya.">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Switch checked={draft.enabled} onChange={(v) => set({ enabled: v })} label="Tampilkan popup" />
            <span className="text-sm font-medium text-ld-onyx">{draft.enabled ? 'Tampil' : 'Disembunyikan'}</span>
          </div>
          <span className={`px-2.5 py-1 rounded-full border text-xs font-medium ${pill.className}`}>{pill.text}</span>
        </div>
        <p className={HINT}>
          Tiap pengunjung melihatnya satu kali. Setiap kali kamu menyimpan perubahan, popup tampil sekali lagi ke semua pengunjung.
          Tidak muncul di dashboard, login, onboarding, halaman legal, verifikasi sertifikat, dan portfolio pengguna.
        </p>
      </Section>

      {/* Content */}
      <Section title="Konten" description="Gambar promo dan tujuan saat gambar diklik.">
        <div className="grid gap-4 md:grid-cols-[320px_1fr]">
          <ImageUploadField
            label="Gambar popup"
            value={draft.imageUrl}
            onChange={(url) => set({ imageUrl: url })}
            feature="banner"
            maxWidth={1080}
            objectFit="contain"
            preview="natural"
            ratioHint="Disarankan 1080 × 1350 (4:5) atau 1080 × 1080. Tampil utuh, maks. lebar 480px dan tinggi 80% layar"
          />
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between"><label htmlFor="pb-url" className={LABEL}>URL tujuan (opsional)</label><Counter value={draft.linkUrl} max={POPUP_LIMITS.url} /></div>
              <input id="pb-url" className={INPUT} value={draft.linkUrl ?? ''} placeholder="/produk atau https://…" onChange={(e) => set({ linkUrl: e.target.value || undefined })} />
              <p className={HINT}>Path (/produk) dibuka di tab yang sama, link https:// di tab baru. Kosongkan kalau gambar tidak perlu diklik.</p>
            </div>
            <div>
              <div className="flex items-center justify-between"><label htmlFor="pb-alt" className={LABEL}>Teks alternatif</label><Counter value={draft.imageAlt} max={POPUP_LIMITS.alt} /></div>
              <input id="pb-alt" className={INPUT} value={draft.imageAlt ?? ''} placeholder="Promo akhir tahun: diskon 30% QA Interview Kit" onChange={(e) => set({ imageAlt: e.target.value || undefined })} />
              <p className={HINT}>Tulis isi pesan di gambar, untuk pembaca layar.</p>
            </div>
          </div>
        </div>
      </Section>

      {/* Schedule */}
      <Section title="Jadwal tayang (opsional)" description="Popup otomatis muncul dan berhenti sesuai waktu ini. Kosongkan untuk tayang terus selama toggle aktif.">
        <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
          <div>
            <label htmlFor="pb-start" className={LABEL}>Mulai tayang</label>
            <input id="pb-start" type="datetime-local" className={INPUT} value={toLocalInput(draft.startsAt)} onChange={(e) => set({ startsAt: fromLocalInput(e.target.value) })} />
          </div>
          <div>
            <label htmlFor="pb-end" className={LABEL}>Selesai tayang</label>
            <input id="pb-end" type="datetime-local" className={INPUT} value={toLocalInput(draft.endsAt)} onChange={(e) => set({ endsAt: fromLocalInput(e.target.value) })} />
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
            <button type="button" className={`${ADMIN_BTN_SECONDARY} flex-1 sm:flex-none`} onClick={() => setDraft({ ...DEFAULT_POPUP, ...loaded.popup })}>Batalkan</button>
          )}
          <button type="button" className={`${ADMIN_BTN_PRIMARY} flex-1 sm:flex-none`} disabled={saving || !dirty} onClick={save}>{saving ? 'Menyimpan…' : 'Simpan popup'}</button>
        </div>
      </div>
    </div>
  );
};

export default PopupBannerTab;
