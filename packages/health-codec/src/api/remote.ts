import { healthGetters } from "./types.js";
import { HealthStartError } from "./index.js";
import type {
  HealthDeviceDefinition,
  HealthDeviceHandle,
  HealthFailure,
  HealthMetric,
  HealthPayload,
  HealthReadResult,
  HealthSetupAction,
  HealthSourceInfo,
} from "./types.js";
import { encodeHealthWire, decodeHealthWire } from "../rpc/wire.js";
import { HealthRpcError, HealthRpcAdmission } from "../rpc/types.js";
import type {
  HealthRpcCommand,
  HealthRpcReply,
  HealthRpcTransport,
} from "../rpc/types.js";
export type RemoteSetupResult =
  | { readonly status: "ready" }
  | { readonly status: "action-required"; readonly action: HealthSetupAction }
  | HealthFailure;
type AsyncMethod<F> = F extends (...a: infer A) => infer R
  ? (...args: A) => Promise<Awaited<R>>
  : never;
/** Getters keep the exact registered adapter's request/native output types. SDK sessions and native methods remain on the host. */
export type RemoteHealthDevice<D extends HealthDeviceDefinition> = Omit<
  HealthDeviceHandle<D>,
  | "api"
  | "setup"
  | "start"
  | "beginLogin"
  | "completeLogin"
  | "refreshToken"
  | "capabilities"
  | "state"
> & {
  setup(request?: unknown): Promise<RemoteSetupResult>;
  /** One host roundtrip; ready devices are reused without mapping setup or reopening SDK sessions. */
  start(request?: unknown): Promise<RemoteHealthDevice<D>>;
  beginLogin(request?: unknown): Promise<RemoteSetupResult>;
  completeLogin(request?: unknown): Promise<RemoteSetupResult>;
  refreshToken(request?: unknown): Promise<RemoteSetupResult>;
  capabilities: AsyncMethod<HealthDeviceHandle<D>["capabilities"]>;
  state: AsyncMethod<HealthDeviceHandle<D>["state"]>;
};
export interface RemoteHealthOptions {
  readonly token: string;
  readonly signal?: AbortSignal;
  /** Default35s,max330s. Keep above an explicitly configured host operation budget for long averaged streams. */
  readonly timeoutMs?: number;
}
export interface RemoteHealthApi<
  Definitions extends Record<string, HealthDeviceDefinition> = Record<
    string,
    RemoteDefaultDefinition
  >,
