import { createSource } from "../../core/index.js";
import { EsphomeWebError as E } from "./web-types.js";
import type {
  EsphomeWebOptions,
  EsphomeWebEntities,
  EsphomeWebClient,
  EsphomeWebRequest,
  EsphomeWebResult,
  EsphomeWebAuthorization,
  EsphomeWebClose,
} from "./web-types.js";
import {
  baseUrl,
  fields,
  text,
  integer,
  selectors,
  parse,
  validateEsphomeWebState,
  esphomeWebEntityId,
} from "./web-codec.js";
export const webOptionKeys = [
  "url",
  "targetUserId",
  "connectionId",
  "allowInsecureLocal",
  "authorization",
  "fetch",
  "signal",
  "clock",
  "operationTimeoutMs",
  "closeTimeoutMs",
  "maxResponseBytes",
  "maxPendingRequests",
];
/** Explicit Basic header helper,not auth discovery or a fallback from Digest/Noise. Credentials are never put in URLs or samples. */
export function esphomeWebBasicAuthorization(
  username: string,
  password: string,
): string {
  const u = text(username, 512);
  if (u.includes(":") || typeof password !== "string" || password.length > 8192)
    throw new E("input");
  const bytes = new TextEncoder().encode(u + ":" + password);
  return (
    "Basic " + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
  );
}
/** Current entity-name web format only. Native TCP/Noise,MQTT and SSE are separate routes;no runtime or connection is created here. */
export function createEsphomeWebClient<
  const Entities extends EsphomeWebEntities,
  F extends typeof fetch = typeof fetch,
