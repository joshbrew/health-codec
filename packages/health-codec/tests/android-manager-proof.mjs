export async function proveAndroidManager(load, api, fixture, loadDirect) {
  const {
      connectAndroidVibratorManager,
      androidVibratorManagerDevice,
      createAndroidVibratorManagerBridge,
      AndroidVibratorError,
    } = await load(),
    { createHealthApi } = await api(),
    { managerFixture } = await fixture();
  const check = (v, k) => {
      if (!v) throw Error(k);
    },
    f = managerFixture(),
    host = {
      extension: () => 42,
      async request(m, r) {
        return { ok: true, value: await f.bridge.request(m, r) };
      },
    },
    bridge = createAndroidVibratorManagerBridge(host),
    d = createHealthApi({
      motors: androidVibratorManagerDevice({ bridge }),
    }).device("motors");
  check(!f.calls.length, "inert");
  await d.start({});
  check(f.calls.length === 1, "no setup output");
  const c = d.api.connection(),
    ids = c.profile().capabilities.vibratorIds;
  check(ids.join() === "0,7", "native IDs");
  const result = await d.command("play", {
    combination: {
      kind: "parallel",
      effects: [
        { vibratorId: 7, effect: { kind: "predefined", id: 0 } },
        {
          vibratorId: 0,
          effect: { kind: "waveform", timingsMs: [0, 12], repeat: 1 },
        },
      ],
    },
    attributes: { kind: "vibration", usage: 18, flags: 0 },
  });
  check(
    result.status === "ok" &&
      result.data.vibratorIds.join() === "7,0" &&
      result.data.vendor.raw === 0,
    "ordered native receipt",
  );
  await c.play({
    combination: {
      kind: "all",
      effect: { kind: "one-shot", durationMs: 12, amplitude: -1 },
    },
  });
  check(
    (await c.getEffectSupport(0, [0, 1, 5])).support.join() === "0,1,2",
    "support codes",
  );
  check(
    (await c.getPrimitiveDurations("default", [1, 8])).durationsMs.join() ===
      "12,0",
    "native zero",
  );
  check(
    (await c.getVibratorProfile("default")).capabilities.vibratorId === -1,
    "composite ID",
  );
  check(c.api.bridge.host.extension() === 42, "concrete native host");
  check((await c.snapshot()).uptimeMs === 1234, "separate clock");
  await d.command("stop");
  check(!c.closed, "stop retains owner");
  await d.disconnect();
  check(d.api.lastCloseResult.native.released, "cancel before release");
  const old = managerFixture({ sdk: 31 }),
    legacy = await connectAndroidVibratorManager({ bridge: old.bridge });
  await legacy.play({
    combination: { kind: "all", effect: { kind: "predefined", id: 0 } },
    attributes: { kind: "vibration", usage: 18 },
  });
  await legacy.close();
  if (loadDirect)
    check(
      (await loadDirect()).AndroidVibratorError === AndroidVibratorError,
      "one canonical runtime error",
    );
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    inertRegistration: true,
    noSetupOutput: true,
    enumeratedZeroIdPreserved: true,
    orderedParallelTargets: true,
    allMotorsNativeShape: true,
    managerAttributesSdk31: true,
    nativeSupportCodesPreserved: true,
    nativeZeroDurationPreserved: true,
    defaultCompositeIdPreserved: true,
    commonCommands: true,
    concreteNativeApi: true,
    stopRetainsSession: true,
    cancelBeforeRelease: true,
    noCompletionInvented: true,
    nativeClocksSeparate: true,
    canonicalActuatorError: true,
  };
}
