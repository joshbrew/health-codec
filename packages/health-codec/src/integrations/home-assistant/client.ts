import { createSource } from "../../core/index.js";
import {
  applyHomeAssistantEntityEvent,
  cacheSize,
  entityId,
  fields,
  integer,
  object,
  parseFrame,
  text,
} from "./codec.js";
import { HomeAssistantError } from "./types.js";
import type {
  HomeAssistantBatch,
  HomeAssistantCallbacks,
  HomeAssistantClose,
  HomeAssistantConnection,
  HomeAssistantEntity,
  HomeAssistantFrame,
  HomeAssistantObservation,
  HomeAssistantOptions,
  HomeAssistantSocket,
  HomeAssistantState,
  HomeAssistantUser,
  HomeAssistantConfig,
  HomeAssistantServices,
} from "./types.js";

/** Accept an HA base URL or its exact WebSocket endpoint. Plaintext is an explicit local-network choice. */
export function homeAssistantUrl(
  input: string,
  allowInsecureLocal = false,
): string {
  let u: URL;
  try {
    u = new URL(text(input, 2048));
  } catch {
    throw new HomeAssistantError("input");
  }
  if (
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !["https:", "wss:", "http:", "ws:"].includes(u.protocol)
  )
    throw new HomeAssistantError("input");
  const local =
    u.hostname === "localhost" ||
    u.hostname.endsWith(".local") ||
    /^127\./.test(u.hostname) ||
    u.hostname === "[::1]" ||
    /^10\./.test(u.hostname) ||
    /^192\.168\./.test(u.hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname) ||
    /^\[f[cd][\da-f:]+\]$/i.test(u.hostname);
  if (["http:", "ws:"].includes(u.protocol) && (!allowInsecureLocal || !local))
    throw new HomeAssistantError("input");
  u.protocol = ["http:", "ws:"].includes(u.protocol) ? "ws:" : "wss:";
  const p = u.pathname.replace(/\/$/, "");
  u.pathname = p.endsWith("/api/websocket") ? p : p + "/api/websocket";
  return u.href;
}
export function homeAssistantOptions<S extends HomeAssistantSocket>(
  input: HomeAssistantOptions<S>,
): HomeAssistantOptions<S> {
  const o = fields(input, [
    "url",
    "accessToken",
    "targetUserId",
    "connectionId",
    "entityIds",
    "allowInsecureLocal",
    "expectedUserId",
    "socketFactory",
    "signal",
    "clock",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "maxMessageBytes",
    "maxCacheBytes",
    "maxPendingRequests",
    "maxPendingBatches",
  ]);
  if (
    (o.allowInsecureLocal !== undefined &&
      typeof o.allowInsecureLocal !== "boolean") ||
    (o.socketFactory !== undefined && typeof o.socketFactory !== "function") ||
    (o.clock !== undefined && typeof o.clock !== "function") ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new HomeAssistantError("input");
  if (typeof o.accessToken !== "function") text(o.accessToken, 8192);
  text(o.targetUserId);
  text(o.connectionId);
  if (o.expectedUserId !== undefined) text(o.expectedUserId);
  if (
    !Array.isArray(o.entityIds) ||
    !o.entityIds.length ||
    o.entityIds.length > 256
  )
    throw new HomeAssistantError("input");
  const ids = o.entityIds.map(entityId);
  if (new Set(ids).size !== ids.length) throw new HomeAssistantError("input");
  return Object.freeze({
    ...o,
    url: homeAssistantUrl(o.url as string, o.allowInsecureLocal as boolean),
    entityIds: Object.freeze(ids),
    operationTimeoutMs: integer(o.operationTimeoutMs ?? 10000, 1, 60000),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 2000, 1, 10000),
    maxMessageBytes: integer(o.maxMessageBytes ?? 1048576, 1024, 16777216),
    maxCacheBytes: integer(o.maxCacheBytes ?? 8388608, 1024, 67108864),
    maxPendingRequests: integer(o.maxPendingRequests ?? 8, 1, 64),
    maxPendingBatches: integer(o.maxPendingBatches ?? 4, 1, 64),
  }) as unknown as HomeAssistantOptions<S>;
}
type Pending = {
  resolve(value: unknown): void;
  reject(error: HomeAssistantError): void;
  timer: ReturnType<typeof setTimeout>;
  pong: boolean;
};
/** Owned, filtered native subscription. Construction/import is inert; no SDK, poller, retry or background heartbeat is installed. */
export async function connectHomeAssistant<
  S extends HomeAssistantSocket = HomeAssistantSocket,
