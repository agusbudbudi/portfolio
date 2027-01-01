import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2, Upload } from 'lucide-react';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import { ConflictError, apiUploadImage } from '../../../../../lib/adminApi';
import { optimizeImage } from '../../../../../lib/imageOptimize';
import {
  ADD_ITEM_BUTTON, ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER, ADMIN_FIELD_HINT,
  ADMIN_FORM_FOOTER, ADMIN_INPUT, ADMIN_INPUT_SM,
} from '../../shared/adminCard';
import FormField from '../../shared/FormField';
import StatusBadge from '../../shared/StatusBadge';
import { productSlugify } from '../../../../../lib/productValidation';
import {
  formatFileSize, KIT_LIMITS, KIT_SECTION_KINDS, KIT_SECTION_LABELS, newKitItemId, validateKitEdit,
} from '../../../../../lib/kitValidation';
import {
  createKit, deleteKit, fetchAdminKit, fetchAdminKits, fetchKitReaders, saveKit, uploadKitFile, type KitReader,
} from '../../../../kits/lib/kitsApi';
import type { Kit, KitQaLevel, KitSection, KitSectionKind, KitStatus, KitSummary } from '../../../../../types/kit';

// Admin › Penjualan › Produk › Kit: paid content a product opens for its buyers
// (product field "Kit"). A kit is a list of sections; buyers read it on
// /dashboard/kit/:slug. Saved whole with a version check.

const FIELD = ADMIN_INPUT;
const AREA = `${ADMIN_INPUT} leading-relaxed`;
const SM = ADMIN_INPUT_SM;
const hint = (text: string) => <span className={ADMIN_FIELD_HINT}>{text}</span>;
const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);
const ICON_BTN = 'p-1.5 rounded-md text-ld-fog hover:text-ld-graphite hover:bg-ld-cloud cursor-pointer border-none bg-transparent disabled:opacity-30 disabled:cursor-not-allowed';

const STATUS_OPTIONS: { value: KitStatus; label: string }[] = [
  { value: 'draft', label: 'Draft (hanya admin)' },
  { value: 'active', label: 'Aktif (pembeli bisa buka)' },
  { value: 'archived', label: 'Arsip (pembeli lama tetap bisa buka)' },
];
const STATUS_TONE: Record<KitStatus, 'slate' | 'emerald' | 'amber'> = { draft: 'slate', active: 'emerald', archived: 'amber' };
const LEVEL_OPTIONS = [
  { value: '', label: 'Tanpa level' },
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Mid' },
  { value: 'senior', label: 'Senior' },
];

