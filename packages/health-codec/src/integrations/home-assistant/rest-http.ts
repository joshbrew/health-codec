import { HomeAssistantRestError as E } from "./rest-types.js";
import type {
  HomeAssistantHttpOptions,
  HomeAssistantHttpResult,
  HomeAssistantRestClose,
} from "./rest-types.js";
import { fields, integer, text, json } from "./rest-validation.js";
export const httpKeys = [
  "url",
  "allowInsecureLocal",
  "fetch",
  "signal",
  "clock",
  "operationTimeoutMs",
  "closeTimeoutMs",
  "maxResponseBytes",
  "maxPendingRequests",
];
/** Native base path remains fixed. API and auth requests cannot choose a caller-supplied origin or redirect destination. */
export function homeAssistantHttpBase(value: string, insecure = false) {
  let u: URL;
  try {
    u = new URL(text(value));
  } catch {
    throw new E("input");
  }
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    throw new E("input");
  const h = u.hostname,
    local =
      h === "localhost" ||
      h.endsWith(".local") ||
      h === "[::1]" ||
      /^127\./.test(h) ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      /^\[f[cd][\da-f:]+\]$/i.test(h);
  if (u.protocol === "http:" && (!insecure || !local)) throw new E("input");
  u.pathname = u.pathname
    .replace(/\/$/, "")
    .replace(/\/api$/, "")
    .replace(/\/$/, "");
  return u.href.replace(/\/$/, "");
}
export function createHomeAssistantHttp<F extends typeof fetch>(
  input: HomeAssistantHttpOptions<F>,
) {
  const o = fields(input, httpKeys);
  if (
    (o.allowInsecureLocal !== undefined &&
      typeof o.allowInsecureLocal !== "boolean") ||
    (o.fetch !== undefined && typeof o.fetch !== "function") ||
    (o.clock !== undefined && typeof o.clock !== "function") ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const base = homeAssistantHttpBase(
      o.url as string,
      o.allowInsecureLocal as boolean,
    ),
    nativeFetch = (o.fetch ?? globalThis.fetch) as F,
    clock = (o.clock ?? Date.now) as () => number,
    timeout = integer(o.operationTimeoutMs ?? 10000, 1, 60000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 10000),
    maximum = integer(o.maxResponseBytes ?? 4194304, 1024, 33554432),
    capacity = integer(o.maxPendingRequests ?? 4, 1, 32);
  if (typeof nativeFetch !== "function") throw new E("input");
  let closed = false,
    closeResult: HomeAssistantRestClose | undefined,
    closing: Promise<HomeAssistantRestClose> | undefined;
  const jobs = new Set<{ abort: () => void; done: Promise<void> }>();
  function close(): Promise<HomeAssistantRestClose> {
    if (closing) return closing;
    closed = true;
    let resolve!: (receipt: HomeAssistantRestClose) => void;
    // Publish ownership before abort dispatch:host listeners may re-enter close synchronously.
    closing = new Promise((r) => {
      resolve = r;
    });
    (o.signal as AbortSignal | undefined)?.removeEventListener(
      "abort",
      lifetimeAbort,
    );
    for (const j of jobs) j.abort();
    void (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        Promise.allSettled([...jobs].map((j) => j.done)),
        new Promise<void>((r) => {
          timer = setTimeout(r, closeTimeout);
        }),
      ]);
      clearTimeout(timer);
      closeResult = Object.freeze({
        forced: jobs.size > 0,
        pendingRequests: jobs.size,
      });
      resolve(closeResult);
    })();
    return closing;
  }
  function lifetimeAbort() {
    void close();
  }
  o.signal?.addEventListener("abort", lifetimeAbort, { once: true });
  if (o.signal?.aborted) void close();
  function request<T>(
    path: string,
    validate: (value: unknown) => unknown,
    options: {
      signal?: AbortSignal;
      token?: string | (() => string | Promise<string>);
      form?: URLSearchParams;
      empty?: boolean;
    } = {},
  ): Promise<HomeAssistantHttpResult<T>> {
    if (
      options.signal !== undefined &&
      !(options.signal instanceof AbortSignal)
    )
      return Promise.reject(new E("input"));
    if (closed || options.signal?.aborted)
      return Promise.reject(new E("closed"));
    if (jobs.size >= capacity) return Promise.reject(new E("capacity"));
    const controller = new AbortController(),
      deadline = performance.now() + timeout;
    let rejectAborted!: (error: E) => void,
      settled = false,
      finish!: () => void;
    const aborted = new Promise<never>((_, reject) => {
        rejectAborted = reject;
      }),
      done = new Promise<void>((r) => (finish = r)),
      job = {
        abort() {
          controller.abort();
          rejectAborted(new E("closed"));
        },
        done,
      };
    jobs.add(job);
    const abort = () => {
        job.abort();
        void close();
      },
      timer = setTimeout(() => {
        controller.abort();
        rejectAborted(new E("deadline"));
        void close();
      }, timeout);
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) abort();
    const work = (async () => {
      let response: Response | undefined;
      try {
        const headers = new Headers({ Accept: "application/json" });
        if (options.token !== undefined) {
          let token: unknown;
          try {
            token =
              typeof options.token === "function"
                ? await options.token()
                : options.token;
          } catch {
            throw new E("unauthorized");
          }
          text(token, 16384);
          headers.set("Authorization", "Bearer " + token);
        }
        if (closed || controller.signal.aborted) throw new E("closed");
        if (options.form)
          headers.set("Content-Type", "application/x-www-form-urlencoded");
        const url = base + path;
        response = await nativeFetch(url, {
          method: options.form ? "POST" : "GET",
          headers,
          body: options.form?.toString(),
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (closed || controller.signal.aborted) throw new E("closed");
        if (
          response.redirected ||
          (response.url && new URL(response.url).href !== new URL(url).href)
        )
          throw new E("protocol");
        if (response.status !== 200) {
          const status = response.status;
          throw new E(
            status === 401
              ? "unauthorized"
              : status === 403
                ? "forbidden"
                : status === 404
                  ? "not-found"
                  : status === 429
                    ? "rate-limit"
                    : "http",
            status,
          );
        }
        if (
          !options.empty &&
          !/^application\/(?:[a-z0-9.+-]+\+)?json(?:\s*;|$)/i.test(
            response.headers.get("content-type") ?? "",
          )
        )
          throw new E("protocol");
        const length = response.headers.get("content-length");
        if (
          length !== null &&
          (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))
        )
          throw new E("protocol");
        if (length !== null && Number(length) > maximum)
          throw new E("capacity");
        // One geometrically grown buffer bounds retained memory independently of chunk size/count.
        let buffer = new Uint8Array(0),
          size = 0,
          reads = 0;
        const reader = response.body?.getReader();
        if (reader)
          try {
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              if (++reads > 131072) throw new E("capacity");
              // A synchronously productive host stream can starve timer tasks with microtasks.
              if ((reads & 255) === 0 && performance.now() >= deadline) {
                rejectAborted(new E("deadline"));
                void close();
                throw new E("deadline");
              }
              if (closed || controller.signal.aborted) throw new E("closed");
              if (!(value instanceof Uint8Array)) throw new E("protocol");
              const next = size + value.byteLength;
              if (next > maximum) throw new E("capacity");
              if (next > buffer.byteLength) {
                const grown = new Uint8Array(
                  Math.min(
                    maximum,
                    Math.max(next, buffer.byteLength * 2, 4096),
                  ),
                );
                grown.set(buffer.subarray(0, size));
                buffer = grown;
              }
              buffer.set(value, size);
              size = next;
            }
          } finally {
            try {
              await reader.cancel();
            } catch {}
            reader.releaseLock();
          }
        const bytes =
          size === buffer.byteLength ? buffer : buffer.slice(0, size);
        let body: string;
        try {
          body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new E("protocol");
        }
        if (options.empty && body !== "") throw new E("protocol");
        const value = json(body, options.empty);
        validate(value);
        if (closed || controller.signal.aborted) throw new E("closed");
        const receivedTimeMs = clock();
        if (!Number.isFinite(receivedTimeMs)) throw new E("input");
        let nodes = 0;
        const count = (v: unknown) => {
          nodes++;
          if (v && typeof v === "object")
            for (const x of Object.values(v)) count(x);
        };
        count(value);
        return Object.freeze({
          data: value as T,
          raw: Object.freeze({
            bytes,
            text: body,
            message: value as T,
            status: response.status,
            receivedTimeMs,
            retainedBytes: bytes.length + body.length * 4 + nodes * 128 + 1024,
          }),
        });
      } catch (error) {
        controller.abort();
        if (response?.body && !response.body.locked)
          try {
            await response.body.cancel();
          } catch {}
        throw error instanceof E ? error : new E("transport");
      } finally {
        settled = true;
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
        jobs.delete(job);
        finish();
      }
    })();
    // The race settles callers promptly even when a host token provider/fetch ignores cancellation.
    return Promise.race([work, aborted]).finally(() => {
      if (!settled) {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
      }
    });
  }
  return Object.freeze({
    base,
    fetch: nativeFetch,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    request,
    close,
  });
}
