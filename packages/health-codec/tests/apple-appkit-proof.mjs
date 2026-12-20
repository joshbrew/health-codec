export async function proveAppKit(load, loadApi, loadFixture) {
  const {
      connectAppKitFeedback,
      appKitFeedbackDevice,
      createWebKitAppKitFeedbackBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { appKitFixture } = await loadFixture();
  const f = appKitFixture(),
    d = appKitFeedbackDevice({ bridge: f.bridge });
  if (f.calls.length) throw Error("inert registration");
  const h = createHealthApi({ mac: d }).device("mac");
  await h.start({});
  if (f.calls.length !== 1 || f.policyCalls) throw Error("setup output/policy");
  for (const pattern of ["generic", "alignment", "levelChange"])
    for (const performanceTime of ["default", "now", "drawCompleted"]) {
      const r = await h.command("play", { pattern, performanceTime });
      if (
        r.status !== "ok" ||
        r.data.pattern !== pattern ||
        r.data.performanceTime !== performanceTime ||
        r.data.accepted !== true
      )
        throw Error("native choices");
    }
  const profile = await h.getProfile();
  if (
    profile.status !== "ok" ||
    profile.data.profile.capabilities.physicalOutput !== "unknown"
  )
    throw Error("profile");
  if (
    h.api.connection().api.bridge.nativeExtension() !== "appkit" ||
    "stop" in h.api.connection()
  )
    throw Error("native surface");
  await h.command("snapshot");
  if (f.policyCalls !== 9) throw Error("snapshot consumed authorization");
  await h.disconnect();
  if (h.api.lastCloseResult.native.outputStop !== "unsupported")
    throw Error("no cancel");
  const blocked = appKitFixture();
  blocked.setAuthorized(false);
  const c = await connectAppKitFeedback({ bridge: blocked.bridge });
  let policy = false;
  try {
    await c.play({ pattern: "alignment", performanceTime: "now" });
  } catch (e) {
    policy = e.native?.code === 4;
  }
  await c.close();
  if (!policy) throw Error("host policy");
  const remote = appKitFixture(),
    handler = {
      async postMessage(m) {
        return {
          ok: true,
          value: await remote.bridge.request(m.method, m.request),
        };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecAppKitFeedback: handler } },
    },
    b = createWebKitAppKitFeedbackBridge(host);
  if (b !== createWebKitAppKitFeedbackBridge(host))
    throw Error("canonical bridge");
  const web = await connectAppKitFeedback({ bridge: b });
  await web.play({ pattern: "generic", performanceTime: "default" });
  await web.close();
  return {
    fixtureOnly: true,
    nativeAppKit: false,
    inertRegistration: true,
    noSetupOutput: true,
    allThreePatterns: true,
    allThreeTimings: true,
    hostUserActionPolicyFixture: true,
    noAuthorizationOnQueries: true,
    commonCommands: true,
    rawBridgeExtensions: true,
    noStopInvented: true,
    webKitProtocolFixture: true,
    optionalBackendInstalled: false,
  };
}
