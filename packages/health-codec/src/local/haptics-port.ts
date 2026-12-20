import { hapticsFields, assertHapticsSignal } from "./haptics-request.js";
import { parseBoundedJson } from "../files/json.js";
export interface HapticsPortSpec {
  readonly protocol: string;
  readonly channel: string;
  readonly armName: string;
  readonly maxUnits: number;
  readonly maxValues: number;
  readonly maxDepth: number;
  /** Explicit native IEEE754 boundary. Other protocols retain strict safe JSON integer handling. */
  readonly nativeFloats?: boolean;
  readonly capture: (method: string, value: unknown) => unknown;
  readonly error: new (
    code:
      | "input"
      | "busy"
      | "closed"
      | "aborted"
      | "deadline"
      | "native"
      | "protocol"
      | "unavailable"
      | "unsupported",
    raw?: unknown,
  ) => Error;
}
export interface HapticsMessageHost {
  readonly signal?: AbortSignal;
  request(method: string, request: unknown): Promise<unknown>;
}
/** Explicit caller-owned MessagePort. No global discovery and no native SDK is imported. */
export interface HapticsMessagePort {
  postMessage(value: string): void;
  start(): void;
  close(): void;
  addEventListener(
    type: "message" | "messageerror",
    listener: EventListener,
  ): void;
  removeEventListener(
    type: "message" | "messageerror",
    listener: EventListener,
  ): void;
}
export interface HapticsMessagePortHost<
  P extends HapticsMessagePort = HapticsMessagePort,
> extends HapticsMessageHost {
  readonly port: P;
  readonly protocol: string;
  readonly signal: AbortSignal;
  readonly closed: boolean;
  /** Reject pending calls,detach listeners and close this port. Does not assert native release/cue cancellation. */
  close(): void;
}
const cache = new WeakMap<
  object,
  { token: string; channel: string; host: HapticsMessagePortHost }
>();
/** One token/host per port,16 slots (15 work+one reserved close),no polling or transport timeout/retry queue.
 * Device deadlines retain pending work until its actual reply;native lifecycle bounds abandoned channels. */
export function createHapticsMessagePortHost<P extends HapticsMessagePort>(
  port: P,
  token: string,
  spec: HapticsPortSpec,
): HapticsMessagePortHost<P> {
  const { channel } = spec,
    E = spec.error,
    capture = spec.capture;
  if (
    !port ||
    ![
      "postMessage",
      "start",
      "close",
      "addEventListener",
      "removeEventListener",
    ].every(
      (k) =>
        typeof (port as unknown as Record<string, unknown>)[k] === "function",
    ) ||
    typeof token !== "string" ||
    !/^[a-zA-Z0-9-]{16,80}$/.test(token)
  )
    throw new E("input");
  const existing = cache.get(port);
  if (existing) {
    if (existing.token !== token || existing.channel !== channel)
      throw new E("busy");
    return existing.host as HapticsMessagePortHost<P>;
  }
  const lifetime = new AbortController(),
    pending = new Map<
      number,
      { resolve: (v: unknown) => void; reject: (e: unknown) => void }
    >();
  let closed = false,
    sequence = 0;
  function close() {
    if (closed) return;
    closed = true;
    port.removeEventListener("message", receive);
    port.removeEventListener("messageerror", badMessage);
    for (const p of pending.values()) p.reject(new E("closed"));
    pending.clear();
    try {
      port.postMessage(JSON.stringify({ channel, token, type: "detach" }));
    } catch {}
    try {
      port.close();
    } catch {}
    lifetime.abort();
  }
  const badMessage: EventListener = () => close();
  const receive: EventListener = (event) => {
    if (closed) return;
    try {
      const transferred = (event as MessageEvent).ports;
      if (transferred?.length) {
        for (const p of transferred)
          try {
            p.close();
          } catch {}
        throw new E("protocol");
      }
      const data = (event as MessageEvent).data;
      if (typeof data !== "string" || data.length > spec.maxUnits)
        throw new E("protocol");
      const fail = () => new E("protocol");
      const r = (
        spec.nativeFloats
          ? parseBoundedJson(data, spec.maxValues, spec.maxDepth, fail, {
              unsafeIntegers: "number",
            })
          : parseBoundedJson(data, spec.maxValues, spec.maxDepth, fail)
      ) as Record<string, unknown>;
      if (
        !r ||
        typeof r !== "object" ||
        r.channel !== channel ||
        r.token !== token
      )
        throw new E("protocol");
      if (r.type === "closed") {
        if (
          Object.keys(r).some((k) => !["channel", "token", "type"].includes(k))
        )
          throw new E("protocol");
        close();
        return;
      }
      if (
        Object.keys(r).some(
          (k) => !["channel", "token", "id", "reply"].includes(k),
        ) ||
        !Number.isInteger(r.id) ||
        Number(r.id) < 1 ||
        Number(r.id) > 2147483647 ||
        !r.reply ||
        typeof r.reply !== "object" ||
        Array.isArray(r.reply) ||
        typeof (r.reply as { ok?: unknown }).ok !== "boolean"
      )
        throw new E("protocol");
      const p = pending.get(Number(r.id));
      if (!p) throw new E("protocol");
      pending.delete(Number(r.id));
      p.resolve(r.reply);
    } catch {
      close();
    }
  };
  const host: HapticsMessagePortHost<P> = Object.freeze({
    port,
    protocol: spec.protocol,
    signal: lifetime.signal,
    get closed() {
      return closed;
    },
    close,
    async request(method: string, request: unknown) {
      if (closed) throw new E("closed");
      const owned = capture(method, request);
      if (
        pending.size >= (method === "close" ? 16 : 15) ||
        sequence >= 2147483647
      )
        throw new E("busy");
      const id = ++sequence;
      const payload = JSON.stringify({
        channel,
        token,
        id,
        method,
        request: owned,
      });
      if (payload.length > spec.maxUnits) throw new E("input");
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        try {
          port.postMessage(payload);
        } catch (e) {
          pending.delete(id);
          reject(new E("native", e));
          close();
        }
      });
    },
  });
  cache.set(port, { token, channel, host });
  port.addEventListener("message", receive);
  port.addEventListener("messageerror", badMessage);
  try {
    port.start();
    port.postMessage(JSON.stringify({ channel, token, type: "ready" }));
  } catch (e) {
    close();
    throw new E("unavailable", e);
  }
  return host;
}

