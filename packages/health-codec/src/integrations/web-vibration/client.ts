import { ownHaptics } from "../../local/haptics-owner.js";
import { hapticsFields } from "../../local/haptics-request.js";
import {
  WebVibrationError as E,
  type WebVibrationNavigator,
  type WebVibrationOptions,
  type WebVibrationEnvironment,
  type WebVibrationConnection,
  type WebVibrationPattern,
  type WebVibrationRequest,
} from "./types.js";
export const vibrationFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const integer = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("input");
  return v;
};
export function vibrationOptions<N extends WebVibrationNavigator>(
  input: WebVibrationOptions<N>,
) {
  const o = vibrationFields(input, [
    "targetUserId",
    "connectionId",
    "environment",
    "maxPatternEntries",
    "maxSegmentMs",
    "maxTotalMs",
    "settleTimeoutMs",
    "maxPendingPatterns",
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (
      typeof o[k] !== "string" ||
      !(o[k] as string).length ||
      (o[k] as string).length > 1024
    )
      throw new E("input");
  if (o.environment !== undefined) {
    const e = o.environment as WebVibrationEnvironment<N>;
    if (
      !e ||
      !e.navigator ||
      typeof e.document?.addEventListener !== "function" ||
      typeof e.document.removeEventListener !== "function" ||
      typeof e.events?.addEventListener !== "function" ||
      typeof e.events.removeEventListener !== "function"
    )
      throw new E("input");
  }
  return Object.freeze({
    ...o,
    maxPatternEntries: integer(o.maxPatternEntries ?? 10, 1, 99),
    maxSegmentMs: integer(o.maxSegmentMs ?? 10000, 0, 10000),
    maxTotalMs: integer(o.maxTotalMs ?? 10000, 0, 60000),
    settleTimeoutMs: integer(o.settleTimeoutMs ?? 1000, 1, 10000),
    maxPendingPatterns: integer(o.maxPendingPatterns ?? 4, 1, 64),
  }) as WebVibrationOptions<N> & {
    maxPatternEntries: number;
    maxSegmentMs: number;
    maxTotalMs: number;
    settleTimeoutMs: number;
    maxPendingPatterns: number;
  };
}
function environment<N extends WebVibrationNavigator>(
  e?: WebVibrationEnvironment<N>,
): WebVibrationEnvironment<N> {
  if (e) return e;
  if (
    typeof window === "undefined" ||
    typeof navigator === "undefined" ||
    typeof document === "undefined"
  )
    throw new E("unavailable");
  return {
    navigator,
    document,
    events: window,
  } as unknown as WebVibrationEnvironment<N>;
}
function pattern(
  input: unknown,
  maxEntries: number,
  maxSegment: number,
  maxTotal: number,
): WebVibrationPattern {
  if (typeof input === "number") {
    integer(input, 0, maxSegment);
    if (input > maxTotal) throw new E("input");
    return input;
  }
  if (
    !Array.isArray(input) ||
    ![Array.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const length = input.length;
  if (length > maxEntries) throw new E("input");
  for (const key of Reflect.ownKeys(input)) {
    if (key === "length") continue;
    if (
      typeof key !== "string" ||
      !/^(0|[1-9][0-9]*)$/.test(key) ||
      Number(key) >= length
    )
      throw new E("input");
  }
  const values: number[] = [];
  let total = 0;
  for (let i = 0; i < length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new E("input");
    const n = integer(d.value, 0, maxSegment);
    total += n;
    if (total > maxTotal) throw new E("input");
    values.push(n);
  }
  return Object.freeze(values);
}
/** Own one explicit browser navigator vibration target. No output,activation request or probing on connect. */
export function connectWebVibration<
  N extends WebVibrationNavigator = Navigator,
>(
  input: WebVibrationOptions<N>,
  life?: AbortSignal,
): WebVibrationConnection<N> {
  const o = vibrationOptions(input);
  if (life?.aborted) throw new E("aborted");
  const env = environment(o.environment),
    nav = env.navigator,
    method = nav.vibrate;
  if (typeof method !== "function") throw new E("unsupported");
  if (env.document.visibilityState !== "visible") throw new E("unavailable");
  const source = Object.freeze({
    transport: "web-vibration" as const,
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
  });
  function result(raw: unknown) {
    if (typeof raw !== "boolean") throw new E("native");
    return raw;
  }
  const invoke = (p: WebVibrationPattern) =>
    Promise.resolve(result(method.call(nav, p)));
  const owner = ownHaptics<boolean>({
    actuator: nav,
    maxPending: o.maxPendingPatterns,
    settleMs: o.settleTimeoutMs,
    error: (code, cause) => new E(code, cause),
    result,
    stop: () => invoke(0),
    stopAccepted: (r) => r === true,
    playSettled: () => false,
    cleanup() {
      env.events.removeEventListener("pagehide", ended);
      env.document.removeEventListener("visibilitychange", visibility);
      life?.removeEventListener("abort", ended);
    },
  });
  function current() {
    owner.check();
    if (nav.vibrate !== method) {
      void owner.close();
      throw new E("identity");
    }
    if (env.document.visibilityState !== "visible") {
      void owner.close();
      throw new E("unavailable");
    }
  }
  function ended() {
    void owner.close();
  }
  function visibility() {
    if (env.document.visibilityState !== "visible") ended();
  }
  try {
    env.events.addEventListener("pagehide", ended);
    env.document.addEventListener("visibilitychange", visibility);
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
    api: Object.freeze({ navigator: nav }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile() {
      current();
      const activation = nav.userActivation?.hasBeenActive;
      return Object.freeze({
        source,
        documentVisibility: env.document.visibilityState,
        capabilities: Object.freeze({
          vibrate: true as const,
          hardwareAvailable: "unknown" as const,
          amplitudeControl: false as const,
          completionEvents: false as const,
          ...(typeof activation !== "boolean"
            ? {}
            : { stickyActivationObserved: activation }),
        }),
        limits: Object.freeze({
          maxPatternEntries: o.maxPatternEntries,
          maxSegmentMs: o.maxSegmentMs,
          maxTotalMs: o.maxTotalMs,
          settleTimeoutMs: o.settleTimeoutMs,
          maxPendingPatterns: o.maxPendingPatterns,
        }),
        referenceLimits: Object.freeze({
          w3cPatternEntries: 10 as const,
          chromiumPatternEntries: 99 as const,
          segmentMs: 10000 as const,
        }),
      });
    },
    async play(input: WebVibrationRequest, signal?: AbortSignal) {
      current();
      if (signal?.aborted) throw new E("aborted");
      const r = vibrationFields(input, ["pattern"]);
      const request = Object.freeze({
        pattern: pattern(
          r.pattern,
          o.maxPatternEntries,
          o.maxSegmentMs,
          o.maxTotalMs,
        ),
      });
      const total =
        typeof request.pattern === "number"
          ? request.pattern
          : request.pattern.reduce((n, v) => n + v, 0);
      try {
        const raw = await owner.play(
          () => invoke(request.pattern),
          total + o.settleTimeoutMs,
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
    close: owner.close,
    stats: owner.stats,
  });
}
