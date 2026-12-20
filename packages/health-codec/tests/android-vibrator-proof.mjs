export async function proveAndroidVibrator(load, api, fixture) {
  const {
      connectAndroidVibrator,
      androidVibratorDevice,
      createAndroidVibratorBridge,
    } = await load(),
    { createHealthApi } = await api(),
    { vibratorFixture } = await fixture(),
    f = vibratorFixture(),
    host = {
      extension: () => 42,
      async request(m, r) {
        return { ok: true, value: await f.bridge.request(m, r) };
      },
    },
    bridge = createAndroidVibratorBridge(host),
    d = createHealthApi({ motor: androidVibratorDevice({ bridge }) }).device(
      "motor",
    );
  const check = (v, k) => {
    if (!v) throw Error(k);
  };
  check(f.calls.length === 0, "registration inert");
  await d.start({});
  check(
    f.calls.length === 1 && f.calls[0].method === "open",
    "setup without output",
  );
  for (const effect of [
    { kind: "one-shot", durationMs: 20, amplitude: -1 },
    { kind: "waveform", timingsMs: [0, 20, 10, 20], repeat: 1 },
    { kind: "waveform", timingsMs: [10, 10], amplitudes: [0, 128] },
    ...[0, 1, 2, 5].map((id) => ({ kind: "predefined", id })),
    {
      kind: "composition",
      primitives: Array.from({ length: 8 }, (_, i) => ({
        id: i + 1,
        scale: 0.5,
        delayMs: 0,
      })),
    },
    { kind: "composition", primitives: [{ id: 1, delayType: 1, delayMs: 12 }] },
    {
      kind: "repeating",
      effect: { kind: "one-shot", durationMs: 5, amplitude: 10 },
      preamble: { kind: "predefined", id: 0 },
    },
  ]) {
    const r = await d.command("play", { effect });
    check(
      r.status === "ok" &&
        r.data.completion === "unobserved" &&
        r.data.vendor.raw === 0,
      "native receipt",
    );
  }
  const c = d.api.connection();
  check(c.api.bridge.host.extension() === 42, "concrete native API");
  const support = await c.getEffectSupport([0, 1, 5]);
  check(support.support.join() === "0,1,2", "support preserved");
  check(
    (await c.getPrimitiveDurations([1, 8])).durationsMs.join() === "12,0",
    "zero duration preserved",
  );
  check((await c.snapshot()).uptimeMs === 1234, "native clock");
  check(
    (await d.command("stop")).status === "ok" && !c.closed,
    "stop retains session",
  );
  await d.disconnect();
  check(d.api.lastCloseResult.native.released, "cancel before release");
  const old = vibratorFixture({ sdk: 30 }),
    oldSession = await connectAndroidVibrator({ bridge: old.bridge });
  check(
    (await oldSession.getPrimitiveSupport([1, 7])).individualResultsReliable ===
      false,
    "Android30 caveat",
  );
  await oldSession.close();
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    inertRegistration: true,
    noSetupOutput: true,
    allSelectedEffectShapes: true,
    nativeSupportCodesPreserved: true,
    android30ReliabilityPreserved: true,
    nativeZeroDurationPreserved: true,
    commonCommands: true,
    concreteNativeApi: true,
    stopRetainsSession: true,
    cancelBeforeRelease: true,
    noCompletionInvented: true,
    nativeClocksSeparate: true,
  };
}