export interface HapticsBootstrapOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}
export interface HapticsBootstrapCallbacks {
  readonly onHost: (
    host: HapticsMessagePortHost<MessagePort>,
  ) => void | Promise<void>;
  readonly onError?: (error: unknown) => void;
  readonly signal?: AbortSignal;
  /** Native arm-to-port handoff budget,default10s. No timer runs while idle. */ readonly transferTimeoutMs?: number;
}
export interface HapticsBootstrap {
  readonly closed: boolean;
  close(): void;
}
function bootstrap(
  window: Window,
  options: HapticsBootstrapCallbacks,
  once: boolean,
  spec: HapticsPortSpec,
): HapticsBootstrap {
  const { channel, armName } = spec,
    E = spec.error,
    fields = (v: unknown, keys: readonly string[]) =>
      hapticsFields(v, keys, () => new E("input"));
  fields(options, ["onHost", "onError", "signal", "transferTimeoutMs"]);
  const signal = options.signal,
    ms = options.transferTimeoutMs ?? 10000;
  assertHapticsSignal(signal, () => new E("input"));
  if (
    !window ||
    window.top !== window ||
    typeof options.onHost !== "function" ||
    (options.onError !== undefined && typeof options.onError !== "function") ||
    !Number.isSafeInteger(ms) ||
    ms < 1 ||
    ms > 60000
  )
    throw new E("input");
  if (signal?.aborted) throw new E("aborted");
  if (Object.hasOwn(window, armName)) throw new E("busy");
  const onHost = options.onHost,
    onError = options.onError;
  let closed = false,
    sealed = false,
    token: string | undefined,
    current: HapticsMessagePortHost | undefined,
    timer: ReturnType<typeof setTimeout> | undefined;
  const report = (e: unknown) => {
    try {
      void Promise.resolve(onError?.(e)).catch(() => {});
    } catch {}
  };
  function unlisten() {
    sealed = true;
    clearTimeout(timer);
    timer = undefined;
    window.removeEventListener("message", receive);
    if ((window as unknown as Record<string, unknown>)[armName] === arm)
      delete (window as unknown as Record<string, unknown>)[armName];
  }
  function close() {
    if (closed) return;
    closed = true;
    unlisten();
    window.removeEventListener("pagehide", gone);
    signal?.removeEventListener("abort", aborted);
    current?.close();
  }
  const gone = () => {
      close();
      report(new E("closed"));
    },
    aborted = () => {
      close();
      report(new E("aborted"));
    };
  const arm = (value: unknown) => {
    if (
      closed ||
      sealed ||
      token !== undefined ||
      typeof value !== "string" ||
      !/^[a-zA-Z0-9-]{16,80}$/.test(value)
    )
      return false;
    token = value;
    timer = setTimeout(() => {
      token = undefined;
      timer = undefined;
      report(new E("deadline"));
      if (once) close();
    }, ms);
    return true;
  };
  const receive = (event: MessageEvent) => {
    const discard = () => {
      for (const p of event.ports ?? [])
        try {
          p.close();
        } catch {}
    };
    if (
      closed ||
      sealed ||
      !token ||
      typeof event.data !== "string" ||
      event.data.length > 256
    ) {
      discard();
      return;
    }
    let data;
    try {
      data = parseBoundedJson(
        event.data,
        8,
        2,
        () => new E("protocol"),
      ) as Record<string, unknown>;
    } catch {
      discard();
      return;
    }
    if (
      data?.channel !== channel ||
      data?.token !== token ||
      data?.type !== "port" ||
      Object.keys(data).some((k) => !["channel", "token", "type"].includes(k))
    ) {
      discard();
      return;
    }
    if (event.ports.length !== 1) {
      discard();
      report(new E("protocol"));
      close();
      return;
    }
    try {
      const host = createHapticsMessagePortHost(event.ports[0], token, spec);
      token = undefined;
      clearTimeout(timer);
      timer = undefined;
      current?.close();
      current = host;
      if (once) {
        unlisten();
        host.signal.addEventListener("abort", () => close(), { once: true });
      }
      try {
        void Promise.resolve(onHost(host)).catch((e) => {
          host.close();
          report(e);
        });
      } catch (e) {
        host.close();
        report(e);
      }
    } catch (e) {
      report(e);
      close();
    }
  };
  Object.defineProperty(window, armName, { value: arm, configurable: true });
  window.addEventListener("message", receive);
  window.addEventListener("pagehide", gone, { once: true });
  signal?.addEventListener("abort", aborted, { once: true });
  if (signal?.aborted) aborted();
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
  });
}
/** Persistent top-frame bootstrap. Native must explicitly offer a fresh exact-origin channel after lifecycle loss.
 * No playback is replayed and no idle polling/reconnect timer runs. Callbacks may start their own device owner. */
