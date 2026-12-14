import React from 'react';
import type { CertificationEntry } from '../../../../types/portfolio';
import { formatMonth } from '../../../../lib/portfolioFormat';
import { URL_RE } from '../../../../lib/portfolioSections';
import ImageUploadField from '../superadmin/ImageUploadField';
import FormField from '../shared/FormField';
import MonthPicker from '../../../../components/common/MonthPicker';
import { AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass } from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface CertificationListEditorProps {
  certifications: CertificationEntry[];
  onChange: (certifications: CertificationEntry[]) => void;
  submitted: boolean;
}

/** Dates can't be in the future. */
const THIS_MONTH = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();

const emptyEntry = (): CertificationEntry => ({
  id: crypto.randomUUID(),
  name: '',
  issuer: '',
  issuerLogo: '',
  issueDate: '',
  credentialUrl: '',
});

const badUrl = (v?: string) => Boolean(v?.trim() && !URL_RE.test(v.trim()));
const entryHasError = (c: CertificationEntry) => !c.name.trim() || !c.issuer.trim() || !c.issueDate.trim() || badUrl(c.credentialUrl);

const CertificationListEditor: React.FC<CertificationListEditorProps> = ({ certifications, onChange, submitted }) => {
  const { openId, toggle, open } = useOpenEntry();
  const update = (id: string, patch: Partial<CertificationEntry>) => {
    onChange(certifications.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };
  const remove = (id: string) => onChange(certifications.filter((c) => c.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...certifications, entry]);
    open(entry.id);
  };

  if (certifications.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.certifications} />}
        title="Belum ada sertifikasi"
        text="Tambahkan sertifikat QA, misalnya ISTQB, atau sertifikat dari kursus dan bootcamp."
        addLabel="Tambah sertifikasi"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {certifications.map((entry, i) => {
        const hasError = (submitted && entryHasError(entry)) || badUrl(entry.credentialUrl);
        const subtitle = [entry.issuer.trim(), formatMonth(entry.issueDate)].filter(Boolean).join(' · ');
        return (
          <EntryCard
            key={entry.id}
            title={entry.name.trim()}
            placeholderTitle="Sertifikasi baru"
            subtitle={subtitle || 'Isi nama, penerbit, dan tanggal terbit'}
            media={<EntryMedia src={entry.issuerLogo} icon={<SECTION_ICONS.certifications size={40} />} fit="contain" />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(entry.name.trim())}
            noun="sertifikasi"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(certifications, i, d))}
            index={i}
            count={certifications.length}
          >
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-x-5 gap-y-4">
              <ImageUploadField
                label="Logo penerbit"
                value={entry.issuerLogo}
                onChange={(issuerLogo) => update(entry.id, { issuerLogo })}
                feature="portfolio"
                maxWidth={160}
                ratioHint="Rasio 1:1, mis. 160×160px"
                shape="rounded-md"
                objectFit="contain"
              />
              <div className="flex flex-col gap-4 min-w-0">
                <FormField label="Nama sertifikasi" required error={submitted && !entry.name.trim() ? 'Nama sertifikasi wajib diisi.' : null}>
                  <input type="text" value={entry.name} onChange={(e) => update(entry.id, { name: e.target.value })} placeholder="ISTQB Certified Tester Foundation Level" className={inputClass} />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Penerbit" required error={submitted && !entry.issuer.trim() ? 'Penerbit wajib diisi.' : null}>
                    <input type="text" value={entry.issuer} onChange={(e) => update(entry.id, { issuer: e.target.value })} placeholder="ISTQB" className={inputClass} />
                  </FormField>
                  <FormField label="Tanggal terbit" required error={submitted && !entry.issueDate.trim() ? 'Bulan terbit wajib diisi.' : null}>
                    <MonthPicker value={entry.issueDate} onChange={(v) => update(entry.id, { issueDate: v })} max={THIS_MONTH} invalid={submitted && !entry.issueDate.trim()} aria-label="Bulan terbit" />
                  </FormField>
                </div>
                <FormField
                  label="Link kredensial"
                  optional
                  hint={<span className="block mt-1.5 text-[11px] text-ld-fog">Link verifikasi dari penerbit, supaya recruiter bisa mengecek keasliannya.</span>}
                  error={badUrl(entry.credentialUrl) ? 'Link harus diawali http:// atau https://.' : null}
                >
                  <input type="url" value={entry.credentialUrl ?? ''} onChange={(e) => update(entry.id, { credentialUrl: e.target.value })} placeholder="https://…" className={inputClass} />
                </FormField>
              </div>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah sertifikasi" onAdd={add} className="mt-1" />
    </div>
  );
};

export default CertificationListEditor;
