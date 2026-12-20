// src/local/haptics-cue-session.ts
import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed
} from "./haptics-owner.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}

// src/local/haptics-cue-session.ts
async function ownCueSession(options) {
  const error = options.error;
  const maxPending = options.maxPending ?? 1;
  if (!Number.isInteger(maxPending) || maxPending < 1 || maxPending > 16)
    throw error("input");
  if (options.signals.some((s) => s.aborted)) throw error("aborted");
  const release = reserveHapticLease(options.target, () => error("busy"));
  let released = false, closed = false, opening = true, opened, session, ack = false, uncertainOpen = false, terminalCode = "closed";
  let closing, result, closingNative;
  const pending = /* @__PURE__ */ new Set(), waiters = /* @__PURE__ */ new Set();
  const maybeRelease = () => {
    if (!released && closed && !opening && !pending.size && (!session && !uncertainOpen || ack)) {
      released = true;
      release();
      options.released?.();
    }
  };
  function track(fn) {
    const token = {};
    pending.add(token);
    let p;
    try {
      p = Promise.resolve(fn());
    } catch (e) {
      p = Promise.reject(e);
    }
    const done = () => {
      pending.delete(token);
      maybeRelease();
    };
    void p.then(done, done);
    return p;
  }
  function wait(p, ms, signal, cleanup = false) {
    return new Promise((resolve, reject) => {
      let finished = false;
      const finish = (e, v) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        waiters.delete(cancel);
        e ? reject(e) : resolve(v);
      };
      const cancel = () => finish(error(terminalCode)), abort = () => {
        finish(error("aborted"));
        void close();
      };
      const timer = setTimeout(() => {
        finish(error("deadline"));
        if (!cleanup) void close();
      }, ms);
      if (!cleanup) waiters.add(cancel);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      void p.then(
        (v) => finish(void 0, v),
        (e) => finish(error("native", e))
      );
    });
  }
  async function nativeClose() {
    if (!session) return uncertainOpen ? "failed" : "not-opened";
    const p = closingNative ?? (closingNative = Promise.resolve().then(
      () => track(() => options.close(session))
    ));
    const valid = (v) => {
      try {
        return options.validClose(v, session);
      } catch {
        return false;
      }
    };
    void p.then(
      (v) => {
        if (valid(v)) {
          ack = true;
          maybeRelease();
        }
      },
      () => {
      }
    );
    return new Promise((resolve) => {
      let finished = false;
      const timer = setTimeout(() => {
        if (!finished) {
          finished = true;
          resolve("deadline");
        }
      }, options.closeMs);
      void p.then(
        (v) => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          resolve(valid(v) ? v : "failed");
        },
        () => {
          if (!finished) {
            finished = true;
            clearTimeout(timer);
            resolve("failed");
          }
        }
      );
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    let done;
    closing = new Promise((resolve) => {
      done = resolve;
    });
    for (const signal of options.signals)
      signal.removeEventListener("abort", lifecycle);
    for (const cancel of [...waiters]) cancel();
    void (async () => {
      const native = await nativeClose();
      result = Object.freeze({
        forced: opening || pending.size > 0 || native === "deadline" || native === "failed" || uncertainOpen && !ack,
        pendingRequests: pending.size,
        native
      });
      if (result.forced) markHapticLeaseUnconfirmed(options.target);
      maybeRelease();
      done(result);
    })();
    return closing;
  }
  const lifecycle = () => {
    if (!closed) terminalCode = "aborted";
    void close();
  };
  for (const signal of options.signals)
    signal.addEventListener("abort", lifecycle, { once: true });
  uncertainOpen = true;
  const accepted = track(options.open).then(async (value) => {
    const descriptor = value && typeof value === "object" ? Object.getOwnPropertyDescriptor(value, "session") : void 0;
    const returnedSession = descriptor && "value" in descriptor ? descriptor.value : void 0;
    if (typeof returnedSession === "string" && returnedSession) {
      opened = value;
      session = returnedSession;
    }
    if (!session || !options.validOpen(value)) throw error("protocol");
    uncertainOpen = false;
    opening = false;
    if (closed) {
      await nativeClose();
      maybeRelease();
    }
    return value;
  }).catch(async (e) => {
    opening = false;
    if (closed && session && !ack) await nativeClose();
    maybeRelease();
    throw e;
  });
  try {
    await wait(accepted, options.requestMs);
    if (closed || options.signals.some((s) => s.aborted))
      throw error("aborted");
  } catch (e) {
    await close();
    throw e;
  }
  return Object.freeze({
    opened,
    session,
    get closed() {
      return closed;
    },
    get closeResult() {
      return result;
    },
    close,
    async run(fn, signal) {
      assertHapticsSignal(signal, () => error("input"));
      if (closed) throw error("closed");
      if (signal?.aborted) throw error("aborted");
      if (pending.size >= maxPending) throw error("busy");
      return wait(
        track(() => fn(session)),
        options.requestMs,
        signal
      );
    }
  });
}
export {
  ownCueSession
};
