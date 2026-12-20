import { createSource } from "../core/index.js";
import { BytePortError } from "./ports.js";
import type { SourceIdentity } from "../core/index.js";
import type { BytePortErrorCode } from "./ports.js";
/** An exclusively owned selected byte transport. No configuration or writes are performed here. */
export interface ReadOnlyBytePort {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  read(): Promise<{
    readonly bytes: Uint8Array;
    readonly receivedTimeMs: number;
  }>;
  close(): Promise<{ readonly forced: boolean }>;
}
export interface ByteSessionOptions {
  readonly source: SourceIdentity;
  readonly openPort: (
    signal: AbortSignal,
  ) => ReadOnlyBytePort | Promise<ReadOnlyBytePort>;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly maxChunkBytes?: number;
}
export interface ByteSessionCloseReport {
  readonly forced: boolean;
  readonly portClosed: boolean;
  readonly partialBytes: number;
  readonly nativeAcquisitionStopped: false;
}

const leases = new WeakSet<object>();
const duplexFences = new WeakMap<
  object,
  <T>(fn: () => Promise<T>) => Promise<T>
>();
const taskFences = new WeakMap<
  object,
  <T>(fn: () => Promise<T>) => Promise<T>
>();
/** Internal whole-operation deadline/cancellation fence. Native I/O must still use
 * read() or runByteSessionIo();do not track the task itself as a native resource,
 * since a task may await owned close while its read fails. */
export function runByteSessionTask<T>(
  session: object,
  fn: () => Promise<T>,
): Promise<T> {
  const run = taskFences.get(session);
  return run ? run(fn) : Promise.reject(new BytePortError("ownership"));
}
/** Internal duplex fence for adapters owning a write capability. No write method
 * is added to read-only session handles or exposed by their public device types. */
export function runByteSessionIo<T>(
  session: object,
  fn: () => Promise<T>,
): Promise<T> {
  const run = duplexFences.get(session);
  return run ? run(fn) : Promise.reject(new BytePortError("ownership"));
}
/** Shared read-only owner/deadline/lease lifecycle across explicit wire codecs.
 * This private runtime is emitted once so different integrations cannot acquire the same port.
 */
export async function openByteSession<
  P,
  D extends { pendingBytes: number },
  R,
  E extends Error,
