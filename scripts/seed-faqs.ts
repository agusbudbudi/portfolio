// Seeds the `faqs` table from src/features/faq/data/faqSnapshot.ts (the FAQs
// that used to be hardcoded on the landings), or refreshes that snapshot from
// the database.
//
// Seeding is idempotent: a FAQ whose slug already exists is left alone (edit
// it in Admin > Content > FAQ). Seeded FAQs are published, in snapshot order.
//
// Usage:
//   npm run seed:faq                 dry run: prints what would be written
//   npm run seed:faq -- --apply      writes missing FAQs to the database
//   npm run seed:faq -- --snapshot   rewrites faqSnapshot.ts from the published FAQs in the database
//
// Reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN from .env.local. Run --apply
// against production BEFORE deploying the managed-FAQ landings: until then
// /api/faqs returns an empty list and the landings hide their FAQ section.
import fs from 'node:fs';
import path from 'node:path';
import { createFaq, listFaqs, listPublishedFaqs } from '../api/_lib/faqStore.js';
import { validateFaq } from '../src/lib/faqValidation.js';
import { FAQ_SNAPSHOT } from '../src/features/faq/data/faqSnapshot.js';
import { FAQ_CATEGORIES, FAQ_CATEGORY_LABEL } from '../src/types/faq.js';

const SNAPSHOT_FILE = path.resolve(import.meta.dirname, '../src/features/faq/data/faqSnapshot.ts');

async function seed(apply: boolean) {
  console.log(`${apply ? 'APPLY' : 'DRY RUN'}: ${FAQ_SNAPSHOT.length} FAQ di snapshot\n`);
  const existing = new Set((await listFaqs()).map((f) => f.slug));
  const nextOrder = new Map<string, number>();
  let created = 0;

  for (const item of FAQ_SNAPSHOT) {
    // Keep the snapshot's order inside each category.
    const order = nextOrder.get(item.category) ?? 0;
    nextOrder.set(item.category, order + 1);
    if (existing.has(item.slug)) {
      console.log(`  = ${item.slug} (sudah ada, dilewati)`);
      continue;
    }
    const result = validateFaq({ ...item, status: 'published' });
    if (!result.ok) throw new Error(`${item.slug}: ${result.errors.join(' ')}`);
    console.log(`  + ${item.slug} [${item.category}] → ${item.landings.join(', ') || 'hanya /faq'}`);
    if (apply) {
      const write = await createFaq(result.faq, order);
      if (!write.ok) throw new Error(`${item.slug}: ${write.reason === 'duplicate' ? write.message : write.reason}`);
    }
    created += 1;
  }
  console.log(`\n${apply ? 'Ditulis' : 'Akan ditulis'}: ${created} FAQ.${apply ? '' : ' Jalankan dengan --apply untuk menyimpan.'}`);
}

/** A TS single-quoted string literal. */
const lit = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;

async function snapshot() {
  const faqs = await listPublishedFaqs();
  const src = fs.readFileSync(SNAPSHOT_FILE, 'utf8');
  const header = src.slice(0, src.indexOf('export const FAQ_SNAPSHOT'));
  const body = FAQ_CATEGORIES.map((c) => ({ c, group: faqs.filter((f) => f.category === c) }))
    .filter(({ group }) => group.length)
    .map(({ c, group }) => [
      `  // ---- ${FAQ_CATEGORY_LABEL[c]} ----`,
      ...group.map((f) => [
        '  {',
        `    slug: ${lit(f.slug)},`,
        `    category: ${lit(f.category)},`,
        `    question: ${lit(f.question)},`,
        `    answer: ${lit(f.answer)},`,
        `    landings: [${f.landings.map(lit).join(', ')}],`,
        '  },',
      ].join('\n')),
    ].join('\n'))
    .join('\n\n');
  fs.writeFileSync(SNAPSHOT_FILE, `${header}export const FAQ_SNAPSHOT: PublicFaq[] = [\n${body}\n];\n`);
  console.log(`✓ ${path.relative(process.cwd(), SNAPSHOT_FILE)}: ${faqs.length} FAQ`);
}

const args = new Set(process.argv.slice(2));
(args.has('--snapshot') ? snapshot() : seed(args.has('--apply'))).catch((err) => {
  console.error(err);
  process.exit(1);
});
