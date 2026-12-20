import { hapticsFields } from "../../local/haptics-request.js";
import { connectAppleHaptics } from "./native-client.js";
import {
  AppleHapticsError as E,
  type CoreHapticsRequests,
  type CoreHapticsResponses,
} from "./native-types.js";
import type {
  GameControllerHapticsBridge,
  GameControllerHapticsOptions,
  GameControllerHapticsConnection,
  GameControllerEngineBridge,
  GameControllerCapabilities,
  GameControllerInfo,
  GameControllerLocality,
  GameControllerHapticsRequests,
  GameControllerTarget,
  GameControllerHapticsEvent,
} from "./gamecontroller-types.js";
export const gameControllerFields = (
  value: unknown,
  allowed: readonly string[],
) => hapticsFields(value, allowed, () => new E("input"));
export function gameControllerTarget(value: unknown): GameControllerTarget {
  const r = gameControllerFields(value, ["controllerId", "localityId"]);
  if (
    typeof r.controllerId !== "string" ||
    !r.controllerId.length ||
    r.controllerId.length > 256 ||
    typeof r.localityId !== "string" ||
    !r.localityId.length ||
    r.localityId.length > 512
  )
    throw new E("input");
  return Object.freeze({
    controllerId: r.controllerId,
    localityId: r.localityId,
  });
}
export async function discoverGameControllers<
  B extends GameControllerHapticsBridge,
>(bridge: B): Promise<readonly GameControllerInfo[]> {
  if (!bridge || typeof bridge.request !== "function") throw new E("input");
  const raw = await bridge.request("discover", {});
  if (
    !Array.isArray(raw) ||
    raw.length > 64 ||
    new Set(raw.map((c) => c?.id)).size !== raw.length ||
    raw.some((c) => !validController(c))
  )
    throw new E("protocol");
  return raw;
}
function validController(c: GameControllerInfo): boolean {
  return (
    !!c &&
    typeof c.id === "string" &&
    c.id.length > 0 &&
    c.id.length <= 256 &&
    typeof c.productCategory === "string" &&
    Number.isSafeInteger(c.playerIndex) &&
    typeof c.isSnapshot === "boolean" &&
    (c.vendorName === undefined || typeof c.vendorName === "string") &&
    Array.isArray(c.supportedLocalities) &&
    c.supportedLocalities.length <= 64 &&
    new Set(c.supportedLocalities.map((l: GameControllerLocality) => l?.id))
      .size === c.supportedLocalities.length &&
    c.supportedLocalities.every(
      (l: GameControllerLocality) =>
        !!l &&
        typeof l.id === "string" &&
        l.id.length > 0 &&
        l.id.length <= 512 &&
        (l.nativeName === undefined ||
          [
            "default",
            "all",
            "handles",
            "leftHandle",
            "rightHandle",
            "triggers",
            "leftTrigger",
            "rightTrigger",
          ].includes(l.nativeName)),
    )
  );
}
/** Explicit controller/locality binding. Uses the canonical Core Haptics player/ownership implementation. */
export async function connectGameControllerHaptics<
  B extends GameControllerHapticsBridge,
>(
  input: GameControllerHapticsOptions<B>,
  signal?: AbortSignal,
): Promise<GameControllerHapticsConnection<B>> {
  const fields = gameControllerFields(input, [
      "bridge",
      "target",
      "engine",
      "requestTimeoutMs",
      "closeTimeoutMs",
      "signal",
      "onEvent",
      "onCallbackError",
    ]),
    target = gameControllerTarget(fields.target),
    bridge = input.bridge;
  if (
    !bridge ||
    typeof bridge.request !== "function" ||
    typeof bridge.subscribe !== "function" ||
    typeof bridge.subscribeControllers !== "function"
  )
    throw new E("input");
  if (fields.onEvent !== undefined && typeof fields.onEvent !== "function")
    throw new E("input");
  const onEvent = input.onEvent;
  const bound: GameControllerEngineBridge = {
    async request<M extends keyof CoreHapticsRequests>(
      method: M,
      request: CoreHapticsRequests[M],
    ): Promise<CoreHapticsResponses<GameControllerCapabilities>[M]> {
      return (
        method === "open"
          ? bridge.request("open", { ...request, target })
          : method === "capabilities"
            ? bridge.request("capabilities", { target })
            : bridge.request(
                method,
                request as unknown as GameControllerHapticsRequests[M],
              )
      ) as Promise<CoreHapticsResponses<GameControllerCapabilities>[M]>;
    },
    subscribe(callback) {
      return bridge.subscribe((e) => {
        if (
          e.controllerId === target.controllerId &&
          e.localityId === target.localityId
        )
          callback(e);
      });
    },
  };
  const { target: _target, bridge: _bridge, ...options } = input;
  const core = await connectAppleHaptics(
      {
        ...options,
        bridge: bound,
        onEvent: (e) => onEvent?.(e as GameControllerHapticsEvent),
      },
      signal,
    ),
    caps = core.profile().capabilities;
  if (
    caps.scope !== "controller-locality" ||
    caps.controllerId !== target.controllerId ||
    caps.localityId !== target.localityId ||
    caps.supportsHaptics !== true ||
    caps.supportsAudio !== "unknown" ||
    caps.physicalOutput !== "unknown" ||
    caps.parameterAttributes !== "unavailable-for-controller" ||
    !validController(caps.controller) ||
    caps.controller.id !== target.controllerId ||
    !Array.isArray(caps.controller.supportedLocalities) ||
    !caps.controller.supportedLocalities.some((l) => l.id === target.localityId)
  ) {
    await core.close();
    throw new E("protocol");
  }
  const c: GameControllerHapticsConnection<B> = {
    api: Object.freeze({ bridge, opened: core.api.opened }),
    get closed() {
      return core.closed;
    },
    get closeResult() {
      return core.closeResult;
    },
    profile: core.profile,
    prepare: core.prepare,
    command: core.command,
    play: core.play,
    stop: core.stop,
    close: core.close,
  };
  return Object.freeze(c);
}
