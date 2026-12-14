import React from 'react';
import Select from '../../../../components/common/Select';
import { Apple, ExternalLink, Globe, ImageIcon, Monitor, Plus, Smartphone, X } from 'lucide-react';
import { PROJECT_PLATFORM_OPTIONS, PROJECT_TYPE_BADGE_COLOR, PROJECT_TYPE_OPTIONS, type ProjectEntry, type ProjectPlatform, type ProjectPlatformLink, type ProjectType, type ToolConfig } from '../../../../types/portfolio';
import { URL_RE } from '../../../../lib/portfolioSections';
import ImageUploadField from '../superadmin/ImageUploadField';
import ProjectToolsField from './ProjectToolsField';
import FormField from '../shared/FormField';
import { AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass, OptionalDetails, TextHint } from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';
import { toolLogo } from '../../../../lib/toolLogo';

const PLATFORM_ICON: Record<ProjectPlatform, React.ComponentType<{ size?: number }>> = {
  web: Globe,
  ios: Apple,
  android: Smartphone,
  desktop: Monitor,
  other: ExternalLink,
};

interface ProjectListEditorProps {
  projects: ProjectEntry[];
  tools: ToolConfig[];
  onChange: (projects: ProjectEntry[]) => void;
  submitted: boolean;
}

const inputBaseClass =
  'px-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx placeholder:text-ld-fog focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';

const emptyEntry = (): ProjectEntry => ({
  id: crypto.randomUUID(),
  thumbnail: '',
  name: '',
  description: '',
  toolIds: [],
  projectUrl: '',
  platforms: [],
});

const emptyPlatformLink = (): ProjectPlatformLink => ({ platform: 'web', url: '' });

const badUrl = (v?: string) => Boolean(v?.trim() && !URL_RE.test(v.trim()));
const entryHasError = (p: ProjectEntry) =>
  !p.name.trim() || !p.description.trim() || badUrl(p.projectUrl) || Boolean(p.platforms?.some((pl) => badUrl(pl.url)));

