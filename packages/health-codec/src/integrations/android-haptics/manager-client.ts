import { ownCueSession } from "../../local/haptics-cue-session.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import { AndroidVibratorError as E } from "./vibrator-types.js";
import {
  vibratorFields as fields,
  vibratorInteger as int,
  vibratorIds,
} from "./vibrator-request.js";
import {
  validVibratorCapabilities,
  dense,
  sameIds,
  cancelAck,
} from "./vibrator-profile.js";
import { managerPlay, managerTarget } from "./manager-request.js";
import { frequencyRequest, presetIds } from "./envelope-request.js";
import {
  fullSdk,
  frequencyResponse,
  presetResponse,
} from "./envelope-response.js";
import type {
  AndroidVibratorManagerOpened,
  AndroidVibratorManagerOptions,
  AndroidVibratorManagerBridge,
  AndroidVibratorManagerConnection,
} from "./manager-types.js";
function validOpen(v: AndroidVibratorManagerOpened): boolean {
  const c = v?.capabilities;
  return (
    !!v &&
    typeof v.session === "string" &&
    v.session.length > 0 &&
    int(v.nativeTimeMs) &&
    typeof v.hostActive === "boolean" &&
    !!c &&
    c.platform === "android" &&
    int(c.sdkInt, 31, 2147483647) &&
    fullSdk(c.sdkInt, c.sdkIntFull) &&
    typeof c.watchDevice === "boolean" &&
    typeof c.vibratePermissionGranted === "boolean" &&
    Array.isArray(c.vibratorIds) &&
    c.vibratorIds.length <= 64 &&
    dense(c.vibratorIds, c.vibratorIds.length, (n) => int(n, 0, 2147483647)) &&
    new Set(c.vibratorIds).size === c.vibratorIds.length &&
    dense(c.vibrators, c.vibratorIds.length, (row, i) => {
      const r = row as (typeof c.vibrators)[number];
      return (
        !!r &&
        r.id === c.vibratorIds[i] &&
        validVibratorCapabilities(r.capabilities) &&
        r.capabilities.sdkInt === c.sdkInt &&
        r.capabilities.sdkIntFull === c.sdkIntFull
      );
    }) &&
    validVibratorCapabilities(c.defaultVibrator) &&
    c.defaultVibrator.sdkInt === c.sdkInt &&
    c.defaultVibrator.sdkIntFull === c.sdkIntFull &&
    c.vibrationAttributes === true &&
    c.maxTargets === 64 &&
    c.maxTotalEffectEntries === 8192 &&
    c.maximumFutureDeadlineMs === 60000 &&
    c.completion === false &&
    c.physicalOutput === "unknown"
  );
}
/** Explicit manager owner, no SDK or native transport installed. Opening discovers targets without output. */
export async function connectAndroidVibratorManager<
  B extends AndroidVibratorManagerBridge,