function emptySection(kind: KitSectionKind): KitSection {
  const id = newKitItemId();
  const title = KIT_SECTION_LABELS[kind];
  switch (kind) {
    case 'qa': return { id, kind, title, items: [] };
    case 'links': return { id, kind, title, items: [] };
    case 'files': return { id, kind, title, items: [] };
    case 'guide': return { id, kind, title, steps: [] };
    case 'worked_project': return { id, kind, title, projectId: 'splitbill' };
  }
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Up / down / remove for one row of a list editor. */
const RowTools: React.FC<{ index: number; total: number; onMove: (to: number) => void; onRemove: () => void; label: string }> = ({ index, total, onMove, onRemove, label }) => (
  <span className="flex items-center gap-0.5 shrink-0">
    <button type="button" className={ICON_BTN} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Naikkan ${label}`}><ArrowUp size={15} /></button>
    <button type="button" className={ICON_BTN} disabled={index === total - 1} onClick={() => onMove(index + 1)} aria-label={`Turunkan ${label}`}><ArrowDown size={15} /></button>
    <button type="button" className={`${ICON_BTN} hover:text-red-600`} onClick={onRemove} aria-label={`Hapus ${label}`}><Trash2 size={15} /></button>
  </span>
);

const ITEM = 'flex flex-col gap-2.5 rounded-lg border border-ld-frost bg-ld-cloud/40 p-3';

// ---- section editors -----------------------------------------------------------

const SectionEditor: React.FC<{
  kitId: string;
  section: KitSection;
  projects: { id: string; title: string }[];
  onChange: (s: KitSection) => void;
}> = ({ kitId, section, projects, onChange }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadFor = useRef<string | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const coverFor = useRef<string | null>(null);

  if (section.kind === 'qa') {
    const items = section.items;
    const setItems = (next: typeof items) => onChange({ ...section, items: next });
    return (
      <div className="flex flex-col gap-2.5">
        {items.map((q, i) => (
          <div key={q.id} className={ITEM}>
            <div className="flex items-start gap-2">
              <span className="mt-2.5 w-6 shrink-0 text-xs font-semibold tabular-nums text-ld-steel">{i + 1}.</span>
              <input className={`${SM} flex-1`} placeholder="Pertanyaan interview" value={q.question} maxLength={KIT_LIMITS.question} onChange={(e) => setItems(items.map((x) => (x.id === q.id ? { ...x, question: e.target.value } : x)))} />
              <div className="w-32 shrink-0">
                <Select value={q.level ?? ''} onChange={(v) => setItems(items.map((x) => (x.id === q.id ? { ...x, level: (v || undefined) as KitQaLevel | undefined } : x)))} options={LEVEL_OPTIONS} className={SM} aria-label="Level" />
              </div>
              <RowTools index={i} total={items.length} label="pertanyaan" onMove={(to) => setItems(move(items, i, to))} onRemove={() => setItems(items.filter((x) => x.id !== q.id))} />
            </div>
            <textarea className={`${SM} leading-relaxed`} rows={5} placeholder="Contoh jawaban (Markdown: **tebal**, - daftar)" value={q.answer} maxLength={KIT_LIMITS.answer} onChange={(e) => setItems(items.map((x) => (x.id === q.id ? { ...x, answer: e.target.value } : x)))} />
            <textarea className={`${SM} leading-relaxed`} rows={2} placeholder="Kenapa interviewer menanyakan ini (opsional)" value={q.why ?? ''} maxLength={KIT_LIMITS.why} onChange={(e) => setItems(items.map((x) => (x.id === q.id ? { ...x, why: e.target.value || undefined } : x)))} />
          </div>
        ))}
        <button type="button" className={`${ADD_ITEM_BUTTON} self-start`} onClick={() => setItems([...items, { id: newKitItemId(), question: '', answer: '' }])}><Plus size={13} /> Tambah pertanyaan</button>
      </div>
    );
  }

  if (section.kind === 'links') {
    const items = section.items;
    const setItems = (next: typeof items) => onChange({ ...section, items: next });
    return (
      <div className="flex flex-col gap-2.5">
        {items.map((l, i) => (
          <div key={l.id} className={ITEM}>
            <div className="flex items-start gap-2">
              <input className={`${SM} flex-1`} placeholder="Nama, mis. Template test case (Google Sheets)" value={l.label} maxLength={KIT_LIMITS.label} onChange={(e) => setItems(items.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)))} />
              <RowTools index={i} total={items.length} label="link" onMove={(to) => setItems(move(items, i, to))} onRemove={() => setItems(items.filter((x) => x.id !== l.id))} />
            </div>
            <input className={SM} placeholder="https://docs.google.com/…" value={l.url} onChange={(e) => setItems(items.map((x) => (x.id === l.id ? { ...x, url: e.target.value.trim() } : x)))} />
            <input className={SM} placeholder="Catatan (opsional), mis. File › Buat salinan dulu" value={l.note ?? ''} maxLength={KIT_LIMITS.note} onChange={(e) => setItems(items.map((x) => (x.id === l.id ? { ...x, note: e.target.value || undefined } : x)))} />
          </div>
        ))}
        <button type="button" className={`${ADD_ITEM_BUTTON} self-start`} onClick={() => setItems([...items, { id: newKitItemId(), label: '', url: '' }])}><Plus size={13} /> Tambah link</button>
      </div>
    );
  }

  if (section.kind === 'files') {
    const items = section.items;
    const setItems = (next: typeof items) => onChange({ ...section, items: next });
    const pick = (itemId: string | null) => { uploadFor.current = itemId; fileInput.current?.click(); };
    const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !token) return;
      if (file.size > KIT_LIMITS.fileBytes) { showSnackbar('Ukuran PDF maksimal 3 MB.', 'error'); return; }
      const target = uploadFor.current;
      setUploading(target ?? 'new');
      try {
        const { path, size } = await uploadKitFile(kitId, file, token);
        const label = file.name.replace(/\.pdf$/i, '');
        setItems(target
          ? items.map((x) => (x.id === target ? { ...x, path, size } : x))
          : [...items, { id: newKitItemId(), label, path, size }]);
        showSnackbar('PDF diunggah ke penyimpanan privat. Simpan kit untuk memakainya.', 'success');
      } catch (err) {
        showSnackbar(errorText(err, 'Upload gagal.'), 'error');
      } finally {
        setUploading(null);
      }
    };
    const pickCover = (itemId: string) => { coverFor.current = itemId; coverInput.current?.click(); };
    const onCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      const target = coverFor.current;
      if (!file || !token || !target) return;
      setUploading(`cover:${target}`);
      try {
        // First page of the PDF, shown to buyers at ~140px wide (420px covers 3x screens).
        const out = await optimizeImage(file, 420);
        const { url } = await apiUploadImage({ filename: out.filename, contentType: out.contentType, dataBase64: out.dataBase64, feature: 'product' }, token);
        setItems(items.map((x) => (x.id === target ? { ...x, coverUrl: url } : x)));
        showSnackbar('Cover diunggah. Simpan kit untuk memakainya.', 'success');
      } catch (err) {
        showSnackbar(errorText(err, 'Upload cover gagal.'), 'error');
      } finally {
        setUploading(null);
      }
    };
    return (
      <div className="flex flex-col gap-2.5">
        <input ref={fileInput} type="file" accept="application/pdf" className="hidden" onChange={onFile} />
        <input ref={coverInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onCover} />
        {items.map((f, i) => (
          <div key={f.id} className={ITEM}>
            <div className="flex items-start gap-2">
              <input className={`${SM} flex-1`} placeholder="Nama file untuk pembeli" value={f.label} maxLength={KIT_LIMITS.label} onChange={(e) => setItems(items.map((x) => (x.id === f.id ? { ...x, label: e.target.value } : x)))} />
              <RowTools index={i} total={items.length} label="file" onMove={(to) => setItems(move(items, i, to))} onRemove={() => setItems(items.filter((x) => x.id !== f.id))} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ld-slate">
              <span>PDF privat · {formatFileSize(f.size)}</span>
              <button type="button" className="inline-flex items-center gap-1 p-0 text-xs font-medium text-ld-violet cursor-pointer border-none bg-transparent" disabled={uploading !== null} onClick={() => pick(f.id)}>
                <Upload size={12} /> {uploading === f.id ? 'Mengunggah…' : 'Ganti file'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              {f.coverUrl
                ? <img src={f.coverUrl} alt="" className="h-[68px] w-12 shrink-0 object-cover shadow-[0_0_0_1px_rgba(26,27,37,0.1)]" />
                : <span className="flex h-[68px] w-12 shrink-0 items-center justify-center border border-dashed border-ld-ash text-[10px] text-ld-fog">A4</span>}
              <div className="flex flex-col items-start gap-1 text-xs text-ld-slate">
                <span>Cover untuk pembeli (halaman pertama PDF, JPG/PNG/WebP)</span>
                <span className="flex items-center gap-3">
                  <button type="button" className="inline-flex items-center gap-1 p-0 text-xs font-medium text-ld-violet cursor-pointer border-none bg-transparent" disabled={uploading !== null} onClick={() => pickCover(f.id)}>
                    <Upload size={12} /> {uploading === `cover:${f.id}` ? 'Mengunggah…' : f.coverUrl ? 'Ganti cover' : 'Upload cover'}
                  </button>
                  {f.coverUrl && (
                    <button type="button" className="p-0 text-xs font-medium text-ld-slate cursor-pointer border-none bg-transparent hover:text-red-600" onClick={() => setItems(items.map((x) => (x.id === f.id ? { ...x, coverUrl: undefined } : x)))}>
                      Hapus cover
                    </button>
                  )}
                </span>
              </div>
            </div>
            <input className={SM} placeholder="Catatan (opsional), mis. 12 halaman" value={f.note ?? ''} maxLength={KIT_LIMITS.note} onChange={(e) => setItems(items.map((x) => (x.id === f.id ? { ...x, note: e.target.value || undefined } : x)))} />
          </div>
        ))}
        <button type="button" className={`${ADD_ITEM_BUTTON} self-start`} disabled={uploading !== null} onClick={() => pick(null)}>
          <Upload size={13} /> {uploading === 'new' ? 'Mengunggah…' : 'Upload PDF (maks. 3 MB)'}
        </button>
        {hint('File disimpan di penyimpanan privat. Pembeli mengunduh salinan yang diberi nama dan email mereka di setiap halaman.')}
      </div>
    );
  }

  if (section.kind === 'guide') {
    const steps = section.steps;
    const setSteps = (next: typeof steps) => onChange({ ...section, steps: next });
    return (
      <div className="flex flex-col gap-2.5">
        {steps.map((s, i) => (
          <div key={s.id} className={ITEM}>
            <div className="flex items-start gap-2">
              <span className="mt-2.5 w-6 shrink-0 text-xs font-semibold tabular-nums text-ld-steel">{i + 1}.</span>
              <input className={`${SM} flex-1`} placeholder="Judul langkah" value={s.title} maxLength={KIT_LIMITS.stepTitle} onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
              <RowTools index={i} total={steps.length} label="langkah" onMove={(to) => setSteps(move(steps, i, to))} onRemove={() => setSteps(steps.filter((x) => x.id !== s.id))} />
            </div>
            <textarea className={`${SM} leading-relaxed`} rows={4} placeholder="Isi langkah (Markdown)" value={s.body} maxLength={KIT_LIMITS.stepBody} onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, body: e.target.value } : x)))} />
          </div>
        ))}
        <button type="button" className={`${ADD_ITEM_BUTTON} self-start`} onClick={() => setSteps([...steps, { id: newKitItemId(), title: '', body: '' }])}><Plus size={13} /> Tambah langkah</button>
      </div>
    );
  }

  return (
    <FormField label="Project QA Simulator" hint={hint('Pembeli melihat PRD, setiap phase dan tugas, beserta kunci jawaban lengkapnya.')}>
      <Select value={section.projectId} onChange={(v) => onChange({ ...section, projectId: v })} options={projects.map((p) => ({ value: p.id, label: p.title }))} className={FIELD} aria-label="Project" />
    </FormField>
  );
};

// ---- readers ---------------------------------------------------------------------

const ReadersPanel: React.FC<{ kitId: string }> = ({ kitId }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [readers, setReaders] = useState<KitReader[] | null>(null);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchKitReaders(kitId, token).then((r) => { if (!cancelled) setReaders(r); }).catch(() => { if (!cancelled) setReaders([]); });
    return () => { cancelled = true; };
  }, [kitId, token]);
  if (!readers) return <LoadingState label="Memuat pembaca…" />;
  if (readers.length === 0) return <p className="m-0 text-sm text-ld-slate">Belum ada pembeli yang membuka kit ini.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-ld-frost">
      <table className="w-full border-collapse text-sm">
        <thead><tr className="bg-ld-cloud text-left text-xs text-ld-steel">
          <th className="px-3 py-2 font-medium">Pembeli</th><th className="px-3 py-2 font-medium">Dibuka</th><th className="px-3 py-2 font-medium">Unduhan</th>
          <th className="px-3 py-2 font-medium">IP (30 hari)</th><th className="px-3 py-2 font-medium">Perangkat</th><th className="px-3 py-2 font-medium">Terakhir</th>
        </tr></thead>
        <tbody>
          {readers.map((r) => (
            <tr key={r.userId} className="border-t border-ld-frost">
              <td className="px-3 py-2"><span className="block text-ld-onyx">{r.name ?? r.userId}</span><span className="block text-xs text-ld-slate">{r.email}</span></td>
              <td className="px-3 py-2 tabular-nums">{r.opens}</td>
              <td className="px-3 py-2 tabular-nums">{r.downloads}</td>
              <td className="px-3 py-2 tabular-nums">{r.ips30d}{r.ips30d >= 6 && <StatusBadge tone="red" className="ml-1.5">Cek</StatusBadge>}</td>
              <td className="px-3 py-2 tabular-nums">{r.devices30d}</td>
              <td className="px-3 py-2 text-xs text-ld-slate whitespace-nowrap">{new Date(r.lastAt).toLocaleString('id-ID')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0 px-3 py-2 text-[11px] text-ld-fog border-t border-ld-frost">"Cek" = dibuka dari 6 IP atau lebih dalam 30 hari, tanda akun mungkin dipakai bersama. Untuk mencabut akses, refund pesanannya di menu Pesanan.</p>
    </div>
  );
};

// ---- kit form ----------------------------------------------------------------------

const KitForm: React.FC<{ kit: Kit; onSaved: (k: Kit) => void; onClose: () => void; onDeleted: () => void }> = ({ kit, onSaved, onClose, onDeleted }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [draft, setDraft] = useState<Kit>(kit);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [newKind, setNewKind] = useState<KitSectionKind>('qa');
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const set = <K extends keyof Kit>(key: K, value: Kit[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSections = (sections: KitSection[]) => setDraft((d) => ({ ...d, sections }));

  useEffect(() => {
    let cancelled = false;
    fetch('/qa-simulator/config/index.json')
      .then((r) => r.json())
      .then((b: { projects?: { id: string; title: string }[] }) => { if (!cancelled) setProjects(b.projects ?? []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const save = async () => {
    const check = validateKitEdit(draft);
    if (!check.ok) { setErrors(check.errors); return; }
    setErrors([]);
    if (!token) return;
    setBusy(true);
    try {
      const saved = await saveKit(draft, token);
      showSnackbar('Kit disimpan. Pembeli langsung melihat isi baru.', 'success');
      onSaved(saved);
    } catch (err) {
      if (err instanceof ConflictError) setErrors(['Kit ini baru diubah di tab lain. Tutup lalu buka lagi untuk memuat versi terbaru.']);
      else setErrors([errorText(err, 'Gagal menyimpan kit.')]);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!token) return;
    if (!(await confirmAction({ title: `Hapus kit "${kit.title}"?`, description: 'Kit yang masih dipakai produk tidak bisa dihapus; arsipkan saja.', confirmLabel: 'Hapus kit', variant: 'danger', icon: 'delete' }))) return;
    try {
      await deleteKit(kit.id, token);
      showSnackbar('Kit dihapus.', 'success');
      onDeleted();
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal menghapus kit.'), 'error');
    }
  };

  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} flex-wrap`}>
        <div className="flex-1 min-w-0">
          <h2 className="m-0 text-base font-semibold text-ld-onyx">{kit.title}</h2>
          <p className="m-0 text-xs text-ld-slate">/dashboard/kit/{kit.slug}</p>
        </div>
        <a href={`/dashboard/kit/${kit.slug}`} target="_blank" rel="noopener noreferrer" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5 no-underline`}>
          <ExternalLink size={14} /> Pratinjau
        </a>
      </div>
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-5`}>
        {errors.length > 0 && (
          <ul className="m-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 list-disc pl-8">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Judul" required><input className={FIELD} value={draft.title} maxLength={KIT_LIMITS.title} onChange={(e) => set('title', e.target.value)} /></FormField>
          <FormField label="Slug" required hint={hint('Alamat halaman kit pembeli. Ubah hanya sebelum ada pembeli, link di email lama ikut alamat ini.')}>
            <input className={FIELD} value={draft.slug} onChange={(e) => set('slug', productSlugify(e.target.value))} />
          </FormField>
        </div>
        <FormField label="Deskripsi" hint={hint('Tampil di Kit Saya.')}><textarea className={AREA} rows={2} value={draft.description} maxLength={KIT_LIMITS.description} onChange={(e) => set('description', e.target.value)} /></FormField>
        <FormField label="Status">
          <Select value={draft.status} onChange={(v) => set('status', v as KitStatus)} options={STATUS_OPTIONS} className={FIELD} aria-label="Status kit" />
        </FormField>

        <div className="flex flex-col gap-3">
          <p className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-steel">Isi kit ({draft.sections.length} bagian)</p>
          {draft.sections.map((s, i) => (
            <section key={s.id} className="flex flex-col gap-3 rounded-xl border border-ld-frost p-4">
              <div className="flex items-start gap-2">
                <div className="flex-1 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                  <input className={SM} placeholder="Judul bagian" value={s.title} maxLength={KIT_LIMITS.sectionTitle} onChange={(e) => setSections(draft.sections.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
                  <input className={SM} placeholder="Pengantar singkat (opsional)" value={s.intro ?? ''} maxLength={KIT_LIMITS.intro} onChange={(e) => setSections(draft.sections.map((x) => (x.id === s.id ? { ...x, intro: e.target.value || undefined } : x)))} />
                </div>
                <RowTools index={i} total={draft.sections.length} label="bagian" onMove={(to) => setSections(move(draft.sections, i, to))} onRemove={() => setSections(draft.sections.filter((x) => x.id !== s.id))} />
              </div>
              <StatusBadge tone="violet" className="self-start">{KIT_SECTION_LABELS[s.kind]}</StatusBadge>
              <SectionEditor kitId={kit.id} section={s} projects={projects} onChange={(next) => setSections(draft.sections.map((x) => (x.id === s.id ? next : x)))} />
            </section>
          ))}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-ld-ash p-3">
            <div className="w-64">
              <Select value={newKind} onChange={(v) => setNewKind(v as KitSectionKind)} options={KIT_SECTION_KINDS.map((k) => ({ value: k, label: KIT_SECTION_LABELS[k] }))} className={SM} aria-label="Jenis bagian" />
            </div>
            <button type="button" className={ADMIN_BTN_SECONDARY} onClick={() => setSections([...draft.sections, emptySection(newKind)])}>Tambah bagian</button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-steel">Pembaca</p>
          <ReadersPanel kitId={kit.id} />
        </div>

        <div className={`${ADMIN_FORM_FOOTER} flex-wrap`}>
          <button type="button" className={`${ADMIN_BTN_SECONDARY} mr-auto text-red-600`} onClick={remove}>Hapus kit</button>
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onClose}>Tutup</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan kit'}</button>
        </div>
      </div>
    </div>
  );
};

