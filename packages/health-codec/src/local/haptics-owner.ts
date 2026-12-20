/** Internal shared actuator ownership. No discovery,platform globals,backend or scheduling loop. */
const leases = new WeakMap<object, { unconfirmed: boolean }>();
let unreleasedLeases = 0,
  unconfirmedLeases = 0;
/** On-demand ownership accounting, not physical output telemetry. No GC/timer-based release. */
export function hapticsOwnership() {
  return Object.freeze({ unreleasedLeases, unconfirmedLeases });
}
/** Mark observed cleanup/open uncertainty, never mere concurrent acquisition. */
export function markHapticLeaseUnconfirmed(target: object): void {
  const lease = leases.get(target);
  if (lease && !lease.unconfirmed) {
    lease.unconfirmed = true;
    unconfirmedLeases++;
  }
}
/** Shared object reservation for protocols whose cleanup/stop semantics differ. */
export function reserveHapticLease(
  target: object,
  error: () => Error,
): () => void {
  if (leases.has(target)) throw error();
  const lease = { unconfirmed: false };
  leases.set(target, lease);
  unreleasedLeases++;
  let released = false;
  return () => {
    if (!released) {
      released = true;
      leases.delete(target);
      unreleasedLeases--;
      if (lease.unconfirmed) unconfirmedLeases--;
    }
  };
}
export type HapticsOwnerCode =
  "busy" | "closed" | "aborted" | "deadline" | "native";
export interface HapticsOwnerClose<R> {
  readonly forced: boolean;
  readonly pendingRequests: number;
  readonly reset: R | "not-needed" | "failed" | "deadline";
}
export function ownHaptics<R>(options: {
  actuator: object;
  maxPending: number;
  settleMs: number;
  error: (code: HapticsOwnerCode, cause?: unknown) => Error;
  result: (raw: unknown) => R;
  stop: () => Promise<R>;
  /** True only when this backend's result acknowledges its stop request;not a physical measurement. */
  stopAccepted: (result: R) => boolean;
  /** Pulse booleans need not mean completion,so pulse drivers return false here. */
  playSettled: (result: R) => boolean;
  cleanup: () => void;
  released?: () => void;
}) {
  const fail = options.error;
  const releaseLease = reserveHapticLease(options.actuator, () => fail("busy"));
  let closed = false,
    dirty = false,
    cleanupFailed = false,
    released = false,
    generation = 0,
    closing: Promise<HapticsOwnerClose<R>> | undefined,
    closeResult: HapticsOwnerClose<R> | undefined,
    resetting: Promise<R> | undefined;
  const native = new Set<object>(),
    waiters = new Set<() => void>();
  function release() {
    if (
      closed &&
      closeResult &&
      native.size === 0 &&
      !dirty &&
      !cleanupFailed &&
      !released
    ) {
      released = true;
      releaseLease();
      options.released?.();
    }
  }
  function check() {
    if (closed) throw fail("closed");
  }
  function track(fn: () => Promise<R>): Promise<R> {
    // Reserve before invoking a host/native method:even synchronous reentry consumes credit.
    const token = {};
    native.add(token);
    let p: Promise<R>;
    try {
      p = Promise.resolve(fn());
    } catch (e) {
      native.delete(token);
      release();
      throw e;
    }
    const done = () => {
      native.delete(token);
      release();
    };
    void p.then(done, done);
    return p;
  }
  function wait(
    p: Promise<R>,
    ms: number,
    signal?: AbortSignal,
    cleanup = false,
  ): Promise<R> {
    if (!cleanup) {
      check();
      if (signal?.aborted) throw fail("aborted");
      if (waiters.size >= options.maxPending + 1) throw fail("busy");
    }
    return new Promise((resolve, reject) => {
      let settled = false,
        timer: ReturnType<typeof setTimeout>;
      const finish = (error: unknown, value?: R) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        waiters.delete(cancel);
        signal?.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolve(value as R);
      };
      const cancel = () => finish(fail("closed")),
        abort = () => {
          finish(fail("aborted"));
          void close();
        };
      timer = setTimeout(() => {
        finish(fail("deadline"));
        if (!cleanup) void close();
      }, ms);
      if (!cleanup) waiters.add(cancel);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      void p.then(
        (v) => finish(undefined, v),
        (e) => finish(e),
      );
    });
  }
  function reset() {
    if (resetting) return resetting;
    let resolve!: (r: R) => void, reject!: (e: unknown) => void;
    const p = new Promise<R>((r, j) => {
      resolve = r;
      reject = j;
    });
    resetting = p;
    const done = () => {
      if (resetting === p) resetting = undefined;
    };
    void p.then(done, done);
    // A stop acknowledgement may arrive after the caller's finite cleanup budget.
    // Keep its real result authoritative while the historical close receipt stays unchanged.
    void p.then(
      (raw) => {
        try {
          if (options.stopAccepted(options.result(raw))) {
            dirty = false;
            release();
          }
        } catch {
          /* Invalid native outcome is not a cleanup acknowledgement. */
        }
      },
      () => {},
    );
    try {
      void track(options.stop).then(resolve, reject);
    } catch (e) {
      reject(e);
    }
    return p;
  }
  function close(): Promise<HapticsOwnerClose<R>> {
    if (closing) return closing;
    let resolve!: (r: HapticsOwnerClose<R>) => void;
    closing = new Promise((r) => (resolve = r));
    closed = true;
    try {
      options.cleanup();
    } catch {
      cleanupFailed = true;
    }
    for (const cancel of [...waiters]) cancel();
    void (async () => {
      let status: HapticsOwnerClose<R>["reset"] = "not-needed",
        accepted = true;
      if (dirty) {
        try {
          const r = options.result(
            await wait(reset(), options.settleMs, undefined, true),
          );
          status = r;
          accepted = options.stopAccepted(r);
          if (accepted) dirty = false;
        } catch (e) {
          status =
            (e as { code?: string })?.code === "deadline"
              ? "deadline"
              : "failed";
          accepted = false;
        }
      }
      closeResult = Object.freeze({
        forced: cleanupFailed || native.size > 0 || !accepted,
        pendingRequests: native.size,
        reset: status,
      });
      if (closeResult.forced) markHapticLeaseUnconfirmed(options.actuator);
      release();
      resolve(closeResult);
    })();
    return closing;
  }
  return Object.freeze({
    check,
    close,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    async play(call: () => Promise<R>, waitMs: number, signal?: AbortSignal) {
      check();
      if (signal?.aborted) throw fail("aborted");
      if (
        resetting ||
        native.size >= options.maxPending ||
        waiters.size >= options.maxPending
      )
        throw fail("busy");
      const serial = ++generation;
      dirty = true;
      try {
        const r = options.result(await wait(track(call), waitMs, signal));
        if (serial === generation && options.playSettled(r)) dirty = false;
        return r;
      } catch (e) {
        void close();
        throw e;
      }
    },
    async stop(signal?: AbortSignal) {
      check();
      if (signal?.aborted) throw fail("aborted");
      if (waiters.size >= options.maxPending + 1) throw fail("busy");
      const serial = ++generation;
      try {
        const r = options.result(await wait(reset(), options.settleMs, signal));
        if (serial === generation && options.stopAccepted(r)) dirty = false;
        return r;
      } catch (e) {
        void close();
        throw e;
      }
    },
    stats: () =>
      Object.freeze({
        closed,
        pendingNativeRequests: native.size,
        pendingWaiters: waiters.size,
        ownedEffectMayBeActive: dirty,
      }),
  });
}
