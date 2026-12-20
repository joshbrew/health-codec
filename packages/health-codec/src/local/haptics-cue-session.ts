import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed,
} from "./haptics-owner.js";
import { assertHapticsSignal } from "./haptics-request.js";
/** Internal finite owner for native discrete cues. No output/stop semantics imposed on a source. */
export async function ownCueSession<
  S extends { readonly session: string },
  C,
>(options: {
  target: object;
  open: () => Promise<S>;
  close: (session: string) => Promise<C>;
  validOpen: (value: S) => boolean;
  validClose: (value: C, session: string) => boolean;
  requestMs: number;
  closeMs: number;
  /** Native hosts that serialize their own work may admit a bounded number of in-flight requests. */
  maxPending?: number;
  signals: readonly AbortSignal[];
  /** Internal bookkeeping, called once only after all native work and cleanup are confirmed. */
  released?: () => void;
  error: (
    code:
      | "input"
      | "busy"
      | "closed"
      | "aborted"
      | "deadline"
      | "native"
      | "protocol",
    raw?: unknown,
  ) => Error;
}) {
  const error = options.error;
  const maxPending = options.maxPending ?? 1;
  if (!Number.isInteger(maxPending) || maxPending < 1 || maxPending > 16)
    throw error("input");
  if (options.signals.some((s) => s.aborted)) throw error("aborted");
  const release = reserveHapticLease(options.target, () => error("busy"));
  let released = false,
    closed = false,
    opening = true,
    opened: S | undefined,
    session: string | undefined,
    ack = false,
    uncertainOpen = false,
    terminalCode: "closed" | "aborted" = "closed";
  type Receipt = {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: C | "not-opened" | "failed" | "deadline";
  };
  let closing: Promise<Receipt> | undefined,
    result: Receipt | undefined,
    closingNative: Promise<C> | undefined;
  const pending = new Set<object>(),
    waiters = new Set<() => void>();
  const maybeRelease = () => {
    if (
      !released &&
      closed &&
      !opening &&
      !pending.size &&
      ((!session && !uncertainOpen) || ack)
    ) {
      released = true;
      release();
      options.released?.();
    }
  };
  function track<T>(fn: () => Promise<T>): Promise<T> {
    const token = {};
    pending.add(token);
    let p: Promise<T>;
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
  function wait<T>(
    p: Promise<T>,
    ms: number,
    signal?: AbortSignal,
    cleanup = false,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      let finished = false;
      const finish = (e?: unknown, v?: T) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        waiters.delete(cancel);
        e ? reject(e) : resolve(v as T);
      };
      const cancel = () => finish(error(terminalCode)),
        abort = () => {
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
        (v) => finish(undefined, v),
        (e) => finish(error("native", e)),
      );
    });
  }
  async function nativeClose(): Promise<Receipt["native"]> {
    if (!session) return uncertainOpen ? "failed" : "not-opened";
    const p =
      closingNative ??
      (closingNative = Promise.resolve().then(() =>
        track(() => options.close(session!)),
      ));
    const valid = (v: C) => {
      try {
        return options.validClose(v, session!);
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
      () => {},
    );
    // Map cleanup failure without depending on a source's Error class or string messages.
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
        },
      );
    });
  }
  function close(): Promise<Receipt> {
    if (closing) return closing;
    closed = true;
    let done!: (r: Receipt) => void;
    closing = new Promise((resolve) => {
      done = resolve;
    });
    for (const signal of options.signals)
      signal.removeEventListener("abort", lifecycle);
    for (const cancel of [...waiters]) cancel();
    void (async () => {
      const native = await nativeClose();
      result = Object.freeze({
        forced:
          opening ||
          pending.size > 0 ||
          native === "deadline" ||
          native === "failed" ||
          (uncertainOpen && !ack),
        pendingRequests: pending.size,
        native,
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
  const accepted = track(options.open)
    .then(async (value) => {
      const descriptor =
        value && typeof value === "object"
          ? Object.getOwnPropertyDescriptor(value, "session")
          : undefined;
      const returnedSession =
        descriptor && "value" in descriptor ? descriptor.value : undefined;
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
    })
    .catch(async (e) => {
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
    opened: opened!,
    session: session!,
    get closed() {
      return closed;
    },
    get closeResult() {
      return result;
    },
    close,
    async run<T>(
      fn: (session: string) => Promise<T>,
      signal?: AbortSignal,
    ): Promise<T> {
      assertHapticsSignal(signal, () => error("input"));
      if (closed) throw error("closed");
      if (signal?.aborted) throw error("aborted");
      if (pending.size >= maxPending) throw error("busy");
      return wait(
        track(() => fn(session!)),
        options.requestMs,
        signal,
      );
    },
  });
}
