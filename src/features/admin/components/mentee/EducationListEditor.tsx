import React from 'react';
import type { EducationEntry } from '../../../../types/portfolio';
import { periodLabel } from '../../../../lib/portfolioFormat';
import ImageUploadField from '../superadmin/ImageUploadField';
import FormField from '../shared/FormField';
import MonthPicker from '../../../../components/common/MonthPicker';
import Checkbox from '../../../../components/common/Checkbox';
import {
  AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass, OptionalDetails,
} from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface EducationListEditorProps {
  education: EducationEntry[];
  onChange: (education: EducationEntry[]) => void;
  submitted: boolean;
}

/** Dates can't be in the future. */
const THIS_MONTH = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();

const emptyEntry = (): EducationEntry => ({
  id: crypto.randomUUID(),
  institution: '',
  institutionLogo: '',
  degree: '',
  fieldOfStudy: '',
  startDate: '',
  endDate: '',
  isCurrent: false,
  description: '',
});

const entryHasError = (e: EducationEntry) =>
  !e.institution.trim() || !e.degree.trim() || !e.startDate.trim() || (!e.isCurrent && !e.endDate?.trim());

const EducationListEditor: React.FC<EducationListEditorProps> = ({ education, onChange, submitted }) => {
  const { openId, toggle, open } = useOpenEntry();
  const update = (id: string, patch: Partial<EducationEntry>) => {
    onChange(education.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };
  const remove = (id: string) => onChange(education.filter((e) => e.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...education, entry]);
    open(entry.id);
  };

  if (education.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.education} />}
        title="Belum ada pendidikan"
        text="Masukkan kampus atau sekolah terakhir. Bootcamp dan kursus QA juga bisa ditambahkan di sini."
        addLabel="Tambah pendidikan"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {education.map((entry, i) => {
        const hasError = submitted && entryHasError(entry);
        const title = [entry.degree.trim(), entry.fieldOfStudy?.trim()].filter(Boolean).join(' ');
        const heading = [title, entry.institution.trim()].filter(Boolean).join(' · ');
        return (
          <EntryCard
            key={entry.id}
            title={heading}
            placeholderTitle="Pendidikan baru"
            subtitle={periodLabel(entry.startDate, entry.endDate, entry.isCurrent) || 'Isi institusi, jenjang, dan periode'}
            media={<EntryMedia src={entry.institutionLogo} icon={<SECTION_ICONS.education size={40} />} fit="contain" />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(heading)}
            noun="pendidikan"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(education, i, d))}
            index={i}
            count={education.length}
          >
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Institusi" required className="md:col-span-2" error={submitted && !entry.institution.trim() ? 'Institusi wajib diisi.' : null}>
                  <input type="text" value={entry.institution} onChange={(e) => update(entry.id, { institution: e.target.value })} placeholder="Universitas, sekolah, atau bootcamp" className={inputClass} />
                </FormField>
                <FormField label="Jenjang" required error={submitted && !entry.degree.trim() ? 'Jenjang wajib diisi.' : null}>
                  <input type="text" value={entry.degree} onChange={(e) => update(entry.id, { degree: e.target.value })} placeholder="S1, D3, SMA, Bootcamp" className={inputClass} />
                </FormField>
                <FormField label="Jurusan" optional>
                  <input type="text" value={entry.fieldOfStudy ?? ''} onChange={(e) => update(entry.id, { fieldOfStudy: e.target.value })} placeholder="Sistem Informasi" className={inputClass} />
                </FormField>
                <FormField label="Mulai" required error={submitted && !entry.startDate.trim() ? 'Bulan mulai wajib diisi.' : null}>
                  <MonthPicker value={entry.startDate} onChange={(v) => update(entry.id, { startDate: v })} max={THIS_MONTH} invalid={submitted && !entry.startDate.trim()} aria-label="Bulan mulai" />
                </FormField>
                {entry.isCurrent ? (
                  <FormField label="Selesai">
                    <div className="px-3.5 py-2.5 rounded-lg border border-ld-frost bg-ld-cloud text-sm text-ld-slate">Sekarang</div>
                  </FormField>
                ) : (
                  <FormField label="Selesai" required error={submitted && !entry.endDate?.trim() ? 'Bulan selesai wajib diisi, atau centang "Saya masih menempuh pendidikan ini".' : null}>
                    <MonthPicker value={entry.endDate ?? ''} onChange={(v) => update(entry.id, { endDate: v })} min={entry.startDate || undefined} invalid={submitted && !entry.endDate?.trim()} aria-label="Bulan selesai" />
                  </FormField>
                )}
                <Checkbox
                  checked={entry.isCurrent}
                  onChange={(c) => update(entry.id, { isCurrent: c, endDate: c ? undefined : entry.endDate })}
                  size="sm"
                  align="center"
                  className="md:col-span-2 -mt-1 select-none"
                  labelClassName="text-xs leading-relaxed text-ld-graphite"
                >
                  Saya masih menempuh pendidikan ini
                </Checkbox>
              </div>

              <OptionalDetails summary="Logo dan deskripsi" filled={Boolean(entry.institutionLogo || entry.description)}>
                <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4">
                  <ImageUploadField
                    label="Logo institusi"
                    value={entry.institutionLogo}
                    onChange={(institutionLogo) => update(entry.id, { institutionLogo })}
                    feature="portfolio"
                    maxWidth={160}
                    ratioHint="Rasio 1:1, mis. 160×160px"
                    shape="rounded-md"
                    objectFit="contain"
                  />
                  <FormField label="Deskripsi">
                    <textarea
                      value={entry.description ?? ''}
                      onChange={(e) => update(entry.id, { description: e.target.value })}
                      rows={3}
                      placeholder="IPK, tugas akhir, atau organisasi yang relevan dengan QA"
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </OptionalDetails>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah pendidikan" onAdd={add} className="mt-1" />
    </div>
  );
};

export default EducationListEditor;
