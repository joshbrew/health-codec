import { connectHl7V2, adoptHl7V2Socket } from "../../hl7-v2.mjs";
import {
  mindrayAseriesParseOptions,
  parseMindrayAseriesObservations,
  parseMindrayAseriesAlerts,
  MindrayAseriesError as E,
  mindrayAseriesDevice as defineDevice,
} from "health-codec/clinical/mindray-a-series";
const owners = new WeakSet();
/** Own one existing bounded HL7 cursor,not an additional socket/reader/queue. No automatic ACKs. */
export function mindrayAseriesConnection(transport, codec, lifecycle = {}) {
  const options = mindrayAseriesParseOptions(codec),
    closeOptions = fields(lifecycle, ["closeTimeoutMs"]),
    closeMs = closeOptions.closeTimeoutMs ?? 2000;
  if (!Number.isSafeInteger(closeMs) || closeMs < 1 || closeMs > 30000)
    throw new E("input");
  const cursor = transport?.messages;
  if (
    !transport ||
    typeof transport !== "object" ||
    !cursor ||
    typeof cursor.next !== "function" ||
    typeof transport.close !== "function" ||
    owners.has(transport) ||
    owners.has(cursor)
  )
    throw new E("input");
  if (options.signal?.aborted) throw new E("aborted");
  owners.add(transport);
  owners.add(cursor);
  let closed = false,
    pending = false,
    nativePending = false,
    nativeRead,
    closing,
    lastClose,
    eof,
    abortReason;
  const life = new AbortController();
  const close = () => {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", sourceAbort);
    life.abort();
    closing = new Promise((resolve) => {
      let finished = false,
        nativeResult,
        cursorSettled = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        let transportClosed = false,
          confirmed = false;
        try {
          transportClosed = transport.closed === true;
          const d =
            nativeResult && typeof nativeResult === "object"
              ? Object.getOwnPropertyDescriptor(nativeResult, "forced")
              : undefined;
          confirmed = !!d && "value" in d && d.value === false;
        } catch {}
        const clean =
          confirmed && transportClosed && cursorSettled && !nativePending;
        lastClose = Object.freeze({
          forced: !clean,
          transportClosed,
          cursorSettled,
          readSettled: !nativePending,
          native: nativeResult,
          nativeAcquisitionStopped: false,
        });
        resolve(lastClose);
      };
      const timer = setTimeout(finish, closeMs);
      void (async () => {
        try {
          nativeResult = await transport.close();
        } catch {
        } finally {
          try {
            await cursor.return?.();
            cursorSettled = true;
          } catch {}
        }
        await Promise.allSettled(nativeRead ? [nativeRead] : []);
        finish();
      })();
    });
    return closing;
  };
  const sourceAbort = () => {
    abortReason = "aborted";
    void close();
  };
  options.signal?.addEventListener("abort", sourceAbort, { once: true });
  const next = () => {
    nativePending = true;
    const work = Promise.resolve().then(() => {
      if (closed) throw new E(abortReason ?? "closed");
      return cursor.next();
    });
    nativeRead = work.finally(() => {
      nativePending = false;
    });
    void nativeRead.catch(() => {});
    return new Promise((resolve, reject) => {
      const aborted = () => {
        life.signal.removeEventListener("abort", aborted);
        reject(new E(abortReason ?? "closed"));
      };
      life.signal.addEventListener("abort", aborted, { once: true });
      nativeRead.then(
        (value) => {
          life.signal.removeEventListener("abort", aborted);
          resolve(value);
        },
        (error) => {
          life.signal.removeEventListener("abort", aborted);
          reject(error);
        },
      );
      if (life.signal.aborted) aborted();
    });
  };
  return Object.freeze({
    api: Object.freeze({
      transport,
      get lastCloseResult() {
        return lastClose;
      },
    }),
    get closed() {
      return closed;
    },
    get eof() {
      return eof !== undefined;
    },
    close,
    async read(signal) {
      if (signal !== undefined && !(signal instanceof AbortSignal))
        throw new E("input");
      if (closed) throw new E(abortReason ?? "closed");
      if (pending) throw new E("busy");
      if (signal?.aborted || options.signal?.aborted) {
        abortReason = "aborted";
        await close();
        throw new E("aborted");
      }
      if (eof) return eof;
      pending = true;
      const abort = () => {
        abortReason = "aborted";
        void close();
      };
      signal?.addEventListener("abort", abort, { once: true });
      try {
        const item = await next();
        if (signal?.aborted || options.signal?.aborted) throw new E("aborted");
        if (closed) throw new E(abortReason ?? "closed");
        if (item.done) {
          eof = Object.freeze({ done: true, report: null, native: null });
          return eof;
        }
        const native = item.value,
          type = native.message.header.messageType,
          report =
            type === "ORU^R01^ORU_R01"
              ? parseMindrayAseriesObservations(native.message, options)
              : type === "ORU^R40^ORU_R40"
                ? parseMindrayAseriesAlerts(native.message, options)
                : undefined;
        if (!report) throw new E("unsupported");
        return Object.freeze({ done: false, report, native });
      } catch (error) {
        await close();
        if (
          signal?.aborted ||
          options.signal?.aborted ||
          abortReason === "aborted"
        )
          throw new E("aborted");
        throw error;
      } finally {
        pending = false;
        signal?.removeEventListener("abort", abort);
      }
    },
  });
}
function fields(input, allowed) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new E("input");
  const descriptors = Object.getOwnPropertyDescriptors(input);
  if (
    Reflect.ownKeys(descriptors).some(
      (k) => typeof k !== "string" || !allowed.includes(k),
    ) ||
    Object.values(descriptors).some((d) => !("value" in d))
  )
    throw new E("input");
  return Object.fromEntries(
    Object.entries(descriptors).map(([k, d]) => [k, d.value]),
  );
}
const inputKeys = [
  "codec",
  "endpoint",
  "signal",
  "maxChunkBytes",
  "maxBufferedBytes",
  "maxFramesPerChunk",
  "readTimeoutMs",
  "frameTimeoutMs",
  "writeTimeoutMs",
  "closeTimeoutMs",
  "connectTimeoutMs",
  "security",
];
const prepare = (input) => {
  const { codec, ...link } = fields(input, inputKeys),
    options = mindrayAseriesParseOptions(codec);
  if (options.signal?.aborted) throw new E("aborted");
  if (link.signal !== undefined && !(link.signal instanceof AbortSignal))
    throw new E("input");
  if (options.signal)
    link.signal = link.signal
      ? AbortSignal.any([link.signal, options.signal])
      : options.signal;
  // One explicit encoding/message ceiling is shared by the native transport and device parser.
  return {
    codec: options,
    link: {
      ...link,
      maxMessageBytes: options.maxMessageBytes,
      parse: {
        encoding: options.encoding,
        maxSegments: options.maxSegments,
        maxFields: options.maxFields,
        maxFieldsPerSegment: options.maxFieldsPerSegment,
      },
    },
  };
};
export async function connectMindrayAseries(input) {
  const prepared = prepare(input),
    transport = await connectHl7V2(prepared.link);
  try {
    return mindrayAseriesConnection(
      transport,
      { ...prepared.codec, signal: prepared.link.signal },
      { closeTimeoutMs: prepared.link.closeTimeoutMs },
    );
  } catch (error) {
    const cleanup = mindrayAseriesConnection(
      transport,
      { ...prepared.codec, signal: undefined },
      { closeTimeoutMs: prepared.link.closeTimeoutMs },
    );
    const result = await cleanup.close();
    if (
      error &&
      typeof error === "object" &&
      Object.isExtensible(error) &&
      !Object.getOwnPropertyDescriptor(error, "closeResult")
    )
      Object.defineProperty(error, "closeResult", { value: result });
    throw error;
  }
}
/** Host owns listening and peer/site authorization;existing TLS adoption verifies the actual socket's policy. */
export function adoptMindrayAseriesSocket(socket, input) {
  const prepared = prepare(input),
    transport = adoptHl7V2Socket(socket, prepared.link);
  try {
    return mindrayAseriesConnection(
      transport,
      { ...prepared.codec, signal: prepared.link.signal },
      { closeTimeoutMs: prepared.link.closeTimeoutMs },
    );
  } catch (error) {
    void transport.close().catch(() => {});
    throw error;
  }
}
export function mindrayAseriesDevice() {
  return defineDevice({
    connect: (input, signal) => {
      const safe = fields(input, inputKeys);
      if (safe.signal !== undefined && !(safe.signal instanceof AbortSignal))
        throw new E("input");
      return connectMindrayAseries({
        ...safe,
        signal: safe.signal ? AbortSignal.any([signal, safe.signal]) : signal,
      });
    },
  });
}
