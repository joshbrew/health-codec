import { createSource } from "../../core/index.js";
import { EsphomeWebError as E } from "./web-types.js";
import type {
  EsphomeWebEntities,
  EsphomeWebClose,
  EsphomeWebAuthorization,
} from "./web-types.js";
import type {
  EsphomeSseFrame,
  EsphomeStreamOptions,
  EsphomeStreamCallbacks,
  EsphomeStreamConnection,
  EsphomeStreamEvent,
  EsphomeStateEvent,
  EsphomeConfigurationEvent,
  EsphomePingEvent,
  EsphomeSortingEvent,
  EsphomeEventRaw,
  EsphomeStreamSnapshot,
} from "./event-types.js";
import {
  fields,
  integer,
  text,
  selectors,
  baseUrl,
  parse,
  validateEsphomeWebState,
  esphomeWebEntityId,
} from "./web-codec.js";
import { createEsphomeSseDecoder } from "./sse.js";
export const eventOptionKeys = [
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
  "includeLogs",
  "includeUnknownEvents",
  "maxFrameBytes",
  "maxChunkBytes",
  "maxCacheBytes",
  "maxPendingEvents",
  "maxPendingBytes",
  "idleTimeoutMs",
];
/** Own one fetch/SSE session;ready means an initial native configuration was received,not that every selected entity exists. No native EventSource/reconnect/poller/server is loaded. */
export async function connectEsphomeEvents<
  const Entities extends EsphomeWebEntities,
  F extends typeof fetch = typeof fetch,
  const L extends boolean = false,
