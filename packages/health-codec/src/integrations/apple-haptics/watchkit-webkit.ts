import {
  WatchKitFeedbackError as E,
  type WatchKitFeedbackBridge,
  type WatchKitFeedbackRequests,
  type WatchKitFeedbackResponses,
} from "./watchkit-types.js";
export interface WatchKitFeedbackWebKitHost {
  readonly webkit?: {
    readonly messageHandlers: {
      readonly healthCodecWatchKitFeedback: {
        postMessage(message: unknown): Promise<unknown>;
      };
    };
  };
}
const cache = new WeakMap<object, WatchKitFeedbackBridge>();
/** Phone WKWebView relay only. Apple Watch has no browser/WebKit runtime. */
export function createWebKitWatchKitFeedbackBridge(
  host: WatchKitFeedbackWebKitHost | Window,
): WatchKitFeedbackBridge {
  const handler = (host as WatchKitFeedbackWebKitHost)?.webkit?.messageHandlers
    ?.healthCodecWatchKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new E("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge: WatchKitFeedbackBridge = Object.freeze({
    async request<M extends keyof WatchKitFeedbackRequests>(
      method: M,
      request: WatchKitFeedbackRequests[M],
    ): Promise<WatchKitFeedbackResponses[M]> {
      let raw: unknown;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new E("native", e);
      }
      if (
        !raw ||
        typeof raw !== "object" ||
        typeof (raw as { ok?: unknown }).ok !== "boolean"
      )
        throw new E("protocol");
      const r = raw as {
        ok: boolean;
        value: WatchKitFeedbackResponses[M];
        error: unknown;
      };
      if (!r.ok) throw new E("native", r.error);
      return r.value;
    },
  });
  cache.set(handler, bridge);
  return bridge;
}
