import {
  AndroidVibratorError as E,
  type AndroidVibratorBridge,
  type AndroidVibratorHost,
  type AndroidVibratorRequests,
  type AndroidVibratorResponses,
} from "./vibrator-types.js";
const cache = new WeakMap<
  object,
  AndroidVibratorBridge & { readonly host: AndroidVibratorHost }
>();
/** Caller supplies a frame-authenticated or trusted native transport. Does not install a global bridge. */
export function createAndroidVibratorBridge<H extends AndroidVibratorHost>(
  host: H,
): AndroidVibratorBridge & { readonly host: H } {
  if (!host || typeof host.request !== "function") throw new E("unavailable");
  const previous = cache.get(host);
  if (previous) return previous as AndroidVibratorBridge & { readonly host: H };
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request<M extends keyof AndroidVibratorRequests>(
      method: M,
      request: AndroidVibratorRequests[M],
    ): Promise<AndroidVibratorResponses[M]> {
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
      return r.value as AndroidVibratorResponses[M];
    },
  });
  cache.set(host, bridge);
  return bridge;
}
