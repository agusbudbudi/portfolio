import React from 'react';
import { Trash2 } from 'lucide-react';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import type { GithubRepoEntry } from '../../../../types/portfolio';
import { GITHUB_REPO_URL_RE } from '../../../../lib/portfolioValidation';
import { AddEntryButton, LIST_INPUT_CLASS as inputClass } from './listEditorKit';

interface GithubRepoListEditorProps {
  repos: GithubRepoEntry[];
  onChange: (repos: GithubRepoEntry[]) => void;
  submitted: boolean;
}

const emptyEntry = (): GithubRepoEntry => ({ id: crypto.randomUUID(), url: '' });

// Only the repo URL is stored: title, description and thumbnail are fetched
// live from the GitHub API on the public page (useGithubRepos.ts).
const GithubRepoListEditor: React.FC<GithubRepoListEditorProps> = ({ repos, onChange, submitted }) => {
  const update = (id: string, url: string) => onChange(repos.map((r) => (r.id === id ? { ...r, url } : r)));
  const remove = (id: string) => onChange(repos.filter((r) => r.id !== id));
  const add = () => onChange([...repos, emptyEntry()]);

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs leading-relaxed text-ld-slate">
        Tempel link repo publik. Judul, deskripsi, dan gambarnya diambil otomatis dari GitHub. Pilih repo automation terbaik kamu, 2 sampai 4 sudah cukup.
      </p>
      {repos.map((entry, i) => {
        const trimmed = entry.url.trim();
        const error = submitted && !trimmed
          ? 'Link repo wajib diisi, atau hapus baris ini.'
          : trimmed && !GITHUB_REPO_URL_RE.test(trimmed)
            ? 'Harus link repo GitHub, mis. https://github.com/username/nama-repo.'
            : null;
        return (
          <div key={entry.id} data-field-error={error ? 'true' : undefined}>
            <div className="flex items-center gap-2">
              <SECTION_ICONS.github size={40} className="shrink-0" />
              <input
                type="url"
                value={entry.url}
                onChange={(e) => update(entry.id, e.target.value)}
                placeholder="https://github.com/username/nama-repo"
                aria-label={`Link repo ${i + 1}`}
                className={`${inputClass} ${error ? 'border-red-300' : ''}`}
              />
              <button
                type="button"
                onClick={() => remove(entry.id)}
                aria-label={`Hapus repo ${i + 1}`}
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg text-ld-fog hover:text-red-500 hover:bg-red-50 cursor-pointer border-none bg-transparent transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
            {error && <p className="m-0 mt-1.5 ml-12 text-xs text-red-500">{error}</p>}
          </div>
        );
      })}
      <AddEntryButton label={repos.length ? 'Tambah repo lain' : 'Tambah repo'} onAdd={add} />
    </div>
  );
};

export default GithubRepoListEditor;