>(
  input: HomeAssistantOptions<S>,
  hooks: HomeAssistantCallbacks = {},
): Promise<HomeAssistantConnection<S>> {
  const callbacks = fields(hooks, ["filter", "push", "fail"]);
  for (const value of Object.values(callbacks))
    if (value !== undefined && typeof value !== "function")
      throw new HomeAssistantError("input");
  hooks = Object.freeze(callbacks) as HomeAssistantCallbacks;
  const o = homeAssistantOptions(input),
    timeout = o.operationTimeoutMs!,
    closeTimeout = o.closeTimeoutMs!,
    selected = new Set(o.entityIds),
    clock = o.clock ?? Date.now;
  if (o.signal?.aborted) throw new HomeAssistantError("closed");
  // Bound host token providers before opening a socket; never include their exception text.
  let token: string;
  token = await new Promise<string>((resolve, reject) => {
    const done = (error?: HomeAssistantError, value?: string) => {
        clearTimeout(timer);
        o.signal?.removeEventListener("abort", abort);
        error ? reject(error) : resolve(value!);
      },
      abort = () => done(new HomeAssistantError("closed")),
      timer = setTimeout(
        () => done(new HomeAssistantError("deadline")),
        timeout,
      );
    o.signal?.addEventListener("abort", abort, { once: true });
    Promise.resolve()
      .then(() =>
        typeof o.accessToken === "function" ? o.accessToken() : o.accessToken,
      )
      .then(
        (v) => {
          try {
            done(undefined, text(v, 8192));
          } catch {
            done(new HomeAssistantError("input"));
          }
        },
        () => done(new HomeAssistantError("unauthorized")),
      );
  });
  if (o.signal?.aborted) throw new HomeAssistantError("closed");
  let socket: S;
  try {
    socket = o.socketFactory
      ? o.socketFactory(o.url)
      : (new WebSocket(o.url) as unknown as S);
  } catch {
    throw new HomeAssistantError("transport");
  }
  if (
    !socket ||
    ["send", "close", "addEventListener", "removeEventListener"].some(
      (k) =>
        typeof (socket as unknown as Record<string, unknown>)[k] !== "function",
    )
  )
    throw new HomeAssistantError("input");
  const source = createSource({
      targetUserId: o.targetUserId,
      connectionId: o.connectionId,
      deviceId: "home-assistant",
      transport: "websocket",
    }),
    pending = new Map<number, Pending>();
  let sequence = 0,
    subscription = 0,
    phase: "auth-required" | "auth-result" | "commands" = "auth-required",
    version = "",
    closing = false,
    closed = false,
    initial = false,
    subscribed = false,
    live = false,
    closeResult: HomeAssistantClose | undefined,
    closePromise: Promise<HomeAssistantClose> | undefined,
    finishClose: ((socketClosed: boolean) => void) | undefined,
    unsubscribe = 0,
    unsubscribed = false,
    cacheBytes = 0;
  let entities = new Map<string, HomeAssistantEntity>(),
    observations = new Map<string, HomeAssistantObservation>(),
    pushing = 0,
    pushingBytes = 0;
  let readyResolve!: () => void, readyReject!: (e: HomeAssistantError) => void;
  const ready = new Promise<void>((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  // Attach immediately so a synchronous transport failure cannot create an unhandled rejection.
  void ready.catch(() => {});
  const startupTimer = setTimeout(
    () => fatal(new HomeAssistantError("deadline")),
    timeout,
  );
  const clearPending = (error: HomeAssistantError) => {
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    pending.clear();
  };
  function send(message: unknown) {
    if (socket.readyState !== 1) throw new HomeAssistantError("transport");
    if ((socket.bufferedAmount ?? 0) > o.maxMessageBytes!)
      throw new HomeAssistantError("capacity");
    try {
      socket.send(JSON.stringify(message));
    } catch {
      throw new HomeAssistantError("transport");
    }
  }
  function request(
    type: string,
    data: Record<string, unknown> = {},
    pong = false,
  ): Promise<unknown> {
    if (closed || closing || phase !== "commands")
      return Promise.reject(new HomeAssistantError("closed"));
    if (pending.size >= o.maxPendingRequests!)
      return Promise.reject(new HomeAssistantError("capacity"));
    const id = ++sequence;
    if (!Number.isSafeInteger(id))
      return Promise.reject(new HomeAssistantError("capacity"));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        const e = new HomeAssistantError("deadline");
        reject(e);
        fatal(e);
      }, timeout);
      pending.set(id, { resolve, reject, timer, pong });
      try {
        send({ id, type, ...data });
      } catch (error) {
        clearTimeout(timer);
        pending.delete(id);
        reject(error);
        fatal(error as HomeAssistantError);
      }
    });
  }
  function detach() {
    socket.removeEventListener("message", message);
    socket.removeEventListener("close", ended);
    socket.removeEventListener("error", errored);
    o.signal?.removeEventListener("abort", aborted);
  }
  function close(): Promise<HomeAssistantClose> {
    if (closePromise) return closePromise;
    closing = true;
    clearTimeout(startupTimer);
    clearPending(new HomeAssistantError("closed"));
    readyReject(new HomeAssistantError("closed"));
    closePromise = new Promise((resolve) => {
      let completed = false;
      const timer = setTimeout(() => {
        try {
          socket.close(1000);
        } catch {}
        finish(socket.readyState === 3);
      }, closeTimeout);
      const finish = (socketClosed: boolean) => {
        if (completed) return;
        completed = true;
        clearTimeout(timer);
        closed = true;
        detach();
        entities.clear();
        observations.clear();
        cacheBytes = 0;
        closeResult = Object.freeze({
          forced: !socketClosed,
          socketClosed,
          unsubscribeAcknowledged: unsubscribed,
        });
        resolve(closeResult);
      };
      finishClose = finish;
      const shut = () => {
        try {
          socket.close(1000);
        } catch {}
        if (socket.readyState === 3) finish(true);
      };
      if (socket.readyState === 3) {
        finish(true);
        return;
      }
      if (subscription && socket.readyState === 1) {
        unsubscribe = ++sequence;
        try {
          send({ id: unsubscribe, type: "unsubscribe_events", subscription });
        } catch {
          shut();
        }
      } else shut();
    });
    return closePromise;
  }
  function fatal(e: HomeAssistantError) {
    if (closing || closed) return;
    readyReject(e);
    try {
      hooks.fail?.(e);
    } catch {}
    void close();
  }
  function ended() {
    if (!closing) fatal(new HomeAssistantError("closed"));
    finishClose?.(true);
  }
  function errored() {
    fatal(new HomeAssistantError("transport"));
  }
  function aborted() {
    fatal(new HomeAssistantError("closed"));
  }
  function snapshot(): HomeAssistantBatch {
    if (closed || closing || !initial) throw new HomeAssistantError("closed");
    return Object.freeze({
      kind: "cache-replay",
      source,
      observations: Object.freeze([...observations.values()]),
      retainedBytes: cacheBytes,
    });
  }
  async function authenticated() {
    try {
      if (
        o.expectedUserId &&
        object(await request("auth/current_user")).id !== o.expectedUserId
      )
        throw new HomeAssistantError("forbidden");
      // request allocates the subscription ID synchronously, before its result or first event can arrive.
      subscription = sequence + 1;
      await request("subscribe_entities", { entity_ids: [...selected] });
      subscribed = true;
      if (initial) readyResolve();
    } catch (error) {
      fatal(
        error instanceof HomeAssistantError
          ? error
          : new HomeAssistantError("protocol"),
      );
    }
  }
  function message(event: { data: unknown }) {
    if (closed) return;
    try {
      const parsed = parseFrame(event.data, o.maxMessageBytes!),
        m = parsed.message;
      if (closing) {
        if (m.id === unsubscribe && m.type === "result") {
          unsubscribed = m.success === true;
          try {
            socket.close(1000);
          } catch {}
          if (socket.readyState === 3) finishClose?.(true);
        }
        return;
      }
      if (phase === "auth-required") {
        if (m.type !== "auth_required" || typeof m.ha_version !== "string")
          throw new HomeAssistantError("protocol");
        version = m.ha_version;
        phase = "auth-result";
        send({ type: "auth", access_token: token });
        token = "";
        return;
      }
      if (phase === "auth-result") {
        if (m.type === "auth_invalid")
          throw new HomeAssistantError("unauthorized");
        if (m.type !== "auth_ok" || typeof m.ha_version !== "string")
          throw new HomeAssistantError("protocol");
        version = m.ha_version;
        phase = "commands";
        void authenticated();
        return;
      }
      if (m.type === "result" || m.type === "pong") {
        const p = pending.get(m.id as number);
        if (!p) return;
        if ((m.type === "pong") !== p.pong)
          throw new HomeAssistantError("protocol");
        pending.delete(m.id as number);
        clearTimeout(p.timer);
        if (m.type === "result" && m.success !== true) {
          // A malformed native error must still settle the removed pending request.
          const code =
            m.error && typeof m.error === "object" && !Array.isArray(m.error)
              ? (m.error as Record<string, unknown>).code
              : undefined;
          p.reject(
            new HomeAssistantError(
              code === "unauthorized" ? "forbidden" : "protocol",
            ),
          );
          return;
        }
        p.resolve(m.result);
        return;
      }
      if (m.type !== "event" || m.id !== subscription)
        throw new HomeAssistantError("protocol");
      const update = applyHomeAssistantEntityEvent(
          m.event as never,
          selected,
          entities,
        ),
        now = clock();
      if (typeof now !== "number" || !Number.isFinite(now))
        throw new HomeAssistantError("input");
      const frame = Object.freeze({
          text: event.data as string,
          message: m as unknown as HomeAssistantFrame["message"],
          retainedBytes: parsed.retainedBytes,
        }),
        next = new Map(observations),
        changed = initial ? [...update.changed] : [...selected];
      for (const id of changed) {
        const entity = update.next.get(id) ?? null;
        next.set(
          id,
          Object.freeze({
            entityId: id,
            status: entity ? "present" : initial ? "removed" : "not-present",
            entity,
            receivedTimeMs: now,
            frame,
          }),
        );
      }
      // Count shared wire frames once and the expanded cache separately, including attributes inherited across diffs.
      const frames = new Set<HomeAssistantFrame>();
      let bytes = 0;
      for (const observation of next.values()) {
        frames.add(observation.frame);
        bytes += cacheSize(observation.entity, o.maxCacheBytes! - bytes) + 1024;
      }
      for (const f of frames) bytes += f.retainedBytes;
      if (bytes > o.maxCacheBytes!) throw new HomeAssistantError("capacity");
      const batch: HomeAssistantBatch = Object.freeze({
        kind: initial ? "update" : "initial",
        source,
        observations: Object.freeze(changed.map((id) => next.get(id)!)),
        retainedBytes: bytes,
      });
      entities = update.next;
      observations = next;
      cacheBytes = bytes;
      if (!initial) {
        initial = true;
        if (subscribed) readyResolve();
      } else if (live && hooks.push) {
        if (hooks.filter) {
          const accept = hooks.filter(batch);
          if (typeof accept !== "boolean")
            throw new HomeAssistantError("input");
          if (!accept) return;
        }
        if (
          pushing >= o.maxPendingBatches! ||
          pushingBytes + bytes > o.maxCacheBytes!
        )
          throw new HomeAssistantError("capacity");
        const result = hooks.push(batch);
        if (
          result &&
          typeof (result as PromiseLike<unknown>).then === "function"
        ) {
          pushing++;
          pushingBytes += bytes;
          void Promise.resolve(result).then(
            () => {
              pushing--;
              pushingBytes -= bytes;
            },
            () => {
              pushing--;
              pushingBytes -= bytes;
              fatal(new HomeAssistantError("capacity"));
            },
          );
        }
      }
    } catch (error) {
      fatal(
        error instanceof HomeAssistantError
          ? error
          : new HomeAssistantError("protocol"),
      );
    }
  }
  socket.addEventListener("message", message);
  socket.addEventListener("close", ended);
  socket.addEventListener("error", errored);
  o.signal?.addEventListener("abort", aborted, { once: true });
  if (o.signal?.aborted) aborted();
  try {
    await ready;
    clearTimeout(startupTimer);
    if (closing) throw new HomeAssistantError("closed");
    live = true;
  } catch (error) {
    const result = await close(),
      e =
        error instanceof HomeAssistantError
          ? error
          : new HomeAssistantError("transport");
    Object.defineProperty(e, "closeResult", { value: result });
    throw e;
  }
  const validate = <T>(value: unknown, test: (v: any) => boolean): T => {
    if (!test(value)) throw new HomeAssistantError("protocol");
    return value as T;
  };
  return Object.freeze({
    socket,
    get closed() {
      return closing || closed;
    },
    get serverVersion() {
      return version;
    },
    source,
    get closeResult() {
      return closeResult;
    },
    snapshot,
    entity(id: string) {
      entityId(id);
      if (!selected.has(id)) throw new HomeAssistantError("input");
      if (closing || closed) throw new HomeAssistantError("closed");
      return observations.get(id)!;
    },
    async currentUser() {
      return validate<HomeAssistantUser>(
        await request("auth/current_user"),
        (v) =>
          !!v &&
          typeof v.id === "string" &&
          (v.name === null || typeof v.name === "string") &&
          typeof v.is_owner === "boolean" &&
          typeof v.is_admin === "boolean" &&
          Array.isArray(v.credentials) &&
          v.credentials.every(
            (c: any) =>
              c &&
              typeof c.auth_provider_type === "string" &&
              (c.auth_provider_id === null ||
                typeof c.auth_provider_id === "string"),
          ) &&
          Array.isArray(v.mfa_modules) &&
          v.mfa_modules.every(
            (m: any) =>
              m &&
              typeof m.id === "string" &&
              typeof m.name === "string" &&
              typeof m.enabled === "boolean",
          ),
      );
    },
    async getConfig() {
      return validate<HomeAssistantConfig>(
        await request("get_config"),
        (v) =>
          !!v &&
          typeof v.version === "string" &&
          typeof v.time_zone === "string" &&
          !!object(v.unit_system) &&
          Object.values(v.unit_system).every((x) => typeof x === "string") &&
          Array.isArray(v.components) &&
          v.components.every((x: unknown) => typeof x === "string") &&
          ["state", "location_name"].every(
            (k) => v[k] === undefined || typeof v[k] === "string",
          ) &&
          ["latitude", "longitude", "elevation"].every(
            (k) => v[k] === undefined || typeof v[k] === "number",
          ),
      );
    },
    async getStates() {
      return validate<readonly HomeAssistantState[]>(
        await request("get_states"),
        (v) =>
          Array.isArray(v) &&
          v.every(
            (s) =>
              s &&
              typeof s.entity_id === "string" &&
              typeof s.state === "string" &&
              !!object(s.attributes) &&
              typeof s.last_changed === "string" &&
              typeof s.last_updated === "string" &&
              (s.last_reported === undefined ||
                typeof s.last_reported === "string") &&
              s.context &&
              typeof s.context.id === "string" &&
              ["parent_id", "user_id"].every(
                (k) =>
                  s.context[k] === null || typeof s.context[k] === "string",
              ),
          ),
      );
    },
    async getServices() {
      const value = object(await request("get_services"));
      for (const domain of Object.values(value))
        for (const service of Object.values(object(domain))) {
          const s = object(service);
          for (const k of ["name", "description"])
            if (s[k] !== undefined && typeof s[k] !== "string")
              throw new HomeAssistantError("protocol");
          if (s.fields !== undefined)
            for (const field of Object.values(object(s.fields))) {
              const f = object(field);
              if (
                (f.required !== undefined && typeof f.required !== "boolean") ||
                ["name", "description"].some(
                  (k) => f[k] !== undefined && typeof f[k] !== "string",
                )
              )
                throw new HomeAssistantError("protocol");
            }
          if (s.response !== undefined) {
            const r = object(s.response);
            if (r.optional !== undefined && typeof r.optional !== "boolean")
              throw new HomeAssistantError("protocol");
          }
        }
      return value as HomeAssistantServices;
    },
    async ping() {
      await request("ping", {}, true);
    },
    close,
  });
}