const NewKitForm: React.FC<{ onCreated: (k: Kit) => void; onCancel: () => void }> = ({ onCreated, onCancel }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    if (!token) return;
    const edit = { slug: slug || productSlugify(title), title: title.trim(), description: '', status: 'draft' as const, sections: [] };
    const check = validateKitEdit(edit);
    if (!check.ok) { setError(check.errors[0]); return; }
    setBusy(true);
    try {
      onCreated(await createKit(check.value, token));
    } catch (err) {
      setError(errorText(err, 'Gagal membuat kit.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}><h2 className="m-0 text-base font-semibold text-ld-onyx">Kit baru</h2></div>
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-4`}>
        <FormField label="Judul" required><input className={FIELD} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="QA Interview Kit" /></FormField>
        <FormField label="Slug" hint={hint('Kosong = dari judul.')}><input className={FIELD} value={slug} placeholder={productSlugify(title)} onChange={(e) => setSlug(productSlugify(e.target.value))} /></FormField>
        {error && <p className="m-0 text-sm text-red-600">{error}</p>}
        <p className="m-0 text-xs text-ld-slate">Kit dibuat sebagai draft. Isi bagiannya, aktifkan, lalu pilih kit ini di produknya (Produk › Katalog).</p>
        <div className={ADMIN_FORM_FOOTER}>
          <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onCancel}>Batal</button>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy || !title.trim()} onClick={create}>{busy ? 'Membuat…' : 'Buat kit'}</button>
        </div>
      </div>
    </div>
  );
};

const AdminKitsTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const [kits, setKits] = useState<KitSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Kit | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminKits(token).then(setKits).catch((err) => setError(errorText(err, 'Gagal memuat kit.')));
  }, [token]);
  useEffect(load, [load]);

  const open = async (id: string) => {
    if (!token) return;
    try {
      setEditing(await fetchAdminKit(id, token));
    } catch (err) {
      setError(errorText(err, 'Gagal memuat kit.'));
    }
  };

  if (creating) return <NewKitForm onCancel={() => setCreating(false)} onCreated={(k) => { setCreating(false); setEditing(k); load(); }} />;
  if (editing) {
    return (
      <KitForm
        key={editing.id + editing.updatedAt}
        kit={editing}
        onSaved={(k) => { setEditing(k); load(); }}
        onClose={() => { setEditing(null); load(); }}
        onDeleted={() => { setEditing(null); load(); }}
      />
    );
  }
  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}>
        <div>
          <h2 className="m-0 text-base font-semibold text-ld-onyx">Kit</h2>
          <p className="m-0 text-xs text-ld-slate">Isi berbayar yang dibuka pembeli di Kit Saya. Hubungkan ke produk lewat field Kit di produknya.</p>
        </div>
        <button type="button" className={`${ADMIN_BTN_PRIMARY} ml-auto`} onClick={() => setCreating(true)}>Tambah kit</button>
      </div>
      <div className={ADMIN_CARD_BODY}>
        {!kits && !error && <LoadingState label="Memuat kit…" />}
        {error && <p className="m-0 text-sm text-red-600">{error}</p>}
        {kits && kits.length === 0 && <p className="m-0 text-sm text-ld-slate">Belum ada kit.</p>}
        {kits && kits.length > 0 && (
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {kits.map((k) => (
              <li key={k.id}>
                <button type="button" onClick={() => open(k.id)} className="w-full text-left flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-white p-3.5 cursor-pointer hover:border-ld-ash">
                  <span className="flex-1 min-w-[180px]">
                    <span className="block text-sm font-semibold text-ld-onyx">{k.title}</span>
                    <span className="block text-xs text-ld-slate">
                      {k.sectionCount} bagian · {k.products.length ? `Dipakai: ${k.products.map((p) => p.name).join(', ')}` : 'Belum dipakai produk'}
                    </span>
                  </span>
                  <StatusBadge tone={STATUS_TONE[k.status]}>{STATUS_OPTIONS.find((o) => o.value === k.status)?.label.split(' (')[0]}</StatusBadge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminKitsTab;
