// Add a list of tools (with thesvg.org logos) to the shared Tools list that
// portfolio projects pick from (/dashboard/tools).
//
// Reads <file>: { tools: [{ id, name, category }] }, where id is a thesvg.org
// slug; the logo becomes https://thesvg.org/icons/<id>/default.svg.
// Idempotent: a tool whose id or name (case-insensitive) is already in the
// list is skipped, never overwritten (edit those in /dashboard/tools).
//
// Usage (dry run by default, prints what would be added):
//   npm run seed:tools -- content/tools/qa-engineering-tools.json
//   npm run seed:tools -- content/tools/qa-engineering-tools.json --apply
//
// Reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN from .env.local.
import fs from 'node:fs';
import { readTools, writeTools } from '../api/_lib/configStore.js';
import { validateTools } from '../src/lib/portfolioValidation.js';
import { thesvgIconUrl } from '../src/lib/thesvgRegistry.js';
import type { ToolConfig } from '../src/types/portfolio.js';

interface SeedFile {
  tools: { id: string; name: string; category?: string }[];
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: npm run seed:tools -- <file.json> [--apply]');
    process.exit(1);
  }
  const seed = JSON.parse(fs.readFileSync(file, 'utf8')) as SeedFile;

  const current = await readTools();
  const ids = new Set(current.tools.map((t) => t.id));
  const names = new Set(current.tools.map((t) => t.name.trim().toLowerCase()));
  console.log(`Tools in the list now: ${current.tools.length}`);

  const now = new Date().toISOString();
  const added: ToolConfig[] = [];
  const skipped: string[] = [];
  for (const t of seed.tools) {
    if (ids.has(t.id) || names.has(t.name.trim().toLowerCase())) {
      skipped.push(t.name);
      continue;
    }
    ids.add(t.id);
    names.add(t.name.trim().toLowerCase());
    added.push({ id: t.id, name: t.name, logo: thesvgIconUrl(t.id), category: t.category, updatedAt: now });
  }

  console.log(`Already there, skipped (${skipped.length}): ${skipped.join(', ') || '-'}`);
  console.log(`To add (${added.length}):`);
  for (const t of added) console.log(`  + ${t.name} [${t.category ?? '-'}]`);

  const next = [...current.tools, ...added];
  const valid = validateTools({ tools: next });
  if (!valid.ok) {
    console.error('Validation failed:', valid.errors.join('\n'));
    process.exit(1);
  }
  if (!apply) {
    console.log('\nDry run. Re-run with --apply to write.');
    return;
  }
  if (added.length === 0) {
    console.log('Nothing to add.');
    return;
  }
  const result = await writeTools({ tools: valid.tools }, current.updatedAt);
  if (!result.ok) {
    console.error('The Tools list changed while this ran (someone saved it). Run again.');
    process.exit(1);
  }
  console.log(`\nSaved. Tools in the list: ${valid.tools.length}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
