export async function proveAndroidView(load, loadApi, loadFixture) {
  const {
      connectAndroidViewFeedback,
      androidViewFeedbackDevice,
      androidViewFeedbackConstants,
      createAndroidViewFeedbackBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { androidViewFixture } = await loadFixture();
  const check = (v, s) => {
      if (!v) throw Error(s);
    },
    f = androidViewFixture(androidViewFeedbackConstants),
    definition = androidViewFeedbackDevice({ bridge: f.bridge });
  check(f.calls.length === 0, "inert registration");
  const h = createHealthApi({ view: definition }).device("view");
  await h.start({});
  check(
    f.calls.length === 1 && f.calls[0].method === "open" && f.policyCalls === 0,
    "no output/policy on setup",
  );
  for (const d of androidViewFeedbackConstants) {
    const r = await h.command("play", { type: d.name });
    check(
      r.status === "ok" &&
        r.data.id === d.id &&
        r.data.type === d.name &&
        r.data.flags === 0,
      "native names/IDs",
    );
    if (d.name === "NO_HAPTICS")
      check(r.data.performed === false, "false is raw SDK result");
  }
  const r = await h.command("play", { type: "LONG_PRESS", flags: 0 });
  check(r.status === "ok" && r.data.id === 0, "zero preserved");
  const profile = await h.getProfile();
  const snapshot = await h.command("snapshot", {});
  check(
    snapshot.status === "ok" &&
      Number.isSafeInteger(snapshot.data.nativeTimeMs) &&
      snapshot.data.uptimeMs === 1234,
    "native clocks retained",
  );
  check(
    f.calls
      .filter((c) => c.method === "play")
      .every((c) => Number.isSafeInteger(c.request.expiresAtMs)),
    "receiver deadlines",
  );
  check(
    profile.status === "ok" &&
      profile.data.profile.capabilities.physicalOutput === "unknown",
    "unknown output",
  );
  check(
    h.api.connection().api.bridge.nativeExtension() === "android-view",
    "raw bridge extension",
  );
  await h.disconnect();
  check(
    h.api.lastCloseResult.native.outputStop === "unsupported",
    "no invented stop",
  );
  const fixture = androidViewFixture(androidViewFeedbackConstants, {
      performed: false,
    }),
    host = {
      nativeExtension: () => 42,
      async request(m, r) {
        try {
          return { ok: true, value: await fixture.bridge.request(m, r) };
        } catch (error) {
          return { ok: false, error };
        }
      },
    },
    bridge = createAndroidViewFeedbackBridge(host);
  check(
    bridge === createAndroidViewFeedbackBridge(host),
    "canonical host bridge",
  );
  const c = await connectAndroidViewFeedback({ bridge });
  check(
    (await c.play({ type: "CONFIRM" })).performed === false &&
      c.api.bridge.host.nativeExtension() === 42,
    "native false/host retained",
  );
  await c.close();
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    inertRegistration: true,
    noSetupOutput: true,
    all21PublicCues: true,
    nativeZeroFalseAliasPreserved: true,
    commonCommands: true,
    rawBridgeExtensions: true,
    noStopInvented: true,
    nativeEnvelopeFixture: true,
    receiverDeadline: true,
    nativeClocksRetained: true,
  };
}
