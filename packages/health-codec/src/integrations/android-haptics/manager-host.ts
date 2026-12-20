import {
  AndroidVibratorError as E,
  type AndroidVibratorHost,
} from "./vibrator-types.js";
import type {
  AndroidVibratorManagerBridge,
  AndroidVibratorManagerRequests,
  AndroidVibratorManagerResponses,
} from "./manager-types.js";
const cache = new WeakMap<
  object,
  AndroidVibratorManagerBridge & { readonly host: AndroidVibratorHost }
>();
/** Adapt the same native envelope convention for the explicitly selected manager protocol. */
export function createAndroidVibratorManagerBridge<
  H extends AndroidVibratorHost,
>(host: H): AndroidVibratorManagerBridge & { readonly host: H } {
  if (!host || typeof host.request !== "function") throw new E("unavailable");
  const previous = cache.get(host);
  if (previous)
    return previous as AndroidVibratorManagerBridge & { readonly host: H };
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request<M extends keyof AndroidVibratorManagerRequests>(
      method: M,
      request: AndroidVibratorManagerRequests[M],
    ): Promise<AndroidVibratorManagerResponses[M]> {
      let raw: unknown;
      try {
        raw = await host.request(method, request);
      } catch (e) {
        throw new E("native", e);
      }
      if (!raw || typeof raw !== "object") throw new E("protocol");
      const r = raw as { ok?: unknown; value?: unknown; error?: unknown };
      if (r.ok === false) throw new E("native", r.error);
      if (r.ok !== true) throw new E("protocol");
      return r.value as AndroidVibratorManagerResponses[M];
    },
  });
  cache.set(host, bridge);
  return bridge;
}
