import { ownCueSession } from "../../local/haptics-cue-session.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import {
  vibratorFields,
  vibratorInteger as int,
  vibratorIds,
  vibratorPlay,
} from "./vibrator-request.js";
import {
  AndroidVibratorError as E,
  type AndroidVibratorBridge,
  type AndroidVibratorOptions,
  type AndroidVibratorConnection,
  type AndroidVibratorOpened,
  type AndroidVibratorCancellation,
} from "./vibrator-types.js";
import {
  validVibratorOpened as validOpen,
  cancelAck,
  dense,
  sameIds,
} from "./vibrator-profile.js";
import { frequencyRequest, presetIds } from "./envelope-request.js";
import { frequencyResponse, presetResponse } from "./envelope-response.js";
/** Opens an explicit, native-authorized owner. No output during setup and no Android/backend import. */
export async function connectAndroidVibrator<B extends AndroidVibratorBridge>(
  input: AndroidVibratorOptions<B>,
  signal?: AbortSignal,
): Promise<AndroidVibratorConnection<B>> {
  const o = vibratorFields(input, [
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
    validClose: (v, s) => cancelAck(v, s) && v.released === true,
    requestMs,
    closeMs,
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
  });
  const sdk = owner.opened.capabilities.sdkInt,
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
  const gate = (min: number) => {
    if (sdk < min) throw new E("unsupported");
  };
  return Object.freeze({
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
      const play = vibratorPlay(request, sdk, sdkFull);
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
          !int(r.nativeTimeMs)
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
    async getEffectSupport(ids, signal) {
      const own = vibratorIds(ids, false) as typeof ids;
      gate(30);
      return run(async (session) => {
        const r = await bridge.request("effectSupport", { session, ids: own });
        if (
          !r ||
          r.session !== session ||
          !sameIds(r.ids, own) ||
          !dense(r.support, own.length, (n) => int(n, 0, 2))
        )
          protocol();
        return r;
      }, signal);
    },
    async getPrimitiveSupport(ids, signal) {
      const own = vibratorIds(ids, true) as typeof ids;
      gate(30);
      return run(async (session) => {
        const r = await bridge.request("primitiveSupport", {
          session,
          ids: own,
        });
        if (
          !r ||
          r.session !== session ||
          !sameIds(r.ids, own) ||
          !dense(r.supported, own.length, (n) => typeof n === "boolean") ||
          r.individualResultsReliable !== sdk >= 31
        )
          protocol();
        return r;
      }, signal);
    },
    async getPrimitiveDurations(ids, signal) {
      const own = vibratorIds(ids, true) as typeof ids;
      gate(31);
      return run(async (session) => {
        const r = await bridge.request("primitiveDurations", {
          session,
          ids: own,
        });
        if (
          !r ||
          r.session !== session ||
          !sameIds(r.ids, own) ||
          !dense(r.durationsMs, own.length, (n) => int(n, 0, 2147483647))
        )
          protocol();
        return r;
      }, signal);
    },
    async getFrequencyProfile(request = {}, signal) {
      const own = frequencyRequest(request);
      gate(36);
      return run(async (session) => {
        const r = await bridge.request("frequencyProfile", { ...own, session });
        if (!frequencyResponse(r, session, own)) protocol();
        return r;
      }, signal);
    },
    async getPresetSupport(ids, signal) {
      const own = presetIds(ids);
      if ((sdkFull ?? 0) < 3700002) throw new E("unsupported");
      return run(async (session) => {
        const r = await bridge.request("presetSupport", { session, ids: own });
        if (!presetResponse(r, session, own)) protocol();
        return r;
      }, signal);
    },
  } satisfies AndroidVibratorConnection<B>);
}
