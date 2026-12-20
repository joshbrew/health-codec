/** Protocol fixture only;no WinRT activation or hardware. */
export function windowsInputFixture(options = {}) {
  const calls = [],
    lifetime = new AbortController();
  let session,
    sequence = 0,
    possible = false,
    lastClose;
  const state = () => ({
    platform: "windows",
    routing: "input-thread",
    threadId: 42,
    apiPresent: true,
    supported: true,
    hostActive: true,
    devicePresent: true,
    methods: [
      "waveform",
      "waveform-intensity",
      "duration",
      "play-count",
      "stop",
    ],
    currentDeviceType: 4,
    controller: options.nullController
      ? null
      : {
          id: "input-controller",
          isIntensitySupported: true,
          isPlayCountSupported: true,
          isPlayDurationSupported: true,
          isReplayPauseIntervalSupported: true,
          supportedFeedback: [
            { waveform: 4096, durationTicks: "-9223372036854775808" },
            { waveform: 65535, durationTicks: 1 },
          ],
        },
    knownWaveforms: { Click: 4096, Align: 5000 },
    ...structuredClone(options.state ?? {}),
  });
  const bridge = {
    signal: lifetime.signal,
    nativeTool() {
      return "original";
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (options.open) await options.open();
        if (session) throw Error("Already open");
        session = "windows-input-" + ++sequence;
        return { session, state: state(), nativeTimeMs: Date.now() };
      }
      if (method === "close" && lastClose?.session === r.session)
        return lastClose;
      if (!session || r.session !== session) throw { hresult: -2147483629 };
      if (method === "snapshot")
        return { session, state: state(), nativeTimeMs: Date.now() };
      if (method === "play") {
        if (options.play) await options.play(r);
        if (options.nativeError) throw options.nativeError;
        const result = options.result ?? true;
        if (result) possible = true;
        return {
          session,
          method:
            r.cue.kind === "waveform"
              ? "TrySendHapticWaveform"
              : r.cue.kind === "duration"
                ? "TrySendHapticWaveformForDuration"
                : "TrySendHapticWaveformForPlayCount",
          result,
          nativeTimeMs: Date.now(),
          ...(options.reply ?? {}),
        };
      }
      if (method === "stop") {
        const result = options.stopResult ?? true;
        if (result) possible = false;
        return {
          session,
          method: "TryStopFeedback",
          result,
          nativeTimeMs: Date.now(),
        };
      }
      if (method === "close") {
        const stopped = possible ? (options.stopResult ?? true) : null;
        if (stopped) possible = false;
        const value = {
          session,
          released: !possible,
          possibleOutput: possible,
          stopResult: stopped,
        };
        if (value.released) {
          session = undefined;
          lastClose = value;
        }
        return value;
      }
      throw Error("Unknown method");
    },
  };
  const host = {
    signal: lifetime.signal,
    appExtension() {
      return 42;
    },
    async request(method, r) {
      try {
        return { ok: true, value: await bridge.request(method, r) };
      } catch (error) {
        return { ok: false, error };
      }
    },
  };
  return {
    bridge,
    host,
    calls,
    abort() {
      lifetime.abort();
    },
  };
}
