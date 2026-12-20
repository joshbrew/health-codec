/** Protocol fixture, not an Android SDK emulator or physical motor. */
export function vibratorFixture({
  sdk = 37,
  sdkFull = sdk * 100000,
  clock = Date.now,
} = {}) {
  const calls = [];
  let session,
    serial = 0,
    lastClose;
  const capabilities = () => ({
    platform: "android",
    sdkInt: sdk,
    ...(sdk >= 36 ? { sdkIntFull: sdkFull } : {}),
    ...(sdk >= 34 ? { resonantFrequencyHz: "NaN", qFactor: "NaN" } : {}),
    watchDevice: true,
    hasVibrator: true,
    hasAmplitudeControl: false,
    vibratePermissionGranted: true,
    ...(sdk >= 31 ? { vibratorId: -1 } : {}),
    effectSupportQuery: sdk >= 30,
    primitiveSupportQuery: sdk >= 30,
    individualPrimitiveSupportReliable: sdk >= 31,
    primitiveDurationsQuery: sdk >= 31,
    vibrationAttributes: sdk >= 33,
    relativePrimitiveDelays: sdk >= 36,
    repeatingEffects: sdk >= 36,
    envelopeEffects: sdk >= 36,
    frequencyProfileQuery: sdk >= 36,
    timelineEffects: sdk >= 36 && sdkFull >= 3700002,
    presetQueries: sdk >= 36 && sdkFull >= 3700002,
    maxEnvelopeControlPoints: 256,
    maxEffectDepth: 8,
    maxEffectEntries: 8192,
    completion: false,
    physicalOutput: "unknown",
    maximumFutureDeadlineMs: 60000,
    maxWaveformEntries: 4096,
    maxCompositionPrimitives: 256,
    maxSupportIds: 64,
  });
  const bridge = {
    extension: () => "native-extension",
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (session) throw Error("busy");
        session = "vibrator-" + ++serial;
        return {
          session,
          capabilities: capabilities(),
          hostActive: true,
          nativeTimeMs: clock(),
        };
      }
      if (method === "close" && lastClose?.session === r.session)
        return lastClose;
      if (r.session !== session) throw Error("stale");
      switch (method) {
        case "play":
          if (r.expiresAtMs <= clock()) throw { code: 8 };
          return {
            session,
            method: "vibrate",
            accepted: true,
            completion: "unobserved",
            nativeTimeMs: clock(),
            vendor: { raw: 0 },
          };
        case "stop":
          return {
            session,
            method: "cancel",
            cancelRequested: true,
            nativeTimeMs: clock(),
          };
        case "close":
          lastClose = {
            session,
            method: "cancel",
            cancelRequested: true,
            released: true,
            nativeTimeMs: clock(),
          };
          session = undefined;
          return lastClose;
        case "snapshot":
          return {
            session,
            capabilities: capabilities(),
            hostActive: true,
            nativeTimeMs: clock(),
            uptimeMs: 1234,
          };
        case "effectSupport":
          return {
            session,
            ids: r.ids,
            support: r.ids.map((id) => (id === 0 ? 0 : id === 1 ? 1 : 2)),
          };
        case "primitiveSupport":
          return {
            session,
            ids: r.ids,
            supported: r.ids.map((id) => id !== 8),
            individualResultsReliable: sdk >= 31,
          };
        case "primitiveDurations":
          return {
            session,
            ids: r.ids,
            durationsMs: r.ids.map((id) => (id === 8 ? 0 : 12)),
          };
        default:
          throw Error("unknown");
      }
    },
  };
  return { bridge, calls };
}
