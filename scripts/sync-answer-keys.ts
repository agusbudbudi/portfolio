// Keeps QA Simulator answer keys split between the full server copy and the
// public simulator JSON (see src/lib/answerKey.ts).
//
// Source of truth: content/qa-simulator/answer-keys/<project>.json
//   { "<assignmentId>": { "intro"?: string, "items": [{ title, detail, tag? }] } }
// Edit answer keys there, then run this script: it rewrites the `answerKey` of
// every assignment in public/qa-simulator/config/<project>.json to the free
// part (first items + lock info).
//
// First run (no content file yet): the full keys are still in the public JSON,
// so the content file is created from them before the public JSON is trimmed.
//
// Usage:
//   npm run sync:answer-keys            # write
//   npm run sync:answer-keys -- --check # exit 1 when the public JSON is out of sync
import fs from 'node:fs';
import path from 'node:path';
import { publicAnswerKey, type ProjectAnswerKeys } from '../src/lib/answerKey.js';
import type { SimulatorProject } from '../src/types/qaSimulator.js';

const PUBLIC_DIR = path.join('public', 'qa-simulator', 'config');
const KEYS_DIR = path.join('content', 'qa-simulator', 'answer-keys');

const write = (file: string, data: unknown) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

function main() {
  const check = process.argv.includes('--check');
  const projects = fs.readdirSync(PUBLIC_DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
  let stale = 0;
  fs.mkdirSync(KEYS_DIR, { recursive: true });

  for (const file of projects) {
    const id = file.replace(/\.json$/, '');
    const publicFile = path.join(PUBLIC_DIR, file);
    const keysFile = path.join(KEYS_DIR, file);
    const project = JSON.parse(fs.readFileSync(publicFile, 'utf8')) as SimulatorProject;
    const assignments = project.phases.flatMap((p) => p.assignments);

    let keys: ProjectAnswerKeys;
    if (fs.existsSync(keysFile)) {
      keys = JSON.parse(fs.readFileSync(keysFile, 'utf8')) as ProjectAnswerKeys;
    } else {
      if (check) { console.error(`${id}: missing ${keysFile}`); stale++; continue; }
      // Only an untrimmed public JSON still holds the full keys. Building the
      // server file from a trimmed one would drop the locked items for good.
      const trimmed = assignments.filter((a) => (a.answerKey?.lockedCount ?? 0) > 0).map((a) => a.id);
      if (trimmed.length) {
        console.error(`${id}: ${keysFile} is missing and the public JSON is already trimmed (${trimmed.join(', ')}). Restore the file from git instead.`);
        process.exitCode = 1;
        continue;
      }
      keys = {};
      for (const a of assignments) if (a.answerKey) keys[a.id] = { ...(a.answerKey.intro ? { intro: a.answerKey.intro } : {}), items: a.answerKey.items };
      write(keysFile, keys);
      console.log(`${id}: created ${keysFile} (${Object.keys(keys).length} keys)`);
    }

    const unknown = Object.keys(keys).filter((k) => !assignments.some((a) => a.id === k));
    if (unknown.length) console.warn(`${id}: answer keys for unknown assignments: ${unknown.join(', ')}`);

    let changed = false;
    for (const a of assignments) {
      const next = keys[a.id] ? publicAnswerKey(keys[a.id]) : undefined;
      if (JSON.stringify(a.answerKey) !== JSON.stringify(next)) {
        changed = true;
        if (next) a.answerKey = next;
        else delete a.answerKey;
      }
    }
    if (!changed) { console.log(`${id}: in sync`); continue; }
    if (check) { console.error(`${id}: public answer keys out of sync`); stale++; continue; }
    write(publicFile, project);
    console.log(`${id}: public answer keys updated`);
  }

  if (check && stale) {
    console.error('Run `npm run sync:answer-keys`.');
    process.exit(1);
  }
}

main();
