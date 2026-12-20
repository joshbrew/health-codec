import { ViatomError } from "./types.js";
/** Optional device heartbeat only. One settled request at a time;never schedules past abort/closed ownership. */
export function createViatomHeartbeat(o: {
  readonly ready: Promise<void>;
  readonly signal: AbortSignal;
  readonly intervalMs?: number;
  readonly closed: () => boolean;
  readonly run: () => Promise<unknown>;
  readonly fail: (error: unknown) => void;
}) {
  let timer: ReturnType<typeof setTimeout> | undefined,
    stopped = false,
    automaticHeartbeats = 0,
    skippedHeartbeatTicks = 0;
  const close = () => {
    stopped = true;
    clearTimeout(timer);
    o.signal.removeEventListener("abort", close);
  };
  const schedule = () => {
    if (stopped || o.signal.aborted || o.closed() || o.intervalMs === undefined)
      return;
    timer = setTimeout(async () => {
      try {
        await o.run();
        automaticHeartbeats++;
      } catch (e) {
        if (e instanceof ViatomError && e.code === "busy")
          skippedHeartbeatTicks++;
        else {
          close();
          o.fail(e);
          return;
        }
      }
      schedule();
    }, o.intervalMs);
  };
  o.signal.addEventListener("abort", close, { once: true });
  void o.ready.then(schedule, close);
  return {
    close,
    stats: () => ({ automaticHeartbeats, skippedHeartbeatTicks }),
  };
}
