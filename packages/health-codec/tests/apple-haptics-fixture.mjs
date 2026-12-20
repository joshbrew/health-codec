/** Protocol fixture only; never loads or simulates Apple frameworks. */
export function appleHapticsFixture() {
  const calls = [],
    listeners = new Set();
  let opened = false,
    generation = 0,
    number = 0;
  const capabilities = {
    supportsHaptics: true,
    supportsAudio: true,
    scope: "device",
    maxPlayers: 16,
  };
  const bridge = {
    extension() {
      return "native-extension";
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "capabilities") return capabilities;
      if (method === "open") {
        if (opened) throw Error("owned");
        opened = true;
        return { session: "fixture-session", generation, capabilities };
      }
      if (r.session !== "fixture-session") throw Error("wrong owner");
      if (method === "close") {
        opened = false;
        return {
          session: r.session,
          stopped: true,
          playersReleased: number,
          audioReleased: 0,
          audioRequested: 0,
          errors: [],
        };
      }
      if (method === "prepare")
        return {
          session: r.session,
          generation,
          player: "p" + ++number,
          duration: 0.25,
        };
      if (method === "snapshot")
        return {
          session: r.session,
          generation,
          currentTime: 12.5,
          running: false,
          players: number,
          audioResources: 0,
          customAudioPreparations: 0,
        };
      if (method === "registerAudio")
        return { session: r.session, generation, resource: "resource-id" };
      if (method === "parameterAttributes")
        return { minimumValue: -1, maximumValue: 1, defaultValue: 0 };
      if (r.generation !== undefined && r.generation !== generation)
        throw {
          domain: "HealthCodec.CoreHaptics",
          code: 3,
          description: "Player generation invalidated",
        };
      return { session: r.session, generation, accepted: true };
    },
  };
  return {
    bridge,
    calls,
    listeners,
    emit(event) {
      if (event.kind === "reset") generation = event.generation;
      for (const cb of listeners)
        cb({ session: "fixture-session", generation, sequence: 1, ...event });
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
