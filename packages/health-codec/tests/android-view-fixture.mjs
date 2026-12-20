/** Protocol fixture only. Catalog is caller-supplied;SDK constant values are independently checked by check-sdk. */
export function androidViewFixture(
  catalog,
  { sdkInt = 37, watchDevice = false, performed = true, clock = Date.now } = {},
) {
  const calls = [],
    state = {
      hostActive: true,
      viewAttached: true,
      shown: true,
      windowVisible: true,
      windowFocused: true,
      hapticFeedbackEnabled: true,
    },
    caps = {
      platform: "android",
      watchDevice,
      sdkInt,
      constants: catalog
        .filter((r) => r.minSdk <= sdkInt)
        .map((r) => ({ ...r })),
      physicalOutput: "unknown",
      physicalStop: false,
      completion: false,
      requiresHostUserAction: true,
      maxPendingRequests: 16,
      maximumFutureDeadlineMs: 60000,
    };
  let opened = false,
    last,
    authorized = true,
    policyCalls = 0;
  const bridge = {
    nativeExtension() {
      return "android-view";
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (opened) throw Error("owned");
        opened = true;
        return {
          session: "view-session",
          capabilities: caps,
          state: { ...state },
          nativeTimeMs: clock(),
        };
      }
      if (r.session !== "view-session") throw Error("foreign");
      if (method === "close") {
        if (!opened && last) return last;
        opened = false;
        return (last = {
          session: r.session,
          released: true,
          outputStop: "unsupported",
        });
      }
      if (!opened) throw Error("closed");
      if (method === "snapshot")
        return {
          session: r.session,
          state: { ...state },
          nativeTimeMs: clock(),
          uptimeMs: 1234,
        };
      if (
        !Number.isSafeInteger(r.expiresAtMs) ||
        r.expiresAtMs <= clock() ||
        r.expiresAtMs - clock() > 60000
      )
        throw {
          domain: "HealthCodec.AndroidViewFeedback",
          code: 8,
          className: "NativeFault",
          description: "receiver deadline",
        };
      if (
        [
          "hostActive",
          "viewAttached",
          "shown",
          "windowVisible",
          "windowFocused",
        ].some((k) => !state[k])
      )
        throw {
          domain: "HealthCodec.AndroidViewFeedback",
          code: 3,
          className: "NativeFault",
          description: "inactive view",
        };
      policyCalls++;
      if (!authorized)
        throw {
          domain: "HealthCodec.AndroidViewFeedback",
          code: 4,
          className: "NativeFault",
          description: "not authorized",
        };
      const d = caps.constants.find((d) => d.name === r.cue.type);
      if (!d) throw Error("unavailable");
      return {
        session: r.session,
        type: d.name,
        id: d.id,
        flags: r.cue.flags ?? 0,
        method: "performHapticFeedback",
        performed: performed && d.name !== "NO_HAPTICS",
        userActionAuthorized: true,
        nativeTimeMs: clock(),
      };
    },
  };
  return {
    bridge,
    calls,
    state,
    caps,
    get policyCalls() {
      return policyCalls;
    },
    setAuthorized(v) {
      authorized = v;
    },
    invalidate() {
      opened = false;
      last = {
        session: "view-session",
        released: true,
        outputStop: "unsupported",
      };
    },
  };
}
