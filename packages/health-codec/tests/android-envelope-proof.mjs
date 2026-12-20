export async function proveAndroidEnvelope(direct, manager, api, fixture) {
  const D = await direct(),
    M = await manager(),
    { createHealthApi } = await api(),
    { envelopeFixture, basicEnvelope, waveformEnvelope, timeline } =
      await fixture();
  const check = (v, k) => {
      if (!v) throw Error(k);
    },
    f = envelopeFixture(),
    c = await D.connectAndroidVibrator({ bridge: f.bridge });
  check(
    f.calls.length === 1 && c.profile().capabilities.sdkIntFull === 3700002,
    "minor SDK",
  );
  for (const effect of [
    basicEnvelope(),
    waveformEnvelope(),
    timeline(),
    { kind: "repeating", effect: basicEnvelope() },
  ])
    await c.play({ effect });
  const hardware = await c.getFrequencyProfile({
    frequenciesHz: [150, 999, 150],
    minimumOutputAccelerationsGs: [0.5, 99],
  });
  check(
    hardware.resonantFrequencyHz === "NaN" && hardware.qFactor === "Infinity",
    "native floats",
  );
  check(
    hardware.profile.samples.map((v) => v.frequencyHz).join() === "150,999,150",
    "ordered native samples",
  );
  check(
    hardware.profile.ranges[1].frequencyRangeHz === null,
    "unreachable native range",
  );
  const presets = await c.getPresetSupport([1, 8, 1]);
  check(
    presets.presets[0].duration.nano === 12345678 &&
      !Object.hasOwn(presets.presets[1], "duration"),
    "native Duration",
  );
  await c.close();
  const g = envelopeFixture({ manager: true }),
    d = createHealthApi({
      motors: M.androidVibratorManagerDevice({ bridge: g.bridge }),
    }).device("motors");
  check(!g.calls.length, "inert");
  await d.start({});
  await d.command("play", {
    combination: {
      kind: "parallel",
      effects: [
        { vibratorId: 0, effect: timeline() },
        {
          vibratorId: 7,
          effect: {
            kind: "timeline",
            elements: [
              {
                kind: "envelope",
                startTimeMs: 0,
                envelope: waveformEnvelope(),
              },
            ],
          },
        },
      ],
    },
  });
  const r = await d.command("frequencyProfile", {
    vibratorId: "default",
    frequenciesHz: [150],
  });
  check(r.status === "ok" && r.data.vibratorId === "default", "target query");
  check(
    (await d.command("presetSupport", { vibratorId: 0, ids: [1, 8] }))
      .status === "ok",
    "common preset",
  );
  await d.disconnect();
  const n = envelopeFixture({ profileNull: true }),
    none = await D.connectAndroidVibrator({ bridge: n.bridge });
  check((await none.getFrequencyProfile()).profile === null, "native null");
  await none.close();
  check(D.AndroidVibratorError === M.AndroidVibratorError, "canonical error");
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    noSetupOutput: true,
    minorSdk372: true,
    bothEnvelopeShapes: true,
    allTimelineBuilderMethods: true,
    nativeRepeatingEnvelope: true,
    orderedFrequencySamples: true,
    nativeNaNInfinityPreserved: true,
    nativeNullRangePreserved: true,
    nativeNullProfilePreserved: true,
    nativeDurationNanosPreserved: true,
    unsupportedPresetDurationOmitted: true,
    commonCommands: true,
    managerTargetQueries: true,
    sharedCanonicalError: true,
    noCompletionInvented: true,
  };
}
