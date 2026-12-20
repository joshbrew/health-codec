import type { BinaryFileSource } from "../../files/binary.js";
import type { HealthEvent, HealthEventBatch } from "../../api/types.js";
import { readWfdbAnnotations } from "./annotations.js";
import { readWfdbAhaAnnotations } from "./aha.js";
import { limit } from "./header.js";
import { WfdbError } from "./types.js";
import type {
  WfdbAnnotationReaderOptions,
  WfdbAnnotationReader,
  WfdbNativeAnnotationRecord,
} from "./types.js";

/** One canonical event reader for supported external annotation encodings. data.events is shared health-codec data;raw retains every native record and exact bytes. No aliases,duplicate internal versions,sorting or implicit clock/code mapping. */
export function openWfdbAnnotations(
  input: Uint8Array | Blob | BinaryFileSource,
  options: WfdbAnnotationReaderOptions,
): WfdbAnnotationReader {
  if (
    !options ||
    !["wfdb", "aha-distribution", "aha-wfdb"].includes(options.format) ||
    typeof options.clockId !== "string" ||
    !options.clockId.length ||
    options.clockId.length > 256 ||
    /[\x00-\x1f\x7f]/.test(options.clockId) ||
    (options.sampleRateHz !== undefined &&
      (!Number.isFinite(options.sampleRateHz) || options.sampleRateHz <= 0))
  )
    throw new WfdbError("input");
  const format = options.format,
    clockId = options.clockId,
    rate = options.sampleRateHz,
    lifetime = options.signal,
    maxBytes = limit(options.maxReadBytes, 8388608, 67108864),
    timeout = limit(options.timeoutMs, 30000, 120000),
    controller = new AbortController();
  const nativeOptions = {
    maxFileBytes: options.maxFileBytes,
    maxAnnotations: options.maxAnnotations,
    maxAnnotationBytes: options.maxAnnotationBytes,
    signal: controller.signal,
  };
  const iterator: AsyncGenerator<WfdbNativeAnnotationRecord> =
    format === "wfdb"
      ? readWfdbAnnotations(input, nativeOptions)
      : readWfdbAhaAnnotations(input, { ...nativeOptions, format });
  let closed = false,
    busy = false,
    done = false,
    failure: WfdbError["code"] | undefined,
    pending: IteratorResult<WfdbNativeAnnotationRecord> | undefined,
    rejectActive: ((error: WfdbError) => void) | undefined;
  function stop(code: WfdbError["code"]) {
    if (closed) return;
    closed = true;
    failure = code;
    rejectActive?.(new WfdbError(code));
    controller.abort();
    lifetime?.removeEventListener("abort", abort);
    // Source reads may ignore cancellation;fence their late results and do not await an uncooperative return.
    void iterator.return(undefined).catch(() => {});
    pending = undefined;
  }
  const abort = () => stop("aborted");
  lifetime?.addEventListener("abort", abort, { once: true });
  if (lifetime?.aborted) abort();
  function project(
    a: Exclude<WfdbNativeAnnotationRecord, { kind: "end" }>,
  ): HealthEvent {
    if (a.kind === "annotation") {
      if (
        rate !== undefined &&
        a.declaredTimeResolutionHz !== undefined &&
        rate !== a.declaredTimeResolutionHz
      )
        throw new WfdbError("ambiguous");
      const hz = a.declaredTimeResolutionHz ?? rate;
      return Object.freeze({
        clock: Object.freeze({
          kind: "sample",
          index: a.sample,
          clockId,
          ...(hz === undefined ? {} : { sampleRateHz: hz }),
        }),
        code: Object.freeze({ system: "wfdb", value: a.code }),
        channel: a.channel,
      });
    }
    return Object.freeze({
      clock: Object.freeze(
        a.format === "aha-distribution"
          ? { kind: "device", value: a.time, unit: "ms", clockId }
          : {
              kind: "sample",
              index: a.time,
              clockId,
              ...(rate === undefined ? {} : { sampleRateHz: rate }),
            },
      ),
      code: Object.freeze({ system: "aha", value: a.code }),
    });
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    async close() {
      stop("closed");
    },
    async read(
      request: { readonly limit?: number; readonly signal?: AbortSignal } = {},
    ) {
      if (failure) throw new WfdbError(failure);
      if (closed) throw new WfdbError("closed");
      if (busy) throw new WfdbError("busy");
      if (!request || typeof request !== "object" || Array.isArray(request))
        throw new WfdbError("input");
      const size = limit(request.limit, 128, 4096);
      if (request.signal?.aborted) {
        stop("aborted");
        throw new WfdbError("aborted");
      }
      if (done)
        return Object.freeze({
          data: Object.freeze({ events: Object.freeze([]) }),
          raw: Object.freeze([]),
          done: true,
        });
      busy = true;
      const deadline = performance.now() + timeout;
      const stopped = new Promise<never>((_, reject) => {
          rejectActive = reject;
        }),
        cancel = () => stop("aborted"),
        timer = setTimeout(() => stop("timeout"), timeout);
      request.signal?.addEventListener("abort", cancel, { once: true });
      async function batch(): Promise<
        HealthEventBatch<WfdbNativeAnnotationRecord>
      > {
        const raw: WfdbNativeAnnotationRecord[] = [],
          events: HealthEvent[] = [];
        let used = 0;
        for (let i = 0; i < size; i++) {
          if (closed) throw new WfdbError(failure ?? "closed");
          const next = pending ?? (await iterator.next());
          if (closed) throw new WfdbError(failure ?? "closed");
          if (performance.now() >= deadline) {
            stop("timeout");
            throw new WfdbError("timeout");
          }
          pending = undefined;
          if (next.done) {
            if (!done) throw new WfdbError("truncated");
            break;
          }
          const cost = next.value.raw.length * 32 + 1024;
          if (used + cost > maxBytes) {
            pending = next;
            if (!raw.length) throw new WfdbError("bounds");
            break;
          }
          used += cost;
          raw.push(next.value);
          if (next.value.kind === "end") {
            done = true;
            break;
          }
          events.push(project(next.value));
        }
        return Object.freeze({
          data: Object.freeze({ events: Object.freeze(events) }),
          raw: Object.freeze(raw),
          done,
        });
      }
      try {
        return await Promise.race([stopped, batch()]);
      } catch (e) {
        failure = e instanceof WfdbError ? e.code : "io";
        throw new WfdbError(failure);
      } finally {
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", cancel);
        rejectActive = undefined;
        busy = false;
      }
    },
  });
}
