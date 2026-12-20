import {
  WindowsInputHapticsError as E,
  type WindowsInputHapticsHost,
  type WindowsInputHapticsBridge,
  type WindowsInputHapticsRequests,
  type WindowsInputHapticsResponses,
  type WindowsInputHapticsEnvelope,
} from "./types.js";
const cache = new WeakMap<
  object,
  WindowsInputHapticsBridge & { readonly host: WindowsInputHapticsHost }
>();
/** Caller-authenticated native transport;no SDK,global bridge or worker is installed. Concrete host stays under .api. */
export function createWindowsInputHapticsBridge<
  H extends WindowsInputHapticsHost,
>(host: H): WindowsInputHapticsBridge & { readonly host: H } {
  if (!host || typeof host.request !== "function") throw new E("unavailable");
  const old = cache.get(host);
  if (old) return old as WindowsInputHapticsBridge & { readonly host: H };
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request<M extends keyof WindowsInputHapticsRequests>(
      method: M,
      request: WindowsInputHapticsRequests[M],
    ): Promise<WindowsInputHapticsResponses[M]> {
      let raw: unknown;
      try {
        raw = await host.request(method, request);
      } catch (error) {
        throw new E("native", error);
      }
      if (
        !raw ||
        typeof raw !== "object" ||
        typeof (raw as { ok?: unknown }).ok !== "boolean"
      )
        throw new E("protocol");
      const r = raw as WindowsInputHapticsEnvelope<
        WindowsInputHapticsResponses[M]
      >;
      if (!r.ok) throw new E("native", r.error);
      return r.value;
    },
  });
  cache.set(host, bridge);
  return bridge;
}
