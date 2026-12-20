/** Protocol fixture only;no UIKit framework or physical output. */
export function uikitFixture({ modern = true } = {}) {
  const calls = [],
    keys = new Set();
  let opened = false,
    last;
  const caps = {
    platform: "ios",
    viewBound: modern,
    location: modern,
    canvas: modern,
    impactStyles: ["light", "medium", "heavy", "soft", "rigid"],
    notificationTypes: ["success", "warning", "error"],
    physicalOutput: "unknown",
    physicalStop: false,
    completion: false,
    maxGenerators: 8,
  };
  const key = (g) => (g.kind === "impact" ? "impact:" + g.style : g.kind);
  const bridge = {
    nativeExtension() {
      return "uikit";
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "open") {
        if (opened) throw Error("busy");
        opened = true;
        return { session: "uikit-session", capabilities: caps };
      }
      if (r.session !== "uikit-session") throw Error("foreign");
      if (method === "close") {
        if (!opened && last) return last;
        opened = false;
        last = {
          session: r.session,
          releasedGenerators: keys.size,
          released: true,
          outputStop: "unsupported",
        };
        keys.clear();
        return last;
      }
      if (!opened) throw Error("closed");
      if (method === "snapshot")
        return {
          session: r.session,
          generators: keys.size,
          generatorKeys: [...keys].sort(),
        };
      if (method === "release") keys.delete(key(r.generator));
      else keys.add(key(r.generator ?? r.cue));
      const nativeMethod =
        method === "prepare"
          ? "prepare"
          : method === "release"
            ? "release"
            : r.cue.kind === "impact"
              ? "impactOccurred"
              : r.cue.kind === "notification"
                ? "notificationOccurred"
                : r.cue.kind === "selection"
                  ? "selectionChanged"
                  : r.cue.event === "alignment"
                    ? "alignmentOccurred"
                    : "pathCompleted";
      return {
        session: r.session,
        accepted: true,
        method: nativeMethod,
        generators: keys.size,
      };
    },
  };
  return {
    bridge,
    calls,
    keys,
    caps,
    invalidate() {
      opened = false;
      last = {
        session: "uikit-session",
        releasedGenerators: keys.size,
        released: true,
        outputStop: "unsupported",
      };
      keys.clear();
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