export function installHapticsBootstrap(
  window: Window,
  options: HapticsBootstrapCallbacks,
  spec: HapticsPortSpec,
): HapticsBootstrap {
  return bootstrap(window, options, false, spec);
}
/** One-shot convenience;install before page load completes. Native arms a token in the top frame,then transfers one port. */
export function waitForHapticsHost(
  window: Window,
  options: HapticsBootstrapOptions,
  spec: HapticsPortSpec,
): Promise<HapticsMessagePortHost<MessagePort>> {
  const E = spec.error,
    fields = (v: unknown, keys: readonly string[]) =>
      hapticsFields(v, keys, () => new E("input"));
  return new Promise((resolve, reject) => {
    let binding: HapticsBootstrap | undefined;
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const o = fields(options, ["signal", "timeoutMs"]),
        ms = o.timeoutMs ?? 10000;
      if (!Number.isSafeInteger(ms) || Number(ms) < 1 || Number(ms) > 60000)
        throw new E("input");
      timer = setTimeout(() => {
        if (!done) {
          done = true;
          binding?.close();
          reject(new E("deadline"));
        }
      }, Number(ms));
      binding = bootstrap(
        window,
        {
          signal: options.signal,
          transferTimeoutMs: Number(ms),
          onHost: (host) => {
            if (done) {
              host.close();
              return;
            }
            done = true;
            clearTimeout(timer);
            resolve(host);
          },
          onError: (error) => {
            if (!done) {
              done = true;
              clearTimeout(timer);
              binding?.close();
              reject(error);
            }
          },
        },
        true,
        spec,
      );
    } catch (e) {
      clearTimeout(timer);
      reject(e);
    }
  });
}
