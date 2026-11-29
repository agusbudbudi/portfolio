import type { ProjectProgress, SimulatorProject } from '../../../types/qaSimulator';
import { fetchSimulatorIndex } from '../lib/simulatorApi';
import { sharedSimulatorProgress, sharedSimulatorProject } from '../lib/sharedSimulatorFetch';
import { emptyProgress } from '../lib/progress';
import { learnerSimulatorCache } from '../../../lib/learnerDataCache';

export interface LearnerSimulatorRow {
  project: SimulatorProject;
  progress: ProjectProgress;
  /** Public portfolio share token; null = private. */
  shareId: string | null;
}

async function loadLearnerSimulator(token: string | null) {
  // Progress doesn't depend on the index, so it loads alongside it.
  const [index, records] = await Promise.all([
    fetchSimulatorIndex(),
    token ? sharedSimulatorProgress(token).catch(() => []) : Promise.resolve([]),
  ]);
  const available = index.projects.filter((p) => p.status === 'available');
  const projects = await Promise.all(available.map((p) => sharedSimulatorProject(p.id)));
  return {
    comingSoon: index.projects.filter((p) => p.status === 'coming-soon').map((p) => p.title),
    rows: projects.map((project): LearnerSimulatorRow => {
      const record = records.find((r) => r.projectId === project.id);
      return { project, progress: record?.data ?? emptyProgress(), shareId: record?.shareId ?? null };
    }),
  };
}

/**
 * Every available simulator project with the learner's progress. Shared by the
 * dashboard QA Simulator tab and home through learnerSimulatorCache.
 * `rows` is null while loading.
 */
export function useLearnerSimulator(token: string | null) {
  const entry = learnerSimulatorCache.useEntry(token ?? 'guest', () => loadLearnerSimulator(token), 'Gagal memuat QA Simulator.');
  return {
    rows: entry.value?.rows ?? null,
    comingSoon: entry.value?.comingSoon ?? [],
    error: entry.value ? null : entry.error ?? null,
  };
}
