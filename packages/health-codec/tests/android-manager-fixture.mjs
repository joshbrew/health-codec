import { vibratorFixture } from "./android-vibrator-fixture.mjs";
/** Manager protocol fixture only; no SDK execution, native lease simulation or physical output. */
export function managerFixture({
  sdk = 37,
  sdkFull = sdk * 100000,
  ids = [0, 7],
  clock = Date.now,
} = {}) {
  const calls = [];
  let session,
    serial = 0,
    lastClose,
    pinned,
    current = [...ids];
  const targetCaps = async (id) => {
    const f = vibratorFixture({ sdk, sdkFull, clock }),
      opened = await f.bridge.request("open", {});
    return {
      ...opened.capabilities,
      ...(sdk >= 31 ? { vibratorId: id === "default" ? -1 : id } : {}),
    };
  };
  const opened = async () => ({
    session,
    hostActive: true,
    nativeTimeMs: clock(),
    capabilities: {
      platform: "android",
      sdkInt: sdk,
      ...(sdk >= 36 ? { sdkIntFull: sdkFull } : {}),
      watchDevice: true,
      vibratePermissionGranted: true,
      vibratorIds: [...current],
      vibrators: await Promise.all(
        current.map(async (id) => ({ id, capabilities: await targetCaps(id) })),
      ),
      defaultVibrator: await targetCaps("default"),
      vibrationAttributes: true,
      maxTargets: 64,
      maxTotalEffectEntries: 8192,
      maximumFutureDeadlineMs: 60000,
      completion: false,
      physicalOutput: "unknown",
    },
  });
  const bridge = {
    extension: () => 42,
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (session) throw Error("busy");
        session = "manager-" + ++serial;
        pinned = [...current];
        return opened();
      }
      if (method === "close" && lastClose?.session === r.session)
        return lastClose;
      if (!session || r.session !== session) throw { code: 2 };
      if (method === "close") {
        lastClose = {
          session,
          method: "cancel",
          cancelRequested: true,
          released: true,
          nativeTimeMs: clock(),
        };
        session = undefined;
        return lastClose;
      }
      if (method === "stop")
        return {
          session,
          method: "cancel",
          cancelRequested: true,
          nativeTimeMs: clock(),
        };
      if (method === "snapshot") return { ...(await opened()), uptimeMs: 1234 };
      if (method === "play") {
        if (r.expiresAtMs <= clock()) throw { code: 8 };
        if (
          pinned.length !== current.length ||
          pinned.some((id) => !current.includes(id))
        )
          throw { code: 2, description: "topology changed" };
        const selected =
          r.combination.kind === "all"
            ? pinned
            : r.combination.effects.map((e) => e.vibratorId);
        if (selected.some((id) => !current.includes(id))) throw { code: 2 };
        return {
          session,
          method: "vibrate",
          accepted: true,
          completion: "unobserved",
          nativeTimeMs: clock(),
          kind: r.combination.kind,
          vibratorIds: [...selected],
          vendor: { raw: 0 },
        };
      }
      if (
        r.vibratorId !== "default" &&
        (!pinned.includes(r.vibratorId) || !current.includes(r.vibratorId))
      )
        throw { code: 2 };
      const base = { session, vibratorId: r.vibratorId, ids: r.ids };
      if (method === "targetProfile")
        return {
          session,
          vibratorId: r.vibratorId,
          capabilities: await targetCaps(r.vibratorId),
          nativeTimeMs: clock(),
        };
      if (method === "effectSupport")
        return {
          ...base,
          support: r.ids.map((id) => (id === 0 ? 0 : id === 1 ? 1 : 2)),
        };
      if (method === "primitiveSupport")
        return {
          ...base,
          supported: r.ids.map((id) => id !== 8),
          individualResultsReliable: true,
        };
      if (method === "primitiveDurations")
        return { ...base, durationsMs: r.ids.map((id) => (id === 8 ? 0 : 12)) };
      throw Error("unknown");
    },
  };
  return {
    bridge,
    calls,
    setIds(ids) {
      current = [...ids];
    },
  };
}
