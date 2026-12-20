import { createSource } from "../core/index.js";
import type { SourceIdentity } from "../core/index.js";
export type DatagramErrorCode =
  | "input"
  | "format"
  | "capacity"
  | "busy"
  | "closed"
  | "aborted"
  | "deadline"
  | "transport"
  | "ownership";
export interface SourceDatagram {
  readonly bytes: Uint8Array;
  readonly receivedTimeMs: number;
  readonly peer?: { readonly address: string; readonly port: number };
}
export interface DatagramPort {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  read(): Promise<SourceDatagram>;
  close(): Promise<{ readonly forced: boolean }>;
}
/** Fixed-destination datagrams;the host selects the peer before opening. */
export interface DuplexDatagramPort extends DatagramPort {
  write(bytes: Uint8Array): Promise<void>;
}
export interface DatagramCloseReport {
  readonly forced: boolean;
  readonly portClosed: boolean;
  readonly nativeAcquisitionStopped: false;
}
export interface DatagramFeedOptions {
  readonly source: SourceIdentity;
  readonly openDatagrams: (
    signal: AbortSignal,
  ) => DatagramPort | Promise<DatagramPort>;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly maxDatagramBytes?: number;
  readonly maxPacketsPerDatagram?: number;
  /** Explicit capability grant. Defaultfalse;read-only feeds never invoke a port writer. */
  readonly allowWrites?: boolean;
}
const leases = new WeakSet<object>();
export interface DatagramFeed<B> {
  readonly closed: boolean;
  read(): Promise<B>;
  /** One bounded writer may run alongside one reader;requires explicit allowWrites. */
  write(bytes: Uint8Array): Promise<void>;
  stats(): { readonly datagrams: number; readonly packets: number };
  close(): Promise<DatagramCloseReport>;
}
/** One bounded datagram lifecycle shared by source codecs. All sources claim the same feed ownership registry. */
export async function connectDatagramFeed<
  B,
  E extends Error & { readonly code: string },
