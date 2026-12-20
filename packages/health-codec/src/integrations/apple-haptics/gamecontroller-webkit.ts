import {
  AppleHapticsError as E,
  type CoreHapticsNativeError,
} from "./native-types.js";
import type { GameControllerInventoryEvent } from "./gamecontroller-types.js";
import {
  type GameControllerHapticsBridge,
  type GameControllerHapticsEvent,
  type GameControllerHapticsRequests,
  type GameControllerHapticsResponses,
} from "./gamecontroller-types.js";
export interface GameControllerHapticsWebKitHost {
  readonly webkit?: {
    readonly messageHandlers: {
      readonly healthCodecGameControllerHaptics: {
        postMessage(message: unknown): Promise<unknown>;
      };
    };
  };
  addEventListener(
    type: "health-codec-gamecontroller-haptics",
    callback: EventListener,
  ): void;
  removeEventListener(
    type: "health-codec-gamecontroller-haptics",
    callback: EventListener,
  ): void;
}
const cache = new WeakMap<object, GameControllerHapticsBridge>();
/** Explicit WKWebView host, no global discovery. Does not register native handlers or play output. */
export function createWebKitGameControllerHapticsBridge(
  host: GameControllerHapticsWebKitHost,
): GameControllerHapticsBridge {
  const handler =
    host?.webkit?.messageHandlers?.healthCodecGameControllerHaptics;
  if (
    !handler ||
    typeof handler.postMessage !== "function" ||
    typeof host.addEventListener !== "function" ||
    typeof host.removeEventListener !== "function"
  )
    throw new E("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge: GameControllerHapticsBridge = Object.freeze({
    async request<M extends keyof GameControllerHapticsRequests>(
      method: M,
      request: GameControllerHapticsRequests[M],
    ): Promise<GameControllerHapticsResponses[M]> {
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
        value: GameControllerHapticsResponses[M];
        error: CoreHapticsNativeError;
      };
      if (!reply.ok) throw new E("native", reply.error);
      return reply.value;
    },
    subscribeControllers(
      callback: (event: GameControllerInventoryEvent) => void,
    ) {
      const listener: EventListener = (event) => {
        const d = (event as CustomEvent).detail;
        if (
          d &&
          ["controller-connected", "controller-disconnected"].includes(
            d.kind,
          ) &&
          d.controller &&
          typeof d.controller.id === "string" &&
          Array.isArray(d.controller.supportedLocalities)
        )
          callback(d);
      };
      host.addEventListener("health-codec-gamecontroller-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener(
            "health-codec-gamecontroller-haptics",
            listener,
          );
        }
      };
    },
    subscribe(callback: (event: GameControllerHapticsEvent) => void) {
      const listener: EventListener = (event) => {
        const d = (event as CustomEvent).detail;
        if (
          d &&
          typeof d === "object" &&
          ["completed", "stopped", "reset", "closed"].includes(d.kind) &&
          typeof d.session === "string" &&
          Number.isSafeInteger(d.generation) &&
          Number.isSafeInteger(d.sequence) &&
          typeof d.controllerId === "string" &&
          typeof d.localityId === "string"
        )
          callback(d);
      };
      host.addEventListener("health-codec-gamecontroller-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener(
            "health-codec-gamecontroller-haptics",
            listener,
          );
        }
      };
    },
  });
  cache.set(handler, bridge);
  return bridge;
}
