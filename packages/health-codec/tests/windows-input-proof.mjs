export async function proveWindowsInput(load, loadApi, loadFixture) {
  const W = await load(),
    { createHealthApi } = await loadApi(),
    { windowsInputFixture } = await loadFixture(),
    check = (v, s) => {
      if (!v) throw Error(s);
    },
    f = windowsInputFixture(),
    bridge = W.createWindowsInputHapticsBridge(f.host);
  check(
    bridge === W.createWindowsInputHapticsBridge(f.host),
    "Canonical native host identity",
  );
  const c = await W.connectWindowsInputHaptics({ bridge });
  check(
    f.calls.length === 1 && f.calls[0].method === "open",
    "No setup output",
  );
  check(c.api.bridge.host.appExtension() === 42, "Concrete native extensions");
  for (const cue of [
    { kind: "waveform", waveform: 0, waveformFallback: 0 },
    { kind: "waveform", waveform: 65535, waveformFallback: 0, intensity: 0 },
    {
      kind: "duration",
      waveform: 1,
      waveformFallback: 0,
      intensity: 1,
      playDurationTicks: "9223372036854775807",
    },
    {
      kind: "play-count",
      waveform: 1,
      waveformFallback: 0,
      intensity: 0.5,
      playCount: 2147483647,
      replayPauseIntervalTicks: 0,
    },
  ])
    await c.play(cue);
  check(
    !Object.hasOwn(f.calls[1].request.cue, "intensity") &&
      f.calls[2].request.cue.intensity === 0,
    "Native overload/zero fidelity",
  );
  check(
    (await c.snapshot()).state.controller.supportedFeedback[0].durationTicks ===
      "-9223372036854775808",
    "Signed TimeSpan preserved",
  );
  await c.stop();
  await c.close();
  check(c.closeResult.native.released === true, "Native close acknowledgement");
  const g = windowsInputFixture({
      result: false,
      nullController: true,
      state: { devicePresent: null, currentDeviceType: 99 },
    }),
    d = createHealthApi({
      input: W.windowsInputHapticsDevice({ bridge: g.bridge }),
    }).device("input");
  check(g.calls.length === 0, "Inert factory");
  await d.start({});
  const r = await d.command("play", {
    kind: "waveform",
    waveform: 0,
    waveformFallback: 0,
  });
  check(
    r.status === "ok" && r.data.result === false,
    "Raw false is valid data",
  );
  const snapshot = await d.command("snapshot", {});
  check(
    snapshot.data.state.controller === null &&
      snapshot.data.state.currentDeviceType === 99 &&
      snapshot.data.state.devicePresent === null,
    "Native nulls/future enum",
  );
  await d.disconnect();
  return {
    fixtureOnly: true,
    windowsSdkRuntimeExecuted: false,
    physicalOutput: false,
    optionalBackendInstalled: false,
    noSetupOutput: true,
    canonicalHostIdentity: true,
    nativeExtensionsRetained: true,
    allFourOverloads: true,
    omittedIntensityDistinctFromZero: true,
    fullTimeSpanTicks: true,
    signedNativeFeedbackTicks: true,
    nativeBooleanFalsePreserved: true,
    nativeNullsAndFutureEnum: true,
    commonCommands: true,
    acknowledgedCleanup: true,
  };
}
