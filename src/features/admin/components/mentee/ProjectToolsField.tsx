import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import type { ToolConfig } from '../../../../types/portfolio';
import { loadThesvgRegistry, searchThesvgIcons, thesvgIconUrl, type ThesvgIcon } from '../../../../lib/thesvgRegistry';
import { useAdminToolsStore } from '../../../../store/useAdminToolsStore';
import { slugify } from '../../../../lib/portfolioValidation';
import { toolLogo } from '../../../../lib/toolLogo';

// Name-search dropdown for picking which tools a project used. Suggestions
// merge two sources: tools already defined in the Tools tab (picked as-is),
// and the thesvg.org CDN registry (https://github.com/glincker/thesvg) for
// brands that aren't in the Tools tab yet — picking one of those creates
// the tool for real via the tools store (same as ToolForm), so it satisfies
// the server-side check that every project.toolIds entry exists in the
// tools document (portfolioValidation.ts's validateProjects).
interface ProjectToolsFieldProps {
  allTools: ToolConfig[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

type Suggestion =
  | { source: 'local'; tool: ToolConfig }
  | { source: 'cdn'; icon: ThesvgIcon };

const inputClass =
  'w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx placeholder:text-ld-fog focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac';

/** Icon-library suggestions shown under the existing tools. */
const CDN_LIMIT = 6;

const ProjectToolsField: React.FC<ProjectToolsFieldProps> = ({ allTools, selectedIds, onChange }) => {
  const upsertTool = useAdminToolsStore((s) => s.upsertTool);
  const [registry, setRegistry] = useState<ThesvgIcon[] | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [creatingSlug, setCreatingSlug] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    loadThesvgRegistry().then(setRegistry);
  }, []);

  const selectedTools = allTools.filter((t) => selectedIds.includes(t.id));
  const availableTools = allTools.filter((t) => !selectedIds.includes(t.id));
  const existingIds = new Set(allTools.map((t) => t.id));
  const q = query.trim().toLowerCase();

  // Every existing tool that matches (all of them, A-Z, while the box is
  // empty; the panel scrolls). The icon library has thousands of entries, so
  // only its best few matches are added under them once 2+ letters are typed.
  const localMatches: Suggestion[] = (q ? availableTools.filter((t) => t.name.toLowerCase().includes(q)) : availableTools)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'id'))
    .map((tool) => ({ source: 'local', tool }));

  const cdnMatches: Suggestion[] = registry && q.length >= 2
    ? searchThesvgIcons(registry, q, CDN_LIMIT + 4)
        .filter((icon) => !existingIds.has(icon.slug))
        .slice(0, CDN_LIMIT)
        .map((icon) => ({ source: 'cdn', icon }))
    : [];

  const suggestions = [...localMatches, ...cdnMatches];
  // Typed name not in the list (nor among the library matches): offer to add
  // it as a tool without a logo (TOOL_FALLBACK_LOGO stands in), same as Skills.
  const typed = query.trim();
  const typedSlug = slugify(typed);
  const canCreate = typed.length >= 2 && typedSlug.length > 0
    && !allTools.some((t) => t.id === typedSlug || t.name.toLowerCase() === q)
    && !cdnMatches.some((m) => m.source === 'cdn' && m.icon.title.toLowerCase() === q);

  const createNamed = async () => {
    if (!canCreate) return;
    setCreateError(null);
    setCreatingSlug(typedSlug);
    const result = await upsertTool({ id: typedSlug, name: typed });
    setCreatingSlug(null);
    if (!result.ok) {
      setCreateError(result.reason ?? `Gagal menambah tool "${typed}".`);
      return;
    }
    onChange([...selectedIds, typedSlug]);
    setQuery('');
    setOpen(false);
  };

  const selectLocal = (tool: ToolConfig) => {
    onChange([...selectedIds, tool.id]);
    setQuery('');
    setOpen(false);
  };

  const selectCdn = async (icon: ThesvgIcon) => {
    setCreateError(null);
    setCreatingSlug(icon.slug);
    const result = await upsertTool({ id: icon.slug, name: icon.title, logo: thesvgIconUrl(icon.slug) });
    setCreatingSlug(null);
    if (!result.ok) {
      setCreateError(result.reason ?? `Gagal menambah tool "${icon.title}".`);
      return;
    }
    onChange([...selectedIds, icon.slug]);
    setQuery('');
    setOpen(false);
  };

  const remove = (toolId: string) => onChange(selectedIds.filter((id) => id !== toolId));

  return (
    <div className="relative">
      <Search size={16} className="absolute left-3.5 top-3 text-ld-fog pointer-events-none" />
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => setOpen(false), 150); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && canCreate && suggestions.length === 0) { e.preventDefault(); createNamed(); } }}
        placeholder="Cari tool, mis. Postman atau Jira"
        autoComplete="off"
        className={inputClass}
      />
      {open && (suggestions.length > 0 || canCreate) && (
        <ul className="absolute z-10 top-full left-0 right-0 mt-1 rounded-lg border border-ld-frost bg-white shadow-lg max-h-64 overflow-y-auto py-1">
          {suggestions.map((s) => {
            const key = s.source === 'local' ? `local-${s.tool.id}` : `cdn-${s.icon.slug}`;
            const logo = s.source === 'local' ? toolLogo(s.tool) : thesvgIconUrl(s.icon.slug);
            const name = s.source === 'local' ? s.tool.name : s.icon.title;
            const busy = s.source === 'cdn' && creatingSlug === s.icon.slug;
            return (
              <li key={key}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => (s.source === 'local' ? selectLocal(s.tool) : selectCdn(s.icon))}
                  disabled={busy}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-ld-onyx hover:bg-ld-cloud cursor-pointer border-none bg-transparent disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin shrink-0" />
                  ) : (
                    <img src={logo} alt="" className="w-5 h-5 object-contain shrink-0" />
                  )}
                  <span>{name}</span>
                  {s.source === 'cdn' && <span className="ml-auto text-[10px] text-ld-fog">icon library · baru</span>}
                </button>
              </li>
            );
          })}
          {canCreate && (
            <li className={suggestions.length ? 'border-t border-ld-frost mt-1 pt-1' : ''}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={createNamed}
                disabled={creatingSlug === typedSlug}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-ld-violet hover:bg-ld-cloud cursor-pointer border-none bg-transparent disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {creatingSlug === typedSlug ? <Loader2 size={14} className="animate-spin shrink-0" /> : <Plus size={16} className="shrink-0" />}
                <span>Tambah tool "{typed}"</span>
                <span className="ml-auto text-[10px] text-ld-fog">tanpa logo</span>
              </button>
            </li>
          )}
        </ul>
      )}
      {createError && <p className="text-xs text-red-500 mt-1.5 m-0">{createError}</p>}

      {selectedTools.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2.5">
          {selectedTools.map((tool) => (
            <span
              key={tool.id}
              className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full border border-ld-frost bg-ld-cloud/60 text-xs text-ld-onyx"
            >
              <img src={toolLogo(tool)} alt="" className="w-4 h-4 object-contain shrink-0" />
              {tool.name}
              <button
                type="button"
                onClick={() => remove(tool.id)}
                aria-label={`Hapus ${tool.name}`}
                className="p-0.5 rounded-full text-ld-fog hover:text-red-500 hover:bg-red-50 cursor-pointer border-none bg-transparent"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectToolsField;
