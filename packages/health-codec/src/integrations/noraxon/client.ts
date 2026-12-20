import {
  NoraxonError,
  type NoraxonClient,
  type NoraxonControlledClient,
  type NoraxonClientOptions,
  type NoraxonResponse,
  type NoraxonRequest,
  type NoraxonJson,
} from "./types.js";
import {
  integer,
  parseNoraxonJson,
  noraxonHeaders,
  noraxonSamples,
} from "./codec.js";
/** Typed native HTTP tools for one explicit MR origin. Controls require allowControl:true; nothing is fetched until a method is called. */
export function createNoraxonClient(
  options: NoraxonClientOptions & { readonly allowControl: true },
): NoraxonControlledClient;
export function createNoraxonClient(
  options: NoraxonClientOptions,
): NoraxonClient;
/** No work on import/construction. Each operation owns one abortable fetch/body/decode deadline; no retry, reconnect, cookies or redirect. */
export function createNoraxonClient(
  options: NoraxonClientOptions,
): NoraxonClient | NoraxonControlledClient {
  let url: URL;
  try {
    url = new URL(options.url);
  } catch {
    throw new NoraxonError("input");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    (options.allowControl !== undefined &&
      typeof options.allowControl !== "boolean")
  )
    throw new NoraxonError("input");
  const endpoint = url.origin,
    fetcher = options.fetch ?? globalThis.fetch,
    timeout = integer(options.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = integer(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxBytes = integer(options.maxBytes ?? 4194304, 128, 16777216),
    maxNodes = integer(options.maxNodes ?? 262144, 1, 1048576),
    maxDepth = integer(options.maxDepth ?? 32, 1, 64);
  if (typeof fetcher !== "function") throw new NoraxonError("input");
  let closed = false,
    busy = false,
    requests = 0,
    responses = 0,
    failure: NoraxonError["code"] | undefined,
    pending: Promise<unknown> | undefined,
    stop: (() => void) | undefined,
    closing: Promise<{ forced: boolean }> | undefined;
  const call = async <T>(
    path: string,
    parse: (json: NoraxonJson) => T,
    request?: NoraxonRequest,
  ): Promise<NoraxonResponse<T>> => {
    if (closed) throw new NoraxonError("closed");
    if (busy) throw new NoraxonError("busy");
    if (request?.signal?.aborted) throw new NoraxonError("aborted");
    busy = true;
    const controller = new AbortController(),
      until = performance.now() + timeout;
    let problem: NoraxonError | undefined,
      reader: ReadableStreamDefaultReader<Uint8Array> | undefined,
      rejectStopped: (error: NoraxonError) => void = () => {},
      dispatched = false;
    const uncertain = () =>
      dispatched && (path === "/enable/all" || path === "/disable/all")
        ? ("unknown" as const)
        : undefined;
    const interrupt = (code: NoraxonError["code"]) => {
      problem ??= new NoraxonError(code, undefined, uncertain());
      failure = problem.code;
      closed = true;
      controller.abort();
      void reader?.cancel().catch(() => {});
      rejectStopped(problem);
    };
    stop = () => interrupt("closed");
    const abort = () => interrupt("aborted"),
      timer = setTimeout(() => interrupt("deadline"), timeout);
    request?.signal?.addEventListener("abort", abort, { once: true });
    const check = () => {
      if (performance.now() >= until) interrupt("deadline");
      if (problem) throw problem;
    };
    const operation = (async () => {
      try {
        check();
        requests++;
        dispatched = true;
        const response = await fetcher(endpoint + path, {
          method: "GET",
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          headers: { accept: "application/json" },
          signal: controller.signal,
        });
        if (controller.signal.aborted) {
          void response.body?.cancel().catch(() => {});
          check();
        }
        if (response.status !== 200) {
          void response.body?.cancel().catch(() => {});
          throw new NoraxonError("http", response.status);
        }
        const length = response.headers.get("content-length");
        if (
          length !== null &&
          (!/^\d+$/.test(length) || Number(length) > maxBytes)
        ) {
          void response.body?.cancel().catch(() => {});
          throw new NoraxonError("capacity");
        }
        if (!response.body) throw new NoraxonError("format");
        reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8", { fatal: true }),
          parts: string[] = [];
        let bytes = 0,
          chunks = 0;
        for (;;) {
          check();
          const r = await reader.read();
          check();
          if (r.done) break;
          if (!(r.value instanceof Uint8Array))
            throw new NoraxonError("format");
          bytes += r.value.byteLength;
          if (bytes > maxBytes) throw new NoraxonError("capacity");
          try {
            parts.push(decoder.decode(r.value, { stream: true }));
          } catch {
            throw new NoraxonError("format");
          }
          if (++chunks % 128 === 0) await new Promise((r) => setTimeout(r, 0));
        }
        try {
          parts.push(decoder.decode());
        } catch {
          throw new NoraxonError("format");
        }
        const text = parts.join("");
        check();
        const json = parseNoraxonJson(text, maxNodes, maxDepth),
          data = parse(json);
        check();
        responses++;
        return { data, raw: { json, text } };
      } catch (e) {
        const original =
            problem ??
            (e instanceof NoraxonError ? e : new NoraxonError("transport")),
          safe = uncertain()
            ? new NoraxonError(original.code, original.httpStatus, "unknown")
            : original;
        problem = safe;
        failure = safe.code;
        closed = true;
        controller.abort();
        throw safe;
      } finally {
        if (reader) {
          await reader.cancel().catch(() => {});
          try {
            reader.releaseLock();
          } catch {}
        }
      }
    })();
    pending = operation;
    const settled = () => {
      if (pending === operation) {
        pending = undefined;
        stop = undefined;
        busy = false;
      }
    };
    try {
      return await Promise.race([
        operation,
        new Promise<never>((_, reject) => {
          rejectStopped = reject;
          if (problem) reject(problem);
        }),
      ]);
    } finally {
      clearTimeout(timer);
      request?.signal?.removeEventListener("abort", abort);
      operation.then(settled, settled);
    }
  };
  const client: NoraxonClient = {
    get closed() {
      return closed;
    },
    getHeaders: (r) => call("/headers", noraxonHeaders, r),
    getSamples: (r) => call("/samples", noraxonSamples, r),
    stats: () => ({ requests, responses, failure }),
    close() {
      if (closing) return closing;
      closed = true;
      stop?.();
      const p = pending;
      closing = new Promise((resolve) => {
        const t = setTimeout(() => resolve({ forced: true }), closeTimeout);
        Promise.resolve(p)
          .catch(() => {})
          .then(() => {
            clearTimeout(t);
            resolve({ forced: false });
          });
      });
      return closing;
    },
  };
  if (options.allowControl === true)
    return {
      ...client,
      get closed() {
        return closed;
      },
      enableAll: (r?: NoraxonRequest) =>
        call("/enable/all", (json) => json as Record<string, NoraxonJson>, r),
      disableAll: (r?: NoraxonRequest) =>
        call("/disable/all", (json) => json as Record<string, NoraxonJson>, r),
    };
  return client;
}
