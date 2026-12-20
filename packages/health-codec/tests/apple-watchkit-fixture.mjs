/** Watch protocol/policy fixture only;does not load WatchKit or WatchConnectivity. */
export const cueTypes = [
  "notification",
  "directionUp",
  "directionDown",
  "success",
  "failure",
  "retry",
  "start",
  "stop",
  "click",
  "navigationGenericManeuver",
  "navigationLeftTurn",
  "navigationRightTurn",
  "underwaterDepthPrompt",
  "underwaterDepthCriticalPrompt",
];
export function watchKitFixture(options = {}) {
  const calls = [],
    state = {
      applicationState: "active",
      backgroundWorkoutAllowed: false,
      heartRateCollectionActive: false,
      heartRateInterruptionAllowed: false,
      ...options.state,
    };
  let opened = false,
    last,
    now = 1000,
    uptime = 500,
    lastCue;
  const caps = {
    platform: "watchos",
    cueTypes: [...cueTypes],
    physicalOutput: "unknown",
    physicalStop: false,
    completion: false,
    heartRatePolicy: state.heartRateInterruptionAllowed
      ? "host-allows-interruption"
      : "block-while-collecting",
    minimumIntervalMs: 0,
    maximumFutureDeadlineMs: 60000,
    ...options.capabilities,
  };
  const fail = (code, description) => {
    throw { domain: "HealthCodec.WatchKitFeedback", code, description };
  };
  const bridge = {
    nativeExtension() {
      return "watch-native";
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (opened) fail(5, "owned");
        opened = true;
        return {
          session: "watch-session",
          capabilities: caps,
          state: { ...state },
          nativeTimeMs: now,
        };
      }
      if (r.session !== "watch-session") fail(2, "foreign");
      if (method === "close") {
        if (!opened && last) return last;
        opened = false;
        last = {
          session: r.session,
          released: true,
          outputStop: "unsupported",
        };
        return last;
      }
      if (!opened) fail(2, "closed");
      if (method === "snapshot")
        return {
          session: r.session,
          state: { ...state },
          nativeTimeMs: now,
          uptimeMs: uptime,
          ...(lastCue === undefined ? {} : { lastCueUptimeMs: lastCue }),
        };
      if (r.expiresAtMs <= now || r.expiresAtMs - now > 60000)
        fail(7, "expired or clock window");
      if (
        state.applicationState !== "active" &&
        !(
          state.applicationState === "background" &&
          state.backgroundWorkoutAllowed
        )
      )
        fail(3, "state blocked");
      if (
        state.heartRateCollectionActive &&
        !state.heartRateInterruptionAllowed
      )
        fail(4, "heart rate acquisition");
      if (lastCue !== undefined && uptime - lastCue < caps.minimumIntervalMs)
        fail(6, "pacing");
      lastCue = uptime;
      return {
        session: r.session,
        type: r.type,
        method: "play",
        accepted: true,
        state: { ...state },
        nativeTimeMs: now,
      };
    },
  };
  return {
    bridge,
    calls,
    state,
    caps,
    clock: () => now,
    tick(ms) {
      now += ms;
      uptime += ms;
    },
    invalidate() {
      opened = false;
      last = {
        session: "watch-session",
        released: true,
        outputStop: "unsupported",
      };
    },
  };
}
export function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
export const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 0));
