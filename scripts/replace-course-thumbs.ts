// Replace the thumbnails of an already-published QA Course with freshly
// rendered ones (<dir>/thumbnails/<NN>-<slug>.png, from `npm run course:thumbs`).
// publish-qa-course.ts never touches an article that already has a thumbnail;
// this script is the explicit "yes, overwrite them" path after a redesign.
//
// Per article: upload the PNG to Vercel Blob and point thumbnailUrl at it. The
// OG image follows only when it was empty or still equal to the old thumbnail
// (an OG image set by hand in the admin is kept). Nothing else changes: title,
// body, status, visibility stay as they are in the DB.
// The old blobs are NOT deleted. Every --apply run writes
// <dir>/thumbnails/replaced-<timestamp>.json with the old and new URLs, so a
// rollback is a matter of putting the old URLs back.
//
// Usage (dry run by default):
//   npm run course:replace-thumbs -- content/qa-course/junior-qa-ready
//   npm run course:replace-thumbs -- content/qa-course/junior-qa-ready --apply
// Options:
//   --only 01,03   only articles whose file name starts with one of these numbers
//   --course       also replace the course thumbnail (thumbnails/course.png)
//
// Reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN / BLOB_READ_WRITE_TOKEN from .env.local.
import fs from 'node:fs';
import path from 'node:path';
import { put } from '@vercel/blob';
import { readQaLibraryCategories } from '../api/_lib/configStore.js';
import { readQaLibraryArticleBySlug, updateQaLibraryArticle } from '../api/_lib/qaLibraryStore.js';
import { readQaCourseBySlug, updateQaCourse } from '../api/_lib/qaCourseStore.js';
import { computeReadingTimeMinutes, validateQaLibraryArticleData } from '../src/lib/qaLibraryValidation.js';
import { validateQaCourseData } from '../src/lib/qaCourseValidation.js';
import type { QaLibraryArticle, QaLibraryArticleData } from '../src/types/qaLibrary.js';
import type { QaCourse, QaCourseData } from '../src/types/qaCourse.js';
import { loadCourseContent, parseCliArgs } from './lib/courseContent.js';

const USAGE = 'Usage: replace-course-thumbs <content-dir> [--apply] [--only 01,03] [--course]';

function toData(a: QaLibraryArticle): QaLibraryArticleData {
  return {
    title: a.title, categoryId: a.categoryId, excerpt: a.excerpt, body: a.body,
    thumbnailUrl: a.thumbnailUrl, docUrl: a.docUrl, docFilename: a.docFilename, docSizeBytes: a.docSizeBytes,
    tags: a.tags, authorName: a.authorName, authorUserId: a.authorUserId, authorAvatarUrl: a.authorAvatarUrl,
    status: a.status, visibility: a.visibility,
    seoMetaTitle: a.seoMetaTitle, seoMetaDescription: a.seoMetaDescription, seoOgImage: a.seoOgImage,
  };
}

function toCourseData(c: QaCourse): QaCourseData {
  return {
    title: c.title, description: c.description, level: c.level, estimatedHours: c.estimatedHours,
    thumbnailUrl: c.thumbnailUrl, status: c.status, modules: c.modules,
    seoMetaTitle: c.seoMetaTitle, seoMetaDescription: c.seoMetaDescription, seoOgImage: c.seoOgImage,
  };
}

/** OG image follows the thumbnail unless someone set a different one on purpose. */
const nextOgImage = (og: string | null | undefined, oldThumb: string | null | undefined, newThumb: string) =>
  (!og || og === oldThumb ? newThumb : og);

interface LogEntry { kind: 'article' | 'course'; slug: string; oldThumbnailUrl: string | null; newThumbnailUrl: string; oldOgImage: string | null; newOgImage: string }

