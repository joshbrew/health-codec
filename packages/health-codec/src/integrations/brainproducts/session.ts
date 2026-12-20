import { createSource } from "../../core/index.js";
import { BytePortError } from "../../local/ports.js";
import { createRdaDecoder, rdaInteger } from "./codec.js";
import {
  RdaError,
  type RdaOptions,
  type RdaConnection,
  type RdaPort,
  type RdaCloseReport,
  type RdaPacket,
  type RdaFormat,
} from "./types.js";

const leases = new WeakSet<object>();
const normalize = (e: unknown) =>
  e instanceof RdaError
    ? e
    : e instanceof BytePortError
      ? new RdaError(e.code)
      : new RdaError("transport");
/** Passive, exclusive RDA link. Run in an existing acquisition worker/HTTP host to keep framing off the UI.
 * Bounds apply to whole operations; repeated tiny host reads cannot renew a deadline or starve timers. */
export async function connectRda<const F extends RdaFormat = "float32">(
  input: RdaOptions<F>,
): Promise<RdaConnection<F>> {
  const o = { ...input },
    decoder = createRdaDecoder<F>(o),
    timeout = rdaInteger(o.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = rdaInteger(o.closeTimeoutMs ?? 2000, 1, 30000),
    maxChunk = rdaInteger(o.maxChunkBytes ?? 65536, 1, 1048576);
  let source: ReturnType<typeof createSource>;
  try {
    source = createSource(o.source);
  } catch {
    throw new RdaError("input");
  }
  if (typeof o.openPort !== "function") throw new RdaError("input");
  if (o.signal?.aborted) throw new RdaError("aborted");
  let port: RdaPort | undefined,
    closed = false,
    busy = false,
    reason: RdaError | undefined,
    closing: Promise<RdaCloseReport> | undefined,
    pending = new Uint8Array(0),
    offset = 0,
    receipt = 0,
    index = 0;
  const life = new AbortController(),
    cancels = new Set<(e: RdaError) => void>(),
    inFlight = new Set<Promise<unknown>>();
  const check = () => {
    if (closed || o.signal?.aborted)
      throw reason ?? new RdaError(o.signal?.aborted ? "aborted" : "closed");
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
      const finish = (e?: RdaError, value?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(value as T);
      };
      const cancel = (e: RdaError) => finish(e),
        timer = setTimeout(() => {
          reason = new RdaError("deadline");
          finish(reason);
          void close();
        }, timeout);
      cancels.add(cancel);
      Promise.resolve()
        .then(() => {
          check();
          return fn();
        })
        .then(
          (v) => finish(undefined, v),
          (e) => finish(normalize(e)),
        );
    });
  }
  function close(): Promise<RdaCloseReport> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    const partialBytes = pending.length - offset + decoder.stats().pendingBytes;
    pending = new Uint8Array(0);
    offset = 0;
    decoder.close();
    for (const cancel of [...cancels]) cancel(reason ?? new RdaError("closed"));
    life.abort();
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({
          forced,
          portClosed: port?.closed ?? false,
          partialBytes,
          nativeAcquisitionStopped: false,
        });
      };
      const timer = setTimeout(() => finish(true), closeTimeout),
        candidate = port;
      if (!candidate) {
        finish(true);
        return;
      }
      Promise.resolve()
        .then(async () => {
          const result = await candidate.close();
          await Promise.allSettled([...inFlight]);
          const clean = !result.forced && candidate.closed;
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
  const abort = () => {
    reason = new RdaError("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  try {
    await bound(() =>
      track(
        (async () => {
          const candidate = await o.openPort(life.signal);
          if (
            !candidate ||
            candidate.closed ||
            leases.has(candidate) ||
            typeof candidate.read !== "function" ||
            typeof candidate.close !== "function" ||
            !candidate.ready ||
            typeof candidate.ready.then !== "function"
          )
            throw new RdaError("ownership");
          leases.add(candidate);
          void Promise.resolve(candidate.ready).catch(() => {});
          if (closed) {
            // A late factory result still belongs to this attempt. Close it, then release only after ready settles.
            void Promise.resolve()
              .then(async () => {
                const result = await candidate.close();
                await Promise.allSettled([candidate.ready]);
                if (!result.forced && candidate.closed)
                  leases.delete(candidate);
              })
              .catch(() => {});
            throw reason ?? new RdaError("closed");
          }
          port = candidate;
          await candidate.ready;
          check();
        })(),
      ),
    );
  } catch (e) {
    reason = normalize(e);
    await close();
    throw reason;
  }
  return Object.freeze({
    format: decoder.format,
    source,
    get closed() {
      return closed;
    },
    close,
    metadata: decoder.metadata,
    stats: decoder.stats,
    async read() {
      check();
      if (busy) throw new RdaError("busy");
      busy = true;
      const until = performance.now() + timeout;
      let reads = 0;
      try {
        return await bound(async () => {
          for (;;) {
            check();
            if (performance.now() >= until) throw new RdaError("deadline");
            if (offset === pending.length) {
              if (++reads % 128 === 0) {
                await new Promise<void>((r) => setTimeout(r, 0));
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
                throw new RdaError("capacity");
              pending = Uint8Array.from(part.bytes);
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let packet: RdaPacket<F> | undefined;
            const used = decoder.feed(pending.subarray(offset), (p) => {
              packet = p;
              return false;
            });
            offset += used;
            if (offset === pending.length) {
              pending = new Uint8Array(0);
              offset = 0;
            }
            if (packet !== undefined)
              return {
                source,
                packet,
                receivedTimeMs: receipt,
                receivedPacketIndex: index++,
                clock: "block-relative-no-utc" as const,
              };
          }
        });
      } catch (e) {
        reason = normalize(e);
        await close();
        throw reason;
      } finally {
        busy = false;
      }
    },
  });
}
