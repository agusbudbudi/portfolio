// Full QA Simulator answer keys (server only). The public simulator JSON ships
// only the free items; see src/lib/answerKey.ts. Bundled into the function via
// `includeFiles` in vercel.json.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ProjectAnswerKeys } from '../../src/lib/answerKey.js';
import { SIMULATOR_ID_PATTERN } from '../../src/lib/qaSimulatorValidation.js';

const KEYS_DIR = path.join(process.cwd(), 'content', 'qa-simulator', 'answer-keys');

// Content only changes with a deploy, so a per-instance cache is safe.
const cache = new Map<string, Promise<ProjectAnswerKeys | null>>();

export function loadAnswerKeys(projectId: string): Promise<ProjectAnswerKeys | null> {
  if (!SIMULATOR_ID_PATTERN.test(projectId) || projectId === 'index') return Promise.resolve(null);
  let pending = cache.get(projectId);
  if (!pending) {
    pending = readFile(path.join(KEYS_DIR, `${projectId}.json`), 'utf8')
      .then((text) => JSON.parse(text) as ProjectAnswerKeys)
      .catch((err: NodeJS.ErrnoException) => {
        if (err?.code === 'ENOENT') return null;
        cache.delete(projectId);
        throw err;
      });
    cache.set(projectId, pending);
  }
  return pending;
}