>(
  entities: Entities,
  input: EsphomeWebOptions<F>,
): EsphomeWebClient<Entities, F> {
  const selected = selectors(entities),
    o = fields(input, webOptionKeys),
    auth = o.authorization as EsphomeWebAuthorization | undefined;
  if (
    (o.allowInsecureLocal !== undefined &&
      typeof o.allowInsecureLocal !== "boolean") ||
    (o.fetch !== undefined && typeof o.fetch !== "function") ||
    (o.clock !== undefined && typeof o.clock !== "function") ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  if (auth !== undefined && typeof auth !== "function") text(auth, 16384);
  const base = baseUrl(o.url as string, o.allowInsecureLocal as boolean),
    source = createSource({
      targetUserId: text(o.targetUserId),
      connectionId: text(o.connectionId),
      deviceId: "esphome-web",
      transport: "http",
    }),
    nativeFetch = (o.fetch ?? globalThis.fetch) as F,
    clock = (o.clock ?? Date.now) as () => number,
    timeout = integer(o.operationTimeoutMs ?? 10000, 1, 60000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 10000),
    maximum = integer(o.maxResponseBytes ?? 262144, 1024, 4194304),
    capacity = integer(o.maxPendingRequests ?? 2, 1, 16),
    life = o.signal as AbortSignal | undefined;
  if (typeof nativeFetch !== "function") throw new E("input");
  let closed = false,
    closing: Promise<EsphomeWebClose> | undefined,
    closeResult: EsphomeWebClose | undefined;
  const jobs = new Set<{ abort: () => void; done: Promise<void> }>();
  function close(): Promise<EsphomeWebClose> {
    if (closing) return closing;
    closed = true;
    let resolve!: (r: EsphomeWebClose) => void;
    closing = new Promise((r) => (resolve = r));
    life?.removeEventListener("abort", abortLifetime);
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
  function abortLifetime() {
    void close();
  }
  life?.addEventListener("abort", abortLifetime, { once: true });
  if (life?.aborted) void close();
  const requestOptions = (input: EsphomeWebRequest | undefined) => {
    const q = fields(input ?? {}, ["detail", "signal"]);
    if (
      (q.detail !== undefined &&
        !["state", "all"].includes(q.detail as string)) ||
      (q.signal !== undefined && !(q.signal instanceof AbortSignal))
    )
      throw new E("input");
    return q as EsphomeWebRequest;
  };
  function getEntity<K extends keyof Entities & string>(
    key: K,
    input?: EsphomeWebRequest,
  ): Promise<EsphomeWebResult<Entities[K]["domain"]>> {
    if (typeof key !== "string" || !Object.hasOwn(selected, key))
      throw new E("input");
    const q = requestOptions(input);
    if (closed || q.signal?.aborted) return Promise.reject(new E("closed"));
    if (jobs.size >= capacity) return Promise.reject(new E("capacity"));
    const spec = selected[key],
      url = new URL(
        base +
          "/" +
          [
            spec.domain,
            ...(spec.device === undefined ? [] : [spec.device]),
            spec.name,
          ]
            .map(encodeURIComponent)
            .join("/"),
      );
    if (q.detail !== "state") url.searchParams.set("detail", "all");
    const controller = new AbortController(),
      deadline = performance.now() + timeout;
    let reject!: (e: E) => void,
      finish!: () => void,
      settled = false;
    const interrupted = new Promise<never>((_, r) => (reject = r)),
      done = new Promise<void>((r) => (finish = r)),
      job = {
        abort() {
          controller.abort();
          reject(new E("closed"));
        },
        done,
      };
    jobs.add(job);
    const expire = () => {
        reject(new E("deadline"));
        controller.abort();
        void close();
      },
      abort = () => {
        job.abort();
        void close();
      },
      timer = setTimeout(expire, timeout);
    q.signal?.addEventListener("abort", abort, { once: true });
    if (q.signal?.aborted) abort();
    const work = (async () => {
      let response: Response | undefined;
      const check = () => {
        if (closed || controller.signal.aborted) throw new E("closed");
      };
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          check();
          let authorization: string | undefined;
          try {
            authorization =
              typeof auth === "function"
                ? await auth({
                    url: url.href,
                    method: "GET",
                    ...(response
                      ? {
                          challenge:
                            response.headers.get("www-authenticate") ??
                            undefined,
                        }
                      : {}),
                    signal: controller.signal,
                  })
                : auth;
          } catch {
            throw new E("unauthorized");
          }
          check();
          const headers = new Headers({ Accept: "application/json" });
          if (authorization !== undefined)
            headers.set("Authorization", text(authorization, 16384));
          if (response) {
            try {
              await response.body?.cancel();
            } catch {}
            check();
          }
          response = await nativeFetch(url.href, {
            method: "GET",
            headers,
            signal: controller.signal,
            redirect: "error",
            credentials: "omit",
            cache: "no-store",
            referrerPolicy: "no-referrer",
          });
          check();
          if (
            response.redirected ||
            (response.url && new URL(response.url).href !== url.href)
          )
            throw new E("protocol");
          if (
            attempt === 0 &&
            response.status === 401 &&
            typeof auth === "function" &&
            response.headers.has("www-authenticate")
          ) {
            const challenge = response.headers.get("www-authenticate")!;
            if (challenge.length > 4096 || /[\r\n]/.test(challenge))
              throw new E("protocol");
            continue;
          }
          break;
        }
        if (!response) throw new E("transport");
        if (response.status !== 200) {
          const s = response.status;
          throw new E(
            s === 401
              ? "unauthorized"
              : s === 403
                ? "forbidden"
                : s === 404
                  ? "not-found"
                  : s === 429
                    ? "rate-limit"
                    : "http",
            s,
          );
        }
        if (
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
              if ((reads & 255) === 0 && performance.now() >= deadline) {
                expire();
                throw new E("deadline");
              }
              check();
              if (!(value instanceof Uint8Array)) throw new E("protocol");
              const next = size + value.byteLength;
              if (next > maximum) throw new E("capacity");
              if (next > buffer.length) {
                const grown = new Uint8Array(
                  Math.min(maximum, Math.max(next, buffer.length * 2, 4096)),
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
        const bytes = size === buffer.length ? buffer : buffer.slice(0, size);
        let body: string;
        try {
          body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new E("protocol");
        }
        const parsed = parse(body);
        validateEsphomeWebState(parsed.value, spec);
        check();
        const receivedTimeMs = clock();
        if (
          typeof receivedTimeMs !== "number" ||
          !Number.isFinite(receivedTimeMs)
        )
          throw new E("input");
        return Object.freeze({
          data: parsed.value,
          raw: Object.freeze({
            bytes,
            text: body,
            message: parsed.value,
            source,
            receivedTimeMs,
            retainedBytes: parsed.retainedBytes + bytes.length,
            status: response.status,
          }),
        }) as unknown as EsphomeWebResult<Entities[K]["domain"]>;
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
        q.signal?.removeEventListener("abort", abort);
        jobs.delete(job);
        finish();
      }
    })();
    return Promise.race([work, interrupted]).finally(() => {
      if (!settled) {
        clearTimeout(timer);
        q.signal?.removeEventListener("abort", abort);
      }
    });
  }
  return Object.freeze({
    fetch: nativeFetch,
    entities: selected,
    source,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    getEntity,
    async getAll(input?: EsphomeWebRequest) {
      const q = requestOptions(input),
        out: Record<string, unknown> = Object.create(null),
        seen = new Map<string, unknown>();
      for (const [key, spec] of Object.entries(selected)) {
        const id = esphomeWebEntityId(spec);
        if (!seen.has(id)) seen.set(id, await getEntity(key, q));
        out[key] = seen.get(id);
      }
      return Object.freeze(out) as {
        readonly [K in keyof Entities]: EsphomeWebResult<Entities[K]["domain"]>;
      };
    },
    close,
  });
}
