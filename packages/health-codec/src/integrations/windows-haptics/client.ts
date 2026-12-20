import { assertHapticsSignal } from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import {
  windowsHapticsFields as fields,
  windowsHapticsPlay,
  windowsHapticsReadTicks,
  integer,
} from "./request.js";
import {
  WindowsInputHapticsError as E,
  type WindowsInputHapticsBridge,
  type WindowsInputHapticsOptions,
  type WindowsInputHapticsConnection,
  type WindowsInputHapticsState,
  type WindowsInputHapticsNativeClose,
  type WindowsInputHapticsMethod,
} from "./types.js";
const time = (v: unknown) => integer(v, 0, Number.MAX_SAFE_INTEGER),
  session = (s: unknown) =>
    typeof s === "string" && s.length > 0 && s.length <= 256;
function state(v: WindowsInputHapticsState): boolean {
  if (
    !v ||
    v.platform !== "windows" ||
    v.routing !== "input-thread" ||
    !integer(v.threadId, 1, 4294967295) ||
    !["apiPresent", "supported", "hostActive"].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === "boolean",
    ) ||
    !(v.devicePresent === null || typeof v.devicePresent === "boolean") ||
    !(
      v.currentDeviceType === null ||
      integer(v.currentDeviceType, -2147483648, 2147483647)
    ) ||
    !Array.isArray(v.methods) ||
    v.methods.length > 5 ||
    new Set(v.methods).size !== v.methods.length ||
    !v.methods.every((k) =>
      [
        "waveform",
        "waveform-intensity",
        "duration",
        "play-count",
        "stop",
      ].includes(k),
    ) ||
    !v.knownWaveforms ||
    typeof v.knownWaveforms !== "object" ||
    Array.isArray(v.knownWaveforms) ||
    Object.keys(v.knownWaveforms).length > 128 ||
    !Object.entries(v.knownWaveforms).every(
      ([k, id]) => k.length > 0 && k.length <= 128 && integer(id, 0, 65535),
    )
  )
    return false;
  if (
    !v.apiPresent &&
    (v.supported ||
      v.methods.length ||
      v.currentDeviceType !== null ||
      v.controller !== null)
  )
    return false;
  const c = v.controller;
  return (
    c === null ||
    (!!c &&
      typeof c.id === "string" &&
      c.id.length <= 4096 &&
      [
        "isIntensitySupported",
        "isPlayCountSupported",
        "isPlayDurationSupported",
        "isReplayPauseIntervalSupported",
      ].every(
        (k) =>
          typeof (c as unknown as Record<string, unknown>)[k] === "boolean",
      ) &&
      Array.isArray(c.supportedFeedback) &&
      c.supportedFeedback.length <= 4096 &&
      c.supportedFeedback.every(
        (f) =>
          !!f &&
          integer(f.waveform, 0, 65535) &&
          windowsHapticsReadTicks(f.durationTicks),
      ))
  );
}
/** Bind one native input-thread owner without triggering feedback. Windows chooses the most recent input device.
 * Does not enumerate/retarget a physical device or move the SDK manager to a background worker.
 */
export async function connectWindowsInputHaptics<
  B extends WindowsInputHapticsBridge,
>(
  input: WindowsInputHapticsOptions<B>,
  signal?: AbortSignal,
): Promise<WindowsInputHapticsConnection<B>> {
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
      if (!integer(n, 1, 60000)) throw new E("input");
      return n;
    },
    requestMs = budget(o.requestTimeoutMs, 5000),
    clock = input.clock ?? Date.now,
    signals = [input.signal, signal, bridge.signal].filter(
      (s): s is AbortSignal => s !== undefined,
    );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  let lastNativeClose: WindowsInputHapticsNativeClose | undefined;
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: async (session) =>
      (lastNativeClose = await bridge.request("close", { session })),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
    validOpen: (v) =>
      !!v && session(v.session) && state(v.state) && time(v.nativeTimeMs),
    validClose: (v, s) =>
      !!v &&
      v.session === s &&
      v.released === true &&
      v.possibleOutput === false &&
      (v.stopResult === null || v.stopResult === true),
  });
  const methods = new Set(owner.opened.state.methods),
    thread = owner.opened.state.threadId,
    available = owner.opened.state.apiPresent && owner.opened.state.supported;
  const requireMethod = (method: WindowsInputHapticsMethod) => {
    if (!available || !methods.has(method)) throw new E("unsupported");
  };
  return Object.freeze({
    api: Object.freeze({
      bridge,
      opened: owner.opened,
      get lastNativeClose() {
        return lastNativeClose;
      },
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile: () => owner.opened,
    close: owner.close,
    async play(input, signal) {
      const cue = windowsHapticsPlay(input);
      requireMethod(
        cue.kind === "waveform"
          ? Object.hasOwn(cue, "intensity")
            ? "waveform-intensity"
            : "waveform"
          : cue.kind,
      );
      const method =
        cue.kind === "waveform"
          ? "TrySendHapticWaveform"
          : cue.kind === "duration"
            ? "TrySendHapticWaveformForDuration"
            : "TrySendHapticWaveformForPlayCount";
      return owner.run(async (session) => {
        const now = clock();
        if (!time(now) || !time(now + requestMs)) throw new E("input");
        const raw = await bridge.request("play", {
          session,
          cue,
          expiresAtMs: now + requestMs,
        });
        if (
          !raw ||
          raw.session !== session ||
          raw.method !== method ||
          typeof raw.result !== "boolean" ||
          !time(raw.nativeTimeMs)
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
    async stop(signal) {
      requireMethod("stop");
      return owner.run(async (session) => {
        const raw = await bridge.request("stop", { session });
        if (
          !raw ||
          raw.session !== session ||
          raw.method !== "TryStopFeedback" ||
          typeof raw.result !== "boolean" ||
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
          raw.state.threadId !== thread ||
          !time(raw.nativeTimeMs)
        )
          throw new E("protocol");
        return raw;
      }, signal);
    },
  } satisfies WindowsInputHapticsConnection<B>);
}
