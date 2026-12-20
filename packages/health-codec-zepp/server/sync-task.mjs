import { DriveError } from '../lib/google-drive.mjs';

/** One demand-driven pipeline. Manual and timer attempts share the same provider quota deadline. */
export function createHostSyncTask({ enabled, work, continueAfter = () => false, baseRetryMs = 60000,
  now = Date.now, schedule = (callback, delay) => setTimeout(callback, delay), cancel = handle => clearTimeout(handle) }) {
  if (!Number.isInteger(baseRetryMs) || baseRetryMs < 1000 || baseRetryMs > 3600000) throw Error('invalid-sync-retry-interval');
  let timer, dueAtMs, running = false, closed = false, failures = 0, code = '', retryAtMs = 0, lastSuccessAtMs;
  const clear = () => { if (timer !== undefined) cancel(timer);timer = undefined;dueAtMs = undefined; };
  function queue(delay = 1000) {
    if (closed || !enabled() || code && !retryAtMs) return;
    if (!Number.isSafeInteger(delay) || delay < 0 || delay > 86400000) throw Error('invalid-sync-delay');
    const due = Math.max(now() + delay, retryAtMs);
    if (timer !== undefined && dueAtMs <= due) return;
    clear();dueAtMs = due;
    timer = schedule(() => { timer = undefined;dueAtMs = undefined;void run(true).catch(() => {}); }, Math.max(0, due - now()));
    timer?.unref?.();
  }
  async function run(automatic = false) {
    if (closed) throw Error('closed');
    if (!enabled()) throw Error('sync-not-enabled');
    if (running) throw Error('busy');
    if (retryAtMs > now() && (automatic || code === 'quota')) {
      if (automatic) queue(0); // A wall-clock adjustment must not consume the sole retry timer.
      throw new DriveError(code, undefined, retryAtMs - now());
    }
    if (automatic && code && !retryAtMs) return;
    clear();running = true;
    try {
      const result = await work();
      if (closed) return result;
      failures = 0;code = '';retryAtMs = 0;lastSuccessAtMs = now();
      const delay = continueAfter(result);
      if (delay !== false) queue(delay);
      return result;
    } catch (error) {
      if (!closed) {
        if (error?.message === 'busy') queue(1000);
        else {
          failures++;
          code = typeof error?.code === 'string' && /^[a-z][a-z-]{0,63}$/.test(error.code) ? error.code : 'sync-paused';
          retryAtMs = 0;
          if (code === 'quota' || code === 'temporary') {
            const requested = Number.isFinite(error.retryAfterMs) && error.retryAfterMs >= 0 ? Math.min(error.retryAfterMs, 86400000) : 0;
            const delay = Math.max(requested, Math.min(3600000, baseRetryMs * 2 ** Math.min(failures - 1, 6)));
            retryAtMs = now() + Math.ceil(delay);queue(Math.ceil(delay));
          }
        }
      }
      throw error;
    } finally { running = false; }
  }
  return {
    schedule: queue,
    /** Explicit non-quota retries can recover after a grant, sharing or local-storage repair. */
    run: () => run(false),
    cancel: clear,
    /** Reconnecting or enabling can clear a permanent failure, while retaining an active quota wait. */
    reset() { if (code === 'quota' && retryAtMs > now()) return;clear();code = '';retryAtMs = 0;failures = 0; },
    close() { closed = true;clear(); },
    status() {
      return { state: closed ? 'closed' : !enabled() ? 'paused' : running ? 'running' : timer !== undefined ? code ? 'retrying' : 'scheduled' : code ? 'blocked' : 'idle',
        failures, ...(dueAtMs !== undefined ? { dueAtMs } : retryAtMs > now() ? { dueAtMs: retryAtMs } : {}),
        ...(code ? { code } : {}), ...(lastSuccessAtMs !== undefined ? { lastSuccessAtMs } : {}) };
    },
  };
}
