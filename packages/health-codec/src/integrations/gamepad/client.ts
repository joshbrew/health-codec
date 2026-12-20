import {
  hapticsFields,
  hapticsEffectRequest,
} from "../../local/haptics-request.js";
import { ownHaptics } from "../../local/haptics-owner.js";
import {
  GamepadHapticsError as E,
  type GamepadHapticsOptions,
  type GamepadEnvironment,
  type GamepadHapticsConnection,
  type GamepadEffect,
  type GamepadPlayRequest,
  type GamepadHapticResult,
  type GamepadHapticsClose,
} from "./types.js";
const slots = new WeakMap<object, Set<number>>();
export const gamepadFields = (input: unknown, keys: readonly string[]) =>
  hapticsFields(input, keys, () => new E("input"));
const integer = (n: unknown, min: number, max: number): number => {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
};
export function gamepadOptions(
  input: GamepadHapticsOptions,
): GamepadHapticsOptions & {
  maxEffectMs: number;
  settleTimeoutMs: number;
  maxPendingEffects: number;
} {
  const o = gamepadFields(input, [
    "index",
    "expectedId",
    "targetUserId",
    "connectionId",
    "environment",
    "maxEffectMs",
    "settleTimeoutMs",
    "maxPendingEffects",
  ]);
  integer(o.index, 0, 65535);
  for (const k of ["targetUserId", "connectionId"])
    if (
      typeof o[k] !== "string" ||
      !(o[k] as string).length ||
      (o[k] as string).length > 1024
    )
      throw new E("input");
  if (
    o.expectedId !== undefined &&
    (typeof o.expectedId !== "string" || o.expectedId.length > 4096)
  )
    throw new E("input");
  if (o.environment !== undefined) {
    const e = o.environment as GamepadEnvironment;
    if (
      !e ||
      typeof e.navigator?.getGamepads !== "function" ||
      typeof e.events?.addEventListener !== "function" ||
      typeof e.events.removeEventListener !== "function" ||
      typeof e.document?.addEventListener !== "function" ||
      typeof e.document.removeEventListener !== "function"
    )
      throw new E("input");
  }
  return Object.freeze({
    ...o,
    maxEffectMs: integer(o.maxEffectMs ?? 5000, 0, 60000),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1000, 1, 10000),
    maxPendingEffects: integer(o.maxPendingEffects ?? 4, 1, 64),
  }) as ReturnType<typeof gamepadOptions>;
}
function environment(e?: GamepadEnvironment): GamepadEnvironment {
  if (e) return e;
  if (
    typeof window === "undefined" ||
    typeof navigator === "undefined" ||
    typeof document === "undefined" ||
    typeof navigator.getGamepads !== "function"
  )
    throw new E("unavailable");
  return { navigator, events: window, document } as GamepadEnvironment;
}
/** Explicit discovery only;empty native slots/objects are preserved. No output or device chooser is triggered. */
export function discoverGamepads(e?: GamepadEnvironment) {
  return environment(e).navigator.getGamepads();
}
/** Own one exact ordinary Gamepad actuator. WebXR input sources use a different ownership path. */
export function connectGamepadHaptics(
  input: GamepadHapticsOptions,
  life?: AbortSignal,
): GamepadHapticsConnection {
  const o = gamepadOptions(input);
  if (life?.aborted) throw new E("aborted");
  const env = environment(o.environment),
    pad = env.navigator.getGamepads()[o.index];
  if (!pad || !pad.connected) throw new E("unavailable");
  if (
    pad.index !== o.index ||
    pad.mapping === "xr-standard" ||
    (o.expectedId !== undefined && pad.id !== o.expectedId)
  )
    throw new E("identity");
  if (env.document.visibilityState !== "visible") throw new E("unavailable");
  const actuator = pad.vibrationActuator;
  if (
    !actuator ||
    typeof actuator.playEffect !== "function" ||
    typeof actuator.reset !== "function"
  )
    throw new E("unsupported");
  let reserved = slots.get(env.navigator);
  if (!reserved) slots.set(env.navigator, (reserved = new Set()));
  if (reserved.has(o.index)) throw new E("busy");
  const source = Object.freeze({
    transport: "browser-gamepad" as const,
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    index: pad.index,
    id: pad.id,
  });
  const owner = ownHaptics<GamepadHapticResult>({
    actuator,
    maxPending: o.maxPendingEffects,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new E(code, cause),
    result,
    stop: () => actuator.reset(),
    stopAccepted: (r) => r === "complete",
    playSettled: (r) => r === "complete" || r === "preempted",
    cleanup() {
      env.events.removeEventListener("gamepaddisconnected", disconnected);
      env.events.removeEventListener("pagehide", aborted);
      env.document.removeEventListener("visibilitychange", visibility);
      life?.removeEventListener("abort", aborted);
    },
    released: () => reserved!.delete(o.index),
  });
  reserved.add(o.index);
  const check = owner.check,
    close = owner.close;
  function current() {
    check();
    const p = env.navigator.getGamepads()[o.index];
    if (
      !p ||
      !p.connected ||
      p.index !== source.index ||
      p.id !== source.id ||
      p.mapping === "xr-standard" ||
      p.vibrationActuator !== actuator
    ) {
      void close();
      throw new E("identity");
    }
    if (env.document.visibilityState !== "visible") {
      void close();
      throw new E("unavailable");
    }
    return p;
  }
  function result(r: unknown): GamepadHapticResult {
    if (
      r !== "complete" &&
      r !== "preempted" &&
      r !== "invalid-parameter" &&
      r !== "not-supported"
    )
      throw new E("native");
    return r;
  }
  function disconnected(e: Event) {
    if ((e as GamepadEvent).gamepad?.index === o.index) void close();
  }
  function visibility() {
    if (env.document.visibilityState !== "visible") void close();
  }
  function aborted() {
    void close();
  }
  try {
    env.events.addEventListener("gamepaddisconnected", disconnected);
    env.events.addEventListener("pagehide", aborted);
    env.document.addEventListener("visibilitychange", visibility);
    life?.addEventListener("abort", aborted, { once: true });
    if (life?.aborted) {
      void close();
      throw new E("aborted");
    }
  } catch (e) {
    void close();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({ gamepad: pad, actuator, navigator: env.navigator }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      const p = current(),
        effects =
          actuator.effects === undefined
            ? undefined
            : Object.freeze([...actuator.effects]);
      return Object.freeze({
        source,
        device: Object.freeze({
          index: p.index,
          id: p.id,
          connected: p.connected,
          mapping: p.mapping,
          timestamp: p.timestamp,
        }),
        actuator: Object.freeze({
          ...(actuator.type === undefined ? {} : { type: actuator.type }),
          ...(effects === undefined ? {} : { effects }),
          supportedEffects: Object.freeze(
            (effects ?? []).filter(
              (e): e is GamepadEffect =>
                e === "dual-rumble" || e === "trigger-rumble",
            ),
          ),
        }),
        limits: Object.freeze({
          maxEffectMs: o.maxEffectMs,
          settleTimeoutMs: o.settleTimeoutMs,
          maxPendingEffects: o.maxPendingEffects,
        }),
      });
    },
    async play(input: GamepadPlayRequest, signal?: AbortSignal) {
      current();
      if (signal?.aborted) throw new E("aborted");
      const request = hapticsEffectRequest(
        input,
        o.maxEffectMs,
        () => new E("input"),
      );
      if (!actuator.effects?.includes(request.effect))
        throw new E("unsupported");
      const duration = request.parameters?.duration ?? 0,
        delay = request.parameters?.startDelay ?? 0;
      try {
        const raw = await owner.play(
          () => actuator.playEffect(request.effect, request.parameters),
          duration + delay + o.settleTimeoutMs,
          signal,
        );
        return Object.freeze({
          operation: "play" as const,
          source,
          request,
          result: raw,
          raw,
        });
      } catch (e) {
        throw e instanceof E ? e : new E("native", e);
      }
    },
    async stop(signal?: AbortSignal) {
      try {
        const raw = await owner.stop(signal);
        return Object.freeze({
          operation: "stop" as const,
          source,
          result: raw,
          raw,
        });
      } catch (e) {
        throw e instanceof E ? e : new E("native", e);
      }
    },
    close,
    stats: owner.stats,
  });
}
