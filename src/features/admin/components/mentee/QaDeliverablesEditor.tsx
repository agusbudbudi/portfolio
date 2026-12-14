import React from 'react';
import { Plus } from 'lucide-react';
import type { QaDeliverableEntry, QaDeliverablesConfig } from '../../../../types/portfolio';
import { URL_RE } from '../../../../lib/portfolioSections';
import FormField from '../shared/FormField';
import { AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass, OptionalDetails } from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface QaDeliverablesEditorProps {
  value: QaDeliverablesConfig;
  onChange: (value: QaDeliverablesConfig) => void;
  submitted: boolean;
}

const emptyEntry = (title = ''): QaDeliverableEntry => ({
  id: crypto.randomUUID(),
  title,
  subtitle: '',
  url: '',
});

/** One-click starters for the usual QA documents. */
const TEMPLATES = ['Test Plan', 'Test Case', 'Bug Report', 'Test Report', 'Test Scenario'];

const entryHasError = (d: QaDeliverableEntry) => !d.title.trim() || !URL_RE.test(d.url.trim());

// QA documents (test case, test plan, bug report, …) as links. The section
// heading ships pre-filled (QA_DELIVERABLES_DEFAULT_*), so it sits folded
// at the bottom; most people only add documents.
const QaDeliverablesEditor: React.FC<QaDeliverablesEditorProps> = ({ value, onChange, submitted }) => {
  const items = value.items;
  const { openId, toggle, open } = useOpenEntry();

  const update = (id: string, patch: Partial<QaDeliverableEntry>) => {
    onChange({ ...value, items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  };
  const remove = (id: string) => onChange({ ...value, items: items.filter((item) => item.id !== id) });
  const add = (title = '') => {
    const entry = emptyEntry(title);
    onChange({ ...value, items: [...items, entry] });
    open(entry.id);
  };
  const headingError = submitted && (!value.title.trim() || !value.subtitle.trim());

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-ld-frost bg-ld-cloud/40 p-3.5">
        <p className="m-0 mb-2.5 text-xs font-medium text-ld-graphite">Tambah cepat</p>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => add(t)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer transition-colors"
            >
              <Plus size={13} /> {t}
            </button>
          ))}
        </div>
      </div>

      {items.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {items.map((entry, i) => {
            const urlTrimmed = entry.url.trim();
            const urlInvalid = urlTrimmed.length > 0 && !URL_RE.test(urlTrimmed);
            const hasError = (submitted && entryHasError(entry)) || urlInvalid;
            return (
              <EntryCard
                key={entry.id}
                title={entry.title.trim()}
                placeholderTitle="Dokumen baru"
                subtitle={entry.subtitle?.trim() || urlTrimmed || 'Tempel link dokumennya'}
                media={<EntryMedia icon={<SECTION_ICONS.qaDeliverables size={40} />} />}
                open={openId === entry.id || hasError}
                onToggle={() => toggle(entry.id)}
                hasError={hasError}
                confirmRemove={Boolean(urlTrimmed)}
                noun="dokumen"
                onRemove={() => remove(entry.id)}
                onMove={(d) => onChange({ ...value, items: moveItem(items, i, d) })}
                index={i}
                count={items.length}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Judul dokumen" required error={submitted && !entry.title.trim() ? 'Judul wajib diisi.' : null}>
                    <input type="text" value={entry.title} onChange={(e) => update(entry.id, { title: e.target.value })} placeholder="Test Case: Modul Login" className={inputClass} />
                  </FormField>
                  <FormField label="Keterangan" optional>
                    <input type="text" value={entry.subtitle ?? ''} onChange={(e) => update(entry.id, { subtitle: e.target.value })} placeholder="Google Sheets, 40 test case" className={inputClass} />
                  </FormField>
                  <FormField
                    label="Link dokumen"
                    required
                    className="md:col-span-2"
                    hint={<span className="block mt-1.5 text-[11px] text-ld-fog">Pastikan bisa dibuka tanpa login (akses "Siapa saja yang memiliki link") dan tidak berisi data rahasia perusahaan.</span>}
                    error={submitted && !urlTrimmed ? 'Link dokumen wajib diisi.' : urlInvalid ? 'Link harus diawali http:// atau https://.' : null}
                  >
                    <input type="url" value={entry.url} onChange={(e) => update(entry.id, { url: e.target.value })} placeholder="https://docs.google.com/…" className={inputClass} />
                  </FormField>
                </div>
              </EntryCard>
            );
          })}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyList
          art={<EmptySectionArt icon={SECTION_ICONS.qaDeliverables} />}
          title="Belum ada dokumen"
          text={<>Pilih jenis dokumen di &quot;Tambah cepat&quot; di atas, atau <button type="button" onClick={() => add()} className="p-0 border-none bg-transparent text-[13px] font-medium text-ld-violet underline cursor-pointer">tambah dokumen lain</button>.</>}
        />
      ) : (
        <AddEntryButton label="Tambah dokumen lain" onAdd={() => add()} />
      )}

      <OptionalDetails summary="Judul bagian di portfolio" note="(sudah terisi, ubah kalau perlu)" forceOpen={headingError}>
        <div className="flex flex-col gap-4">
          <FormField label="Judul" required error={submitted && !value.title.trim() ? 'Judul bagian wajib diisi.' : null}>
            <input type="text" value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} className={inputClass} />
          </FormField>
          <FormField label="Subjudul" required error={submitted && !value.subtitle.trim() ? 'Subjudul bagian wajib diisi.' : null}>
            <input type="text" value={value.subtitle} onChange={(e) => onChange({ ...value, subtitle: e.target.value })} className={inputClass} />
          </FormField>
        </div>
      </OptionalDetails>
    </div>
  );
};

export default QaDeliverablesEditor;
