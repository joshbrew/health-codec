import {
  UIKitFeedbackError as E,
  type UIKitFeedbackBridge,
  type UIKitFeedbackRequests,
  type UIKitFeedbackResponses,
} from "./uikit-types.js";
export interface UIKitFeedbackWebKitHost {
  readonly webkit?: {
    readonly messageHandlers: {
      readonly healthCodecUIKitFeedback: {
        postMessage(message: unknown): Promise<unknown>;
      };
    };
  };
}
const cache = new WeakMap<object, UIKitFeedbackBridge>();
/** Explicit main-frame WK host. No registration,framework lookup or output during import. */
export function createWebKitUIKitFeedbackBridge(
  host: UIKitFeedbackWebKitHost | Window,
): UIKitFeedbackBridge {
  const handler = (host as UIKitFeedbackWebKitHost)?.webkit?.messageHandlers
    ?.healthCodecUIKitFeedback;
  if (!handler || typeof handler.postMessage !== "function")
    throw new E("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge: UIKitFeedbackBridge = Object.freeze({
    async request<M extends keyof UIKitFeedbackRequests>(
      method: M,
      request: UIKitFeedbackRequests[M],
    ): Promise<UIKitFeedbackResponses[M]> {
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
      const reply = raw as {
        ok: boolean;
        value: UIKitFeedbackResponses[M];
        error: unknown;
      };
      if (!reply.ok) throw new E("native", reply.error);
      return reply.value;
    },
  });
  cache.set(handler, bridge);
  return bridge;
}
