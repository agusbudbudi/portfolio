// How the chat learns that something changed. v1 polls: 4s while busy, easing
// to 15s when quiet, paused while the tab is hidden. A push transport
// (Ably/Pusher) replaces this file only: on each ping it calls the same `pull`.
const MIN_DELAY = 4000;
const MAX_DELAY = 15000;

/** `pull` resolves true when it found something new. Returns an unsubscribe. */
export function subscribeCommunity(pull: () => Promise<boolean>): () => void {
  let delay = MIN_DELAY;
  let timer: number | undefined;
  let running = false;
  let stopped = false;

  const schedule = () => {
    window.clearTimeout(timer);
    if (!stopped && !document.hidden) timer = window.setTimeout(run, delay);
  };
  const run = async () => {
    if (running || stopped) return;
    running = true;
    try {
      delay = (await pull()) ? MIN_DELAY : Math.min(delay * 1.5, MAX_DELAY);
    } catch {
      delay = MAX_DELAY; // offline or server trouble: back off, try again later
    } finally {
      running = false;
      schedule();
    }
  };
  const onVisibility = () => {
    if (document.hidden) return window.clearTimeout(timer);
    delay = MIN_DELAY;
    run();
  };

  document.addEventListener('visibilitychange', onVisibility);
  schedule();
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
