import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, Monitor, Send, Smartphone, Trash2, Users } from 'lucide-react';
import FormField from '../../shared/FormField';
import Select from '../../../../../components/common/Select';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import StatusBadge from '../../shared/StatusBadge';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction, useConfirmStore } from '../../../../../store/useConfirmStore';
import { apiUploadImage, UnauthorizedError } from '../../../../../lib/adminApi';
import { optimizeImage } from '../../../../../lib/imageOptimize';
import { altFromFileName, insertImageMarkdown } from '../../../../../lib/emailMarkdown';
import {
  apiCountEmailSegment, apiCreateEmailCampaign, apiDeleteEmailCampaign, apiPreviewEmail, apiSendTestEmail,
  apiUpdateEmailCampaign, type SegmentCount,
} from '../../../../../lib/emailCampaignApi';
import { validateEmailCampaignData, validateEmailSegment } from '../../../../../lib/emailCampaignValidation';
import {
  EMAIL_LIMITS, EMAIL_SEGMENT_LABEL, type EmailCampaign, type EmailCampaignData, type EmailSegment, type EmailSegmentKind,
} from '../../../../../types/emailCampaign';
import type { QaCourseSummary } from '../../../../../types/qaCourse';
import { CAMPAIGN_STATUS, INPUT_CLASS } from './emailUi';

interface Props {
  campaign: EmailCampaign | null;
  courses: QaCourseSummary[];
  onBack: () => void;
  onCreated: (campaign: EmailCampaign) => void;
  onChange: (campaign: EmailCampaign) => void;
  onDeleted: () => void;
  /** Starts the batched send; owned by the tab so progress survives the switch to the report view. */
  onSend: (id: string) => Promise<EmailCampaign | null>;
  sending: boolean;
  sendError: string | null;
  /** Another campaign's send loop is running; start one at a time. */
  otherSending?: boolean;
  /** New draft only: segment picked up front (e.g. from an Insights link). */
  initialSegmentKind?: EmailSegmentKind;
}

interface FormState {
  subject: string;
  preheader: string;
  bodyMd: string;
  ctaLabel: string;
  ctaUrl: string;
  segmentKind: EmailSegmentKind;
  days: string;
  courseId: string;
  inactiveDays: string;
  /** Raw text of the manual list, as typed. */
  manualEmails: string;
}

const EMAIL_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const EMAIL_IMAGE_MAX_RAW = 15 * 1024 * 1024;
/** Same cap as ImageUploadField / the upload endpoint, checked after optimizing. */
const EMAIL_IMAGE_MAX_UPLOAD = 2 * 1024 * 1024;

const EMPTY_FORM: FormState = {
  subject: '',
  preheader: '',
  bodyMd: 'Hai {{first_name}},\n\n',
  ctaLabel: '',
  ctaUrl: '',
  segmentKind: 'all',
  days: '7',
  courseId: '',
  inactiveDays: '',
  manualEmails: '',
};

function toForm(c: EmailCampaign | null, initialSegmentKind?: EmailSegmentKind): FormState {
  if (!c) return initialSegmentKind ? { ...EMPTY_FORM, segmentKind: initialSegmentKind } : EMPTY_FORM;
  const s = c.segment;
  return {
    subject: c.subject,
    preheader: c.preheader,
    bodyMd: c.bodyMd,
    ctaLabel: c.ctaLabel ?? '',
    ctaUrl: c.ctaUrl ?? '',
    segmentKind: s.kind,
    days: s.kind === 'registered_recent' ? String(s.days) : '7',
    courseId: s.kind === 'course_incomplete' ? (s.courseId ?? '') : '',
    inactiveDays: s.kind === 'course_incomplete' && s.inactiveDays ? String(s.inactiveDays) : '',
    manualEmails: s.kind === 'manual' ? s.emails.join(', ') : '',
  };
}

const toInt = (v: string) => (v.trim() === '' ? undefined : Number(v));

function toSegment(f: FormState): unknown {
  switch (f.segmentKind) {
    case 'registered_recent':
      return { kind: 'registered_recent', days: toInt(f.days) };
    case 'course_incomplete':
      return { kind: 'course_incomplete', courseId: f.courseId || undefined, inactiveDays: toInt(f.inactiveDays) };
    case 'manual':
      return { kind: 'manual', emails: f.manualEmails };
    default:
      return { kind: f.segmentKind };
  }
}

