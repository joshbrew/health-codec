class Events extends EventTarget {
  listeners = new Set();
  addEventListener(n, f, o) {
    super.addEventListener(n, f, o);
    this.listeners.add(f);
  }
  removeEventListener(n, f, o) {
    super.removeEventListener(n, f, o);
    this.listeners.delete(f);
  }
}
export function vibrationFixture({ vibrate, activation = true } = {}) {
  const calls = [],
    events = new Events(),
    document = new Events();
  document.visibilityState = "visible";
  const navigator = {
    userAgent: "fixture",
    userActivation: { hasBeenActive: activation },
    vibrate(pattern) {
      calls.push({ pattern, receiver: this });
      return vibrate ? vibrate(pattern) : true;
    },
  };
  const environment = { navigator, document, events },
    options = {
      targetUserId: "participant",
      connectionId: "vibration",
      environment,
      settleTimeoutMs: 20,
    };
  return {
    calls,
    events,
    document,
    navigator,
    environment,
    options,
    hide() {
      document.visibilityState = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    },
    get listeners() {
      return events.listeners.size + document.listeners.size;
    },
  };
}
