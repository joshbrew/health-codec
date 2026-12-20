export async function proveAppleHaptics(load, loadApi, loadFixture) {
  const {
      connectAppleHaptics,
      appleHapticsDevice,
      createWebKitCoreHapticsBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { appleHapticsFixture } = await loadFixture();
  const f = appleHapticsFixture(),
    events = [];
  const c = await connectAppleHaptics({
    bridge: f.bridge,
    onEvent: (e) => events.push(e),
  });
  if (
    f.calls.map((c) => c.method).join(",") !== "open" ||
    c.api.bridge.extension() !== "native-extension"
  )
    throw Error("inert setup/full native api");
  const ahap = {
    Version: 1,
    Pattern: [{ Event: { EventType: "HapticTransient", Time: 0 } }],
  };
  const p = await c.prepare({ ahap });
  await c.play(p);
  await c.command("pause", p);
  await c.command("seek", { ...p, offset: 0 });
  await c.command("resume", p);
  await c.stop(p);
  await c.command("configure", {
    ...p,
    loopEnabled: false,
    loopEnd: 0,
    muted: false,
    playbackRate: 1,
  });
  await c.command("sendParameters", {
    ...p,
    atTime: 0,
    parameters: [{ id: "HapticIntensityControl", value: 0, relativeTime: 0 }],
  });
  await c.command("scheduleCurve", {
    ...p,
    curve: {
      id: "HapticSharpnessControl",
      relativeTime: 0,
      points: [
        { relativeTime: 0, value: -1 },
        { relativeTime: 0.5, value: 1 },
      ],
    },
  });
  f.emit({ kind: "completed", player: p.player });
  f.emit({ kind: "reset", generation: 1 });
  if (
    events.length !== 2 ||
    f.calls.some(
      (c) => c.request.session && c.request.session !== "fixture-session",
    )
  )
    throw Error("owned callbacks");
  const receipt = await c.close();
  if (!receipt.native.stopped || f.listeners.size) throw Error("close");
  const nativeFixture = appleHapticsFixture(),
    hostListeners = new Set(),
    handler = {
      async postMessage(m) {
        return {
          ok: true,
          value: await nativeFixture.bridge.request(m.method, m.request),
        };
      },
    };
  const host = {
    webkit: { messageHandlers: { healthCodecCoreHaptics: handler } },
    addEventListener(_, fn) {
      hostListeners.add(fn);
    },
    removeEventListener(_, fn) {
      hostListeners.delete(fn);
    },
  };
  const bridge = createWebKitCoreHapticsBridge(host);
  if (bridge !== createWebKitCoreHapticsBridge(host))
    throw Error("canonical host lease");
  const api = createHealthApi({ apple: appleHapticsDevice({ bridge }) }),
    device = api.device("apple");
  await device.start({});
  const profile = await device.getProfile();
  if (
    profile.status !== "ok" ||
    profile.data.profile.capabilities.scope !== "device"
  )
    throw Error("common profile");
  const prepared = await device.command("prepare", { ahap });
  if (prepared.status !== "ok") throw Error("common prepare");
  const play = await device.command("play", prepared.data);
  if (play.status !== "ok" || !play.data.accepted) throw Error("common play");
  await device.disconnect();
  if (hostListeners.size) throw Error("WebKit detach");
  return {
    fixtureOnly: true,
    nativeApple: false,
    noSetupOutput: true,
    advancedPlayerCommands: true,
    rawNativeBridge: true,
    ownedCallbacks: true,
    commonCommands: true,
    webKitProtocolFixture: true,
    optionalBackendInstalled: false,
  };
}
