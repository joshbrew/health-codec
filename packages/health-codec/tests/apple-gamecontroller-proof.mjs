/** Shared actual-browser/module-worker/offline-installed JS contract proof. Native SDK is not loaded. */
export async function proveGameController(load, loadApi, loadFixture) {
  const {
      connectGameControllerHaptics,
      discoverGameControllers,
      gameControllerHapticsDevice,
      createWebKitGameControllerHapticsBridge,
    } = await load(),
    { createHealthApi } = await loadApi(),
    { gameControllerFixture } = await loadFixture();
  const check = (v, s) => {
      if (!v) throw Error(s);
    },
    f = gameControllerFixture(),
    before = f.calls.length;
  const inventory = await discoverGameControllers(f.bridge),
    target = {
      controllerId: inventory[0].id,
      localityId: inventory[0].supportedLocalities[0].id,
    };
  const definition = gameControllerHapticsDevice({ bridge: f.bridge, target });
  check(f.calls.length === before + 1, "registration must be inert");
  const codec = createHealthApi({ controller: definition }),
    handle = codec.device("controller");
  await handle.start({});
  check(!f.calls.some((c) => c.method === "play"), "setup output");
  const profile = await handle.getProfile();
  check(
    profile.data.profile.capabilities.supportsAudio === "unknown",
    "audio scope",
  );
  const prepared = await handle.command("prepare", {
    ahap: {
      Version: 1,
      Pattern: [{ Event: { EventType: "HapticTransient", Time: 0 } }],
    },
  });
  check(prepared.status === "ok", "prepare");
  const p = prepared.data;
  for (const [m, r] of [
    ["play", p],
    ["pause", p],
    ["resume", p],
    ["seek", { ...p, offset: 0 }],
    ["configure", { ...p, loopEnabled: false }],
    [
      "sendParameters",
      {
        ...p,
        atTime: 0,
        parameters: [
          { id: "HapticIntensityControl", value: 0, relativeTime: 0 },
        ],
      },
    ],
    [
      "scheduleCurve",
      {
        ...p,
        atTime: 0,
        curve: {
          id: "HapticIntensityControl",
          relativeTime: 0,
          points: [
            { relativeTime: 0, value: 0 },
            { relativeTime: 0.1, value: 1 },
          ],
        },
      },
    ],
    ["stop", p],
    ["releasePlayer", p],
  ]) {
    const result = await handle.command(m, r);
    check(result.status === "ok", m);
  }
  check(
    handle.api.connection().api.bridge.extension() === "native-extension",
    "raw extension",
  );
  await handle.disconnect();
  const hostListeners = new Set(),
    host = {
      webkit: {
        messageHandlers: {
          healthCodecGameControllerHaptics: {
            async postMessage({ method, request }) {
              try {
                return {
                  ok: true,
                  value: await f.bridge.request(method, request),
                };
              } catch (error) {
                return { ok: false, error };
              }
            },
          },
        },
      },
      addEventListener(t, cb) {
        hostListeners.add(cb);
      },
      removeEventListener(t, cb) {
        hostListeners.delete(cb);
      },
    };
  const b = createWebKitGameControllerHapticsBridge(host);
  check(b === createWebKitGameControllerHapticsBridge(host), "bridge identity");
  let inventoryEvents = 0;
  const detach = b.subscribeControllers(() => inventoryEvents++);
  for (const cb of hostListeners)
    cb({ detail: { kind: "controller-connected", controller: inventory[0] } });
  detach();
  detach();
  check(inventoryEvents === 1 && hostListeners.size === 0, "inventory event");
  const c = await connectGameControllerHaptics({ bridge: b, target });
  await c.close();
  return {
    fixtureOnly: true,
    nativeGameController: false,
    optionalBackendInstalled: false,
    inertRegistration: true,
    noSetupOutput: true,
    unknownControllerAudio: true,
    exactLocalityIds: true,
    allCorePlayerControls: true,
    commonCommands: true,
    rawBridgeExtensions: true,
    passiveInventory: true,
    webKitProtocolFixture: true,
  };
}
