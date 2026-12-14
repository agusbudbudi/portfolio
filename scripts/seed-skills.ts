// Add a list of skills to the shared Skills list that portfolios pick from
// (/dashboard/skills). Same rules as seed-tools.ts.
//
// Reads <file>: { skills: [{ id, name, category }] }.
// Idempotent: a skill whose id or name (case-insensitive) is already in the
// list is skipped, never overwritten (edit those in /dashboard/skills).
//
// Usage (dry run by default, prints what would be added):
//   npm run seed:skills -- content/skills/qa-engineering-skills.json
//   npm run seed:skills -- content/skills/qa-engineering-skills.json --apply
//
// Reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN from .env.local.
import fs from 'node:fs';
import { readSkills, writeSkills } from '../api/_lib/configStore.js';
import { validateSkills } from '../src/lib/portfolioValidation.js';
import type { SkillConfig } from '../src/types/portfolio.js';

interface SeedFile {
  skills: { id: string; name: string; category?: string }[];
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: npm run seed:skills -- <file.json> [--apply]');
    process.exit(1);
  }
  const seed = JSON.parse(fs.readFileSync(file, 'utf8')) as SeedFile;

  const current = await readSkills();
  const ids = new Set(current.skills.map((s) => s.id));
  const names = new Set(current.skills.map((s) => s.name.trim().toLowerCase()));
  console.log(`Skills in the list now: ${current.skills.length}`);

  const now = new Date().toISOString();
  const added: SkillConfig[] = [];
  const skipped: string[] = [];
  for (const s of seed.skills) {
    if (ids.has(s.id) || names.has(s.name.trim().toLowerCase())) {
      skipped.push(s.name);
      continue;
    }
    ids.add(s.id);
    names.add(s.name.trim().toLowerCase());
    added.push({ id: s.id, name: s.name, category: s.category, updatedAt: now });
  }

  console.log(`Already there, skipped (${skipped.length}): ${skipped.join(', ') || '-'}`);
  console.log(`To add (${added.length}):`);
  for (const s of added) console.log(`  + ${s.name} [${s.category ?? '-'}]`);

  const valid = validateSkills({ skills: [...current.skills, ...added] });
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
  const result = await writeSkills({ skills: valid.skills }, current.updatedAt);
  if (!result.ok) {
    console.error('The Skills list changed while this ran (someone saved it). Run again.');
    process.exit(1);
  }
  console.log(`\nSaved. Skills in the list: ${valid.skills.length}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
