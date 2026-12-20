export async function proveWatchKit(load, loadApi, loadFixture) {
  const {
      connectWatchKitFeedback,
      watchKitFeedbackDevice,
      createWebKitWatchKitFeedbackBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { watchKitFixture, cueTypes } = await loadFixture();
  const f = watchKitFixture(),
    definition = watchKitFeedbackDevice({ bridge: f.bridge, clock: f.clock });
  if (f.calls.length) throw Error("inert");
  const h = createHealthApi({ watch: definition }).device("watch");
  await h.start({});
  if (f.calls.length !== 1) throw Error("setup cue");
  for (const type of cueTypes) {
    const r = await h.command("play", { type });
    if (r.status !== "ok" || r.data.type !== type || r.data.accepted !== true)
      throw Error("named cue");
    if (f.calls.at(-1).request.expiresAtMs !== 6000)
      throw Error("receiver deadline");
  }
  if ("stop" in h.api.connection()) throw Error("fake stop");
  const p = await h.getProfile();
  if (
    p.status !== "ok" ||
    p.data.profile.capabilities.physicalOutput !== "unknown"
  )
    throw Error("capabilities");
  const s = await h.command("snapshot");
  if (s.status !== "ok" || s.data.uptimeMs !== 500) throw Error("native clock");
  if (h.api.connection().api.bridge.nativeExtension() !== "watch-native")
    throw Error("full native");
  await h.disconnect();
  if (h.api.lastCloseResult.native.outputStop !== "unsupported")
    throw Error("close");
  const blocked = watchKitFixture({
      state: { heartRateCollectionActive: true },
    }),
    c = await connectWatchKitFeedback({
      bridge: blocked.bridge,
      clock: blocked.clock,
    });
  let gated = false;
  try {
    await c.play({ type: "click" });
  } catch (e) {
    gated = e.native?.code === 4;
  }
  await c.close();
  if (!gated) throw Error("HR policy fixture");
  const remote = watchKitFixture(),
    handler = {
      async postMessage(m) {
        return {
          ok: true,
          value: await remote.bridge.request(m.method, m.request),
        };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecWatchKitFeedback: handler } },
    };
  const b = createWebKitWatchKitFeedbackBridge(host);
  if (b !== createWebKitWatchKitFeedbackBridge(host))
    throw Error("canonical relay bridge");
  const r = await connectWatchKitFeedback({ bridge: b, clock: remote.clock });
  await r.play({ type: "success" });
  await r.close();
  return {
    fixtureOnly: true,
    nativeWatchKit: false,
    inertRegistration: true,
    noSetupOutput: true,
    all14NamedCues: true,
    stopCueNotCancellation: true,
    heartRatePolicyFixture: true,
    nativeClocksRetained: true,
    receiverDeadlineForwarded: true,
    commonCommands: true,
    rawBridgeExtensions: true,
    phoneRelayProtocolFixture: true,
    optionalBackendInstalled: false,
  };
}
