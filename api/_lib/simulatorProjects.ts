// QA Simulator project content for the API. The content is static JSON the
// SPA fetches from /qa-simulator/config/<id>.json; the API reads the same
// files from disk (bundled into the function via `includeFiles` in
// vercel.json) so it can re-check completion before issuing a certificate.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { SimulatorProject } from '../../src/types/qaSimulator.js';
import { SIMULATOR_ID_PATTERN } from '../../src/lib/qaSimulatorValidation.js';

const CONFIG_DIR = path.join(process.cwd(), 'public', 'qa-simulator', 'config');

// Content only changes with a deploy, so a per-instance cache is safe.
const cache = new Map<string, Promise<SimulatorProject | null>>();

export function loadSimulatorProject(projectId: string): Promise<SimulatorProject | null> {
  if (!SIMULATOR_ID_PATTERN.test(projectId) || projectId === 'index') return Promise.resolve(null);
  let pending = cache.get(projectId);
  if (!pending) {
    pending = readFile(path.join(CONFIG_DIR, `${projectId}.json`), 'utf8')
      .then((text) => {
        const project = JSON.parse(text) as SimulatorProject;
        return project && Array.isArray(project.phases) ? project : null;
      })
      .catch((err: NodeJS.ErrnoException) => {
        if (err?.code === 'ENOENT') return null;
        cache.delete(projectId); // transient read error: retry next time
        throw err;
      });
    cache.set(projectId, pending);
  }
  return pending;
}

export async function loadSimulatorProjects(projectIds: string[]): Promise<Record<string, SimulatorProject>> {
  const loaded = await Promise.all(projectIds.map(async (id) => [id, await loadSimulatorProject(id)] as const));
  return Object.fromEntries(loaded.filter((entry): entry is readonly [string, SimulatorProject] => entry[1] !== null));
}