const ProjectListEditor: React.FC<ProjectListEditorProps> = ({ projects, tools, onChange, submitted }) => {
  const { openId, toggle, open } = useOpenEntry();
  const update = (id: string, patch: Partial<ProjectEntry>) => {
    onChange(projects.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };
  const remove = (id: string) => onChange(projects.filter((p) => p.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...projects, entry]);
    open(entry.id);
  };

  if (projects.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.projects} />}
        title="Belum ada project"
        text="Aplikasi yang pernah kamu uji, project latihan, atau hasil QA Simulator. Satu project yang dijelaskan dengan baik lebih kuat dari banyak project tanpa penjelasan."
        addLabel="Tambah project"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {projects.map((entry, i) => {
        const urlTrimmed = (entry.projectUrl ?? '').trim();
        const urlInvalid = badUrl(entry.projectUrl);
        const projectTools = entry.toolIds.map((id) => tools.find((t) => t.id === id)).filter((t): t is ToolConfig => Boolean(t));
        const visibleProjectTools = projectTools.slice(0, 5);
        const extraProjectToolsCount = projectTools.length - visibleProjectTools.length;
        const platforms = entry.platforms ?? [];
        const hasError = (submitted && entryHasError(entry)) || urlInvalid || platforms.some((pl) => badUrl(pl.url));
        const typeLabel = PROJECT_TYPE_OPTIONS.find((o) => o.value === entry.projectType)?.label;
        const subtitle = [typeLabel, entry.toolIds.length ? `${entry.toolIds.length} tools` : ''].filter(Boolean).join(' · ');

        const updatePlatform = (index: number, patch: Partial<ProjectPlatformLink>) => {
          update(entry.id, { platforms: platforms.map((p, j) => (j === index ? { ...p, ...patch } : p)) });
        };
        const removePlatform = (index: number) => {
          update(entry.id, { platforms: platforms.filter((_, j) => j !== index) });
        };
        const addPlatform = () => {
          update(entry.id, { platforms: [...platforms, emptyPlatformLink()] });
        };

        return (
          <EntryCard
            key={entry.id}
            title={entry.name.trim()}
            placeholderTitle="Project baru"
            subtitle={subtitle || entry.description.trim() || 'Isi nama dan penjelasan project'}
            media={<EntryMedia src={entry.thumbnail} icon={<SECTION_ICONS.projects size={40} />} wide />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(entry.name.trim())}
            noun="project"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(projects, i, d))}
            index={i}
            count={projects.length}
          >
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-5">
              {/* Left: inputs */}
              <div className="flex flex-col gap-4 min-w-0">
                <FormField label="Nama project" required error={submitted && !entry.name.trim() ? 'Nama project wajib diisi.' : null}>
                  <input type="text" value={entry.name} onChange={(e) => update(entry.id, { name: e.target.value })} placeholder="Testing aplikasi e-wallet" className={inputClass} />
                </FormField>
                <FormField label="Penjelasan" required error={submitted && !entry.description.trim() ? 'Penjelasan project wajib diisi.' : null}>
                  <textarea
                    value={entry.description}
                    onChange={(e) => update(entry.id, { description: e.target.value })}
                    rows={4}
                    placeholder="Apa aplikasinya, apa peran kamu, dan hasilnya. Mis. menguji fitur top up dan transfer, menulis 80 test case, menemukan 15 bug."
                    className={inputClass}
                  />
                  <TextHint tip="Konteks, peran kamu, lalu hasilnya." length={entry.description.length} />
                </FormField>
                <div>
                  <span className="block text-xs font-medium text-ld-graphite mb-1.5">Tools yang dipakai</span>
                  {tools.length === 0 ? (
                    <p className="text-xs text-ld-fog m-0">Daftar tools belum tersedia.</p>
                  ) : (
                    <ProjectToolsField allTools={tools} selectedIds={entry.toolIds} onChange={(toolIds) => update(entry.id, { toolIds })} />
                  )}
                </div>
                <FormField label="Link project" optional error={urlInvalid ? 'Link harus diawali http:// atau https://.' : null}>
                  <input type="url" value={entry.projectUrl ?? ''} onChange={(e) => update(entry.id, { projectUrl: e.target.value })} placeholder="https://… (dokumen, repo, atau demo)" className={inputClass} />
                </FormField>

                <OptionalDetails summary="Tipe project dan platform" filled={Boolean(entry.projectType || platforms.length)} forceOpen={platforms.some((pl) => badUrl(pl.url))}>
                  <div className="flex flex-col gap-4">
                    <FormField label="Tipe project">
                      <Select
                        value={entry.projectType ?? ''}
                        onChange={(v) => update(entry.id, { projectType: v ? (v as ProjectType) : undefined })}
                        className={inputClass}
                        options={[{ value: '', label: 'Tidak ditampilkan' }, ...PROJECT_TYPE_OPTIONS]}
                      />
                    </FormField>
                    <div>
                      <span className="block text-xs font-medium text-ld-graphite mb-1.5">Platform aplikasi</span>
                      <div className="flex flex-col gap-2">
                        {platforms.map((link, j) => {
                          const linkInvalid = badUrl(link.url);
                          return (
                            <div key={j} className="flex flex-col gap-1" data-field-error={linkInvalid ? 'true' : undefined}>
                              <div className="flex gap-2 min-w-0">
                                <Select
                                  value={link.platform}
                                  onChange={(v) => updatePlatform(j, { platform: v as ProjectPlatformLink['platform'] })}
                                  className={`${inputBaseClass} w-32 shrink-0`}
                                  aria-label="Platform"
                                  options={PROJECT_PLATFORM_OPTIONS}
                                />
                                <input
                                  type="url"
                                  value={link.url ?? ''}
                                  onChange={(e) => updatePlatform(j, { url: e.target.value })}
                                  placeholder="Link store atau web (opsional)"
                                  className={`${inputBaseClass} flex-1 min-w-0`}
                                />
                                <button
                                  type="button"
                                  onClick={() => removePlatform(j)}
                                  aria-label={`Hapus platform ${j + 1}`}
                                  className="w-10 shrink-0 flex items-center justify-center rounded-lg text-ld-fog hover:text-red-500 hover:bg-red-50 cursor-pointer border-none bg-transparent transition-colors"
                                >
                                  <X size={15} />
                                </button>
                              </div>
                              {linkInvalid && <p className="text-xs text-red-500 m-0">Link harus diawali http:// atau https://.</p>}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={addPlatform}
                        className="mt-2 inline-flex items-center gap-1 p-0 text-xs font-medium text-ld-violet cursor-pointer border-none bg-transparent"
                      >
                        <Plus size={13} /> Tambah platform
                      </button>
                    </div>
                  </div>
                </OptionalDetails>
              </div>

              {/* Right: thumbnail upload + live preview matching the public project card */}
              <div className="flex flex-col gap-3">
                <ImageUploadField
                  label="Gambar project"
                  value={entry.thumbnail}
                  onChange={(thumbnail) => update(entry.id, { thumbnail })}
                  feature="portfolio"
                  maxWidth={800}
                  ratioHint="Rasio 16:9, mis. 800×450px"
                  preview="natural"
                />
                <span className="block text-xs font-medium text-ld-graphite">Tampilan di portfolio</span>
                <div className="bg-ld-canvas border border-ld-ash rounded-xl overflow-hidden flex flex-col">
                  <div className="relative w-full aspect-video overflow-hidden bg-ld-cloud border-b border-ld-ash flex items-center justify-center">
                    {entry.projectType && (
                      <span className={`absolute bottom-0 right-0 px-3 py-1 rounded-tl-lg text-[11px] font-semibold shadow-sm ${PROJECT_TYPE_BADGE_COLOR[entry.projectType]}`}>
                        {typeLabel}
                      </span>
                    )}
                    {entry.thumbnail ? (
                      <img src={entry.thumbnail} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5 text-ld-fog p-4 text-center">
                        <ImageIcon size={24} />
                        <span className="text-[11px] leading-snug">Belum ada gambar. Screenshot aplikasinya sudah cukup.</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 pb-2 flex-grow">
                    <h4 className="text-base font-ld-display font-semibold text-ld-graphite tracking-[-0.01em] mb-2">{entry.name || 'Nama project'}</h4>
                    <p className="text-ld-slate text-xs leading-relaxed mb-4 line-clamp-3">{entry.description || 'Penjelasan project akan tampil di sini.'}</p>
                    {platforms.length > 0 && (
                      <div className="flex flex-wrap gap-3 mb-4">
                        {platforms.map((p, k) => {
                          const Icon = PLATFORM_ICON[p.platform];
                          return (
                            <span key={k} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ld-graphite">
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-ld-violet text-white shrink-0">
                                <Icon size={11} />
                              </span>
                              {PROJECT_PLATFORM_OPTIONS.find((o) => o.value === p.platform)?.label}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-3 flex justify-between items-center border-t border-ld-ash bg-ld-cloud/50 gap-3">
                    <div className="flex gap-2.5 flex-wrap items-center">
                      {visibleProjectTools.map((tool) => (
                        <img key={tool.id} src={toolLogo(tool)} alt={tool.name} title={tool.name} className="h-5 object-contain" />
                      ))}
                      {extraProjectToolsCount > 0 && <span className="text-xs font-medium text-ld-violet">+{extraProjectToolsCount}</span>}
                    </div>
                    {urlTrimmed && !urlInvalid && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 bg-ld-canvas text-ld-violet border border-ld-ash rounded-lg font-medium text-xs whitespace-nowrap">
                        Lihat Project <ExternalLink size={14} />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah project" onAdd={add} className="mt-1" />
    </div>
  );
};

export default ProjectListEditor;
