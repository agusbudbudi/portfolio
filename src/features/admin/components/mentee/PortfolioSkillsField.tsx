import React, { useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import { SKILL_LEVEL_OPTIONS, type PortfolioSkillEntry, type SkillConfig, type SkillLevel } from '../../../../types/portfolio';
import { slugify } from '../../../../lib/portfolioValidation';
import { useAdminSkillsStore } from '../../../../store/useAdminSkillsStore';

// Name-search dropdown for picking which skills a mentee wants to show on
// their portfolio, plus a per-skill proficiency level. Suggestions come from
// the shared Skills master list (Skills tab) — typing a name that doesn't
// match anything yet offers to create it inline via the skills store (same
// as SkillForm), so it stays consistent with the server-side check that
// every skillEntries[].skillId exists in the skills document
// (portfolioValidation.ts's validatePortfolioData).
interface PortfolioSkillsFieldProps {
  allSkills: SkillConfig[];
  entries: PortfolioSkillEntry[];
  onChange: (entries: PortfolioSkillEntry[]) => void;
}

const inputClass =
  'w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx placeholder:text-ld-fog focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';

/** Quick-add chips shown under the search box. */
const SUGGESTION_COUNT = 10;

const DEFAULT_LEVEL: SkillLevel = 'intermediate';

const PortfolioSkillsField: React.FC<PortfolioSkillsFieldProps> = ({ allSkills, entries, onChange }) => {
  const upsertSkill = useAdminSkillsStore((s) => s.upsertSkill);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const selectedIds = entries.map((e) => e.skillId);
  const skillById = new Map(allSkills.map((s) => [s.id, s]));
  const availableSkills = allSkills.filter((s) => !selectedIds.includes(s.id));
  const q = query.trim().toLowerCase();

  // Every matching skill, A-Z (the panel scrolls).
  const matches = (q ? availableSkills.filter((s) => s.name.toLowerCase().includes(q)) : availableSkills)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  const exactMatch = q.length > 0 && allSkills.some((s) => s.name.toLowerCase() === q);
  const canCreate = q.length > 0 && !exactMatch;

  const select = (skill: SkillConfig) => {
    onChange([...entries, { skillId: skill.id, level: DEFAULT_LEVEL }]);
    setQuery('');
    setOpen(false);
  };

  const createAndSelect = async () => {
    const name = query.trim();
    if (!name) return;
    setCreateError(null);
    setCreating(true);
    const id = slugify(name);
    const result = await upsertSkill({ id, name });
    setCreating(false);
    if (!result.ok) {
      setCreateError(result.reason ?? `Gagal menambah skill "${name}".`);
      return;
    }
    onChange([...entries, { skillId: id, level: DEFAULT_LEVEL }]);
    setQuery('');
    setOpen(false);
  };

  const remove = (skillId: string) => onChange(entries.filter((e) => e.skillId !== skillId));
  const setLevel = (skillId: string, level: SkillLevel) =>
    onChange(entries.map((e) => (e.skillId === skillId ? { ...e, level } : e)));

  const suggestions = availableSkills.slice(0, SUGGESTION_COUNT);

  return (
    <div>
    <div className="relative">
      <Search size={16} className="absolute left-3.5 top-3 text-ld-fog pointer-events-none" />
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => setOpen(false), 150); }}
        placeholder="Cari skill, mis. API Testing atau Postman"
        autoComplete="off"
        className={inputClass}
      />
      {open && (matches.length > 0 || canCreate) && (
        <ul className="absolute z-10 top-full left-0 right-0 mt-1 rounded-lg border border-ld-frost bg-white shadow-lg max-h-64 overflow-y-auto py-1">
          {matches.map((skill) => (
            <li key={skill.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(skill)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-ld-onyx hover:bg-ld-cloud cursor-pointer border-none bg-transparent"
              >
                <span>{skill.name}</span>
              </button>
            </li>
          ))}
          {canCreate && (
            <li>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={createAndSelect}
                disabled={creating}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-ld-violet hover:bg-ld-cloud cursor-pointer border-none bg-transparent disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {creating ? <Loader2 size={14} className="animate-spin shrink-0" /> : <Plus size={14} className="shrink-0" />}
                <span>Tambah skill "{query.trim()}"</span>
              </button>
            </li>
          )}
        </ul>
      )}
      </div>
      {createError && <p className="text-xs text-red-500 mt-1.5 m-0">{createError}</p>}

      {suggestions.length > 0 && (
        <div className="mt-3">
          <p className="m-0 mb-2 text-[11px] font-medium text-ld-steel">Saran skill, klik untuk menambah</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => select(skill)}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-ld-frost bg-white text-xs text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer transition-colors"
              >
                <Plus size={12} /> {skill.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <div className="flex flex-col gap-2 mt-4">
          <p className="m-0 text-[11px] font-medium text-ld-steel">Skill kamu ({entries.length}) dan tingkat penguasaannya</p>
          {entries.map((entry) => {
            const skill = skillById.get(entry.skillId);
            if (!skill) return null;
            return (
              <div
                key={entry.skillId}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 pl-3.5 pr-2 py-2 rounded-lg border border-ld-frost bg-white"
              >
                <span className="text-sm font-medium text-ld-onyx flex-grow min-w-0 truncate">{skill.name}</span>
                <div role="radiogroup" aria-label={`Level ${skill.name}`} className="inline-flex shrink-0 p-0.5 rounded-lg bg-ld-cloud">
                  {SKILL_LEVEL_OPTIONS.map((opt) => {
                    const active = entry.level === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setLevel(entry.skillId, opt.value)}
                        className={`h-7 px-2.5 rounded-md border-none text-xs font-medium cursor-pointer transition-colors ${active ? 'bg-white text-ld-violet shadow-[0_1px_3px_rgba(39,40,53,0.12)]' : 'bg-transparent text-ld-steel hover:text-ld-graphite'}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => remove(entry.skillId)}
                  aria-label={`Hapus ${skill.name}`}
                  className="p-1 rounded-full text-ld-fog hover:text-red-500 hover:bg-red-50 cursor-pointer border-none bg-transparent shrink-0"
                >
                  <X size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PortfolioSkillsField;
