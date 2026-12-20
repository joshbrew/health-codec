import {
  hapticsFields,
  assertHapticsSignal,
} from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import {
  AppKitFeedbackError as E,
  type AppKitFeedbackBridge,
  type AppKitFeedbackOptions,
  type AppKitFeedbackConnection,
  type AppKitFeedbackState,
} from "./appkit-types.js";
const patterns = ["generic", "alignment", "levelChange"] as const,
  times = ["default", "now", "drawCompleted"] as const;
export const appKitFeedbackFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const state = (v: AppKitFeedbackState) =>
  !!v &&
  typeof v.applicationActive === "boolean" &&
  typeof v.viewAttached === "boolean";
/** Optional active Mac UI host. Native policies/settings remain authoritative;no output probe. */
export async function connectAppKitFeedback<B extends AppKitFeedbackBridge>(
  input: AppKitFeedbackOptions<B>,
  signal?: AbortSignal,
): Promise<AppKitFeedbackConnection<B>> {
  const o = appKitFeedbackFields(input, [
      "bridge",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
    ]),
    bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new E("input");
  const budget = (v: unknown, d: number) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 60000)
      throw new E("input");
    return Number(n);
  };
  const signals = [input.signal, signal].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs: budget(o.requestTimeoutMs, 5000),
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
    validOpen: (v) =>
      !!v &&
      typeof v.session === "string" &&
      !!v.session &&
      state(v.state) &&
      !!v.capabilities &&
      v.capabilities.platform === "macos" &&
      v.capabilities.physicalOutput === "unknown" &&
      v.capabilities.physicalStop === false &&
      v.capabilities.completion === false &&
      v.capabilities.requiresHostUserAction === true &&
      v.capabilities.nativeAlignmentFilter === true &&
      Array.isArray(v.capabilities.patterns) &&
      v.capabilities.patterns.length === 3 &&
      patterns.every((p) => v.capabilities.patterns.includes(p)) &&
      Array.isArray(v.capabilities.performanceTimes) &&
      v.capabilities.performanceTimes.length === 3 &&
      times.every((t) => v.capabilities.performanceTimes.includes(t)),
    validClose: (v, s) =>
      !!v &&
      v.session === s &&
      v.released === true &&
      v.outputStop === "unsupported" &&
      typeof v.releasedAlignmentFilter === "boolean",
  });
  const c: AppKitFeedbackConnection<B> = {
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
      const r = appKitFeedbackFields(request, ["pattern", "performanceTime"]);
      if (
        !patterns.includes(r.pattern as never) ||
        !times.includes(r.performanceTime as never)
      )
        throw new E("input");
      const cue = Object.freeze({
        pattern: r.pattern,
        performanceTime: r.performanceTime,
      }) as typeof request;
      return owner.run(async (session) => {
        const raw = await bridge.request("play", { session, cue });
        if (
          !raw ||
          raw.session !== session ||
          raw.pattern !== cue.pattern ||
          raw.performanceTime !== cue.performanceTime ||
          raw.method !== "perform" ||
          raw.accepted !== true ||
          raw.userActionAuthorized !== true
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
          typeof raw.alignmentFilterAllocated !== "boolean"
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
  };
  return Object.freeze(c);
}
