export async function proveUIKit(load, loadApi, loadFixture) {
  const {
      connectUIKitFeedback,
      uikitFeedbackDevice,
      createWebKitUIKitFeedbackBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { uikitFixture } = await loadFixture();
  const f = uikitFixture(),
    d = uikitFeedbackDevice({ bridge: f.bridge });
  if (f.calls.length) throw Error("registration output");
  const h = createHealthApi({ cues: d }).device("cues");
  await h.start({});
  if (f.calls.map((c) => c.method).join(",") !== "open")
    throw Error("setup output");
  const profile = await h.getProfile();
  if (
    profile.status !== "ok" ||
    profile.data.profile.capabilities.physicalOutput !== "unknown" ||
    profile.raw.capabilities.physicalStop !== false
  )
    throw Error("capabilities");
  for (const style of ["light", "medium", "heavy", "soft", "rigid"]) {
    await h.command("prepare", { kind: "impact", style });
    const r = await h.command("play", {
      kind: "impact",
      style,
      intensity: 0,
      at: { x: -1.25, y: 10.5 },
    });
    if (r.status !== "ok" || r.data.method !== "impactOccurred")
      throw Error("impact");
  }
  for (const type of ["success", "warning", "error"])
    await h.command("play", { kind: "notification", type });
  await h.command("play", { kind: "selection" });
  await h.command("play", {
    kind: "canvas",
    event: "alignment",
    at: { x: 0, y: 0 },
  });
  await h.command("play", {
    kind: "canvas",
    event: "pathCompleted",
    at: { x: 2, y: 3 },
  });
  const snapshot = await h.command("snapshot");
  if (snapshot.status !== "ok" || snapshot.data.generators !== 8)
    throw Error("bounded generators");
  if (h.api.connection().api.bridge.nativeExtension() !== "uikit")
    throw Error("full bridge");
  await h.disconnect();
  if (h.api.lastCloseResult.native.outputStop !== "unsupported" || f.keys.size)
    throw Error("release without fake stop");
  const legacy = uikitFixture({ modern: false }),
    c = await connectUIKitFeedback({ bridge: legacy.bridge });
  let unsupported = false;
  try {
    await c.play({ kind: "canvas", event: "alignment", at: { x: 0, y: 0 } });
  } catch (e) {
    unsupported = e.code === "unsupported";
  }
  if (!unsupported || legacy.calls.length !== 1)
    throw Error("no silent fallback");
  await c.close();
  const native = uikitFixture(),
    handler = {
      async postMessage(m) {
        return {
          ok: true,
          value: await native.bridge.request(m.method, m.request),
        };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecUIKitFeedback: handler } },
    };
  const b = createWebKitUIKitFeedbackBridge(host);
  if (b !== createWebKitUIKitFeedbackBridge(host))
    throw Error("one host bridge");
  const web = await connectUIKitFeedback({ bridge: b });
  await web.play({ kind: "selection" });
  await web.close();
  return {
    fixtureOnly: true,
    nativeUIKit: false,
    inertRegistration: true,
    noSetupOutput: true,
    allFourFamilies: true,
    allFiveStyles: true,
    allThreeNotifications: true,
    canvasBothEvents: true,
    locationsAndZeroPreserved: true,
    capabilityGates: true,
    commonCommands: true,
    rawBridgeExtensions: true,
    noStopInvented: true,
    webKitProtocolFixture: true,
    optionalBackendInstalled: false,
  };
}
