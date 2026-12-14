import React, { useState } from 'react';
import { ExternalLink, ImageOff, Loader2, Newspaper, RefreshCw } from 'lucide-react';
import type { ArticleEntry } from '../../../../types/portfolio';
import { apiFetchArticleMetadata, ApiError } from '../../../../lib/adminApi';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import FormField from '../shared/FormField';
import { AddEntryButton, EmptyList, EntryCard, EntryMedia, LIST_INPUT_CLASS as inputClass } from './listEditorKit';
import { moveItem, useOpenEntry } from './listEditorState';
import { SECTION_ICONS } from './portfolio-editor/sectionIcons';
import EmptySectionArt from './portfolio-editor/EmptySectionArt';

interface ArticleListEditorProps {
  articles: ArticleEntry[];
  onChange: (articles: ArticleEntry[]) => void;
  submitted: boolean;
}

const URL_RE = /^https?:\/\/\S+$/;

const emptyEntry = (): ArticleEntry => ({
  id: crypto.randomUUID(),
  url: '',
  title: '',
  description: '',
  thumbnail: '',
  source: '',
});

// URL on the left drives everything: on blur we fetch the page's og:*/meta
// tags server-side (via /api/article-metadata, avoids browser CORS) and use
// them to fill title/description/thumbnail/source. Title is only overwritten
// when the admin hasn't typed one manually — a failed/incomplete fetch just
// leaves title editable by hand.
const ArticleListEditor: React.FC<ArticleListEditorProps> = ({ articles, onChange, submitted }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastFetchedUrl, setLastFetchedUrl] = useState<Record<string, string>>({});

  const update = (id: string, patch: Partial<ArticleEntry>) => {
    onChange(articles.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const { openId, toggle, open } = useOpenEntry();
  const remove = (id: string) => onChange(articles.filter((a) => a.id !== id));
  const add = () => {
    const entry = emptyEntry();
    onChange([...articles, entry]);
    open(entry.id);
  };

  const fetchMetadata = async (entry: ArticleEntry, force: boolean) => {
    const url = entry.url.trim();
    if (!url || !URL_RE.test(url) || !token) return;
    if (!force && lastFetchedUrl[entry.id] === url) return;

    setErrors((prev) => ({ ...prev, [entry.id]: '' }));
    setLoadingIds((prev) => new Set(prev).add(entry.id));
    try {
      const meta = await apiFetchArticleMetadata(url, token);
      update(entry.id, {
        title: entry.title.trim() ? entry.title : (meta.title ?? entry.title),
        description: meta.description ?? entry.description,
        thumbnail: meta.thumbnail ?? entry.thumbnail,
        source: meta.source ?? entry.source,
      });
      setLastFetchedUrl((prev) => ({ ...prev, [entry.id]: url }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [entry.id]: err instanceof ApiError ? err.message : 'Gagal mengambil metadata dari URL.' }));
    } finally {
      setLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(entry.id);
        return next;
      });
    }
  };

  if (articles.length === 0) {
    return (
      <EmptyList
        art={<EmptySectionArt icon={SECTION_ICONS.articles} />}
        title="Belum ada artikel"
        text="Tempel link artikel kamu di Medium, LinkedIn, atau blog. Judul dan gambarnya diambil otomatis."
        addLabel="Tambah artikel"
        onAdd={add}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {articles.map((entry, i) => {
        const urlTrimmed = entry.url.trim();
        const urlInvalid = urlTrimmed.length > 0 && !URL_RE.test(urlTrimmed);
        const urlMissing = submitted && !urlTrimmed;
        const titleMissing = submitted && !entry.title.trim();
        const loading = loadingIds.has(entry.id);
        const fetchError = errors[entry.id];
        const hasPreview = Boolean(entry.title || entry.description || entry.thumbnail);
        const hasError = urlMissing || titleMissing || urlInvalid;

        return (
          <EntryCard
            key={entry.id}
            title={entry.title.trim()}
            placeholderTitle="Artikel baru"
            subtitle={entry.source || urlTrimmed || 'Tempel link artikelnya'}
            media={<EntryMedia src={entry.thumbnail} icon={<SECTION_ICONS.articles size={40} />} wide />}
            open={openId === entry.id || hasError}
            onToggle={() => toggle(entry.id)}
            hasError={hasError}
            confirmRemove={Boolean(entry.title.trim())}
            noun="artikel"
            onRemove={() => remove(entry.id)}
            onMove={(d) => onChange(moveItem(articles, i, d))}
            index={i}
            count={articles.length}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-4 min-w-0">
                <FormField
                  label="Link artikel"
                  required
                  hint={!fetchError && !urlInvalid && !urlMissing ? <span className="block mt-1.5 text-[11px] text-ld-fog">Judul, deskripsi, dan gambar diambil otomatis setelah link diisi.</span> : undefined}
                  error={urlMissing ? 'Link artikel wajib diisi.' : urlInvalid ? 'Link harus diawali http:// atau https://.' : fetchError || null}
                >
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={entry.url}
                      onChange={(e) => update(entry.id, { url: e.target.value })}
                      onBlur={() => fetchMetadata(entry, false)}
                      placeholder="https://medium.com/@kamu/…"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => fetchMetadata(entry, true)}
                      disabled={loading || !urlTrimmed || urlInvalid}
                      title="Ambil ulang judul dan gambar"
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      <span className="hidden sm:inline">Ambil ulang</span>
                    </button>
                  </div>
                </FormField>
                <FormField
                  label={<>Judul {loading && <span className="text-ld-fog font-normal">(mengambil dari artikel…)</span>}</>}
                  required
                  error={titleMissing ? 'Judul wajib diisi.' : null}
                >
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) => update(entry.id, { title: e.target.value })}
                    placeholder="Terisi otomatis, atau ketik sendiri"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <div>
                <span className="block text-xs font-medium text-ld-graphite mb-1.5">Tampilan di portfolio</span>
                {hasPreview ? (
                  <div className="rounded-lg border border-ld-frost overflow-hidden bg-ld-cloud/30">
                    <div className="w-full aspect-video bg-ld-cloud flex items-center justify-center overflow-hidden">
                      {entry.thumbnail ? (
                        <img src={entry.thumbnail} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageOff size={20} className="text-ld-fog" />
                      )}
                    </div>
                    <div className="p-3">
                      <h4 className="text-sm font-semibold text-ld-onyx m-0 line-clamp-2">{entry.title || 'Tanpa judul'}</h4>
                      {entry.description && <p className="text-xs text-ld-slate mt-1 mb-0 line-clamp-2">{entry.description}</p>}
                      {entry.source && (
                        <span className="inline-flex items-center gap-1 mt-2 text-[11px] text-ld-fog">
                          <ExternalLink size={10} /> {entry.source}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-ld-ash p-4 flex flex-col items-center justify-center gap-1.5 text-ld-fog aspect-video">
                    <Newspaper size={20} />
                    <span className="text-[11px] text-center">Preview muncul setelah link diisi</span>
                  </div>
                )}
              </div>
            </div>
          </EntryCard>
        );
      })}
      <AddEntryButton label="Tambah artikel" onAdd={add} className="mt-1" />
    </div>
  );
};

export default ArticleListEditor;
