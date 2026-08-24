export interface Poller {
  start: () => void;
  stop: () => void;
}

export function createPoller(fn: () => Promise<void>, intervalMs: number): Poller {
  let timer: ReturnType<typeof setInterval> | null = null;

  return {
    start() {
      void fn();
      timer = setInterval(() => void fn(), intervalMs);
    },
    stop() {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