>(
  input: AndroidVibratorManagerOptions<B>,
  signal?: AbortSignal,
): Promise<AndroidVibratorManagerConnection<B>> {
  const o = fields(input, [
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
      if (!int(n, 1, 60000)) throw new E("input");
      return n;
    },
    requestMs = budget(o.requestTimeoutMs, 5000),
    closeMs = budget(o.closeTimeoutMs, 2000),
    clock = input.clock ?? Date.now,
    signals = [input.signal, signal, bridge.signal].filter(
      (s): s is AbortSignal => s !== undefined,
    );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    validOpen,
    validClose: (r, s) => cancelAck(r, s) && r.released === true,
    requestMs,
    closeMs,
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
  });
  const ids = Object.freeze([...owner.opened.capabilities.vibratorIds]),
    sdk = owner.opened.capabilities.sdkInt,
    sdkFull = owner.opened.capabilities.sdkIntFull;
  function protocol(): never {
    throw new E("protocol");
  }
  async function run<T>(
    fn: (session: string) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    try {
      return await owner.run(fn, signal);
    } catch (e) {
      if (e instanceof E && e.code === "protocol") void owner.close();
      throw e;
    }
  }
  return Object.freeze({
    api: Object.freeze({ bridge, opened: owner.opened }),
    profile: () => owner.opened,
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    close: owner.close,
    async play(request, signal) {
      const play = managerPlay(request, sdk, ids, sdkFull),
        selected =
          play.combination.kind === "all"
            ? ids
            : play.combination.effects.map((e) => e.vibratorId);
      return run(async (session) => {
        const now = clock();
        if (!int(now) || !int(now + requestMs)) throw new E("input");
        const r = await bridge.request("play", {
          ...play,
          session,
          expiresAtMs: now + requestMs,
        });
        if (
          !r ||
          r.session !== session ||
          r.method !== "vibrate" ||
          r.accepted !== true ||
          r.completion !== "unobserved" ||
          !int(r.nativeTimeMs) ||
          r.kind !== play.combination.kind ||
          !sameIds(r.vibratorIds, selected)
        )
          protocol();
        return r;
      }, signal);
    },
    async stop(signal) {
      return run(async (session) => {
        const r = await bridge.request("stop", { session });
        if (!cancelAck(r, session)) protocol();
        return r;
      }, signal);
    },
    async snapshot(signal) {
      return run(async (session) => {
        const r = await bridge.request("snapshot", { session });
        if (
          !validOpen(r) ||
          r.session !== session ||
          r.capabilities.sdkInt !== sdk ||
          r.capabilities.sdkIntFull !== sdkFull ||
          !int(r.uptimeMs)
        )
          protocol();
        return r;
      }, signal);
    },
    async getVibratorProfile(target, signal) {
      const vibratorId = managerTarget(target, ids);
      return run(async (session) => {
        const r = await bridge.request("targetProfile", {
          session,
          vibratorId,
        });
        if (
          !r ||
          r.session !== session ||
          r.vibratorId !== vibratorId ||
          !validVibratorCapabilities(r.capabilities) ||
          r.capabilities.sdkInt !== sdk ||
          r.capabilities.sdkIntFull !== sdkFull ||
          !int(r.nativeTimeMs)
        )
          protocol();
        return r;
      }, signal);
    },
    async getEffectSupport(target, requested, signal) {
      const vibratorId = managerTarget(target, ids),
        own = vibratorIds(requested, false) as typeof requested;
      return run(async (session) => {
        const r = await bridge.request("effectSupport", {
          session,
          vibratorId,
          ids: own,
        });
        if (
          !r ||
          r.session !== session ||
          r.vibratorId !== vibratorId ||
          !sameIds(r.ids, own) ||
          !dense(r.support, own.length, (n) => int(n, 0, 2))
        )
          protocol();
        return r;
      }, signal);
    },
    async getPrimitiveSupport(target, requested, signal) {
      const vibratorId = managerTarget(target, ids),
        own = vibratorIds(requested, true) as typeof requested;
      return run(async (session) => {
        const r = await bridge.request("primitiveSupport", {
          session,
          vibratorId,
          ids: own,
        });
        if (
          !r ||
          r.session !== session ||
          r.vibratorId !== vibratorId ||
          !sameIds(r.ids, own) ||
          !dense(r.supported, own.length, (n) => typeof n === "boolean") ||
          r.individualResultsReliable !== true
        )
          protocol();
        return r;
      }, signal);
    },
    async getPrimitiveDurations(target, requested, signal) {
      const vibratorId = managerTarget(target, ids),
        own = vibratorIds(requested, true) as typeof requested;
      return run(async (session) => {
        const r = await bridge.request("primitiveDurations", {
          session,
          vibratorId,
          ids: own,
        });
        if (
          !r ||
          r.session !== session ||
          r.vibratorId !== vibratorId ||
          !sameIds(r.ids, own) ||
          !dense(r.durationsMs, own.length, (n) => int(n, 0, 2147483647))
        )
          protocol();
        return r;
      }, signal);
    },
    async getFrequencyProfile(target, request = {}, signal) {
      const vibratorId = managerTarget(target, ids),
        own = frequencyRequest(request);
      if (sdk < 36) throw new E("unsupported");
      return run(async (session) => {
        const r = await bridge.request("frequencyProfile", {
          ...own,
          session,
          vibratorId,
        });
        if (!frequencyResponse(r, session, own) || r.vibratorId !== vibratorId)
          protocol();
        return r;
      }, signal);
    },
    async getPresetSupport(target, requested, signal) {
      const vibratorId = managerTarget(target, ids),
        own = presetIds(requested);
      if ((sdkFull ?? 0) < 3700002) throw new E("unsupported");
      return run(async (session) => {
        const r = await bridge.request("presetSupport", {
          session,
          vibratorId,
          ids: own,
        });
        if (!presetResponse(r, session, own) || r.vibratorId !== vibratorId)
          protocol();
        return r;
      }, signal);
    },
  } satisfies AndroidVibratorManagerConnection<B>);
}
