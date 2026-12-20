import test from "node:test";
import assert from "node:assert/strict";
import {
  connectWebXrHaptics,
  webXrHapticsDevice,
  discoverWebXrInputs,
  WebXrHapticsError,
} from "../dist/local/webxr.js";
import { connectGamepadHaptics } from "../dist/local/gamepad.js";
import { createHealthApi } from "../dist/api/index.js";
import { gamepadFixture } from "./gamepad-fixture.mjs";
import { webXrFixture, deferred } from "./webxr-fixture.mjs";
const code = (c) => (e) => e instanceof WebXrHapticsError && e.code === c;
const tick = () => new Promise((r) => setTimeout(r, 0));
test("inert registration and explicit discovery preserve original input objects;setup/idle close never output or end the session", async () => {
  const f = webXrFixture();
  webXrHapticsDevice("pulse", f.pulseOptions);
  assert.equal(f.listeners, 0);
  assert.equal(f.calls.length, 0);
  assert.equal(discoverWebXrInputs(f.session)[0], f.inputSource);
  const c = connectWebXrHaptics("pulse", f.pulseOptions);
  assert.equal(c.api.session, f.session);
  assert.equal(c.api.inputSource, f.inputSource);
  assert.equal(c.api.gamepad, f.pad);
  assert.equal(c.api.actuator, f.pulseActuator);
  assert.equal((await c.close()).reset, "not-needed");
  assert.equal(f.calls.length, 0);
  assert.equal(f.sessionEnds, 0);
  assert.equal(f.listeners + f.events.count, 0);
});
test("anonymous native id/index/timestamp and controller profiles remain unchanged", async () => {
  const f = webXrFixture(),
    c = connectWebXrHaptics("pulse", f.pulseOptions),
    p = c.profile();
  assert.equal(p.gamepad.id, "");
  assert.equal(p.gamepad.index, -1);
  assert.equal(p.gamepad.timestamp, 0);
  assert.deepEqual(p.input.profiles, ["test-controller", "generic-trigger"]);
  assert.equal(p.input.handedness, "left");
  assert.equal(p.source.actuatorIndex, 0);
  await c.close();
});
for (const raw of [true, false])
  test(
    "pulse " + raw + " receipt is preserved without inventing completion",
    async () => {
      const f = webXrFixture({ pulse: () => Promise.resolve(raw) }),
        c = connectWebXrHaptics("pulse", f.pulseOptions),
        r = await c.play({ value: 0.25, duration: 12.5 });
      assert.equal(r.raw, raw);
      assert.equal(r.result, raw);
      assert.equal(r.kind, "pulse");
      assert.equal(c.stats().ownedEffectMayBeActive, true);
      assert.deepEqual(f.calls[0], {
        operation: "pulse",
        value: 0.25,
        duration: 12.5,
      });
      const close = await c.close();
      assert.equal(close.reset, raw);
      assert.equal(close.forced, !raw);
      assert.equal(f.calls.at(-1).value, 0);
      assert.equal(f.calls.at(-1).duration, 0);
    },
  );
for (const effect of ["dual-rumble", "trigger-rumble"])
  for (const raw of [
    "complete",
    "preempted",
    "invalid-parameter",
    "not-supported",
  ])
    test("XR " + effect + " preserves native " + raw, async () => {
      const f = webXrFixture({ effect: () => Promise.resolve(raw) }),
        c = connectWebXrHaptics("effect", f.options);
      const r = await c.play({
        effect,
        parameters: {
          duration: 0,
          ...(effect === "trigger-rumble"
            ? { leftTrigger: 1, rightTrigger: 0 }
            : { strongMagnitude: 0, weakMagnitude: 1 }),
        },
      });
      assert.equal(r.raw, raw);
      assert.equal(r.result, raw);
      assert.equal(r.kind, "effect");
      assert.equal(c.api.actuator, f.actuator);
      await c.close();
      assert.equal(f.sessionEnds, 0);
    });
