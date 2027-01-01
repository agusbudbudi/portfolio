import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import Select from '../../../../../components/common/Select';
import Checkbox from '../../../../../components/common/Checkbox';
import TabToggle from '../../../../../components/common/TabToggle';
import FaqAccordion from '../../../../../components/common/FaqAccordion';
import { ADMIN_CARD, ADMIN_CARD_HEADER, ADMIN_CARD_BODY } from '../../shared/adminCard';
import { faqSlugify, publishedLandingCounts, validateFaq } from '../../../../../lib/faqValidation';
import { useFaqLandingOptions } from './useFaqLandingOptions';
import {
  FAQ_CATEGORIES, FAQ_CATEGORY_LABEL, FAQ_LANDING_WARN_LIMIT, FAQ_LIMITS,
  type Faq, type FaqData, type FaqLanding, type FaqStatus,
} from '../../../../../types/faq';

interface FaqFormProps {
  faq: Faq | null; // null = create
  allFaqs: Faq[];
  onClose: () => void;
  onSubmit: (data: FaqData) => Promise<{ ok: boolean; reason?: string }>;
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';
const labelClass = 'block text-xs font-medium text-ld-graphite mb-1.5';
const hintClass = 'block text-[11px] text-ld-fog mt-1.5';

const EMPTY: FaqData = { slug: '', category: 'umum', question: '', answer: '', status: 'draft', landings: [] };

const FaqForm: React.FC<FaqFormProps> = ({ faq, allFaqs, onClose, onSubmit }) => {
  const isEdit = faq !== null;
  const [form, setForm] = useState<FaqData>(() => (faq ? {
    slug: faq.slug, category: faq.category, question: faq.question, answer: faq.answer, status: faq.status, landings: faq.landings,
  } : EMPTY));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => publishedLandingCounts(allFaqs, faq?.id ?? null, form), [allFaqs, faq, form]);
  const { options: landingOptions, labelOf } = useFaqLandingOptions();
  const crowded = form.status === 'published' ? form.landings.filter((l) => (counts[l] ?? 0) > FAQ_LANDING_WARN_LIMIT) : [];

  const set = <K extends keyof FaqData>(key: K, value: FaqData[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setQuestion = (question: string) => setForm((f) => ({ ...f, question, slug: slugTouched ? f.slug : faqSlugify(question) }));
  const toggleLanding = (landing: FaqLanding, on: boolean) =>
    setForm((f) => ({ ...f, landings: on ? (f.landings.includes(landing) ? f.landings : [...f.landings, landing]) : f.landings.filter((l) => l !== landing) }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateFaq(form);
    if (!result.ok) { setErrors(result.errors); return; }
    setErrors([]);
    setSaving(true);
    const saved = await onSubmit(result.faq);
    setSaving(false);
    if (!saved.ok) { setErrors([saved.reason ?? 'Gagal menyimpan FAQ.']); return; }
    onClose();
  };

  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 -ml-1 rounded-lg text-ld-fog hover:text-ld-graphite hover:bg-ld-cloud cursor-pointer border-none bg-transparent transition-colors"
          aria-label="Kembali ke daftar FAQ"
        >
          <ArrowLeft size={17} />
        </button>
        <h2 className="text-sm font-semibold text-ld-onyx m-0">{isEdit ? 'Edit FAQ' : 'Tambah FAQ'}</h2>
      </div>

      <form onSubmit={handleSubmit} className={ADMIN_CARD_BODY}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="grid grid-cols-1 gap-y-5 content-start">
            <label className="block">
              <span className={labelClass}>Pertanyaan</span>
              <input
                type="text"
                value={form.question}
                maxLength={FAQ_LIMITS.questionMax}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Apakah QA Course gratis?"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Jawaban</span>
              <textarea
                value={form.answer}
                maxLength={FAQ_LIMITS.answerMax}
                onChange={(e) => set('answer', e.target.value)}
                rows={8}
                placeholder="Ya. Semua materi dan misi praktik di QA Course gratis."
                className={`${inputClass} resize-y font-mono text-[13px] leading-relaxed`}
              />
              <span className={hintClass}>
                Markdown ringan: **tebal**, *miring*, [teks link](https://…) atau [halaman](/courses), list dengan "- " atau "1. ".
                Baris kosong = paragraf baru. {form.answer.length}/{FAQ_LIMITS.answerMax}
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className={labelClass}>Kategori</span>
                <Select
                  value={form.category}
                  onChange={(v) => set('category', v as FaqData['category'])}
                  options={FAQ_CATEGORIES.map((c) => ({ value: c, label: FAQ_CATEGORY_LABEL[c] }))}
                  aria-label="Kategori"
                  className="px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx w-full"
                />
                <span className={hintClass}>Grup di halaman /faq.</span>
              </div>
              <div>
                <span className={labelClass}>Status</span>
                <TabToggle<FaqStatus>
                  label="Status"
                  value={form.status}
                  onChange={(v) => set('status', v)}
                  options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]}
                />
                <span className={hintClass}>Draft tidak tampil di mana pun.</span>
              </div>
            </div>

            <label className="block">
              <span className={labelClass}>Slug (anchor link /faq#slug)</span>
              <input
                type="text"
                value={form.slug}
                maxLength={FAQ_LIMITS.slugMax}
                onChange={(e) => { setSlugTouched(true); set('slug', e.target.value); }}
                placeholder="apakah-qa-course-gratis"
                className={`${inputClass} font-mono text-[13px]`}
              />
            </label>

            <fieldset className="m-0 p-0 border-none">
              <legend className={labelClass}>Tampil di landing</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {landingOptions.map((o) => (
                  <Checkbox
                    key={o.value}
                    checked={form.landings.includes(o.value)}
                    onChange={(on) => toggleLanding(o.value, on)}
                    description={`${o.path} · ${counts[o.value] ?? 0} FAQ tampil`}
                    size="sm"
                  >
                    {o.label}
                  </Checkbox>
                ))}
              </div>
              <span className={hintClass}>Semua FAQ published tetap tampil di /faq. Landing hanya menampilkan yang dicentang.</span>
              {crowded.length > 0 && (
                <p className="m-0 mt-3 flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {crowded.map((l) => `Landing ${labelOf(l)} akan menampilkan ${counts[l]} FAQ`).join('. ')}.
                    {' '}Disarankan maksimal {FAQ_LANDING_WARN_LIMIT}.
                  </span>
                </p>
              )}
            </fieldset>
          </div>

          <div className="content-start">
            <span className={labelClass}>Preview</span>
            <div className="rounded-xl border border-ld-frost bg-ld-cloud p-4">
              {form.question.trim() || form.answer.trim() ? (
                <FaqAccordion
                  key={`${form.question}|${form.answer}`}
                  items={[{ q: form.question.trim() || 'Pertanyaan', a: form.answer.trim() || 'Jawaban' }]}
                  className="max-w-none"
                />
              ) : (
                <p className="m-0 py-6 text-center text-xs text-ld-fog">Isi pertanyaan dan jawaban untuk melihat preview.</p>
              )}
            </div>
          </div>
        </div>

        {errors.length > 0 && (
          <ul className="m-0 mt-6 pl-0 list-none space-y-1">
            {errors.map((err) => <li key={err} className="text-sm text-red-500">{err}</li>)}
          </ul>
        )}

        <div className="flex justify-end gap-2 mt-8 pt-5 border-t border-ld-frost/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? 'Menyimpan…' : isEdit ? 'Simpan FAQ' : 'Tambah FAQ'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FaqForm;
