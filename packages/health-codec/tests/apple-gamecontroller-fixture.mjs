/** Protocol fixture only: no Apple frameworks,controller input or physical output. */
export function gameControllerFixture() {
  const calls = [],
    listeners = new Set(),
    inventoryListeners = new Set(),
    sessions = new Map(),
    leases = new Set();
  let next = 0;
  const controllers = [
    {
      id: "connection-a",
      vendorName: "fixture",
      productCategory: "fixture-controller",
      playerIndex: -1,
      isSnapshot: false,
      supportedLocalities: [
        { id: "sdk-left", nativeName: "leftHandle" },
        { id: "sdk-right", nativeName: "rightHandle" },
      ],
    },
    {
      id: "connection-b",
      productCategory: "fixture-controller",
      playerIndex: 0,
      isSnapshot: false,
      supportedLocalities: [],
    },
  ];
  const caps = (t) => ({
    scope: "controller-locality",
    supportsHaptics: true,
    supportsAudio: "unknown",
    physicalOutput: "unknown",
    controllerId: t.controllerId,
    localityId: t.localityId,
    controller: controllers.find((c) => c.id === t.controllerId),
    maxPlayers: 16,
    parameterAttributes: "unavailable-for-controller",
  });
  const bridge = {
    extension: () => "native-extension",
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    subscribeControllers(cb) {
      inventoryListeners.add(cb);
      return () => inventoryListeners.delete(cb);
    },
    async request(method, r) {
      calls.push({ method, request: r });
      if (method === "discover") return controllers;
      if (method === "capabilities") return caps(r.target);
      if (method === "open") {
        const controller = controllers.find(
            (c) => c.id === r.target.controllerId,
          ),
          key = JSON.stringify(r.target);
        if (
          !controller?.supportedLocalities.some(
            (l) => l.id === r.target.localityId,
          ) ||
          leases.has(key)
        )
          throw {
            domain: "HealthCodec.GameControllerHaptics",
            code: 5,
            description: "Unavailable locality or busy",
          };
        const session = "controller-session-" + ++next;
        leases.add(key);
        sessions.set(session, {
          target: r.target,
          key,
          players: 0,
          generation: 0,
        });
        return { session, generation: 0, capabilities: caps(r.target) };
      }
      const s = sessions.get(r.session);
      if (!s) throw Error("unknown session");
      if (method === "close") {
        leases.delete(s.key);
        return {
          session: r.session,
          stopped: true,
          playersReleased: s.players,
          audioReleased: 0,
          audioRequested: 0,
          errors: [],
        };
      }
      if (!controllers.some((c) => c.id === s.target.controllerId))
        throw Error("disconnected");
      if (method === "parameterAttributes")
        throw {
          domain: "HealthCodec.CoreHaptics",
          code: 6,
          description: "Host attributes unavailable for controller",
        };
      if (method === "prepare")
        return {
          session: r.session,
          generation: s.generation,
          player: "p" + ++s.players,
          duration: 0.25,
        };
      if (method === "snapshot")
        return {
          session: r.session,
          generation: s.generation,
          currentTime: 1,
          running: false,
          players: s.players,
          audioResources: 0,
          customAudioPreparations: 0,
        };
      if (r.generation !== undefined && r.generation !== s.generation)
        throw Error("stale generation");
      return { session: r.session, generation: s.generation, accepted: true };
    },
  };
  return {
    bridge,
    calls,
    listeners,
    inventoryListeners,
    controllers,
    sessions,
    emit(session, event) {
      const s = sessions.get(session);
      if (event.kind === "reset") s.generation = event.generation;
      for (const cb of listeners)
        cb({
          session,
          generation: s.generation,
          sequence: 1,
          ...s.target,
          ...event,
        });
    },
    inventory(event) {
      for (const cb of inventoryListeners) cb(event);
    },
  };
}
