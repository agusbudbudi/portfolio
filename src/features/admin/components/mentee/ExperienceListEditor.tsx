import React from 'react';
import Select from '../../../../components/common/Select';
import { WORK_ARRANGEMENT_OPTIONS, type EmploymentType, type ExperienceEntry, type WorkArrangement } from '../../../../types/portfolio';
import { periodLabel } from '../../../../lib/portfolioFormat';
import ImageUploadField from '../superadmin/ImageUploadField';
import FormField from '../shared/FormField';
import MonthPicker from '../../../../components/common/MonthPicker';
import Checkbox from '../../../../components/common/Checkbox';
import {
  AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass, OptionalDetails, TextHint,
} from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface ExperienceListEditorProps {
  experience: ExperienceEntry[];
  onChange: (experience: ExperienceEntry[]) => void;
  submitted: boolean;
}

const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  'full-time': 'Full time',
  'part-time': 'Part time',
  contract: 'Kontrak',
  internship: 'Magang',
  freelance: 'Freelance',
};

/** Dates can't be in the future. */
const THIS_MONTH = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();

const emptyEntry = (): ExperienceEntry => ({
  id: crypto.randomUUID(),
  company: '',
  companyLogo: '',
  position: '',
  employmentType: 'full-time',
  workArrangement: undefined,
  location: '',
  jobDesc: '',
  startDate: '',
  endDate: '',
  isCurrent: false,
});

const entryHasError = (e: ExperienceEntry) =>
  !e.company.trim() || !e.position.trim() || !e.jobDesc.trim() || !e.startDate.trim() || (!e.isCurrent && !e.endDate?.trim());

const ExperienceListEditor: React.FC<ExperienceListEditorProps> = ({ experience, onChange, submitted }) => {
  const { openId, toggle, open } = useOpenEntry();
  const update = (id: string, patch: Partial<ExperienceEntry>) => {
    onChange(experience.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };
  const remove = (id: string) => onChange(experience.filter((e) => e.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...experience, entry]);
    open(entry.id);
  };

  if (experience.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.experience} />}
        title="Belum ada pengalaman kerja"
        text="Mulai dari pekerjaan terbaru. Magang, freelance, dan kontrak juga boleh dimasukkan."
        addLabel="Tambah pengalaman"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {experience.map((entry, i) => {
        const hasError = submitted && entryHasError(entry);
        const title = [entry.position.trim(), entry.company.trim()].filter(Boolean).join(' · ');
        return (
          <EntryCard
            key={entry.id}
            title={title}
            placeholderTitle="Pengalaman baru"
            subtitle={periodLabel(entry.startDate, entry.endDate, entry.isCurrent) || 'Isi posisi, perusahaan, dan periode'}
            media={<EntryMedia src={entry.companyLogo} icon={<SECTION_ICONS.experience size={40} />} fit="contain" />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(title)}
            noun="pengalaman"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(experience, i, d))}
            index={i}
            count={experience.length}
          >
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Posisi" required error={submitted && !entry.position.trim() ? 'Posisi wajib diisi.' : null}>
                  <input type="text" value={entry.position} onChange={(e) => update(entry.id, { position: e.target.value })} placeholder="QA Engineer" className={inputClass} />
                </FormField>
                <FormField label="Perusahaan" required error={submitted && !entry.company.trim() ? 'Perusahaan wajib diisi.' : null}>
                  <input type="text" value={entry.company} onChange={(e) => update(entry.id, { company: e.target.value })} placeholder="Nama perusahaan" className={inputClass} />
                </FormField>
                <FormField label="Mulai" required error={submitted && !entry.startDate.trim() ? 'Bulan mulai wajib diisi.' : null}>
                  <MonthPicker value={entry.startDate} onChange={(v) => update(entry.id, { startDate: v })} max={THIS_MONTH} invalid={submitted && !entry.startDate.trim()} aria-label="Bulan mulai" />
                </FormField>
                {entry.isCurrent ? (
                  <FormField label="Selesai">
                    <div className="px-3.5 py-2.5 rounded-lg border border-ld-frost bg-ld-cloud text-sm text-ld-slate">Sekarang</div>
                  </FormField>
                ) : (
                  <FormField label="Selesai" required error={submitted && !entry.endDate?.trim() ? 'Bulan selesai wajib diisi, atau centang "Saya masih bekerja di sini".' : null}>
                    <MonthPicker value={entry.endDate ?? ''} onChange={(v) => update(entry.id, { endDate: v })} min={entry.startDate || undefined} max={THIS_MONTH} invalid={submitted && !entry.endDate?.trim()} aria-label="Bulan selesai" />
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
                  Saya masih bekerja di sini
                </Checkbox>
              </div>

              <FormField label="Apa yang kamu kerjakan" required error={submitted && !entry.jobDesc.trim() ? 'Ceritakan singkat apa yang kamu kerjakan.' : null}>
                <textarea
                  value={entry.jobDesc}
                  onChange={(e) => update(entry.id, { jobDesc: e.target.value })}
                  rows={5}
                  placeholder={'- Menulis dan menjalankan 120 test case fitur pembayaran\n- Menemukan 30 bug sebelum rilis\n- Menyusun checklist regression bersama tim'}
                  className={inputClass}
                />
                <TextHint tip="Sebut angka dan hasil. Satu poin per baris lebih mudah dibaca." length={entry.jobDesc.length} />
              </FormField>

              <OptionalDetails
                summary="Logo, tipe pekerjaan, dan lokasi"
                filled={Boolean(entry.companyLogo || entry.workArrangement || entry.location || (entry.employmentType && entry.employmentType !== 'full-time'))}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ImageUploadField
                    label="Logo perusahaan"
                    value={entry.companyLogo}
                    onChange={(companyLogo) => update(entry.id, { companyLogo })}
                    feature="portfolio"
                    maxWidth={160}
                    ratioHint="Rasio 1:1, mis. 160×160px"
                    shape="rounded-md"
                    objectFit="contain"
                  />
                  <div className="flex flex-col gap-4">
                    <FormField label="Tipe pekerjaan">
                      <Select
                        value={entry.employmentType ?? 'full-time'}
                        onChange={(v) => update(entry.id, { employmentType: v as EmploymentType })}
                        className={inputClass}
                        options={Object.entries(EMPLOYMENT_TYPE_LABEL).map(([value, label]) => ({ value, label }))}
                      />
                    </FormField>
                    <FormField label="Sistem kerja">
                      <Select
                        value={entry.workArrangement ?? ''}
                        onChange={(v) => update(entry.id, { workArrangement: (v || undefined) as WorkArrangement | undefined })}
                        className={inputClass}
                        options={[{ value: '', label: 'Tidak ditampilkan' }, ...WORK_ARRANGEMENT_OPTIONS]}
                      />
                    </FormField>
                  </div>
                  <FormField label="Lokasi" className="md:col-span-2">
                    <input type="text" value={entry.location ?? ''} onChange={(e) => update(entry.id, { location: e.target.value })} placeholder="Jakarta, Indonesia" className={inputClass} />
                  </FormField>
                </div>
              </OptionalDetails>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah pengalaman" onAdd={add} className="mt-1" />
    </div>
  );
};

export default ExperienceListEditor;