>(
  input: ByteSessionOptions,
  decoder: {
    feed(bytes: Uint8Array, emit: (packet: P) => boolean | void): number;
    stats(): D;
    /** Optional scratch release,after partial-byte accounting during owned close. */
    close?(): void;
  },
  project: (
    packet: P,
    meta: {
      source: ReturnType<typeof createSource>;
      receivedTimeMs: number;
      receivedPacketIndex: number;
      diagnostics: D;
    },
  ) => R,
  minimumChunkBytes: number,
  ErrorType: new (code: BytePortErrorCode) => E,
) {
  const normalized = (e: unknown): E =>
    e instanceof ErrorType
      ? e
      : new ErrorType(e instanceof BytePortError ? e.code : "transport");
  const integer = (n: number, min: number, max: number) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  };
  const options = { ...input },
    source = createSource(options.source);
  const timeout = integer(options.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = integer(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxChunk = integer(
      options.maxChunkBytes ?? 65536,
      minimumChunkBytes,
      1048576,
    );
  if (typeof options.openPort !== "function") throw new ErrorType("input");
  let port: ReadOnlyBytePort | undefined,
    closed = false,
    busy = false,
    terminal: E | undefined,
    closing: Promise<ByteSessionCloseReport> | undefined;
  let pending = new Uint8Array(0),
    offset = 0,
    receipt = 0,
    index = 0;
  const life = new AbortController(),
    cancels = new Set<(e: E) => void>(),
    inFlight = new Set<Promise<unknown>>();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw (
        terminal ??
        new ErrorType(options.signal?.aborted ? "aborted" : "closed")
      );
  };
  const track = <T>(p: Promise<T>) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {});
    return p;
  };
  function bound<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (error?: E, value?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        error ? reject(error) : resolve(value as T);
      };
      const cancel = (e: E) => finish(e),
        timer = setTimeout(() => {
          const e = new ErrorType("deadline");
          terminal = e;
          finish(e);
          void close();
        }, timeout);
      cancels.add(cancel);
      Promise.resolve()
        .then(() => {
          check();
          return fn();
        })
        .then(
          (value) => finish(undefined, value),
          (error) => finish(normalized(error)),
        );
    });
  }
  async function release(candidate: ReadOnlyBytePort): Promise<boolean> {
    // A late acquisition is still a native open. Confirm readiness settlement as
    // well as close, within one cleanup bound; never recycle after a late finish.
    return new Promise((resolve) => {
      let done = false;
      const finish = (clean: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (clean) leases.delete(candidate);
        resolve(clean);
      };
      const timer = setTimeout(() => finish(false), closeTimeout);
      Promise.allSettled([
        Promise.resolve().then(() => candidate.close()),
        Promise.resolve(candidate.ready),
      ])
        .then(([result]) =>
          finish(
            result.status === "fulfilled" &&
              result.value?.forced === false &&
              candidate.closed === true,
          ),
        )
        .catch(() => finish(false));
    });
  }
  function close(): Promise<ByteSessionCloseReport> {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    const partialBytes = pending.length - offset + decoder.stats().pendingBytes;
    try {
      decoder.close?.();
    } catch {
      terminal ??= new ErrorType("transport");
    }
    pending = new Uint8Array(0);
    offset = 0;
    for (const cancel of [...cancels])
      cancel(terminal ?? new ErrorType("closed"));
    life.abort();
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(
          Object.freeze({
            forced,
            portClosed: port?.closed ?? false,
            partialBytes,
            nativeAcquisitionStopped: false,
          }),
        );
      };
      const timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      // Release only after both native close and outstanding I/O settle; a lying/abandoned transport stays leased.
      Promise.resolve()
        .then(async () => {
          const result = await candidate.close();
          await Promise.allSettled([...inFlight]);
          const clean = result?.forced === false && candidate.closed === true;
          if (clean && !done) leases.delete(candidate);
          return clean;
        })
        .then(
          (clean) => finish(!clean),
          () => finish(true),
        );
    });
    return closing;
  }
  const aborted = () => {
    terminal = new ErrorType("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound(async () => {
      const candidate = await options.openPort(life.signal);
      if (
        !candidate ||
        candidate.closed ||
        leases.has(candidate) ||
        typeof candidate.read !== "function" ||
        typeof candidate.close !== "function" ||
        !candidate.ready ||
        typeof candidate.ready.then !== "function"
      )
        throw new ErrorType("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {});
      if (closed) {
        void release(candidate).catch(() => {});
        throw terminal ?? new ErrorType("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    terminal = normalized(e);
    const closeResult = await close();
    // Preserve startup cleanup evidence for common factories even when no session could be returned.
    // Never invoke/overwrite an accessor receipt supplied by an existing error.
    if (
      Object.isExtensible(terminal) &&
      !Object.getOwnPropertyDescriptor(terminal, "closeResult")
    )
      Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  const session = Object.freeze({
    get closed() {
      return closed;
    },
    close,
    stats: decoder.stats,
    async read() {
      check();
      if (busy) throw new ErrorType("busy");
      busy = true;
      const until = performance.now() + timeout;
      let reads = 0;
      try {
        return await bound(async () => {
          for (;;) {
            check();
            if (performance.now() >= until) throw new ErrorType("deadline");
            if (offset === pending.length) {
              // A pathological host returning immediate tiny chunks must not starve abort/deadline timers or the UI.
              if (++reads % 128 === 0) {
                await new Promise<void>((resolve) => setTimeout(resolve, 0));
                check();
              }
              const part = await track(
                Promise.resolve().then(() => {
                  check();
                  return port!.read();
                }),
              );
              check();
              if (
                !part ||
                !(part.bytes instanceof Uint8Array) ||
                !(part.bytes.buffer instanceof ArrayBuffer) ||
                !part.bytes.length ||
                part.bytes.length > maxChunk ||
                !Number.isFinite(part.receivedTimeMs)
              )
                throw new ErrorType("capacity");
              pending = Uint8Array.from(part.bytes);
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let value: P | undefined;
            const consumed = decoder.feed(pending.subarray(offset), (p) => {
              value = p;
              return false;
            });
            offset += consumed;
            if (value !== undefined)
              return project(value, {
                source,
                receivedTimeMs: receipt,
                receivedPacketIndex: index++,
                diagnostics: decoder.stats(),
              });
          }
        });
      } catch (e) {
        const error = normalized(e);
        terminal = error;
        await close();
        throw error;
      } finally {
        busy = false;
      }
    },
  });
  duplexFences.set(session, <T>(fn: () => Promise<T>): Promise<T> => {
    if (typeof fn !== "function") return Promise.reject(new ErrorType("input"));
    return bound(() =>
      track(
        Promise.resolve().then(() => {
          check();
          return fn();
        }),
      ),
    );
  });
  taskFences.set(session, <T>(fn: () => Promise<T>): Promise<T> => {
    if (typeof fn !== "function") return Promise.reject(new ErrorType("input"));
    return bound(fn);
  });
  return session;
}