> {
  readonly targetUserId: string;
  readonly subject: string;
  readonly devices: {
    readonly [K in keyof Definitions]: RemoteHealthDevice<Definitions[K]>;
  };
  device<K extends keyof Definitions>(
    key: K,
  ): RemoteHealthDevice<Definitions[K]>;
  start<K extends keyof Definitions>(
    key: K,
    request?: unknown,
  ): Promise<RemoteHealthDevice<Definitions[K]>>;
  close(): Promise<void>;
}
/** Unknown host schema still offers every common getter with unknown native payloads. Supply the host's definitions for exact hints. */
export type RemoteDefaultDefinition = HealthDeviceDefinition & {
  [K in (typeof healthGetters)[HealthMetric]]: (
    request?: unknown,
  ) => HealthPayload<unknown, unknown, unknown>;
} & {
  commands: Readonly<Record<string, (request?: unknown) => unknown>>;
  streams: {
    [K in HealthMetric]: (
      request?: unknown,
    ) => AsyncIterable<HealthPayload<unknown, unknown, unknown>>;
  };
};
function reply(value: unknown): unknown {
  const r = value as HealthRpcReply;
  if (!r || typeof r.ok !== "boolean") throw new HealthRpcError("transport");
  if (!r.ok) throw new HealthRpcError(r.error.code);
  return r.value;
}
function signalOf(request: unknown): AbortSignal | undefined {
  const value =
    request && typeof request === "object" && "signal" in request
      ? (request as { signal?: unknown }).signal
      : undefined;
  return value instanceof AbortSignal ? value : undefined;
}
function combinedSignal(signals: readonly AbortSignal[]) {
  const controller = new AbortController(),
    abort = () => controller.abort();
  for (const signal of signals) {
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  }
  return {
    signal: signals.length ? controller.signal : undefined,
    close() {
      for (const signal of signals) signal.removeEventListener("abort", abort);
    },
  };
}
function settings(
  url: string,
  options: RemoteHealthOptions,
  protocols: string[],
) {
  const parsed = new URL(url);
  if (
    !protocols.includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !options.token ||
    options.token.length > 4096
  )
    throw new HealthRpcError("input");
  const timeout = options.timeoutMs ?? 35000;
  if (!Number.isSafeInteger(timeout) || timeout < 100 || timeout > 330000)
    throw new HealthRpcError("input");
  return { url: parsed, timeout };
}
/** HTTP request/response transport; no background reads, redirects or cookie authentication. */
export function healthHttpTransport(
  url: string,
  options: RemoteHealthOptions,
): HealthRpcTransport {
  const { timeout } = settings(url, options, ["http:", "https:"]);
  let session: string | undefined,
    closed = false;
  const controllers = new Set<AbortController>();
  const admission = new HealthRpcAdmission();
  let closingPromise: Promise<void> | undefined;
  async function request(
    command: HealthRpcCommand,
    { signal }: { signal?: AbortSignal } = {},
  ) {
    if (closed || (closingPromise && command.operation !== "close"))
      throw new HealthRpcError("closed");
    const release = admission.acquire(command);
    const closing = command.operation === "close",
      controller = new AbortController(),
      abort = () => controller.abort();
    controllers.add(controller);
    signal?.addEventListener("abort", abort, { once: true });
    if (!closing)
      options.signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, timeout);
    if (signal?.aborted || (!closing && options.signal?.aborted)) abort();
    try {
      const response = await fetch(url, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${options.token}`,
          "Content-Type": "application/vnd.health-codec+json",
          ...(session ? { "Health-Codec-Session": session } : {}),
        },
        body: encodeHealthWire(command, { maxBytes: 65536 }),
      });
      const reader = response.body?.getReader();
      if (!reader) throw new HealthRpcError("transport");
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const next = await reader.read();
          if (next.done) break;
          size += next.value.length;
          if (size > 8 * 1024 ** 2) throw new HealthRpcError("capacity");
          chunks.push(next.value);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      const value = reply(decodeHealthWire(bytes));
      if (command.operation === "list") admission.learn(value);
      const id = response.headers.get("Health-Codec-Session");
      if (id) session = id;
      return value;
    } catch (error) {
      if (error instanceof HealthRpcError) throw error;
      throw new HealthRpcError(
        controller.signal.aborted ? "closed" : "transport",
      );
    } finally {
      clearTimeout(timer);
      controllers.delete(controller);
      release();
      signal?.removeEventListener("abort", abort);
      options.signal?.removeEventListener("abort", abort);
    }
  }
  return {
    request,
    close() {
      if (closingPromise) return closingPromise;
      if (closed) return Promise.resolve();
      return (closingPromise = Promise.resolve().then(async () => {
        try {
          if (session) await request({ operation: "close" });
        } finally {
          closed = true;
          for (const c of controllers) c.abort();
        }
      }));
    },
  };
}
/** Persistent socket transport. Authentication is the first frame, never part of a URL. One request per demanded batch. */
export function healthSocketTransport(
  url: string,
  options: RemoteHealthOptions,
): HealthRpcTransport {
  const { timeout } = settings(url, options, ["ws:", "wss:"]),
    socket = new WebSocket(url);
  socket.binaryType = "arraybuffer";
  let sequence = 0,
    closed = false;
  const pending = new Map<
    number,
    {
      resolve: (v: unknown) => void;
      reject: (e: unknown) => void;
      cleanup: () => void;
      command: HealthRpcCommand;
    }
  >();
  const admission = new HealthRpcAdmission();
  const stop = () => {
    if (closed) return;
    closed = true;
    options.signal?.removeEventListener("abort", stop);
    socket.close();
    for (const p of pending.values()) {
      p.cleanup();
      p.reject(new HealthRpcError("closed"));
    }
    pending.clear();
  };
  const ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new HealthRpcError("deadline"));
      stop();
    }, timeout);
    socket.addEventListener(
      "open",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    socket.addEventListener(
      "error",
      () => {
        clearTimeout(timer);
        reject(new HealthRpcError("transport"));
        stop();
      },
      { once: true },
    );
    socket.addEventListener(
      "close",
      () => {
        clearTimeout(timer);
        reject(new HealthRpcError("closed"));
        stop();
      },
      { once: true },
    );
  });
  void ready.catch(() => {});
  options.signal?.addEventListener("abort", stop, { once: true });
  if (options.signal?.aborted) stop();
  socket.addEventListener("message", (event) => {
    try {
      const envelope = decodeHealthWire(new Uint8Array(event.data), {
        maxBytes: 16 * 1024 ** 2,
      }) as {
        id: number;
        bytes: Uint8Array;
      };
      const p = pending.get(envelope.id);
      if (!p) throw new HealthRpcError("transport");
      pending.delete(envelope.id);
      p.cleanup();
      try {
        const value = reply(decodeHealthWire(envelope.bytes));
        if (p.command.operation === "list") admission.learn(value);
        p.resolve(value);
      } catch (error) {
        p.reject(error);
      }
    } catch {
      stop();
    }
  });
  return {
    async request(command, { signal } = {}) {
      await ready;
      if (closed || signal?.aborted) throw new HealthRpcError("closed");
      const lane = admission.lane(command);
      if (
        socket.bufferedAmount >
        (lane === "ordinary" ? 65536 : lane === "reserved" ? 131072 : 196608)
      )
        throw new HealthRpcError("busy");
      const release = admission.acquire(command);
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        const abort = () => stop(),
          timer = setTimeout(abort, timeout),
          cleanup = () => {
            clearTimeout(timer);
            release();
            signal?.removeEventListener("abort", abort);
          };
        signal?.addEventListener("abort", abort, { once: true });
        pending.set(id, { resolve, reject, cleanup, command });
        try {
          socket.send(
            encodeHealthWire(
              { id, command, ...(id === 1 ? { token: options.token } : {}) },
              { maxBytes: 65536 },
            ),
          );
        } catch {
          stop();
        }
      });
    },
    async close() {
      options.signal?.removeEventListener("abort", stop);
      stop();
    },
  };
}
interface RemoteListing {
  readonly source: HealthSourceInfo;
  readonly capabilities: {
    read: readonly HealthMetric[];
    stream: readonly HealthMetric[];
    login: boolean;
    refresh: boolean;
    commands: readonly string[];
    reservedCommands?: readonly string[];
  };
}
/** Connect once; device(key).setup()/getSleep()/stream('eeg') share the local API vocabulary. No setup/acquisition starts during listing. */
export function connectHealthServer<
  Definitions extends Record<string, HealthDeviceDefinition> = Record<
    string,
    RemoteDefaultDefinition
  >,
>(
  url: string,
  options: RemoteHealthOptions,
): Promise<RemoteHealthApi<Definitions>>;
export function connectHealthServer<
  Definitions extends Record<string, HealthDeviceDefinition> = Record<
    string,
    RemoteDefaultDefinition
  >,
>(transport: HealthRpcTransport): Promise<RemoteHealthApi<Definitions>>;
export async function connectHealthServer<
  Definitions extends Record<string, HealthDeviceDefinition> = Record<
    string,
    RemoteDefaultDefinition
  >,
>(
  input: HealthRpcTransport | string,
  options?: RemoteHealthOptions,
): Promise<RemoteHealthApi<Definitions>> {
  if (typeof input === "string" && !options) throw new HealthRpcError("input");
  const transport =
    typeof input === "string"
      ? /^(ws|wss):/.test(input)
        ? healthSocketTransport(input, options!)
        : healthHttpTransport(input, options!)
      : input;
  const listing = (await transport
    .request({ operation: "list" })
    .catch(async (error) => {
      await transport.close().catch(() => {});
      throw error;
    })) as {
    targetUserId: string;
    subject: string;
    devices: readonly RemoteListing[];
  };
  const list = listing?.devices;
  if (
    !Array.isArray(list) ||
    list.length > 128 ||
    typeof listing.targetUserId !== "string" ||
    !listing.targetUserId ||
    typeof listing.subject !== "string"
  ) {
    await transport.close();
    throw new HealthRpcError("transport");
  }
  const handles = Object.create(null) as {
    [K in keyof Definitions]: RemoteHealthDevice<Definitions[K]>;
  };
  for (const item of list) {
    const id = item?.source?.handleId;
    if (
      typeof id !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(id) ||
      Object.hasOwn(handles, id) ||
      ["constructor", "prototype", "__proto__"].includes(id)
    ) {
      await transport.close();
      throw new HealthRpcError("transport");
    }
    const caps = item.capabilities;
    if (
      !caps ||
      !Array.isArray(caps.read) ||
      !Array.isArray(caps.stream) ||
      !Array.isArray(caps.commands) ||
      caps.commands.length > 128 ||
      caps.read.some(
        (m: unknown) =>
          typeof m !== "string" || !Object.hasOwn(healthGetters, m),
      ) ||
      caps.stream.some(
        (m: unknown) =>
          typeof m !== "string" || !Object.hasOwn(healthGetters, m),
      ) ||
      caps.commands.some(
        (c: unknown) =>
          typeof c !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(c),
      ) ||
      (caps.reservedCommands !== undefined &&
        (!Array.isArray(caps.reservedCommands) ||
          caps.reservedCommands.length > 128 ||
          new Set(caps.reservedCommands).size !==
            caps.reservedCommands.length ||
          caps.reservedCommands.some(
            (n: unknown) => typeof n !== "string" || !caps.commands.includes(n),
          ))) ||
      typeof caps.login !== "boolean" ||
      typeof caps.refresh !== "boolean"
    ) {
      await transport.close();
      throw new HealthRpcError("transport");
    }
    const capabilities = Object.freeze({
      read: Object.freeze([...caps.read]),
      stream: Object.freeze([...caps.stream]),
      commands: Object.freeze([...caps.commands]),
      reservedCommands: Object.freeze([...(caps.reservedCommands ?? [])]),
      login: caps.login,
      refresh: caps.refresh,
    });
    const call = (
      operation: string,
      request?: unknown,
      metric?: HealthMetric,
      streamId?: string,
      command?: string,
      external?: AbortSignal,
    ) => {
      const ownSignal = signalOf(request),
        signal = external ?? ownSignal;
      const clean = ownSignal
        ? Object.fromEntries(
            Object.entries(request as object).filter(
              ([key]) => key !== "signal",
            ),
          )
        : request;
      return transport.request(
        {
          operation,
          deviceId: id,
          ...(clean === undefined ? {} : { request: clean }),
          ...(metric ? { metric } : {}),
          ...(streamId ? { streamId } : {}),
          ...(command ? { command } : {}),
        },
        { signal },
      );
    };
    let starting: { input: unknown; promise: Promise<unknown> } | undefined;
    const handle = {
      source: Object.freeze(item.source),
      setup: (r?: unknown) => call("setup", r),
      async start(request?: unknown): Promise<unknown> {
        if (starting && Object.is(starting.input, request))
          return starting.promise;
        const promise = (async () => {
          const result = (await call("start", request)) as RemoteSetupResult;
          if (result.status === "ready") return handle;
          throw new HealthStartError(result);
        })();
        const slot = { input: request, promise };
        if (!starting) starting = slot;
        try {
          return await promise;
        } finally {
          if (starting === slot) starting = undefined;
        }
      },
      command: (name: string, request?: unknown) =>
        call("command", request, undefined, undefined, name),
      beginLogin: (r?: unknown) => call("beginLogin", r),
      completeLogin: (r?: unknown) => call("completeLogin", r),
      refreshToken: (r?: unknown) => call("refreshToken", r),
      state: () => call("state"),
      // Registration hints were supplied by the authenticated handshake; permission checks still occur on every live operation.
      capabilities: () => Promise.resolve(capabilities),
      read: (m: HealthMetric, r?: unknown) => call("read", r, m),
      async getData(requests: Record<string, unknown>) {
        const signals: AbortSignal[] = [],
          clean = Object.create(null) as Record<string, unknown>;
        for (const [metric, request] of Object.entries(requests)) {
          const signal = signalOf(request);
          if (signal) {
            signals.push(signal);
            clean[metric] = Object.fromEntries(
              Object.entries(request as object).filter(
                ([key]) => key !== "signal",
              ),
            );
          } else clean[metric] = request;
        }
        const batch = combinedSignal([...new Set(signals)]);
        try {
          return await call(
            "getData",
            clean,
            undefined,
            undefined,
            undefined,
            batch.signal,
          );
        } finally {
          batch.close();
        }
      },
      disconnect: () => call("disconnect"),
      async *stream(metric: HealthMetric, request?: unknown) {
        const streamId = (await call("stream.open", request, metric)) as string;
        try {
          while (true) {
            // Query settings belong to stream.open; repeated pulls carry only cancellation, not the original payload.
            const signal = signalOf(request);
            const next = (await call(
              "stream.next",
              signal ? { signal } : undefined,
              undefined,
              streamId,
            )) as IteratorResult<unknown>;
            if (next.done) return;
            yield next.value;
          }
        } finally {
          await call("stream.return", undefined, undefined, streamId).catch(
            () => {},
          );
        }
      },
    };
    for (const [metric, getter] of Object.entries(healthGetters))
      Object.defineProperty(handle, getter, {
        value: (r?: unknown) => call("read", r, metric as HealthMetric),
        enumerable: true,
      });
    Object.defineProperty(handles, id, {
      value: Object.freeze(handle),
      enumerable: true,
    });
  }
  return Object.freeze({
    targetUserId: listing.targetUserId,
    subject: listing.subject,
    devices: Object.freeze(handles),
    device<K extends keyof Definitions>(
      key: K,
    ): RemoteHealthDevice<Definitions[K]> {
      if (!Object.hasOwn(handles, key)) throw new HealthRpcError("input");
      return handles[key];
    },
    start<K extends keyof Definitions>(
      key: K,
      request?: unknown,
    ): Promise<RemoteHealthDevice<Definitions[K]>> {
      if (!Object.hasOwn(handles, key)) throw new HealthRpcError("input");
      return handles[key].start(request);
    },
    close: () => transport.close(),
  });
}
/** Broad client getter output when a host's exact registration types are unavailable. */
export type RemoteUnknownReading<M extends HealthMetric> = HealthReadResult<
  M,
  HealthPayload<unknown, unknown, unknown>
>;
