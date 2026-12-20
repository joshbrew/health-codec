export async function proveWebVibration(load, common, fixture) {
  const { connectWebVibration, webVibrationDevice } = await load(),
    { createHealthApi } = await common(),
    { vibrationFixture } = await fixture(),
    check = (v, n) => {
      if (!v) throw Error(n);
    };
  const f = vibrationFixture(),
    d = webVibrationDevice(f.options);
  check(f.calls.length === 0 && f.listeners === 0, "inert");
  const h = createHealthApi({ phone: d }).device("phone");
  await h.start({});
  check(f.calls.length === 0, "silent setup");
  const p = await h.getProfile();
  check(
    p.status === "ok" &&
      p.raw === f.navigator &&
      p.data.profile.capabilities.hardwareAvailable === "unknown",
    "raw profile",
  );
  check(
    p.data.profile.referenceLimits.w3cPatternEntries === 10 &&
      p.data.profile.referenceLimits.chromiumPatternEntries === 99,
    "limits",
  );
  const pattern = [10, 0, 20, 30],
    r = await h.command("play", { pattern });
  check(
    r.status === "ok" &&
      r.data.raw === true &&
      r.data.request.pattern.join(",") === pattern.join(","),
    "native pattern/result",
  );
  check(
    h.api.connection().stats().ownedEffectMayBeActive === true,
    "not completion",
  );
  await h.command("stop");
  await h.disconnect();
  check(
    f.calls.at(-1).pattern === 0 &&
      h.api.lastCloseResult.forced === false &&
      f.listeners === 0,
    "owned cleanup",
  );
  const denied = vibrationFixture({ vibrate: () => false }),
    c = connectWebVibration(denied.options);
  check((await c.play({ pattern: 1 })).raw === false, "native false");
  const close = await c.close();
  check(close.forced === true && close.reset === false, "false cancellation");
  return {
    inertRegistration: true,
    setupHasNoOutput: true,
    patternsAndTrailingPausePreserved: true,
    nativeBooleanNotCompletion: true,
    rawNavigatorAndCapabilities: true,
    referenceLimitsSeparate: true,
    explicitZeroCancellation: true,
    ownedCleanup: true,
    optionalBackendsInstalled: false,
    physicalVibration: false,
  };
}
