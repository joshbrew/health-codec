import { ownHaptics } from "../../local/haptics-owner.js";
import {
  hapticsFields,
  hapticsEffectRequest,
} from "../../local/haptics-request.js";
import {
  WebXrHapticsError as E,
  type WebXrHapticsKind,
  type WebXrHapticsOptions,
  type WebXrHapticSession,
  type WebXrHapticInput,
  type WebXrHapticsConnection,
  type WebXrActuator,
  type WebXrNativeResult,
  type WebXrPlayRequest,
  type WebXrPulseRequest,
  type GamepadPlayRequest,
  type WebXrPulseActuator,
  type WebXrHapticsProfile,
} from "./types.js";
import type { GamepadNativeActuator } from "../gamepad/types.js";
export const webXrFields = (value: unknown, keys: readonly string[]) =>
  hapticsFields(value, keys, () => new E("input"));
const integer = (n: unknown, min: number, max: number) => {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
};
export function webXrOptions<
  K extends WebXrHapticsKind,
  S extends WebXrHapticSession,
  I extends WebXrHapticInput,
>(kind: K, input: WebXrHapticsOptions<K, S, I>) {
  if (kind !== "pulse" && kind !== "effect") throw new E("input");
  const o = webXrFields(input, [
    "session",
    "inputSource",
    "targetUserId",
    "connectionId",
    "maxEffectMs",
    "settleTimeoutMs",
    "maxPendingEffects",
    "windowEvents",
    ...(kind === "pulse" ? ["actuatorIndex"] : []),
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (
      typeof o[k] !== "string" ||
      !(o[k] as string).length ||
      (o[k] as string).length > 1024
    )
      throw new E("input");
  if (
    !o.session ||
    typeof (o.session as S).addEventListener !== "function" ||
    typeof (o.session as S).removeEventListener !== "function" ||
    !o.inputSource ||
    typeof o.inputSource !== "object"
  )
    throw new E("input");
  if (
    o.windowEvents !== undefined &&
    (!o.windowEvents ||
      typeof (o.windowEvents as EventTarget).addEventListener !== "function" ||
      typeof (o.windowEvents as EventTarget).removeEventListener !== "function")
  )
    throw new E("input");
  if (kind === "pulse") integer(o.actuatorIndex, 0, 65535);
  return Object.freeze({
    ...o,
    maxEffectMs: integer(o.maxEffectMs ?? 5000, 0, 60000),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1000, 1, 10000),
    maxPendingEffects: integer(o.maxPendingEffects ?? 4, 1, 64),
  }) as WebXrHapticsOptions<K, S, I> & {
    maxEffectMs: number;
    settleTimeoutMs: number;
    maxPendingEffects: number;
  };
}
/** Explicit session discovery. Objects remain original;there is no handedness/first-controller auto-selection. */
export function discoverWebXrInputs<S extends WebXrHapticSession>(session: S) {
  return Array.from(session.inputSources);
}
export function connectWebXrHaptics<
  const K extends WebXrHapticsKind,
  S extends WebXrHapticSession,
  I extends WebXrHapticInput,
>(
  kind: K,
  input: WebXrHapticsOptions<K, S, I>,
  life?: AbortSignal,
): WebXrHapticsConnection<K, S, I> {
  const o = webXrOptions(kind, input);
  if (life?.aborted) throw new E("aborted");
  const session = o.session,
    selected = o.inputSource;
  if (
    session.visibilityState !== "visible" ||
    !discoverWebXrInputs(session).includes(selected)
  )
    throw new E("unavailable");
  const pad = selected.gamepad;
  if (!pad || !pad.connected) throw new E("unsupported");
  const events =
    o.windowEvents ?? (typeof window === "undefined" ? undefined : window);
  if (!events) throw new E("unavailable");
  const index =
    kind === "pulse"
      ? (o as { actuatorIndex: number }).actuatorIndex
      : undefined;
  const choose = () =>
    kind === "pulse"
      ? selected.gamepad?.hapticActuators?.[index!]
      : selected.gamepad?.vibrationActuator;
  const actuator = choose() as WebXrActuator<K> | undefined | null;
  if (
    !actuator ||
    (kind === "pulse" &&
      typeof (actuator as WebXrPulseActuator).pulse !== "function") ||
    (kind === "effect" &&
      (typeof (actuator as GamepadNativeActuator).playEffect !== "function" ||
        typeof (actuator as GamepadNativeActuator).reset !== "function"))
  )
    throw new E("unsupported");
  const source = Object.freeze({
    transport: "webxr" as const,
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    kind,
    ...(index === undefined ? {} : { actuatorIndex: index }),
  });
  function result(raw: unknown): WebXrNativeResult<K> {
    if (kind === "pulse") {
      if (typeof raw !== "boolean") throw new E("native");
    } else if (
      !["complete", "preempted", "invalid-parameter", "not-supported"].includes(
        raw as string,
      )
    )
      throw new E("native");
    return raw as WebXrNativeResult<K>;
  }
  const owner = ownHaptics<WebXrNativeResult<K>>({
    actuator,
    maxPending: o.maxPendingEffects,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new E(code, cause),
    result,
    stop: () =>
      kind === "pulse"
        ? ((actuator as WebXrPulseActuator).pulse(0, 0) as Promise<
            WebXrNativeResult<K>
          >)
        : ((actuator as GamepadNativeActuator).reset() as Promise<
            WebXrNativeResult<K>
          >),
    stopAccepted: (r) => (kind === "pulse" ? r === true : r === "complete"),
    playSettled: (r) =>
      kind === "effect" && (r === "complete" || r === "preempted"),
    cleanup() {
      session.removeEventListener("end", ended);
      session.removeEventListener("inputsourceschange", changed);
      session.removeEventListener("visibilitychange", visibility);
      events!.removeEventListener("pagehide", ended);
      life?.removeEventListener("abort", ended);
    },
  });
  function current() {
    owner.check();
    if (
      !discoverWebXrInputs(session).includes(selected) ||
      selected.gamepad !== pad ||
      !pad!.connected ||
      choose() !== actuator
    ) {
      void owner.close();
      throw new E("identity");
    }
    if (session.visibilityState !== "visible") {
      void owner.close();
      throw new E("unavailable");
    }
  }
  function ended() {
    void owner.close();
  }
  function changed(e: Event) {
    if (
      Array.from(
        (e as Event & { removed?: ArrayLike<unknown> }).removed ?? [],
      ).includes(selected)
    ) {
      ended();
      return;
    }
    try {
      current();
    } catch {
      ended();
    }
  }
  function visibility() {
    if (session.visibilityState !== "visible") ended();
  }
  try {
    session.addEventListener("end", ended);
    session.addEventListener("inputsourceschange", changed);
    session.addEventListener("visibilitychange", visibility);
    events.addEventListener("pagehide", ended);
    life?.addEventListener("abort", ended, { once: true });
    if (life?.aborted) {
      ended();
      throw new E("aborted");
    }
  } catch (e) {
    ended();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({
      session,
      inputSource: selected,
      gamepad: pad,
      actuator,
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      current();
      const a = actuator as GamepadNativeActuator,
        effects =
          kind === "effect" && a.effects !== undefined
            ? Object.freeze([...a.effects])
            : undefined;
      return Object.freeze({
        source,
        sessionVisibility: session.visibilityState,
        input: Object.freeze({
          handedness: selected.handedness,
          targetRayMode: selected.targetRayMode,
          profiles: Object.freeze([...selected.profiles]),
        }),
        gamepad: Object.freeze({
          id: pad.id,
          index: pad.index,
          connected: pad.connected,
          mapping: pad.mapping,
          timestamp: pad.timestamp,
        }),
        actuator: Object.freeze({
          kind,
          ...(a.type === undefined ? {} : { type: a.type }),
          ...(effects === undefined ? {} : { effects }),
          supportedEffects: Object.freeze(
            (effects ?? []).filter(
              (e) => e === "dual-rumble" || e === "trigger-rumble",
            ),
          ),
        }),
        limits: Object.freeze({
          maxEffectMs: o.maxEffectMs,
          settleTimeoutMs: o.settleTimeoutMs,
          maxPendingEffects: o.maxPendingEffects,
        }),
      }) as WebXrHapticsProfile<K>;
    },
    async play(input: WebXrPlayRequest<K>, signal?: AbortSignal) {
      current();
      if (signal?.aborted) throw new E("aborted");
      let request: WebXrPlayRequest<K>,
        duration: number,
        call: () => Promise<WebXrNativeResult<K>>;
      if (kind === "pulse") {
        const p = webXrFields(input, ["value", "duration"]);
        if (
          typeof p.value !== "number" ||
          !Number.isFinite(p.value) ||
          p.value < 0 ||
          p.value > 1 ||
          typeof p.duration !== "number" ||
          !Number.isFinite(p.duration) ||
          p.duration < 0 ||
          p.duration > o.maxEffectMs
        )
          throw new E("input");
        const r = Object.freeze({ value: p.value, duration: p.duration });
        request = r as WebXrPlayRequest<K>;
        duration = r.duration;
        call = () =>
          (actuator as WebXrPulseActuator).pulse(
            r.value,
            r.duration,
          ) as Promise<WebXrNativeResult<K>>;
      } else {
        const r = hapticsEffectRequest(
          input,
          o.maxEffectMs,
          () => new E("input"),
        );
        if (!(actuator as GamepadNativeActuator).effects?.includes(r.effect))
          throw new E("unsupported");
        request = r as WebXrPlayRequest<K>;
        duration =
          (r.parameters?.duration ?? 0) + (r.parameters?.startDelay ?? 0);
        call = () =>
          (actuator as GamepadNativeActuator).playEffect(
            r.effect,
            r.parameters,
          ) as Promise<WebXrNativeResult<K>>;
      }
      try {
        const raw = await owner.play(
          call,
          duration + o.settleTimeoutMs,
          signal,
        );
        return Object.freeze({
          operation: "play" as const,
          source,
          kind,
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
          kind,
          result: raw,
          raw,
        });
      } catch (e) {
        throw e instanceof E ? e : new E("native", e);
      }
    },
    close: owner.close,
    stats: owner.stats,
  });
}
