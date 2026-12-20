import {
  hapticsFields,
  assertHapticsSignal,
} from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import { androidViewFeedbackConstants } from "./view-catalog.js";
import {
  AndroidViewFeedbackError as E,
  type AndroidViewFeedbackBridge,
  type AndroidViewFeedbackOptions,
  type AndroidViewFeedbackConnection,
  type AndroidViewFeedbackState,
  type AndroidViewFeedbackConstant,
} from "./view-types.js";
export const androidViewFeedbackFields = (
  v: unknown,
  keys: readonly string[],
) => hapticsFields(v, keys, () => new E("input"));
const state = (v: AndroidViewFeedbackState) =>
  !!v &&
  [
    "hostActive",
    "viewAttached",
    "shown",
    "windowVisible",
    "windowFocused",
    "hapticFeedbackEnabled",
  ].every(
    (k) => typeof (v as unknown as Record<string, unknown>)[k] === "boolean",
  );
/** Explicit Android/Wear native UI host. Setup owns a session without dispatching a cue. */
export async function connectAndroidViewFeedback<
  B extends AndroidViewFeedbackBridge,
>(
  input: AndroidViewFeedbackOptions<B>,
  signal?: AbortSignal,
): Promise<AndroidViewFeedbackConnection<B>> {
  const o = androidViewFeedbackFields(input, [
      "bridge",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
      "clock",
    ]),
    bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new E("input");
  if (o.clock !== undefined && typeof o.clock !== "function")
    throw new E("input");
  const clock = input.clock ?? Date.now,
    time = (n: unknown) =>
      typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  const budget = (v: unknown, d: number) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 60000)
      throw new E("input");
    return Number(n);
  };
  const signals = [input.signal, signal, bridge.signal].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  const requestMs = budget(o.requestTimeoutMs, 5000);
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
    validOpen: (v) => {
      if (
        !v ||
        !v.session ||
        typeof v.session !== "string" ||
        !state(v.state) ||
        !v.capabilities ||
        !time(v.nativeTimeMs)
      )
        return false;
      const c = v.capabilities;
      return (
        c.platform === "android" &&
        typeof c.watchDevice === "boolean" &&
        Number.isSafeInteger(c.sdkInt) &&
        c.sdkInt >= 26 &&
        c.physicalOutput === "unknown" &&
        c.physicalStop === false &&
        c.completion === false &&
        c.requiresHostUserAction === true &&
        c.maxPendingRequests === 16 &&
        c.maximumFutureDeadlineMs === 60000 &&
        Array.isArray(c.constants) &&
        c.constants.length <= androidViewFeedbackConstants.length &&
        new Set(c.constants.map((r) => r?.name)).size === c.constants.length &&
        c.constants.every(
          (r: AndroidViewFeedbackConstant) =>
            !!r &&
            androidViewFeedbackConstants.some(
              (k) =>
                k.name === r.name &&
                k.id === r.id &&
                k.minSdk === r.minSdk &&
                k.minSdk <= c.sdkInt,
            ),
        ) &&
        androidViewFeedbackConstants
          .filter((k) => k.minSdk <= c.sdkInt)
          .every((k) => c.constants.some((r) => r.name === k.name))
      );
    },
    validClose: (v, s) =>
      !!v &&
      v.session === s &&
      v.released === true &&
      v.outputStop === "unsupported",
  });
  // Native output stays raw;private capability gates cannot be expanded by editing exposed metadata.
  const constants = new Map(
    owner.opened.capabilities.constants.map((r) => [
      r.name,
      Object.freeze({ ...r }),
    ]),
  );
  const connection: AndroidViewFeedbackConnection<B> = {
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
      const r = androidViewFeedbackFields(request, ["type", "flags"]);
      if (
        !androidViewFeedbackConstants.some((k) => k.name === r.type) ||
        (Object.hasOwn(r, "flags") &&
          (!Number.isInteger(r.flags) ||
            Number(r.flags) < 0 ||
            Number(r.flags) > 3))
      )
        throw new E("input");
      const descriptor = constants.get(r.type as never);
      if (!descriptor) throw new E("unsupported");
      const cue: typeof request = Object.freeze({
        type: descriptor.name,
        ...(Object.hasOwn(r, "flags")
          ? { flags: r.flags as 0 | 1 | 2 | 3 }
          : {}),
      });
      return owner.run(async (session) => {
        const now = clock();
        if (!time(now) || !Number.isSafeInteger(now + requestMs))
          throw new E("input");
        const raw = await bridge.request("play", {
          session,
          cue,
          expiresAtMs: now + requestMs,
        });
        if (
          !raw ||
          raw.session !== session ||
          raw.type !== cue.type ||
          raw.id !== descriptor.id ||
          raw.flags !== (cue.flags ?? 0) ||
          raw.method !== "performHapticFeedback" ||
          typeof raw.performed !== "boolean" ||
          raw.userActionAuthorized !== true ||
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
          !time(raw.uptimeMs)
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
  };
  return Object.freeze(connection);
}
