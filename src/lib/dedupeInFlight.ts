// Coalesces overlapping calls to the same async action into one in-flight
// promise, used by admin store load() actions so React 19 StrictMode's
// double-invoked effects, plus independent mount points (e.g. a dashboard
// shell prefetch + a tab's own load), share one fetch.
//
// A plain overlapping call joins the running request (its data is fresh
// enough: nothing changed since it started). Only a reload after a write
// needs newer data, so store mutations call markStale(holder) before
// load(): if a load is already in flight, it runs once more right after
// the current call settles, so the refresh never coalesces onto a request
// that started before the write.
export interface InFlightHolder<T> {
  promise: Promise<T> | null;
  rerun: boolean;
}

/** The next load() must reflect a write that just happened. */
export function markStale<T>(holder: InFlightHolder<T>): void {
  if (holder.promise) holder.rerun = true;
}

export function dedupeInFlight<T>(holder: InFlightHolder<T>, fn: () => Promise<T>): Promise<T> {
  if (holder.promise) return holder.promise;

  const run = (): Promise<T> => {
    holder.rerun = false;
    return fn().then(
      (result): Promise<T> | T => (holder.rerun ? run() : ((holder.promise = null), result)),
      (err) => {
        holder.promise = null;
        throw err;
      }
    );
  };

  holder.promise = run();
  return holder.promise;
}
