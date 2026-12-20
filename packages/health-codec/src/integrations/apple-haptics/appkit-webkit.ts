import {
  AppKitFeedbackError as E,
  type AppKitFeedbackBridge,
  type AppKitFeedbackRequests,
  type AppKitFeedbackResponses,
} from "./appkit-types.js";
export interface AppKitFeedbackWebKitHost {
  readonly webkit?: {
    readonly messageHandlers: {
      readonly healthCodecAppKitFeedback: {
        postMessage(message: unknown): Promise<unknown>;
      };
    };
  };
}
const cache = new WeakMap<object, AppKitFeedbackBridge>();
export function createWebKitAppKitFeedbackBridge(
  host: AppKitFeedbackWebKitHost | Window,
): AppKitFeedbackBridge {
  const handler = (host as AppKitFeedbackWebKitHost)?.webkit?.messageHandlers
    ?.healthCodecAppKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new E("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge: AppKitFeedbackBridge = Object.freeze({
    async request<M extends keyof AppKitFeedbackRequests>(
      method: M,
      request: AppKitFeedbackRequests[M],
    ): Promise<AppKitFeedbackResponses[M]> {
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
        value: AppKitFeedbackResponses[M];
        error: unknown;
      };
      if (!r.ok) throw new E("native", r.error);
      return r.value;
    },
  });
  cache.set(handler, bridge);
  return bridge;
}