async function main() {
  const cli = parseCliArgs(process.argv.slice(2), { '--apply': 'bool', '--course': 'bool', '--only': 'value' }, USAGE);
  const apply = cli.bool.has('--apply');
  const withCourse = cli.bool.has('--course');
  const only = cli.value.get('--only')?.split(',').map((s) => s.trim()).filter(Boolean);
  const dir = path.resolve(cli.dir);
  const thumbsDir = path.join(dir, 'thumbnails');
  const { course, articles: all } = loadCourseContent(dir);
  const articles = only ? all.filter((a) => only.some((n) => a.file.startsWith(`${n}-`))) : all;
  if (only && articles.length === 0) throw new Error(`--only ${only.join(',')} tidak cocok dengan artikel mana pun`);

  if (apply && !process.env.BLOB_READ_WRITE_TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN tidak ada di .env.local');

  // Preflight everything before writing anything: rows and PNGs exist.
  const rows = new Map<string, QaLibraryArticle>();
  for (const a of articles) {
    const row = await readQaLibraryArticleBySlug(a.slug);
    if (!row) throw new Error(`Artikel "${a.slug}" belum ada di DB. Jalankan seed + publish dulu.`);
    rows.set(a.slug, row);
    const file = path.join(thumbsDir, a.file.replace(/\.md$/, '.png'));
    if (!fs.existsSync(file)) throw new Error(`Thumbnail tidak ada: ${path.relative(process.cwd(), file)}. Jalankan: npm run course:thumbs -- ${cli.dir}`);
  }
  const existingCourse = withCourse ? await readQaCourseBySlug(course.slug) : null;
  const courseFile = path.join(thumbsDir, 'course.png');
  if (withCourse) {
    if (!existingCourse) throw new Error(`Course "${course.slug}" belum ada di DB.`);
    if (!fs.existsSync(courseFile)) throw new Error(`Thumbnail course tidak ada: ${path.relative(process.cwd(), courseFile)}`);
  }
  const validCategoryIds = new Set((await readQaLibraryCategories()).categories.map((c) => c.id));

  console.log(`${apply ? 'APPLY' : 'DRY RUN'}: ganti thumbnail ${course.title} (${articles.length} artikel${withCourse ? ' + course' : ''})\n`);

  const upload = async (file: string) => (apply
    ? (await put(`QaLibrary/${course.slug}/${Date.now()}-${path.basename(file)}`, fs.readFileSync(file), {
      access: 'public', contentType: 'image/png', addRandomSuffix: true,
    })).url
    : `<upload:${path.basename(file)}>`);

  const log: LogEntry[] = [];
  const logPath = path.join(thumbsDir, `replaced-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  const saveLog = () => { if (apply && log.length) fs.writeFileSync(logPath, `${JSON.stringify(log, null, 2)}\n`); };

  try {
    for (const a of articles) {
      const row = rows.get(a.slug)!;
      const thumbnailUrl = await upload(path.join(thumbsDir, a.file.replace(/\.md$/, '.png')));
      const seoOgImage = nextOgImage(row.seoOgImage, row.thumbnailUrl, thumbnailUrl);
      const data: QaLibraryArticleData = { ...toData(row), thumbnailUrl, seoOgImage };
      const check = validateQaLibraryArticleData(data, validCategoryIds);
      if (!check.ok) throw new Error(`${a.slug}: ${check.errors.join('; ')}`);
      if (apply) {
        const write = await updateQaLibraryArticle(row.id, row.slug, data, computeReadingTimeMinutes(data.body), row.updatedAt);
        if (!write.ok) throw new Error(`${a.slug}: ${write.reason === 'conflict' ? 'diubah orang lain saat script berjalan, jalankan ulang' : 'tidak ditemukan'}`);
        log.push({ kind: 'article', slug: a.slug, oldThumbnailUrl: row.thumbnailUrl ?? null, newThumbnailUrl: thumbnailUrl, oldOgImage: row.seoOgImage ?? null, newOgImage: seoOgImage });
      }
      const og = seoOgImage === thumbnailUrl ? ' + OG image' : ' (OG image manual, dibiarkan)';
      console.log(`  ✓ ${a.slug}: thumbnail${og}`);
    }

    if (withCourse && existingCourse) {
      const thumbnailUrl = await upload(courseFile);
      const seoOgImage = nextOgImage(existingCourse.seoOgImage, existingCourse.thumbnailUrl, thumbnailUrl);
      const check = validateQaCourseData({ ...toCourseData(existingCourse), thumbnailUrl, seoOgImage });
      if (!check.ok) throw new Error(`course: ${check.errors.join('; ')}`);
      if (apply) {
        const write = await updateQaCourse(existingCourse.id, existingCourse.slug, check.course, existingCourse.updatedAt);
        if (!write.ok) throw new Error(`course: ${write.reason === 'conflict' ? 'diubah orang lain saat script berjalan, jalankan ulang' : 'tidak ditemukan'}`);
        log.push({ kind: 'course', slug: course.slug, oldThumbnailUrl: existingCourse.thumbnailUrl ?? null, newThumbnailUrl: thumbnailUrl, oldOgImage: existingCourse.seoOgImage ?? null, newOgImage: seoOgImage });
      }
      console.log(`\n  ✓ course ${course.slug}: thumbnail${seoOgImage === thumbnailUrl ? ' + OG image' : ' (OG image manual, dibiarkan)'}`);
    }
  } finally {
    // Written even when a later row fails, so the rows already changed can be rolled back.
    saveLog();
  }

  console.log(apply
    ? `\nSelesai. URL lama tersimpan di ${path.relative(process.cwd(), logPath)}. Cek /courses/${course.slug} (cache API publik ±60 detik).`
    : '\nDry run selesai. Tambahkan --apply untuk upload + ganti thumbnail.');
}

main().catch((err: unknown) => {
  console.error(`\nGagal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