>(
  entities: Entities,
  input: EsphomeStreamOptions<F, L>,
  callbacks: EsphomeStreamCallbacks<Entities, L> = {},
): Promise<EsphomeStreamConnection<Entities, F, L>> {
  const selected = selectors(entities),
    o = fields(input, eventOptionKeys),
    hooks = fields(callbacks, [
      "filter",
      "push",
      "fail",
    ]) as EsphomeStreamCallbacks<Entities, L>;
  for (const v of Object.values(hooks))
    if (v !== undefined && typeof v !== "function") throw new E("input");
  for (const k of ["allowInsecureLocal", "includeLogs", "includeUnknownEvents"])
    if (o[k] !== undefined && typeof o[k] !== "boolean") throw new E("input");
  if (
    (o.signal !== undefined && !(o.signal instanceof AbortSignal)) ||
    (o.fetch !== undefined && typeof o.fetch !== "function") ||
    (o.clock !== undefined && typeof o.clock !== "function")
  )
    throw new E("input");
  const auth = o.authorization as EsphomeWebAuthorization | undefined;
  if (auth !== undefined && typeof auth !== "function") text(auth, 16384);
  const url =
      baseUrl(o.url as string, o.allowInsecureLocal as boolean) + "/events",
    source = createSource({
      targetUserId: text(o.targetUserId),
      connectionId: text(o.connectionId),
      deviceId: "esphome-web",
      transport: "sse",
    }),
    nativeFetch = (o.fetch ?? globalThis.fetch) as F,
    clock = (o.clock ?? Date.now) as () => number,
    operation = integer(o.operationTimeoutMs ?? 10000, 1, 60000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 10000),
    frameLimit = integer(o.maxFrameBytes ?? 65536, 128, 1048576),
    chunkLimit = integer(o.maxChunkBytes ?? 1048576, 128, 8388608),
    cacheLimit = integer(o.maxCacheBytes ?? 4194304, 1024, 67108864),
    pendingLimit = integer(o.maxPendingEvents ?? 4, 1, 64),
    pendingBytesLimit = integer(o.maxPendingBytes ?? 1048576, 1024, 67108864),
    idle = integer(o.idleTimeoutMs ?? 45000, 0, 300000),
    life = o.signal as AbortSignal | undefined;
  if (typeof nativeFetch !== "function") throw new E("input");
  if (life?.aborted) throw new E("closed");
  const byId = new Map<string, string[]>();
  for (const [key, spec] of Object.entries(selected)) {
    const id = esphomeWebEntityId(spec);
    byId.set(id, [...(byId.get(id) ?? []), key]);
  }
  const controller = new AbortController(),
    decoder = createEsphomeSseDecoder(frameLimit),
    latest = new Map<string, EsphomeStateEvent>(),
    metadata = new Map<string, EsphomeStateEvent>(),
    groups = new Map<string, EsphomeSortingEvent>();
  let config: EsphomeConfigurationEvent | undefined,
    ping: EsphomePingEvent | undefined,
    response: Response | undefined,
    reader: ReadableStreamDefaultReader<Uint8Array> | undefined,
    closed = false,
    live = false,
    closing: Promise<EsphomeWebClose> | undefined,
    closeResult: EsphomeWebClose | undefined,
    workDone = false,
    cacheBytes = 0,
    pushing = 0,
    pushingBytes = 0,
    lastActivity = performance.now(),
    idleTimer: ReturnType<typeof setTimeout> | undefined;
  const counts = {
    bytesReceived: 0,
    eventsReceived: 0,
    selectedStates: 0,
    ignoredStates: 0,
    ignoredLogs: 0,
    unknownEvents: 0,
  };
  let readyResolve!: () => void,
    readyReject!: (e: E) => void,
    workResolve!: () => void;
  const ready = new Promise<void>((r, j) => {
      readyResolve = r;
      readyReject = j;
    }),
    done = new Promise<void>((r) => (workResolve = r));
  void ready.catch(() => {});
  const waiters = new Set<{
    key: string;
    resolve: (e: EsphomeStateEvent) => void;
    reject: (e: E) => void;
    cleanup: () => void;
  }>();
  function close(): Promise<EsphomeWebClose> {
    if (closing) return closing;
    closed = true;
    let resolve!: (r: EsphomeWebClose) => void;
    closing = new Promise((r) => (resolve = r));
    clearTimeout(startupTimer);
    clearTimeout(idleTimer);
    life?.removeEventListener("abort", aborted);
    readyReject(new E("closed"));
    for (const w of waiters) {
      w.cleanup();
      w.reject(new E("closed"));
    }
    waiters.clear();
    latest.clear();
    metadata.clear();
    groups.clear();
    config = undefined;
    ping = undefined;
    cacheBytes = 0;
    controller.abort();
    const cancel = reader
      ? Promise.resolve()
          .then(() => reader!.cancel())
          .catch(() => {})
      : Promise.resolve();
    void (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let settled = false;
      await Promise.race([
        Promise.allSettled([done, cancel]).then(() => {
          settled = true;
        }),
        new Promise<void>((r) => {
          timer = setTimeout(r, closeTimeout);
        }),
      ]);
      clearTimeout(timer);
      closeResult = Object.freeze({
        forced: !settled,
        pendingRequests: settled ? 0 : 1,
      });
      resolve(closeResult);
    })();
    return closing;
  }
  function fail(error: E) {
    if (closed) return;
    readyReject(error);
    try {
      hooks.fail?.(error);
    } catch {}
    void close();
  }
  function aborted() {
    fail(new E("closed"));
  }
  life?.addEventListener("abort", aborted, { once: true });
  const startupTimer = setTimeout(() => fail(new E("deadline")), operation);
  if (life?.aborted) aborted();
  function idleCheck() {
    if (closed || !idle) return;
    const remaining = idle - (performance.now() - lastActivity);
    if (remaining <= 0) {
      fail(new E("deadline"));
      return;
    }
    idleTimer = setTimeout(idleCheck, remaining);
  }
  function emit(event: EsphomeStreamEvent<Entities, L>) {
    if (!live || !hooks.push || closed) return;
    if (hooks.filter) {
      const accept = hooks.filter(event);
      if (typeof accept !== "boolean") throw new E("input");
      if (!accept) return;
    }
    const size = event.raw.retainedBytes;
    if (pushing >= pendingLimit || pushingBytes + size > pendingBytesLimit)
      throw new E("capacity");
    const result = hooks.push(event);
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      pushing++;
      pushingBytes += size;
      void Promise.resolve(result).then(
        () => {
          pushing--;
          pushingBytes -= size;
        },
        () => {
          pushing--;
          pushingBytes -= size;
          fail(new E("capacity"));
        },
      );
    }
  }
  function measure() {
    const raw = new Set<EsphomeEventRaw>();
    let n = 1024;
    for (const x of [
      config,
      ping,
      ...latest.values(),
      ...metadata.values(),
      ...groups.values(),
    ])
      if (x) {
        raw.add(x.raw);
        n += 512;
      }
    for (const f of raw) n += f.retainedBytes;
    if (n > cacheLimit) throw new E("capacity");
    cacheBytes = n;
  }
  function handle(frame: EsphomeSseFrame) {
    if (closed) return;
    counts.eventsReceived++;
    lastActivity = performance.now();
    const receivedTimeMs = clock();
    if (typeof receivedTimeMs !== "number" || !Number.isFinite(receivedTimeMs))
      throw new E("input");
    const jsonFrame = () => {
      const parsed = parse(frame.data);
      return {
        value: parsed.value,
        raw: Object.freeze({
          ...frame,
          source,
          receivedTimeMs,
          message: parsed.value,
          retainedBytes: frame.retainedBytes + parsed.retainedBytes,
        }) as EsphomeEventRaw,
      };
    };
    if (frame.event === "state") {
      const { value, raw } = jsonFrame();
      if (typeof value.id !== "string") throw new E("protocol");
      const keys = byId.get(value.id);
      if (!keys) {
        counts.ignoredStates++;
        return;
      }
      for (const key of keys) validateEsphomeWebState(value, selected[key]);
      const events: EsphomeStateEvent[] = [];
      for (const key of keys) {
        const event = Object.freeze({
          kind: "state",
          key,
          data: value,
          raw,
        }) as unknown as EsphomeStateEvent;
        latest.set(key, event);
        if (Object.hasOwn(value, "name") && Object.hasOwn(value, "domain"))
          metadata.set(key, event);
        events.push(event);
      }
      measure();
      for (const event of events) {
        counts.selectedStates++;
        for (const w of waiters)
          if (w.key === event.key) {
            w.cleanup();
            waiters.delete(w);
            w.resolve(event);
          }
        emit(event as EsphomeStreamEvent<Entities, L>);
      }
      return;
    }
    if (frame.event === "ping") {
      const { value, raw } = jsonFrame();
      if (
        typeof value.uptime !== "number" ||
        !Number.isInteger(value.uptime) ||
        value.uptime < 0 ||
        value.uptime > 4294967295
      )
        throw new E("protocol");
      if (Object.hasOwn(value, "title")) {
        if (
          typeof value.title !== "string" ||
          typeof value.comment !== "string" ||
          typeof value.ota !== "boolean" ||
          typeof value.log !== "boolean" ||
          typeof value.lang !== "string"
        )
          throw new E("protocol");
        config = Object.freeze({
          kind: "configuration",
          data: value,
          raw,
        }) as unknown as EsphomeConfigurationEvent;
        measure();
        readyResolve();
        emit(config);
      } else {
        ping = Object.freeze({
          kind: "ping",
          data: value,
          raw,
        }) as unknown as EsphomePingEvent;
        measure();
        emit(ping);
      }
      return;
    }
    if (frame.event === "sorting_group") {
      const { value, raw } = jsonFrame();
      if (
        typeof value.name !== "string" ||
        typeof value.sorting_weight !== "number"
      )
        throw new E("protocol");
      if (!groups.has(value.name) && groups.size >= 128)
        throw new E("capacity");
      const event = Object.freeze({
        kind: "sorting-group",
        data: value,
        raw,
      }) as unknown as EsphomeSortingEvent;
      groups.set(value.name, event);
      measure();
      emit(event);
      return;
    }
    const raw = Object.freeze({
      ...frame,
      source,
      receivedTimeMs,
      message: frame.data,
    });
    if (frame.event === "log") {
      if (o.includeLogs !== true) {
        counts.ignoredLogs++;
        return;
      }
      emit({ kind: "log", data: frame.data, raw } as EsphomeStreamEvent<
        Entities,
        L
      >);
      return;
    }
    counts.unknownEvents++;
    if (o.includeUnknownEvents === true)
      emit({
        kind: "unknown",
        event: frame.event,
        data: frame.data,
        raw,
      } as EsphomeStreamEvent<Entities, L>);
  }
  function snapshot(): EsphomeStreamSnapshot<Entities> {
    if (closed || !config) throw new E("closed");
    return Object.freeze({
      kind: "cache-replay",
      configuration: config,
      ping,
      entities: Object.freeze(Object.fromEntries(latest)),
      metadata: Object.freeze(Object.fromEntries(metadata)),
      unobservedKeys: Object.freeze(
        Object.keys(selected).filter((k) => !latest.has(k)),
      ),
      sortingGroups: Object.freeze([...groups.values()]),
      events: Object.freeze([
        config,
        ...(ping ? [ping] : []),
        ...groups.values(),
        ...latest.values(),
      ]),
      retainedBytes: cacheBytes,
    }) as EsphomeStreamSnapshot<Entities>;
  }
  const work = (async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (closed) throw new E("closed");
        let authorization: string | undefined;
        try {
          authorization =
            typeof auth === "function"
              ? await auth({
                  url,
                  method: "GET",
                  ...(response
                    ? {
                        challenge:
                          response.headers.get("www-authenticate") ?? undefined,
                      }
                    : {}),
                  signal: controller.signal,
                })
              : auth;
        } catch {
          throw new E("unauthorized");
        }
        if (closed) throw new E("closed");
        const headers = new Headers({ Accept: "text/event-stream" });
        if (authorization !== undefined)
          headers.set("Authorization", text(authorization, 16384));
        if (response) {
          try {
            await response.body?.cancel();
          } catch {}
          if (closed) throw new E("closed");
        }
        response = await nativeFetch(url, {
          method: "GET",
          headers,
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (closed) throw new E("closed");
        if (
          response.redirected ||
          (response.url && new URL(response.url).href !== url)
        )
          throw new E("protocol");
        if (
          attempt === 0 &&
          response.status === 401 &&
          typeof auth === "function" &&
          response.headers.has("www-authenticate")
        ) {
          const c = response.headers.get("www-authenticate")!;
          if (c.length > 4096 || /[\r\n]/.test(c)) throw new E("protocol");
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
        !/^text\/event-stream(?:\s*;|$)/i.test(
          response.headers.get("content-type") ?? "",
        ) ||
        !response.body
      )
        throw new E("protocol");
      reader = response.body.getReader();
      lastActivity = performance.now();
      if (idle) idleTimer = setTimeout(idleCheck, idle);
      let empty = 0,
        turnBytes = 0,
        turnEvents = 0,
        reads = 0;
      for (;;) {
        const next = await reader.read();
        if (closed) break;
        if (next.done) {
          for (const f of decoder.finish()) handle(f);
          throw new E("closed");
        }
        if (!(next.value instanceof Uint8Array)) throw new E("protocol");
        if (next.value.byteLength > chunkLimit) throw new E("capacity");
        const chunk = new Uint8Array(next.value);
        if (!chunk.length) {
          if (++empty > 128) throw new E("capacity");
        } else empty = 0;
        counts.bytesReceived += chunk.length;
        turnBytes += chunk.length;
        for (const frame of decoder.push(chunk)) {
          handle(frame);
          if (closed) break;
          if (++turnEvents >= 64) {
            turnEvents = 0;
            await new Promise<void>((r) => setTimeout(r, 0));
            if (closed) break;
          }
        }
        if (closed) break;
        if (turnBytes >= 65536 || ++reads >= 128) {
          turnBytes = reads = 0;
          await new Promise<void>((r) => setTimeout(r, 0));
        }
      }
    } catch (error) {
      fail(error instanceof E ? error : new E("transport"));
    } finally {
      try {
        decoder.finish();
      } catch {}
      try {
        await reader?.cancel();
      } catch {}
      try {
        reader?.releaseLock();
      } catch {}
      if (response?.body && !response.body.locked)
        try {
          await response.body.cancel();
        } catch {}
      workDone = true;
      workResolve();
    }
  })();
  void work.catch(() => {});
  try {
    await ready;
    if (closed) throw new E("closed");
    clearTimeout(startupTimer);
    live = true;
  } catch (error) {
    await close();
    throw error;
  }
  return Object.freeze({
    fetch: nativeFetch,
    response: response!,
    entities: selected,
    source,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    configuration() {
      if (closed || !config) throw new E("closed");
      return config;
    },
    snapshot,
    entity(key: string) {
      if (!Object.hasOwn(selected, key)) throw new E("input");
      if (closed) throw new E("closed");
      return latest.get(key);
    },
    async current(key: string, request?: { signal?: AbortSignal }) {
      if (!Object.hasOwn(selected, key)) throw new E("input");
      const q = fields(request ?? {}, ["signal"]),
        signal = q.signal as AbortSignal | undefined;
      if (signal !== undefined && !(signal instanceof AbortSignal))
        throw new E("input");
      if (closed) throw new E("closed");
      if (signal?.aborted) {
        void close();
        throw new E("closed");
      }
      const cached = latest.get(key);
      if (cached) return cached;
      if (waiters.size >= 64) throw new E("capacity");
      return new Promise<EsphomeStateEvent>((resolve, reject) => {
        const abort = () => {
            waiter.cleanup();
            waiters.delete(waiter);
            reject(new E("closed"));
            void close();
          },
          timer = setTimeout(() => {
            waiter.cleanup();
            waiters.delete(waiter);
            reject(new E("deadline"));
            fail(new E("deadline"));
          }, operation),
          waiter = {
            key,
            resolve,
            reject,
            cleanup() {
              clearTimeout(timer);
              signal?.removeEventListener("abort", abort);
            },
          };
        waiters.add(waiter);
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) abort();
      });
    },
    stats() {
      return Object.freeze({ ...counts, cacheBytes, pendingPushes: pushing });
    },
    close,
  }) as unknown as EsphomeStreamConnection<Entities, F, L>;
}
