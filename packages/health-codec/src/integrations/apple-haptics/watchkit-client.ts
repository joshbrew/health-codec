import {
  hapticsFields,
  assertHapticsSignal,
} from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import {
  WatchKitFeedbackError as E,
  type WatchKitFeedbackOptions,
  type WatchKitFeedbackBridge,
  type WatchKitFeedbackConnection,
  type WatchKitFeedbackState,
} from "./watchkit-types.js";
const types = [
  "notification",
  "directionUp",
  "directionDown",
  "success",
  "failure",
  "retry",
  "start",
  "stop",
  "click",
  "navigationGenericManeuver",
  "navigationLeftTurn",
  "navigationRightTurn",
  "underwaterDepthPrompt",
  "underwaterDepthCriticalPrompt",
] as const;
export const watchKitFeedbackFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const state = (s: WatchKitFeedbackState) =>
  !!s &&
  ["active", "inactive", "background", "unknown"].includes(
    s.applicationState,
  ) &&
  [
    "backgroundWorkoutAllowed",
    "heartRateCollectionActive",
    "heartRateInterruptionAllowed",
  ].every(
    (k) => typeof (s as unknown as Record<string, unknown>)[k] === "boolean",
  );
const time = (v: unknown) =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
/** Optional direct/WatchConnectivity host;setup does not play output or start a workout. */
export async function connectWatchKitFeedback<B extends WatchKitFeedbackBridge>(
  input: WatchKitFeedbackOptions<B>,
  signal?: AbortSignal,
): Promise<WatchKitFeedbackConnection<B>> {
  const o = watchKitFeedbackFields(input, [
      "bridge",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
      "clock",
    ]),
    bridge = input.bridge;
  if (
    !bridge ||
    typeof bridge.request !== "function" ||
    (o.clock !== undefined && typeof o.clock !== "function")
  )
    throw new E("input");
  const budget = (v: unknown, d: number) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 60000)
      throw new E("input");
    return Number(n);
  };
  const requestMs = budget(o.requestTimeoutMs, 5000),
    signals = [input.signal, signal].filter(
      (s): s is AbortSignal => s !== undefined,
    ),
    clock = input.clock ?? Date.now;
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
    validOpen: (v) =>
      !!v &&
      typeof v.session === "string" &&
      !!v.session &&
      time(v.nativeTimeMs) &&
      state(v.state) &&
      !!v.capabilities &&
      v.capabilities.platform === "watchos" &&
      v.capabilities.physicalOutput === "unknown" &&
      v.capabilities.physicalStop === false &&
      v.capabilities.completion === false &&
      ["block-while-collecting", "host-allows-interruption"].includes(
        v.capabilities.heartRatePolicy,
      ) &&
      Number.isFinite(v.capabilities.minimumIntervalMs) &&
      v.capabilities.minimumIntervalMs >= 0 &&
      v.capabilities.minimumIntervalMs <= 60000 &&
      v.capabilities.maximumFutureDeadlineMs === 60000 &&
      Array.isArray(v.capabilities.cueTypes) &&
      v.capabilities.cueTypes.length > 0 &&
      v.capabilities.cueTypes.length <= types.length &&
      new Set(v.capabilities.cueTypes).size ===
        v.capabilities.cueTypes.length &&
      v.capabilities.cueTypes.every((t) => types.includes(t)),
    validClose: (v, s) =>
      !!v &&
      v.session === s &&
      v.released === true &&
      v.outputStop === "unsupported",
  });
  const supported = new Set(owner.opened.capabilities.cueTypes);
  const c: WatchKitFeedbackConnection<B> = {
    api: Object.freeze({ bridge, opened: owner.opened }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile: () => owner.opened,
    close: owner.close,
    async play(request, signal) {
      const r = watchKitFeedbackFields(request, ["type"]);
      if (!types.includes(r.type as never)) throw new E("input");
      if (!supported.has(r.type as never)) throw new E("unsupported");
      return owner.run(async (session) => {
        const now = clock();
        if (!time(now) || !Number.isSafeInteger(now + requestMs))
          throw new E("input");
        const raw = await bridge.request("play", {
          session,
          type: r.type as never,
          expiresAtMs: now + requestMs,
        });
        if (
          !raw ||
          raw.session !== session ||
          raw.type !== r.type ||
          raw.accepted !== true ||
          raw.method !== "play" ||
          !state(raw.state) ||
          !time(raw.nativeTimeMs)
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
    async snapshot(signal) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (
          !raw ||
          raw.session !== session ||
          !state(raw.state) ||
          !time(raw.nativeTimeMs) ||
          typeof raw.uptimeMs !== "number" ||
          !Number.isFinite(raw.uptimeMs) ||
          raw.uptimeMs < 0 ||
          (raw.lastCueUptimeMs !== undefined &&
            (typeof raw.lastCueUptimeMs !== "number" ||
              !Number.isFinite(raw.lastCueUptimeMs) ||
              raw.lastCueUptimeMs < 0 ||
              raw.lastCueUptimeMs > raw.uptimeMs))
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
  };
  return Object.freeze(c);
}
