import React from 'react';
import type { EndorsementEntry } from '../../../../types/portfolio';
import { URL_RE } from '../../../../lib/portfolioSections';
import ImageUploadField from '../superadmin/ImageUploadField';
import FormField from '../shared/FormField';
import { AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass, TextHint } from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface EndorsementListEditorProps {
  endorsements: EndorsementEntry[];
  onChange: (endorsements: EndorsementEntry[]) => void;
  submitted: boolean;
}

const emptyEntry = (): EndorsementEntry => ({
  id: crypto.randomUUID(),
  photo: '',
  name: '',
  relation: '',
  message: '',
  linkedinUrl: '',
  date: '',
});

const badUrl = (v?: string) => Boolean(v?.trim() && !URL_RE.test(v.trim()));
const entryHasError = (e: EndorsementEntry) => !e.name.trim() || !e.relation.trim() || !e.message.trim() || badUrl(e.linkedinUrl);

// Endorsements are typed in by the portfolio owner (or an admin) on the
// endorser's behalf; there is no self-service flow for the endorser.
const EndorsementListEditor: React.FC<EndorsementListEditorProps> = ({ endorsements, onChange, submitted }) => {
  const { openId, toggle, open } = useOpenEntry();
  const update = (id: string, patch: Partial<EndorsementEntry>) => {
    onChange(endorsements.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };
  const remove = (id: string) => onChange(endorsements.filter((e) => e.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...endorsements, entry]);
    open(entry.id);
  };

  if (endorsements.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.endorsements} />}
        title="Belum ada endorsement"
        text="Minta testimoni singkat dari lead, rekan kerja, atau mentor, lalu salin ke sini dengan izin mereka."
        addLabel="Tambah endorsement"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {endorsements.map((entry, i) => {
        const hasError = (submitted && entryHasError(entry)) || badUrl(entry.linkedinUrl);
        return (
          <EntryCard
            key={entry.id}
            title={entry.name.trim()}
            placeholderTitle="Endorsement baru"
            subtitle={entry.relation.trim() || entry.message.trim() || 'Isi nama, hubungan, dan pesannya'}
            media={<EntryMedia src={entry.photo} icon={<SECTION_ICONS.endorsements size={40} />} />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(entry.name.trim() || entry.message.trim())}
            noun="endorsement"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(endorsements, i, d))}
            index={i}
            count={endorsements.length}
          >
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-x-5 gap-y-4">
              <ImageUploadField
                label="Foto"
                value={entry.photo}
                onChange={(photo) => update(entry.id, { photo })}
                feature="portfolio"
                maxWidth={200}
                ratioHint="Rasio 1:1, mis. 200×200px"
                shape="rounded-md"
              />
              <div className="flex flex-col gap-4 min-w-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Nama" required error={submitted && !entry.name.trim() ? 'Nama wajib diisi.' : null}>
                    <input type="text" value={entry.name} onChange={(e) => update(entry.id, { name: e.target.value })} placeholder="Nama pemberi testimoni" className={inputClass} />
                  </FormField>
                  <FormField label="Hubungan dengan kamu" required error={submitted && !entry.relation.trim() ? 'Hubungan wajib diisi.' : null}>
                    <input type="text" value={entry.relation} onChange={(e) => update(entry.id, { relation: e.target.value })} placeholder="QA Lead di PT Contoh" className={inputClass} />
                  </FormField>
                </div>
                <FormField label="Profil LinkedIn" optional error={badUrl(entry.linkedinUrl) ? 'Link harus diawali http:// atau https://.' : null}>
                  <input type="url" value={entry.linkedinUrl ?? ''} onChange={(e) => update(entry.id, { linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/…" className={inputClass} />
                </FormField>
              </div>
              <FormField label="Isi testimoni" required className="md:col-span-2" error={submitted && !entry.message.trim() ? 'Isi testimoni wajib diisi.' : null}>
                <textarea
                  value={entry.message}
                  onChange={(e) => update(entry.id, { message: e.target.value })}
                  rows={4}
                  placeholder="Tulis persis seperti yang mereka sampaikan."
                  className={inputClass}
                />
                <TextHint tip="2 sampai 4 kalimat paling enak dibaca." length={entry.message.length} recommended={400} />
              </FormField>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah endorsement" onAdd={add} className="mt-1" />
    </div>
  );
};

export default EndorsementListEditor;
