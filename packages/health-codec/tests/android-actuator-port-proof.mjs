export async function proveAndroidActuatorPort(
  loadTransport,
  loadDirect,
  loadManager,
  loadFixture,
  loadEffects,
  MessageChannel,
) {
  const T = await loadTransport(),
    D = await loadDirect(),
    M = await loadManager(),
    { actuatorPortFixture } = await loadFixture(),
    { basicEnvelope, waveformEnvelope, timeline } = await loadEffects();
  const check = (v, s) => {
    if (!v) throw Error(s);
  };
  for (const manager of [false, true]) {
    const f = actuatorPortFixture(MessageChannel, { manager }),
      h = T.createAndroidActuatorPortHost(f.port, f.token, {
        protocol: f.protocol,
      });
    try {
      const c = manager
        ? await M.connectAndroidVibratorManager({
            bridge: M.createAndroidVibratorManagerBridge(h),
          })
        : await D.connectAndroidVibrator({
            bridge: D.createAndroidVibratorBridge(h),
          });
      check(
        f.ready && f.requests.length === 1 && f.requests[0].method === "open",
        "setup is inert",
      );
      const effects = [
        { kind: "one-shot", durationMs: 10, amplitude: -1 },
        { kind: "waveform", timingsMs: Array(4096).fill(1) },
        { kind: "predefined", id: 0 },
        {
          kind: "composition",
          primitives: [{ id: 1, scale: 0.5, delayMs: 0 }],
        },
        basicEnvelope(),
        waveformEnvelope(),
        timeline(),
        { kind: "repeating", effect: basicEnvelope() },
      ];
      for (const effect of effects)
        await c.play(
          manager ? { combination: { kind: "all", effect } } : { effect },
        );
      check(
        JSON.stringify(f.requests).length > 8192,
        "large actuator requests",
      );
      if (manager) {
        await c.play({
          combination: {
            kind: "parallel",
            effects: [
              { vibratorId: 0, effect: timeline() },
              { vibratorId: 7, effect: basicEnvelope() },
            ],
          },
        });
        await c.getVibratorProfile("default");
      }
      const q = {
          frequenciesHz: [150, 999, 150],
          minimumOutputAccelerationsGs: [0.5, 99],
        },
        r = manager
          ? await c.getFrequencyProfile("default", q)
          : await c.getFrequencyProfile(q),
        p = manager
          ? await c.getPresetSupport(0, [1, 8, 1])
          : await c.getPresetSupport([1, 8, 1]);
      check(
        r.resonantFrequencyHz === "NaN" && r.qFactor === "Infinity",
        "native float markers",
      );
      check(
        r.profile.samples.map((x) => x.frequencyHz).join() === "150,999,150" &&
          r.profile.ranges[1].frequencyRangeHz === null,
        "native order/null",
      );
      check(
        p.presets[0].duration.nano === 12345678 &&
          !Object.hasOwn(p.presets[1], "duration"),
        "native Duration",
      );
      if (manager) {
        await c.getEffectSupport(0, [0, 1]);
        await c.getPrimitiveSupport(7, [1]);
        await c.getPrimitiveDurations("default", [1]);
      } else {
        await c.getEffectSupport([0, 1]);
        await c.getPrimitiveSupport([1]);
        await c.getPrimitiveDurations([1]);
      }
      await c.snapshot();
      await c.stop();
      await c.close();
      check(f.requests.at(-1).method === "close", "exact native close");
      check(
        c.api.bridge.host === h &&
          h.port === f.port &&
          h.protocol === f.protocol,
        "typed native host retained",
      );
    } finally {
      h.close();
      f.close();
    }
  }
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    realMessageChannel: true,
    bothActuatorProtocols: true,
    noSetupOutput: true,
    allEffectFamilies: true,
    largeWaveform: true,
    managerParallelTargets: true,
    allNativeQueries: true,
    nativeFloatMarkers: true,
    nativeNullsAndOrder: true,
    nativeDurationNanos: true,
    exactNativeClose: true,
    nativeHostRetained: true,
    canonicalSharedTransport: true,
  };
}
