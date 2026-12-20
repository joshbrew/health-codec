import type { OperationOutcome } from "./r4.js";
export class FhirError extends Error {
  constructor(
    readonly code:
      | "input"
      | "closed"
      | "aborted"
      | "deadline"
      | "capacity"
      | "protocol"
      | "http"
      | "origin"
      | "state"
      | "unsupported",
    readonly status?: number,
    readonly outcome?: OperationOutcome,
  ) {
    super(`Clinical API ${code}`);
    this.name = "FhirError";
  }
}
export interface ClinicalRequest {
  readonly signal?: AbortSignal;
}
export interface ClinicalHttpOptions {
  readonly fetch?: typeof globalThis.fetch;
  readonly timeoutMs?: number;
  readonly maxResponseBytes?: number;
  readonly allowHttpLoopback?: boolean;
  /** Default4 active operations, maximum32. Overflow fails before a request/token callback; no hidden queue. */
  readonly maxConcurrentRequests?: number;
}
export function boundedInteger(value: number, min: number, max: number) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new FhirError("input");
  return value;
}
export function cleanText(value: unknown, max = 4096): string {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    throw new FhirError("input");
  return value;
}
export function clinicalUrl(input: string, allowHttpLoopback = false) {
  cleanText(input, 16384);
  if (/\s/.test(input)) throw new FhirError("input");
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new FhirError("input");
  }
  if (
    url.username ||
    url.password ||
    url.hash ||
    (url.protocol !== "https:" &&
      !(
        allowHttpLoopback &&
        url.protocol === "http:" &&
        ["127.0.0.1", "[::1]"].includes(url.hostname)
      ))
  )
    throw new FhirError("origin");
  return url;
}
export function jsonObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new FhirError("protocol");
  return value as Record<string, unknown>;
}
function boundedJson(text: string) {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  let nodes = 0;
  const visit = (v: unknown, depth: number) => {
    if (++nodes > 100000 || depth > 64) throw new FhirError("capacity");
    if (v && typeof v === "object") {
      for (const key of Object.keys(v))
        visit((v as Record<string, unknown>)[key], depth + 1);
    }
  };
  visit(value, 0);
  return jsonObject(value);
}
export function clinicalAbortable<T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    };
    if (signal.aborted) {
      void promise.catch(() => {});
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", abort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", abort);
        reject(e);
      },
    );
  });
}
/** Shared bounded JSON HTTP; no redirect/cookie/automatic retry or logging. Error messages contain no URL, token or response body. */
export function clinicalHttp(options: ClinicalHttpOptions = {}) {
  const fetcher = options.fetch ?? globalThis.fetch,
    timeout = boundedInteger(options.timeoutMs ?? 15000, 100, 120000),
    budget = boundedInteger(options.maxResponseBytes ?? 1048576, 1024, 8388608),
    life = new AbortController(),
    maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32);
  let active = 0;
  if (typeof fetcher !== "function") throw new FhirError("input");
  return Object.freeze({
    async request(
      url: URL,
      init: RequestInit = {},
      request: ClinicalRequest = {},
      authorize?: (signal: AbortSignal) => Promise<string>,
      prepare?: (signal: AbortSignal) => Promise<Pick<RequestInit, "body">>,
    ) {
      if (life.signal.aborted) throw new FhirError("closed");
      if (
        !request ||
        typeof request !== "object" ||
        (request.signal !== undefined &&
          !(request.signal instanceof AbortSignal))
      )
        throw new FhirError("input");
      if (active >= maxActive) throw new FhirError("capacity");
      active++;
      const controller = new AbortController(),
        abort = () => controller.abort(new FhirError("aborted")),
        close = () => controller.abort(new FhirError("closed"));
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const timer = setTimeout(
        () => controller.abort(new FhirError("deadline")),
        timeout,
      );
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined,
        body: ReadableStream<Uint8Array> | null | undefined;
      try {
        if (controller.signal.aborted) throw controller.signal.reason;
        const prepared = prepare
          ? await clinicalAbortable(
              Promise.resolve().then(() => prepare(controller.signal)),
              controller.signal,
            )
          : {};
        const headers = new Headers(init.headers);
        headers.set("accept", "application/fhir+json, application/json");
        if (authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => authorize(controller.signal)),
              controller.signal,
            ),
            32768,
          );
          if (/\s/.test(token)) throw new FhirError("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const value = await fetcher(url.href, {
              ...init,
              ...prepared,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer",
            });
            if (controller.signal.aborted) {
              void value.body?.cancel().catch(() => {});
              throw controller.signal.reason;
            }
            return value;
          }),
          controller.signal,
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new FhirError("http", response.status);
        if (response.url && response.url !== url.href)
          throw new FhirError("origin");
        const declared = response.headers.get("content-length");
        if (
          declared !== null &&
          (!/^\d+$/.test(declared) || Number(declared) > budget)
        )
          throw new FhirError("capacity");
        const contentType = (response.headers.get("content-type") ?? "")
          .split(";")[0]
          .trim()
          .toLowerCase();
        if (
          !["application/fhir+json", "application/json"].includes(contentType)
        )
          throw new FhirError("protocol", response.status);
        reader = response.body?.getReader();
        if (!reader) throw new FhirError("protocol");
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const r = await clinicalAbortable(reader.read(), controller.signal);
          if (r.done) break;
          if (
            !(r.value instanceof Uint8Array) ||
            size + r.value.length > budget
          )
            throw new FhirError("capacity");
          chunks.push(r.value);
          size += r.value.length;
        }
        const buffer = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          buffer.set(chunk, offset);
          offset += chunk.length;
        }
        let rawText: string;
        try {
          rawText = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
        } catch {
          throw new FhirError("protocol");
        }
        const data = boundedJson(rawText);
        if (!response.ok)
          throw new FhirError(
            "http",
            response.status,
            data.resourceType === "OperationOutcome"
              ? (data as unknown as OperationOutcome)
              : undefined,
          );
        return {
          data,
          rawText,
          status: response.status,
          etag: response.headers.get("etag"),
          lastModified: response.headers.get("last-modified"),
        };
      } catch (error) {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new FhirError("protocol");
      } finally {
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        if (reader) {
          void reader.cancel().catch(() => {});
        } else if (body) {
          void body.cancel().catch(() => {});
        }
      }
    },
    close() {
      life.abort();
    },
  });
}
