import { gamepadFixture, deferred } from "./gamepad-fixture.mjs";
export { deferred };
export function webXrFixture({ pulse, effect, reset } = {}) {
  const g = gamepadFixture({ play: effect, reset }),
    calls = g.calls,
    pulseActuator = {
      type: "vibration",
      pulse(value, duration) {
        calls.push({ operation: "pulse", value, duration });
        return pulse ? pulse(value, duration) : Promise.resolve(true);
      },
    };
  g.pad.id = "";
  g.pad.index = -1;
  g.pad.mapping = "xr-standard";
  g.pad.hapticActuators = [pulseActuator];
  const inputSource = {
    handedness: "left",
    targetRayMode: "tracked-pointer",
    profiles: ["test-controller", "generic-trigger"],
    gamepad: g.pad,
    gripSpace: { native: true },
    targetRaySpace: { native: true },
  };
  const session = new EventTarget();
  session.visibilityState = "visible";
  session.inputSources = [inputSource];
  let ended = 0;
  session.end = async () => {
    ended++;
    session.dispatchEvent(new Event("end"));
  };
  const listeners = new Set(),
    add = session.addEventListener.bind(session),
    remove = session.removeEventListener.bind(session);
  session.addEventListener = (n, f, o) => {
    listeners.add(f);
    add(n, f, o);
  };
  session.removeEventListener = (n, f, o) => {
    listeners.delete(f);
    remove(n, f, o);
  };
  const options = {
    session,
    inputSource,
    targetUserId: "participant",
    connectionId: "xr-feedback",
    windowEvents: g.events,
    settleTimeoutMs: 20,
  };
  return {
    ...g,
    calls,
    session,
    inputSource,
    pulseActuator,
    options,
    pulseOptions: { ...options, actuatorIndex: 0 },
    get listeners() {
      return listeners.size;
    },
    get sessionEnds() {
      return ended;
    },
    remove(source = inputSource) {
      const e = new Event("inputsourceschange");
      Object.defineProperty(e, "removed", { value: [source] });
      session.inputSources = session.inputSources.filter((s) => s !== source);
      session.dispatchEvent(e);
    },
    visibility(state) {
      session.visibilityState = state;
      session.dispatchEvent(new Event("visibilitychange"));
    },
  };
}