const toData = (f: FormState): Record<string, unknown> => ({
  subject: f.subject,
  preheader: f.preheader,
  bodyMd: f.bodyMd,
  ctaLabel: f.ctaLabel,
  ctaUrl: f.ctaUrl,
  segment: toSegment(f),
});

/** Re-runs `fn` `delay` ms after `key` last changed; null key skips. */
function useDebounced<T>(key: string | null, delay: number, fn: () => Promise<T>, onResult: (v: T | null) => void) {
  useEffect(() => {
    if (key === null) {
      onResult(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fn().then((v) => { if (!cancelled) onResult(v); }).catch(() => { if (!cancelled) onResult(null); });
    }, delay);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

const EmailCampaignEditor: React.FC<Props> = ({ campaign, courses, onBack, onCreated, onChange, onDeleted, onSend, sending, sendError, otherSending = false, initialSegmentKind }) => {
  const token = useAdminAuthStore((s) => s.token);
  const logout = useAdminAuthStore((s) => s.logout);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const openConfirm = useConfirmStore((s) => s.open);
  const [form, setForm] = useState<FormState>(() => toForm(campaign, initialSegmentKind));
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // Cursor position when the file picker opened; the textarea loses focus meanwhile.
  const insertAt = useRef<number | null>(null);
  const [segmentCount, setSegmentCount] = useState<SegmentCount | null>(null);
  const count = segmentCount?.count ?? null;
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const data = useMemo(() => toData(form), [form]);
  const validated = useMemo(() => validateEmailCampaignData(data), [data]);
  const segment = useMemo(() => validateEmailSegment(data.segment), [data]);
  const dirty = !campaign || JSON.stringify(validated.ok ? validated.value : data) !== JSON.stringify(toComparable(campaign));
  const testCurrent = !!campaign?.testSentAt && campaign.testSentAt >= campaign.updatedAt;
  const publishedCourses = courses.filter((c) => c.status === 'published');

  useDebounced(
    segment.ok && token ? JSON.stringify(segment.value) : null,
    400,
    () => apiCountEmailSegment(segment.ok ? segment.value : ({ kind: 'all' } as EmailSegment), token!),
    (v) => setSegmentCount(v),
  );
  useDebounced(
    validated.ok && token ? JSON.stringify(validated.value) : null,
    600,
    () => apiPreviewEmail(validated.ok ? validated.value : ({} as EmailCampaignData), token!),
    (v) => setPreview(v ? { subject: v.subject, html: v.html } : null),
  );

  const handleError = (err: unknown, fallback: string) => {
    if (err instanceof UnauthorizedError) return logout();
    showSnackbar(err instanceof Error ? err.message : fallback, 'error');
  };

  const save = async (): Promise<EmailCampaign | null> => {
    if (!validated.ok) {
      setErrors(validated.errors);
      return null;
    }
    if (!token) return null;
    setErrors([]);
    setSaving(true);
    try {
      if (campaign) {
        const updated = await apiUpdateEmailCampaign(campaign.id, validated.value, token);
        onChange(updated);
        showSnackbar('Draft disimpan.', 'success');
        return updated;
      }
      const created = await apiCreateEmailCampaign(validated.value, token);
      showSnackbar('Draft dibuat.', 'success');
      onCreated(created);
      return created;
    } catch (err) {
      handleError(err, 'Gagal menyimpan draft.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    if (!campaign || !token) return;
    setTesting(true);
    try {
      const result = await apiSendTestEmail(campaign.id, token);
      onChange(result.campaign);
      showSnackbar(`Email test dikirim ke ${result.to}.`, 'success');
    } catch (err) {
      handleError(err, 'Gagal mengirim test.');
    } finally {
      setTesting(false);
    }
  };

  const send = () => {
    if (!campaign) return;
    openConfirm({
      mode: 'cta',
      variant: 'warning',
      icon: 'alert',
      title: `Kirim ke ${count ?? '?'} penerima?`,
      description: (
        <>
          Subject <strong>“{campaign.subject}”</strong> dikirim sekarang dan tidak bisa dibatalkan atau diubah lagi.
        </>
      ),
      confirmLabel: 'Kirim sekarang',
      onConfirm: async () => {
        const last = await onSend(campaign.id);
        if (last?.status === 'sent') showSnackbar(`Terkirim ke ${last.counts.sent} penerima.`, 'success');
      },
    });
  };

  const remove = async () => {
    if (!campaign || !token) return;
    if (!(await confirmAction({ title: 'Hapus draft ini?', description: campaign.subject, confirmLabel: 'Hapus' }))) return;
    try {
      await apiDeleteEmailCampaign(campaign.id, token);
      showSnackbar('Draft dihapus.', 'success');
      onDeleted();
    } catch (err) {
      handleError(err, 'Gagal menghapus draft.');
    }
  };

  const pickImage = () => {
    insertAt.current = bodyRef.current?.selectionStart ?? form.bodyMd.length;
    fileRef.current?.click();
  };

  const uploadImage = async (file: File | undefined) => {
    if (!file || !token) return;
    if (!EMAIL_IMAGE_TYPES.has(file.type)) {
      showSnackbar('Format gambar harus PNG, JPEG, WEBP, atau GIF.', 'error');
      return;
    }
    if (file.size > EMAIL_IMAGE_MAX_RAW) {
      showSnackbar('Ukuran file maksimal 15MB.', 'error');
      return;
    }
    setUploadingImage(true);
    try {
      // 960px = 2x the 480px email column, re-encoded to PNG/JPEG (no WebP: Outlook can't show it).
      const optimized = await optimizeImage(file, 960, 0.85, 'email');
      if (Math.ceil((optimized.dataBase64.length * 3) / 4) > EMAIL_IMAGE_MAX_UPLOAD) {
        showSnackbar('Gambar masih terlalu besar setelah dioptimasi (maks 2MB). Coba gambar lain.', 'error');
        return;
      }
      const { url } = await apiUploadImage({ ...optimized, feature: 'email' }, token);
      // Insert into the body as it is now: the admin may have kept typing
      // during the upload. Clamp the saved cursor if text was removed.
      const alt = altFromFileName(file.name);
      let cursor = 0;
      setForm((f) => {
        const at = Math.min(insertAt.current ?? f.bodyMd.length, f.bodyMd.length);
        const next = insertImageMarkdown(f.bodyMd, at, url, alt);
        cursor = next.cursor;
        return { ...f, bodyMd: next.text };
      });
      requestAnimationFrame(() => {
        const el = bodyRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(cursor, cursor);
      });
      showSnackbar('Gambar disisipkan. Ubah teks di dalam [ ] untuk keterangan gambar.', 'success');
    } catch (err) {
      handleError(err, 'Gagal mengunggah gambar.');
    } finally {
      setUploadingImage(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const sendBlocker = !campaign
    ? 'Simpan draft dulu.'
    : dirty
      ? 'Simpan perubahan dulu.'
      : !testCurrent
        ? 'Kirim test dulu setelah perubahan terakhir.'
        : count === 0
          ? 'Segmen ini tidak punya penerima.'
          : otherSending
            ? 'Tunggu campaign lain selesai dikirim.'
            : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
      <div className={ADMIN_CARD}>
        <div className={`${ADMIN_CARD_HEADER} justify-between`}>
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={onBack} aria-label="Kembali ke daftar" className="p-1.5 -ml-1.5 rounded-lg text-ld-slate hover:bg-ld-cloud bg-transparent border-none cursor-pointer">
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ld-onyx m-0 truncate">{campaign ? campaign.subject : 'Campaign baru'}</h2>
              <p className="text-xs text-ld-fog m-0 mt-1">Draft bisa diubah sampai dikirim.</p>
            </div>
          </div>
          {campaign && <StatusBadge tone={CAMPAIGN_STATUS[campaign.status].tone}>{CAMPAIGN_STATUS[campaign.status].label}</StatusBadge>}
        </div>

        <div className={`${ADMIN_CARD_BODY} space-y-5`}>
          {errors.length > 0 && (
            <ul className="m-0 px-4 py-3 pl-8 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600 space-y-1">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}

          <FormField label="Subject" required hint={<p className="m-0 mt-1 text-[11px] text-ld-fog">{form.subject.length}/{EMAIL_LIMITS.subject}</p>}>
            <input type="text" value={form.subject} maxLength={EMAIL_LIMITS.subject} onChange={(e) => set('subject', e.target.value)} placeholder="{{first_name}}, course kamu tinggal sedikit lagi" className={INPUT_CLASS} />
          </FormField>

          <FormField label="Preheader" hint={<p className="m-0 mt-1 text-[11px] text-ld-fog">Teks pratinjau di inbox, setelah subject.</p>}>
            <input type="text" value={form.preheader} maxLength={EMAIL_LIMITS.preheader} onChange={(e) => set('preheader', e.target.value)} placeholder="Lanjutkan dari materi terakhir kamu" className={INPUT_CLASS} />
          </FormField>

          <FormField
            label="Isi email"
            required
            hint={
              <p className="m-0 mt-1 text-[11px] text-ld-fog">
                Markdown. Variabel: <code>{'{{first_name}}'}</code>, <code>{'{{name}}'}</code>. Link ke mentorqa.com otomatis diberi UTM.
                <br />
                Segmen "Course belum selesai" dengan satu course: <code>{'{{course_done}}'}</code>, <code>{'{{course_total}}'}</code>, <code>{'{{course_percent}}'}</code>, <code>{'{{course_title}}'}</code> (materi yang ditandai selesai, misi tidak dihitung), dan <code>{'{{course_progress}}'}</code> di baris sendiri untuk kartu progres.
              </p>
            }
          >
            <textarea ref={bodyRef} value={form.bodyMd} onChange={(e) => set('bodyMd', e.target.value)} rows={12} className={`${INPUT_CLASS} font-mono resize-y`} />
          </FormField>
          <div className="-mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={pickImage}
              disabled={uploadingImage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
              {uploadingImage ? 'Mengunggah…' : 'Sisipkan gambar'}
            </button>
            <span className="text-[11px] text-ld-fog">Disisipkan di posisi kursor, tampil penuh selebar email. Lebar ideal 960px.</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => uploadImage(e.target.files?.[0])}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Teks tombol">
              <input type="text" value={form.ctaLabel} maxLength={EMAIL_LIMITS.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} placeholder="Lanjutkan course" className={INPUT_CLASS} />
            </FormField>
            <FormField label="Link tombol">
              <input type="url" value={form.ctaUrl} onChange={(e) => set('ctaUrl', e.target.value)} placeholder="https://www.mentorqa.com/courses" className={INPUT_CLASS} />
            </FormField>
          </div>

          <div className="rounded-xl border border-ld-frost p-4 space-y-4">
            <FormField label="Penerima" required>
              <Select
                value={form.segmentKind}
                onChange={(v) => set('segmentKind', v as EmailSegmentKind)}
                options={(Object.keys(EMAIL_SEGMENT_LABEL) as EmailSegmentKind[]).map((k) => ({ value: k, label: EMAIL_SEGMENT_LABEL[k] }))}
                className={INPUT_CLASS}
                aria-label="Penerima"
              />
            </FormField>

            {form.segmentKind === 'registered_recent' && (
              <FormField label="Jumlah hari">
                <input type="number" min={1} max={EMAIL_LIMITS.days} value={form.days} onChange={(e) => set('days', e.target.value)} className={INPUT_CLASS} />
              </FormField>
            )}

            {form.segmentKind === 'course_incomplete' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Course">
                  <Select
                    value={form.courseId}
                    onChange={(v) => set('courseId', v)}
                    options={[{ value: '', label: 'Semua course' }, ...publishedCourses.map((c) => ({ value: c.id, label: c.title }))]}
                    className={INPUT_CLASS}
                    aria-label="Course"
                  />
                </FormField>
                <FormField label="Tidak aktif minimal (hari)" hint={<p className="m-0 mt-1 text-[11px] text-ld-fog">Kosongkan untuk semua.</p>}>
                  <input type="number" min={1} max={EMAIL_LIMITS.days} value={form.inactiveDays} onChange={(e) => set('inactiveDays', e.target.value)} placeholder="7" className={INPUT_CLASS} />
                </FormField>
                <p className="sm:col-span-2 m-0 text-[11px] text-ld-fog">
                  User yang sudah menyelesaikan minimal satu artikel course tapi belum semua artikelnya.
                </p>
              </div>
            )}

            {form.segmentKind === 'manual' && (
              <FormField
                label="Email penerima"
                hint={<p className="m-0 mt-1 text-[11px] text-ld-fog">Pisahkan dengan koma atau baris baru, maksimal {EMAIL_LIMITS.manualEmails}. Hanya dikirim ke email yang terdaftar sebagai user Mentor.QA.</p>}
              >
                <textarea
                  value={form.manualEmails}
                  onChange={(e) => set('manualEmails', e.target.value)}
                  rows={4}
                  placeholder="budi@contoh.com, sari@contoh.com"
                  className={`${INPUT_CLASS} resize-y`}
                />
              </FormField>
            )}
            {form.segmentKind === 'manual' && !segment.ok && form.manualEmails.trim() && (
              <p className="m-0 text-xs text-red-600">{segment.errors[0]}</p>
            )}
            {form.segmentKind === 'manual' && segment.ok && segmentCount?.unknown && segmentCount.unknown.length > 0 && (
              <p className="m-0 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700">
                Tidak terdaftar sebagai user, tidak akan dikirimi ({segmentCount.unknown.length}): {segmentCount.unknown.join(', ')}
              </p>
            )}
            {form.segmentKind === 'manual' && segment.ok && segmentCount?.excluded && segmentCount.excluded.length > 0 && (
              <p className="m-0 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700">
                Sudah berhenti berlangganan atau alamatnya bermasalah, tidak akan dikirimi ({segmentCount.excluded.length}): {segmentCount.excluded.join(', ')}
              </p>
            )}

            <p className="m-0 flex items-center gap-2 text-sm text-ld-graphite">
              <Users size={15} className="text-ld-violet" />
              {segment.ok ? (count === null ? 'Menghitung penerima…' : <><strong>{count}</strong> penerima</>) : 'Lengkapi segmen untuk menghitung penerima.'}
            </p>
            <p className="m-0 text-[11px] text-ld-fog">Sudah tanpa user yang berhenti berlangganan atau alamatnya bermasalah. Daftar final diambil saat tombol Kirim ditekan.</p>
          </div>

          {sendError && <p className="m-0 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{sendError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-ld-frost/60">
            <div>
              {campaign && (
                <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 bg-transparent border-none cursor-pointer">
                  <Trash2 size={15} /> Hapus
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={save} disabled={saving || (!!campaign && !dirty)} className={`${ADMIN_BTN_SECONDARY} disabled:opacity-60 disabled:cursor-not-allowed`}>
                {saving ? 'Menyimpan…' : 'Simpan draft'}
              </button>
              <button
                type="button"
                onClick={sendTest}
                disabled={!campaign || dirty || testing}
                title={!campaign ? 'Simpan draft dulu.' : dirty ? 'Simpan perubahan dulu.' : undefined}
                className={`${ADMIN_BTN_SECONDARY} disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                {testing ? 'Mengirim test…' : testCurrent ? 'Kirim test lagi' : 'Kirim test'}
              </button>
              <button type="button" onClick={send} disabled={!!sendBlocker || sending} title={sendBlocker ?? undefined} className={`${ADMIN_BTN_PRIMARY} inline-flex items-center gap-1.5`}>
                <Send size={14} /> {sending ? 'Mengirim…' : 'Kirim'}
              </button>
            </div>
          </div>
          {sendBlocker && campaign && <p className="m-0 -mt-2 text-right text-[11px] text-ld-fog">{sendBlocker}</p>}
        </div>
      </div>

      <div className={`${ADMIN_CARD} xl:sticky xl:top-20`}>
        <div className={`${ADMIN_CARD_HEADER} justify-between`}>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ld-onyx m-0">Preview</h2>
            <p className="text-xs text-ld-fog m-0 mt-1 truncate">{preview ? preview.subject : 'Isi subject dan isi email untuk melihat preview.'}</p>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Ukuran preview">
            {(['desktop', 'mobile'] as const).map((d) => {
              const Icon = d === 'desktop' ? Monitor : Smartphone;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDevice(d)}
                  aria-pressed={device === d}
                  aria-label={d === 'desktop' ? 'Desktop' : 'Mobile'}
                  className={`p-2 rounded-lg border-none cursor-pointer ${device === d ? 'bg-ld-lilac text-ld-violet' : 'bg-transparent text-ld-fog hover:text-ld-graphite'}`}
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>
        </div>
        <div className="bg-ld-cloud p-3 flex justify-center">
          {preview ? (
            <iframe
              title="Preview email"
              srcDoc={preview.html}
              sandbox=""
              className="bg-white border border-ld-frost rounded-lg h-[640px] transition-[width]"
              style={{ width: device === 'desktop' ? '100%' : 375 }}
            />
          ) : (
            <div className="h-[640px] w-full flex items-center justify-center text-sm text-ld-fog">Belum ada preview.</div>
          )}
        </div>
        <p className="m-0 px-4 py-3 text-[11px] text-ld-fog border-t border-ld-frost/60">Preview memakai nama akunmu. Tampilan di tiap aplikasi email bisa sedikit berbeda, jadi cek juga email test.</p>
      </div>
    </div>
  );
};

/** The saved campaign in the shape the validator returns, to detect unsaved edits. */
function toComparable(c: EmailCampaign): EmailCampaignData {
  return {
    subject: c.subject,
    preheader: c.preheader,
    bodyMd: c.bodyMd,
    ...(c.ctaLabel ? { ctaLabel: c.ctaLabel, ctaUrl: c.ctaUrl } : {}),
    segment: c.segment,
  };
}

export default EmailCampaignEditor;
