export function deferred() {
  let resolve, reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
}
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
export function capacitorHapticsFixture({ run, raw } = {}) {
  const calls = [],
    events = new Events(),
    document = new Events();
  document.visibilityState = "visible";
  const plugin = {
    nativeExtra() {
      return "native";
    },
  };
  for (const method of [
    "impact",
    "notification",
    "vibrate",
    "selectionStart",
    "selectionChanged",
    "selectionEnd",
  ])
    plugin[method] = function (...args) {
      calls.push({ method, args, receiver: this });
      return run ? run(method, args) : Promise.resolve(raw);
    };
  const options = {
    plugin,
    platform: "test-host",
    targetUserId: "participant",
    connectionId: "capacitor",
    lifecycle: { events, document },
    operationTimeoutMs: 40,
    closeTimeoutMs: 15,
  };
  return {
    calls,
    plugin,
    events,
    document,
    options,
    get listeners() {
      return events.listeners.size + document.listeners.size;
    },
    hide() {
      document.visibilityState = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    },
  };
}
