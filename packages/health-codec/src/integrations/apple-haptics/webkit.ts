import {
  AppleHapticsError as E,
  type CoreHapticsBridge,
  type CoreHapticsEvent,
  type CoreHapticsRequests,
  type CoreHapticsResponses,
  type CoreHapticsNativeError,
} from "./native-types.js";
export interface CoreHapticsWebKitHost {
  readonly webkit?: {
    readonly messageHandlers: {
      readonly healthCodecCoreHaptics: {
        postMessage(message: unknown): Promise<unknown>;
      };
    };
  };
  addEventListener(
    type: "health-codec-core-haptics",
    callback: EventListener,
  ): void;
  removeEventListener(
    type: "health-codec-core-haptics",
    callback: EventListener,
  ): void;
}
const cache = new WeakMap<object, CoreHapticsBridge>();
/** Explicit WKWebView host, no global discovery. Does not register native handlers or play output. */
export function createWebKitCoreHapticsBridge(
  host: CoreHapticsWebKitHost,
): CoreHapticsBridge {
  const handler = host?.webkit?.messageHandlers?.healthCodecCoreHaptics;
  if (
    !handler ||
    typeof handler.postMessage !== "function" ||
    typeof host.addEventListener !== "function" ||
    typeof host.removeEventListener !== "function"
  )
    throw new E("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge: CoreHapticsBridge = Object.freeze({
    async request<M extends keyof CoreHapticsRequests>(
      method: M,
      request: CoreHapticsRequests[M],
    ): Promise<CoreHapticsResponses[M]> {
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
        value: CoreHapticsResponses[M];
        error: CoreHapticsNativeError;
      };
      if (!reply.ok) throw new E("native", reply.error);
      return reply.value;
    },
    subscribe(callback: (event: CoreHapticsEvent) => void) {
      const listener: EventListener = (event) => {
        const d = (event as CustomEvent).detail;
        if (
          d &&
          typeof d === "object" &&
          ["completed", "stopped", "reset", "closed"].includes(d.kind) &&
          typeof d.session === "string" &&
          Number.isSafeInteger(d.generation) &&
          Number.isSafeInteger(d.sequence)
        )
          callback(d);
      };
      host.addEventListener("health-codec-core-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener("health-codec-core-haptics", listener);
        }
      };
    },
  });
  cache.set(handler, bridge);
  return bridge;
}
