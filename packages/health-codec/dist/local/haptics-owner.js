// src/local/haptics-owner.ts
var leases = /* @__PURE__ */ new WeakMap();
var unreleasedLeases = 0;
var unconfirmedLeases = 0;
function hapticsOwnership() {
  return Object.freeze({ unreleasedLeases, unconfirmedLeases });
}
function markHapticLeaseUnconfirmed(target) {
  const lease = leases.get(target);
  if (lease && !lease.unconfirmed) {
    lease.unconfirmed = true;
    unconfirmedLeases++;
  }
}
function reserveHapticLease(target, error) {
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
function ownHaptics(options) {
  const fail = options.error;
  const releaseLease = reserveHapticLease(options.actuator, () => fail("busy"));
  let closed = false, dirty = false, cleanupFailed = false, released = false, generation = 0, closing, closeResult, resetting;
  const native = /* @__PURE__ */ new Set(), waiters = /* @__PURE__ */ new Set();
  function release() {
    if (closed && closeResult && native.size === 0 && !dirty && !cleanupFailed && !released) {
      released = true;
      releaseLease();
      options.released?.();
    }
  }
  function check() {
    if (closed) throw fail("closed");
  }
  function track(fn) {
    const token = {};
    native.add(token);
    let p;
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
  function wait(p, ms, signal, cleanup = false) {
    if (!cleanup) {
      check();
      if (signal?.aborted) throw fail("aborted");
      if (waiters.size >= options.maxPending + 1) throw fail("busy");
    }
    return new Promise((resolve, reject) => {
      let settled = false, timer;
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        waiters.delete(cancel);
        signal?.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = () => finish(fail("closed")), abort = () => {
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
        (v) => finish(void 0, v),
        (e) => finish(e)
      );
    });
  }
  function reset() {
    if (resetting) return resetting;
    let resolve, reject;
    const p = new Promise((r, j) => {
      resolve = r;
      reject = j;
    });
    resetting = p;
    const done = () => {
      if (resetting === p) resetting = void 0;
    };
    void p.then(done, done);
    void p.then(
      (raw) => {
        try {
          if (options.stopAccepted(options.result(raw))) {
            dirty = false;
            release();
          }
        } catch {
        }
      },
      () => {
      }
    );
    try {
      void track(options.stop).then(resolve, reject);
    } catch (e) {
      reject(e);
    }
    return p;
  }
  function close() {
    if (closing) return closing;
    let resolve;
    closing = new Promise((r) => resolve = r);
    closed = true;
    try {
      options.cleanup();
    } catch {
      cleanupFailed = true;
    }
    for (const cancel of [...waiters]) cancel();
    void (async () => {
      let status = "not-needed", accepted = true;
      if (dirty) {
        try {
          const r = options.result(
            await wait(reset(), options.settleMs, void 0, true)
          );
          status = r;
          accepted = options.stopAccepted(r);
          if (accepted) dirty = false;
        } catch (e) {
          status = e?.code === "deadline" ? "deadline" : "failed";
          accepted = false;
        }
      }
      closeResult = Object.freeze({
        forced: cleanupFailed || native.size > 0 || !accepted,
        pendingRequests: native.size,
        reset: status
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
    async play(call, waitMs, signal) {
      check();
      if (signal?.aborted) throw fail("aborted");
      if (resetting || native.size >= options.maxPending || waiters.size >= options.maxPending)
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
    async stop(signal) {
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
    stats: () => Object.freeze({
      closed,
      pendingNativeRequests: native.size,
      pendingWaiters: waiters.size,
      ownedEffectMayBeActive: dirty
    })
  });
}
export {
  hapticsOwnership,
  markHapticLeaseUnconfirmed,
  ownHaptics,
  reserveHapticLease
};
