/** AppKit protocol fixture only;no actual performer,trackpad or alignment filter is simulated. */
export function appKitFixture() {
  const calls = [],
    state = { applicationActive: true, viewAttached: true };
  let opened = false,
    last,
    authorized = true,
    policyCalls = 0;
  const caps = {
    platform: "macos",
    patterns: ["generic", "alignment", "levelChange"],
    performanceTimes: ["default", "now", "drawCompleted"],
    physicalOutput: "unknown",
    physicalStop: false,
    completion: false,
    requiresHostUserAction: true,
    nativeAlignmentFilter: true,
  };
  const bridge = {
    nativeExtension() {
      return "appkit";
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (opened) throw Error("owned");
        opened = true;
        return {
          session: "mac-session",
          capabilities: caps,
          state: { ...state },
        };
      }
      if (r.session !== "mac-session") throw Error("foreign");
      if (method === "close") {
        if (!opened && last) return last;
        opened = false;
        last = {
          session: r.session,
          released: true,
          releasedAlignmentFilter: false,
          outputStop: "unsupported",
        };
        return last;
      }
      if (!opened) throw Error("closed");
      if (method === "snapshot")
        return {
          session: r.session,
          state: { ...state },
          alignmentFilterAllocated: false,
        };
      if (!state.applicationActive || !state.viewAttached)
        throw {
          domain: "HealthCodec.AppKitFeedback",
          code: 3,
          description: "inactive view",
        };
      policyCalls++;
      if (!authorized)
        throw {
          domain: "HealthCodec.AppKitFeedback",
          code: 4,
          description: "user action not authorized",
        };
      return {
        session: r.session,
        ...r.cue,
        accepted: true,
        method: "perform",
        userActionAuthorized: true,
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
        session: "mac-session",
        released: true,
        releasedAlignmentFilter: false,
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
