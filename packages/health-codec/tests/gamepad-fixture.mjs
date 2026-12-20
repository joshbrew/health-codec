export function deferred() {
  let resolve, reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
}
class Events extends EventTarget {
  listeners = new Map();
  addEventListener(n, f, o) {
    super.addEventListener(n, f, o);
    if (!this.listeners.has(n)) this.listeners.set(n, new Set());
    this.listeners.get(n).add(f);
  }
  removeEventListener(n, f, o) {
    super.removeEventListener(n, f, o);
    this.listeners.get(n)?.delete(f);
  }
  get count() {
    return [...this.listeners.values()].reduce((n, s) => n + s.size, 0);
  }
}
export function gamepadFixture({
  index = 0,
  id = "test-controller",
  effects = ["dual-rumble", "trigger-rumble"],
  play,
  reset,
} = {}) {
  const calls = [],
    events = new Events(),
    document = new Events();
  document.visibilityState = "visible";
  let reads = 0;
  const actuator = {
    effects,
    playEffect(effect, parameters) {
      calls.push({ operation: "play", effect, parameters });
      return play ? play(effect, parameters) : Promise.resolve("complete");
    },
    reset() {
      calls.push({ operation: "reset" });
      return reset ? reset() : Promise.resolve("complete");
    },
  };
  const pad = {
      id,
      index,
      connected: true,
      mapping: "standard",
      timestamp: 0,
      axes: [0, -1, 1],
      buttons: [{ pressed: false, touched: false, value: 0 }],
      vibrationActuator: actuator,
    },
    pads = Array.from({ length: index + 1 }, () => null);
  pads[index] = pad;
  const environment = {
      navigator: {
        getGamepads() {
          reads++;
          return pads;
        },
      },
      events,
      document,
    },
    options = {
      index,
      targetUserId: "participant",
      connectionId: "gamepad-session",
      environment,
      settleTimeoutMs: 30,
    };
  return {
    actuator,
    pad,
    pads,
    calls,
    events,
    document,
    environment,
    options,
    get reads() {
      return reads;
    },
    disconnect(i = index) {
      const e = new Event("gamepaddisconnected");
      Object.defineProperty(e, "gamepad", { value: { index: i } });
      events.dispatchEvent(e);
    },
    hide() {
      document.visibilityState = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    },
  };
}
