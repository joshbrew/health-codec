import { UltrasoundError } from "./types.js";
import type {
  UltrasoundLimits,
  UltrasoundSource,
  UltrasoundConnection,
} from "./types.js";
import {
  ultrasoundLimits,
  ultrasoundLengths,
  checkedHeader,
  assembledFrame,
} from "./codec.js";
const owners = new WeakSet<object>();
/** One demand-driven cursor, no prefetch or retry. A read deadline includes header, metadata and sample bytes; it excludes consumer idle time. */
export function ultrasoundConnection<S extends UltrasoundSource>(
  source: S,
  options: UltrasoundLimits & { readonly timeoutMs?: number } = {},
): UltrasoundConnection & { readonly api: { readonly source: S } } {
  const l = ultrasoundLimits(options),
    timeout = options.timeoutMs ?? 30000;
  if (
    !source ||
    typeof source.read !== "function" ||
    typeof source.close !== "function" ||
    !Number.isSafeInteger(timeout) ||
    timeout < 1 ||
    timeout > 300000
  )
    throw new UltrasoundError("input");
  if (owners.has(source)) throw new UltrasoundError("ownership");
  owners.add(source);
  let closed = false,
    busy = false,
    active: AbortController | undefined,
    closing: Promise<void> | undefined;
  const close = () => {
    closed = true;
    active?.abort();
    return (closing ??= Promise.resolve().then(() => source.close()));
  };
  async function exact(n: number, signal: AbortSignal, allowEof = false) {
    const out = new Uint8Array(n);
    let offset = 0;
    while (offset < n) {
      const chunk = await source.read(Math.min(n - offset, 65536), signal);
      if (signal.aborted) throw new UltrasoundError("aborted");
      if (chunk === null) {
        if (!offset && allowEof) return null;
        throw new UltrasoundError("truncated");
      }
      if (
        !(chunk instanceof Uint8Array) ||
        !chunk.length ||
        chunk.length > Math.min(n - offset, 65536) ||
        (typeof SharedArrayBuffer !== "undefined" &&
          chunk.buffer instanceof SharedArrayBuffer)
      )
        throw new UltrasoundError("io");
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    api: Object.freeze({ source }),
    close,
    async read(signal?: AbortSignal) {
      if (closed) throw new UltrasoundError("closed");
      if (busy) throw new UltrasoundError("busy");
      if (signal?.aborted) {
        await close();
        throw new UltrasoundError("aborted");
      }
      busy = true;
      const c = new AbortController();
      active = c;
      let rejectStop: (e: UltrasoundError) => void = () => {};
      const stopped = new Promise<never>((_, reject) => {
        rejectStop = reject;
      });
      const abort = () => {
        rejectStop(new UltrasoundError("aborted"));
        void close().catch(() => {});
      };
      signal?.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(() => {
        rejectStop(new UltrasoundError("timeout"));
        void close().catch(() => {});
      }, timeout);
      const ownAbort = () => rejectStop(new UltrasoundError("closed"));
      c.signal.addEventListener("abort", ownAbort, { once: true });
      try {
        return await Promise.race([
          stopped,
          (async () => {
            const prefix = await exact(16, c.signal, true);
            if (!prefix) {
              c.signal.removeEventListener("abort", ownAbort);
              await close();
              return null;
            }
            const n = ultrasoundLengths(prefix, l),
              m = await exact(n.metadata, c.signal),
              h = checkedHeader(m!, n.samples, l),
              s = await exact(n.samples, c.signal);
            return assembledFrame(m!, s!, h);
          })(),
        ]);
      } catch (e) {
        void close().catch(() => {});
        throw e instanceof UltrasoundError ? e : new UltrasoundError("io");
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        c.signal.removeEventListener("abort", ownAbort);
        active = undefined;
        busy = false;
      }
    },
  });
}