>(
  input: DatagramFeedOptions,
  ErrorType: { new (code: DatagramErrorCode): E },
  project: (
    datagram: SourceDatagram,
    context: {
      source: ReturnType<typeof createSource>;
      index: number;
      maxDatagramBytes: number;
      maxPacketsPerDatagram: number;
    },
  ) => { batch: B; packetCount: number },
): Promise<DatagramFeed<B>> {
  const bound = (n: number, min: number, max: number) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  };
  const o = { ...input },
    source = createSource(o.source),
    timeout = bound(o.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = bound(o.closeTimeoutMs ?? 2000, 1, 30000),
    maxDatagramBytes = bound(o.maxDatagramBytes ?? 65507, 32, 65507),
    maxPacketsPerDatagram = bound(o.maxPacketsPerDatagram ?? 256, 1, 4096);
  if (typeof o.openDatagrams !== "function") throw new ErrorType("input");
  let port: DatagramPort | undefined,
    closed = false,
    terminal: E | undefined,
    closing: Promise<DatagramCloseReport> | undefined,
    datagrams = 0,
    packets = 0;
  const slots = new Set<string>();
  if (o.allowWrites !== undefined && typeof o.allowWrites !== "boolean")
    throw new ErrorType("input");
  const life = new AbortController(),
    inFlight = new Set<Promise<unknown>>(),
    cancels = new Set<(e: E) => void>();
  const normalize = (e: unknown) =>
    e instanceof ErrorType ? e : new ErrorType("transport");
  const check = () => {
    if (closed || o.signal?.aborted)
      throw terminal ?? new ErrorType(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = <T>(p: Promise<T>) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {});
    return p;
  };
  function close(): Promise<DatagramCloseReport> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancels])
      cancel(terminal ?? new ErrorType("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({
            forced,
            portClosed: port?.closed ?? false,
            nativeAcquisitionStopped: false,
          });
        },
        timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const p = port;
      Promise.resolve()
        .then(async () => {
          const result = await p.close();
          await Promise.allSettled([...inFlight]);
          const clean = !result.forced && p.closed;
          if (clean && !done) leases.delete(p);
          return clean;
        })
        .then(
          (clean) => finish(!clean),
          () => finish(true),
        );
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new ErrorType("aborted");
    void close();
  };
  async function run<T>(fn: () => Promise<T>, slot = "read"): Promise<T> {
    check();
    if (slots.has(slot)) throw new ErrorType("busy");
    slots.add(slot);
    try {
      return await new Promise<T>((resolve, reject) => {
        let done = false;
        const finish = (e?: E, value?: T) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            cancels.delete(cancel);
            e ? reject(e) : resolve(value as T);
          },
          cancel = (e: E) => finish(e),
          timer = setTimeout(() => {
            terminal = new ErrorType("deadline");
            finish(terminal);
            void close();
          }, timeout);
        cancels.add(cancel);
        Promise.resolve()
          .then(() => {
            check();
            return fn();
          })
          .then(
            (v) => {
              try {
                check();
                finish(undefined, v);
              } catch (e) {
                finish(normalize(e));
              }
            },
            (e) => finish(normalize(e)),
          );
      });
    } catch (e) {
      terminal = normalize(e);
      await close();
      throw terminal;
    } finally {
      slots.delete(slot);
    }
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  await run(async () => {
    const candidate = await o.openDatagrams(life.signal);
    if (
      !candidate ||
      candidate.closed ||
      leases.has(candidate) ||
      typeof candidate.read !== "function" ||
      typeof candidate.close !== "function" ||
      (o.allowWrites === true &&
        typeof (candidate as DuplexDatagramPort).write !== "function") ||
      !candidate.ready ||
      typeof candidate.ready.then !== "function"
    )
      throw new ErrorType("ownership");
    leases.add(candidate);
    void Promise.resolve(candidate.ready).catch(() => {});
    if (closed) {
      void Promise.resolve()
        .then(() => candidate.close())
        .then((r) => {
          if (!r.forced && candidate.closed) leases.delete(candidate);
        })
        .catch(() => {});
      throw terminal ?? new ErrorType("closed");
    }
    port = candidate;
    await track(candidate.ready);
    check();
  });
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    write: async (bytes: Uint8Array) => {
      if (o.allowWrites !== true) throw new ErrorType("input");
      if (
        !(bytes instanceof Uint8Array) ||
        !(bytes.buffer instanceof ArrayBuffer) ||
        bytes.buffer.byteLength > 1048576
      )
        throw new ErrorType("input");
      if (!bytes.length || bytes.length > maxDatagramBytes)
        throw new ErrorType("capacity");
      const owned = new Uint8Array(bytes);
      return run(async () => {
        await track(
          Promise.resolve().then(() => {
            check();
            return (port as DuplexDatagramPort).write(owned);
          }),
        );
      }, "write");
    },
    stats: () => ({ datagrams, packets }),
    read: () =>
      run(async () => {
        const d = await track(
          Promise.resolve().then(() => {
            check();
            return port!.read();
          }),
        );
        check();
        if (
          !d ||
          !(d.bytes instanceof Uint8Array) ||
          (typeof SharedArrayBuffer !== "undefined" &&
            d.bytes.buffer instanceof SharedArrayBuffer) ||
          !Number.isFinite(d.receivedTimeMs) ||
          (d.peer !== undefined &&
            (!d.peer ||
              typeof d.peer.address !== "string" ||
              !Number.isInteger(d.peer.port) ||
              d.peer.port < 1 ||
              d.peer.port > 65535))
        )
          throw new ErrorType("format");
        if (d.bytes.length > maxDatagramBytes) throw new ErrorType("capacity");
        const result = project(d, {
          source,
          index: datagrams,
          maxDatagramBytes,
          maxPacketsPerDatagram,
        });
        bound(result.packetCount, 0, maxPacketsPerDatagram);
        packets += result.packetCount;
        datagrams++;
        return result.batch;
      }),
  });
}