test("actuator API selection and pulse slot are exact;no fallback to a different kind or controller", async () => {
  const f = webXrFixture();
  delete f.pad.hapticActuators;
  assert.throws(
    () => connectWebXrHaptics("pulse", f.pulseOptions),
    code("unsupported"),
  );
  f.pad.hapticActuators = [f.pulseActuator];
  assert.throws(
    () => connectWebXrHaptics("pulse", { ...f.pulseOptions, actuatorIndex: 1 }),
    code("unsupported"),
  );
  delete f.pad.vibrationActuator;
  assert.throws(
    () => connectWebXrHaptics("effect", f.options),
    code("unsupported"),
  );
  assert.equal(f.calls.length, 0);
});
test("Chromium-like XR input with no exposed actuator returns setup guidance without output", async () => {
  const f = webXrFixture();
  f.pad.vibrationActuator = null;
  delete f.pad.hapticActuators;
  const d = webXrHapticsDevice("effect", f.options),
    s = await d.setup({}, { signal: new AbortController().signal });
  assert.equal(s.status, "action-required");
  assert.match(s.action.description, /no actuator/);
  assert.equal(f.calls.length, 0);
  assert.equal(f.listeners, 0);
});
test("membership is by exact active source object;matching handedness/profile does not retarget", () => {
  const f = webXrFixture();
  f.session.inputSources = [{ ...f.inputSource }];
  assert.throws(
    () => connectWebXrHaptics("pulse", f.pulseOptions),
    code("unavailable"),
  );
  assert.equal(f.calls.length, 0);
});
test("replaced gamepad/actuator or removed source closes before new output", async () => {
  for (const change of [
    (f) => {
      f.inputSource.gamepad = { ...f.pad };
    },
    (f) => {
      f.pad.hapticActuators[0] = { ...f.pulseActuator };
    },
    (f) => {
      f.session.inputSources = [];
    },
  ]) {
    const f = webXrFixture(),
      c = connectWebXrHaptics("pulse", f.pulseOptions);
    change(f);
    await assert.rejects(c.play({ value: 1, duration: 1 }), code("identity"));
    assert.equal(f.calls.length, 0);
    await c.close();
  }
});
test("input removal event fences a replacement even when its label and gamepad are reused", async () => {
  const f = webXrFixture(),
    c = connectWebXrHaptics("pulse", f.pulseOptions);
  const other = { ...f.inputSource };
  f.session.inputSources.push(other);
  f.remove(other);
  assert.equal(c.closed, false);
  f.remove();
  assert.equal(c.closed, true);
  await c.close();
  assert.equal(f.sessionEnds, 0);
});
test("XR visibility closes on hidden and visible-blurred;document visibility is independent", async () => {
  for (const state of ["hidden", "visible-blurred"]) {
    const f = webXrFixture(),
      c = connectWebXrHaptics("pulse", f.pulseOptions);
    f.document.visibilityState = "hidden";
    f.document.dispatchEvent(new Event("visibilitychange"));
    assert.equal(c.closed, false);
    f.visibility(state);
    await c.close();
    assert.equal(c.closed, true);
    assert.equal(f.listeners + f.events.count, 0);
    assert.equal(f.sessionEnds, 0);
  }
});
test("host session end and pagehide release acquisition without calling session.end", async () => {
  for (const kind of ["end", "pagehide"]) {
    const f = webXrFixture(),
      c = connectWebXrHaptics("pulse", f.pulseOptions);
    (kind === "end" ? f.session : f.events).dispatchEvent(new Event(kind));
    await c.close();
    assert.equal(c.closed, true);
    assert.equal(f.sessionEnds, 0);
    assert.equal(f.calls.length, 0);
  }
});
test("pre-aborted lifecycle and operation acquire/output nothing", async () => {
  const a = new AbortController();
  a.abort();
  const f = webXrFixture();
  assert.throws(
    () => connectWebXrHaptics("pulse", f.pulseOptions, a.signal),
    code("aborted"),
  );
  const c = connectWebXrHaptics("pulse", f.pulseOptions);
  await assert.rejects(
    c.play({ value: 1, duration: 0 }, a.signal),
    code("aborted"),
  );
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("pulse magnitudes/durations/accessor/extra fields reject before native dispatch", async () => {
  const f = webXrFixture(),
    c = connectWebXrHaptics("pulse", f.pulseOptions);
  let getters = 0;
  for (const r of [
    { value: -1, duration: 1 },
    { value: 1.1, duration: 1 },
    { value: NaN, duration: 1 },
    { value: 1, duration: Infinity },
    { value: 1, duration: -1 },
    { value: 1, duration: 5001 },
    { value: 1, duration: 1, amplitude: 0 },
    {
      get value() {
        getters++;
        return 1;
      },
      duration: 1,
    },
  ])
    await assert.rejects(c.play(r), code("input"));
  assert.equal(getters, 0);
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("effect requests use the same parameter limits and exact native support as ordinary gamepads", async () => {
  const f = webXrFixture(),
    c = connectWebXrHaptics("effect", { ...f.options, maxEffectMs: 100 });
  for (const r of [
    { effect: "dual-rumble", parameters: { leftTrigger: 1 } },
    { effect: "dual-rumble", parameters: { duration: 70, startDelay: 31 } },
    { effect: "dual-rumble", parameters: { weakMagnitude: NaN } },
  ])
    await assert.rejects(c.play(r), code("input"));
  f.actuator.effects = [];
  await assert.rejects(c.play({ effect: "dual-rumble" }), code("unsupported"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("bounded outstanding pulse promises reject overflow without queueing", async () => {
  const p = deferred(),
    f = webXrFixture({ pulse: () => p.promise }),
    c = connectWebXrHaptics("pulse", {
      ...f.pulseOptions,
      maxPendingEffects: 1,
    });
  const a = c.play({ value: 1, duration: 0 });
  await assert.rejects(c.play({ value: 1, duration: 0 }), code("busy"));
  assert.equal(f.calls.length, 1);
  p.resolve(true);
  await a;
  await c.close();
});
test("native dispatch reserves credit before a synchronous reentrant play", async () => {
  let c, inner;
  const f = webXrFixture({
    pulse: (value) => {
      if (value) inner = c.play({ value: 1, duration: 0 });
      return Promise.resolve(true);
    },
  });
  c = connectWebXrHaptics("pulse", { ...f.pulseOptions, maxPendingEffects: 1 });
  await c.play({ value: 1, duration: 0 });
  await assert.rejects(inner, code("busy"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("a synchronous reentrant stop joins the already published native reset", async () => {
  let c,
    inner,
    reentered = false;
  const f = webXrFixture({
    pulse: () => {
      if (!reentered) {
        reentered = true;
        inner = c.stop();
      }
      return Promise.resolve(true);
    },
  });
  c = connectWebXrHaptics("pulse", f.pulseOptions);
  const r = await c.stop();
  assert.equal(r.raw, true);
  assert.equal((await inner).raw, true);
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("pulse abort fences delivery,requests zero intensity,and keeps pending work quarantined", async () => {
  const p = deferred(),
    f = webXrFixture({
      pulse: (value) => (value ? p.promise : Promise.resolve(true)),
    }),
    a = new AbortController(),
    c = connectWebXrHaptics("pulse", f.pulseOptions);
  const play = c.play({ value: 1, duration: 0 }, a.signal);
  a.abort();
  await assert.rejects(play, code("aborted"));
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.pendingRequests, 1);
  assert.throws(
    () => connectWebXrHaptics("pulse", f.pulseOptions),
    code("busy"),
  );
  p.resolve(true);
  await tick();
  const next = connectWebXrHaptics("pulse", f.pulseOptions);
  await next.close();
});
test("native deadline and unknown result close with bounded waits and no session shutdown", async () => {
  for (const kind of ["deadline", "unknown"]) {
    const p = deferred(),
      f = webXrFixture({
        pulse: (value) =>
          !value
            ? Promise.resolve(true)
            : kind === "unknown"
              ? Promise.resolve("complete")
              : p.promise,
      }),
      c = connectWebXrHaptics("pulse", {
        ...f.pulseOptions,
        settleTimeoutMs: 5,
      });
    await assert.rejects(
      c.play({ value: 1, duration: 0 }),
      code(kind === "deadline" ? "deadline" : "native"),
    );
    await c.close();
    assert.equal(c.stats().pendingWaiters, 0);
    assert.equal(f.sessionEnds, 0);
    p.resolve(true);
  }
});
test("one lease pool prevents Gamepad and XR owners from driving the same native actuator", async () => {
  const g = gamepadFixture(),
    x = webXrFixture();
  x.inputSource.gamepad.vibrationActuator = g.actuator;
  const ordinary = connectGamepadHaptics(g.options);
  assert.throws(() => connectWebXrHaptics("effect", x.options), code("busy"));
  await ordinary.close();
  const xr = connectWebXrHaptics("effect", x.options);
  assert.throws(
    () => connectGamepadHaptics(g.options),
    (e) => e.code === "busy",
  );
  await xr.close();
  const again = connectGamepadHaptics(g.options);
  await again.close();
});
test("distinct selected actuators can be owned independently on the same input/session", async () => {
  const f = webXrFixture();
  f.pad.hapticActuators.push({ ...f.pulseActuator });
  const a = connectWebXrHaptics("pulse", f.pulseOptions),
    b = connectWebXrHaptics("pulse", { ...f.pulseOptions, actuatorIndex: 1 });
  await a.close();
  assert.equal(b.closed, false);
  await b.play({ value: 0, duration: 0 });
  await b.close();
});
test("canonical common profile/play/stop retain typed raw data and host authorization", async () => {
  const f = webXrFixture();
  let allowed = false;
  const api = createHealthApi(
      { feedback: webXrHapticsDevice("pulse", f.pulseOptions) },
      {
        authorize: ({ operation }) => {
          if (operation === "command:play" && !allowed) throw Error("denied");
        },
      },
    ),
    h = api.device("feedback");
  await h.start({});
  const p = await h.getProfile();
  assert.equal(p.status, "ok");
  assert.equal(p.raw, f.inputSource);
  assert.equal(
    (await h.command("play", { value: 1, duration: 0 })).status,
    "source-error",
  );
  assert.equal(f.calls.length, 0);
  allowed = true;
  const r = await h.command("play", { value: 0, duration: 0 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.raw, true);
  assert.equal((await h.command("stop")).data.raw, true);
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.forced, false);
  assert.equal(f.sessionEnds, 0);
});
