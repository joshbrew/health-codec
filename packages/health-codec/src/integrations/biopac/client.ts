import {
  BiopacError,
  type BiopacClient,
  type BiopacClientOptions,
  type BiopacMethod,
  type BiopacRequestOptions,
} from "./types.js";
import { biopacMethods, encodeBiopacCall, biopacResult } from "./methods.js";
import { biopacInteger, decodeBiopacResponse } from "./xmlrpc.js";
/** One explicit endpoint, one operation at a time. Only caller-driven latest-value requests are paced; there is no background polling.
 * No mutations are present unless allowMutations:true. No operation is invoked automatically or retried after a fault/timeout. */
export function createBiopacClient<const Writes extends boolean = false>(
  options: BiopacClientOptions<Writes>,
): BiopacClient<Writes> {
  let url: URL;
  try {
    url = new URL(options.url);
  } catch {
    throw new BiopacError("input");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.pathname !== "/RPC2" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    (options.allowMutations !== undefined &&
      typeof options.allowMutations !== "boolean")
  )
    throw new BiopacError("input");
  const endpoint = url.href,
    fetcher = options.fetch ?? globalThis.fetch,
    timeout = biopacInteger(options.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = biopacInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    interval = biopacInteger(options.dataIntervalMs ?? 250, 0, 60000),
    maxBytes = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304),
    maxNodes = biopacInteger(options.maxNodes ?? 16384, 1, 65536),
    maxDepth = biopacInteger(options.maxDepth ?? 32, 4, 64);
  if (typeof fetcher !== "function") throw new BiopacError("input");
  let closed = false,
    busy = false,
    requests = 0,
    delivered = 0,
    faults = 0,
    lastData = -Infinity,
    life: AbortController | undefined,
    inFlight: Promise<unknown> | undefined,
    closing: Promise<{ forced: boolean }> | undefined,
    cancelBody: (() => Promise<unknown>) | undefined,
    lastFailure: BiopacError | undefined,
    stopPending: (() => void) | undefined;
  const close = (): Promise<{ forced: boolean }> => {
    if (closing) return closing;
    closed = true;
    stopPending?.();
    life?.abort();
    void cancelBody?.().catch(() => {});
    const pending = inFlight;
    closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      Promise.resolve(pending)
        .catch(() => {})
        .then(() => {
          clearTimeout(timer);
          resolve({ forced: false });
        });
    });
    return closing;
  };
  const methods: Record<string, unknown> = {};
  for (const key of Object.keys(biopacMethods) as BiopacMethod[]) {
    const spec = biopacMethods[key];
    if (spec.mutates && options.allowMutations !== true) continue;
    methods[key] = async (...input: unknown[]) => {
      if (closed) throw new BiopacError("closed");
      if (busy) throw new BiopacError("busy");
      const n = spec.parameters.length;
      if (input.length < n || input.length > n + 1)
        throw new BiopacError("input");
      const request = input[n] as BiopacRequestOptions | undefined;
      if (
        request !== undefined &&
        (!request ||
          typeof request !== "object" ||
          (request.signal !== undefined &&
            (typeof request.signal.aborted !== "boolean" ||
              typeof request.signal.addEventListener !== "function" ||
              typeof request.signal.removeEventListener !== "function")))
      )
        throw new BiopacError("input");
      if (request?.signal?.aborted) throw new BiopacError("aborted");
      const body = encodeBiopacCall(key, input.slice(0, n), { maxBytes });
      busy = true;
      life = new AbortController();
      const controller = life,
        until = performance.now() + timeout;
      let failure: BiopacError | undefined;
      let dispatched = false;
      stopPending = () => {
        failure ??= new BiopacError(
          "closed",
          spec.mutates && dispatched ? { outcome: "unknown" } : undefined,
        );
        lastFailure = failure;
        controller.abort();
      };
      const abort = () => {
          failure ??= new BiopacError(
            "aborted",
            spec.mutates && dispatched ? { outcome: "unknown" } : undefined,
          );
          lastFailure = failure;
          closed = true;
          controller.abort();
          void cancelBody?.().catch(() => {});
        },
        timer = setTimeout(() => {
          failure ??= new BiopacError(
            "deadline",
            spec.mutates && dispatched ? { outcome: "unknown" } : undefined,
          );
          lastFailure = failure;
          closed = true;
          controller.abort();
          void cancelBody?.().catch(() => {});
        }, timeout);
      request?.signal?.addEventListener("abort", abort, { once: true });
      const check = () => {
        if (performance.now() >= until) failure ??= new BiopacError("deadline");
        if (controller.signal.aborted || closed || failure)
          throw failure ?? new BiopacError("closed");
      };
      const operation = (async () => {
        let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
        try {
          check();
          const data =
              key === "getMostRecentSampleValue" ||
              key === "getMostRecentSampleValueArray",
            wait = data ? lastData + interval - performance.now() : 0;
          if (wait > 0)
            await new Promise<void>((resolve, reject) => {
              const done = () => {
                  clearTimeout(t);
                  controller.signal.removeEventListener("abort", stop);
                  resolve();
                },
                stop = () => {
                  clearTimeout(t);
                  controller.signal.removeEventListener("abort", stop);
                  reject(failure ?? new BiopacError("closed"));
                },
                t = setTimeout(done, wait);
              controller.signal.addEventListener("abort", stop, { once: true });
              if (controller.signal.aborted) stop();
            });
          check();
          if (data) lastData = performance.now();
          requests++;
          dispatched = true;
          const response = await fetcher(endpoint, {
            method: "POST",
            redirect: "error",
            credentials: "omit",
            cache: "no-store",
            headers: {
              "content-type": "text/xml;charset=UTF-8",
              accept: "text/xml",
            },
            body,
            signal: controller.signal,
          });
          if (controller.signal.aborted || closed) {
            await response.body?.cancel().catch(() => {});
            check();
          }
          if (response.status !== 200) {
            await response.body?.cancel().catch(() => {});
            throw new BiopacError("http", { httpStatus: response.status });
          }
          const length = response.headers.get("content-length");
          if (
            length !== null &&
            (!/^\d+$/.test(length) || Number(length) > maxBytes)
          ) {
            await response.body?.cancel().catch(() => {});
            throw new BiopacError("capacity");
          }
          if (!response.body) throw new BiopacError("format");
          reader = response.body.getReader();
          cancelBody = () => reader!.cancel();
          const decoder = new TextDecoder("utf-8", { fatal: true }),
            parts: string[] = [];
          let bytes = 0,
            chunks = 0;
          for (;;) {
            check();
            const chunk = await reader.read();
            check();
            if (chunk.done) break;
            if (
              !(chunk.value instanceof Uint8Array) ||
              !(chunk.value.buffer instanceof ArrayBuffer)
            )
              throw new BiopacError("format");
            bytes += chunk.value.length;
            if (bytes > maxBytes) throw new BiopacError("capacity");
            try {
              parts.push(
                decoder.decode(new Uint8Array(chunk.value), { stream: true }),
              );
            } catch {
              throw new BiopacError("format");
            }
            if (++chunks % 128 === 0)
              await new Promise((r) => setTimeout(r, 0));
          }
          try {
            parts.push(decoder.decode());
          } catch {
            throw new BiopacError("format");
          }
          const xml = parts.join("");
          check();
          const raw = await decodeBiopacResponse(xml, "acq." + key, {
            maxBytes,
            maxNodes,
            maxDepth,
            signal: controller.signal,
            deadline: until,
          });
          check();
          const result = biopacResult(key, raw);
          delivered++;
          return { data: result, raw };
        } catch (e) {
          const error =
            failure ??
            (e instanceof BiopacError
              ? e
              : new BiopacError(
                  controller.signal.aborted ? "closed" : "transport",
                ));
          lastFailure =
            spec.mutates &&
            dispatched &&
            [
              "aborted",
              "deadline",
              "transport",
              "closed",
              "http",
              "format",
              "capacity",
            ].includes(error.code)
              ? new BiopacError(error.code, {
                  ...error.detail,
                  outcome: "unknown",
                })
              : error;
          if (error.code === "fault") faults++;
          else {
            failure = lastFailure;
            closed = true;
            controller.abort();
          }
          throw lastFailure;
        } finally {
          if (reader) {
            try {
              await reader.cancel();
            } catch {}
            try {
              reader.releaseLock();
            } catch {}
          }
          cancelBody = undefined;
        }
      })();
      inFlight = operation;
      const settled = () => {
        if (inFlight === operation) {
          inFlight = undefined;
          life = undefined;
          stopPending = undefined;
          busy = false;
        }
      };
      try {
        return await new Promise((resolve, reject) => {
          const stop = () => reject(failure ?? new BiopacError("closed"));
          controller.signal.addEventListener("abort", stop, { once: true });
          operation.then(
            (v) => {
              settled();
              controller.signal.removeEventListener("abort", stop);
              resolve(v);
            },
            (e) => {
              settled();
              controller.signal.removeEventListener("abort", stop);
              reject(e);
            },
          );
          if (controller.signal.aborted) stop();
        });
      } finally {
        clearTimeout(timer);
        request?.signal?.removeEventListener("abort", abort);
      }
    };
  }
  return Object.freeze({
    ...methods,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    close,
    stats: () => Object.freeze({ requests, delivered, faults, pending: busy }),
  }) as BiopacClient<Writes>;
}
