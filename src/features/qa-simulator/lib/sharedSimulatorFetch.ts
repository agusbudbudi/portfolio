import type { ProjectProgressRecord, SimulatorProject } from '../../../types/qaSimulator';
import { apiListSimulatorProgress, fetchSimulatorProject } from './simulatorApi';

// Dedupe for the dashboard loaders: the QA Course loader (mission status) and
// the QA Simulator loader both need the learner's simulator progress and the
// project configs, and run at the same time on the dashboard home.

const projects = new Map<string, Promise<SimulatorProject>>();
let progress: { token: string; promise: Promise<ProjectProgressRecord[]> } | null = null;

/** Project config (static JSON): one request per project per page session. */
export function sharedSimulatorProject(id: string): Promise<SimulatorProject> {
  let p = projects.get(id);
  if (!p) {
    p = fetchSimulatorProject(id);
    p.catch(() => projects.delete(id)); // let a later call retry
    projects.set(id, p);
  }
  return p;
}

/** The learner's simulator progress; concurrent callers share one request. */
export function sharedSimulatorProgress(token: string): Promise<ProjectProgressRecord[]> {
  if (progress?.token === token) return progress.promise;
  const promise = apiListSimulatorProgress(token);
  const entry = { token, promise };
  progress = entry;
  // Only share while in flight: progress changes, so a later load asks again.
  promise.finally(() => { if (progress === entry) progress = null; }).catch(() => {});
  return promise;
}
