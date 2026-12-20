import {
  AndroidViewFeedbackError as E,
  type AndroidViewFeedbackBridge,
  type AndroidViewFeedbackHost,
  type AndroidViewFeedbackRequests,
  type AndroidViewFeedbackResponses,
  type AndroidViewFeedbackEnvelope,
} from "./view-types.js";
const cache = new WeakMap<
  object,
  AndroidViewFeedbackBridge & { readonly host: AndroidViewFeedbackHost }
>();
/** Adapt the native envelope without concealing the concrete caller-owned transport under .api.bridge.host. */
export function createAndroidViewFeedbackBridge<
  H extends AndroidViewFeedbackHost,
>(host: H): AndroidViewFeedbackBridge & { readonly host: H } {
  if (!host || typeof host.request !== "function") throw new E("unavailable");
  const old = cache.get(host);
  if (old) return old as AndroidViewFeedbackBridge & { readonly host: H };
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request<M extends keyof AndroidViewFeedbackRequests>(
      method: M,
      request: AndroidViewFeedbackRequests[M],
    ): Promise<AndroidViewFeedbackResponses[M]> {
      let raw: unknown;
      try {
        raw = await host.request(method, request);
      } catch (e) {
        throw new E("native", e);
      }
      if (
        !raw ||
        typeof raw !== "object" ||
        typeof (raw as { ok?: unknown }).ok !== "boolean"
      )
        throw new E("protocol");
      const r = raw as AndroidViewFeedbackEnvelope<
        AndroidViewFeedbackResponses[M]
      >;
      if (!r.ok) throw new E("native", r.error);
      return r.value;
    },
  });
  cache.set(host, bridge);
  return bridge;
}
