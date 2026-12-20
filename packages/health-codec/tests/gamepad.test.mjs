import test from "node:test";
import assert from "node:assert/strict";
import {
  connectGamepadHaptics,
  discoverGamepads,
  gamepadHapticsDevice,
  GamepadHapticsError,
} from "../dist/local/gamepad.js";
import { createHealthApi } from "../dist/api/index.js";
import { deferred, gamepadFixture } from "./gamepad-fixture.mjs";
const request = {
  effect: "dual-rumble",
  parameters: { duration: 10, strongMagnitude: 0.2, weakMagnitude: 0 },
};
const code = (c) => (e) => e instanceof GamepadHapticsError && e.code === c;
const tick = () => new Promise((r) => setTimeout(r, 0));
test("registration is inert;connect and idle close dispatch no actuator output", async () => {
  const f = gamepadFixture();
  gamepadHapticsDevice(f.options);
  assert.equal(f.reads, 0);
  assert.equal(f.events.count, 0);
  const c = connectGamepadHaptics(f.options);
  assert.equal(f.calls.length, 0);
  assert.equal(c.api.gamepad, f.pad);
  assert.equal(c.api.actuator, f.actuator);
  assert.equal((await c.close()).reset, "not-needed");
  assert.equal(f.calls.length, 0);
  assert.equal(f.events.count + f.document.count, 0);
});
test("discovery preserves sparse native slots and exact index/ID;no first-device fallback", async () => {
  const f = gamepadFixture({ index: 2, id: "測定 🎮" });
  assert.equal(discoverGamepads(f.environment), f.pads);
  assert.throws(
    () => connectGamepadHaptics({ ...f.options, index: 0 }),
    code("unavailable"),
  );
  assert.throws(
    () => connectGamepadHaptics({ ...f.options, expectedId: "other" }),
    code("identity"),
  );
  const c = connectGamepadHaptics({ ...f.options, expectedId: "測定 🎮" });
  assert.equal(c.profile().device.id, "測定 🎮");
  await c.close();
});
test("ordinary gamepad selection rejects XR mappings and disconnected devices", () => {
  const f = gamepadFixture();
  f.pad.mapping = "xr-standard";
  assert.throws(() => connectGamepadHaptics(f.options), code("identity"));
  f.pad.mapping = "";
  f.pad.connected = false;
  assert.throws(() => connectGamepadHaptics(f.options), code("unavailable"));
});
test("missing native actuator rejects;missing effects never implies dual rumble", async () => {
  const f = gamepadFixture();
  f.pad.vibrationActuator = null;
  assert.throws(() => connectGamepadHaptics(f.options), code("unsupported"));
  f.pad.vibrationActuator = f.actuator;
  delete f.actuator.effects;
  f.actuator.type = "dual-rumble";
  const c = connectGamepadHaptics(f.options);
  assert.deepEqual(c.profile().actuator.supportedEffects, []);
  assert.equal(c.profile().actuator.type, "dual-rumble");
  await assert.rejects(c.play(request), code("unsupported"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("profile preserves native zeros,unknown reported effects and input clock without invented UTC", async () => {
  const f = gamepadFixture({ effects: ["future-effect", "trigger-rumble"] });
  const c = connectGamepadHaptics(f.options),
    p = c.profile();
  assert.equal(p.device.timestamp, 0);
  assert.deepEqual(p.actuator.effects, ["future-effect", "trigger-rumble"]);
  assert.deepEqual(p.actuator.supportedEffects, ["trigger-rumble"]);
  assert.equal(c.api.gamepad.buttons[0].value, 0);
  await c.close();
});
for (const effect of ["dual-rumble", "trigger-rumble"])
  for (const native of [
    "complete",
    "preempted",
    "invalid-parameter",
    "not-supported",
  ])
    test(
      effect +
        " keeps native " +
        native +
        " result and original request fields",
      async () => {
        const f = gamepadFixture({ play: () => Promise.resolve(native) }),
          c = connectGamepadHaptics(f.options),
          parameters = {
            duration: 0,
            startDelay: 0,
            strongMagnitude: 0,
            weakMagnitude: 0,
            ...(effect === "trigger-rumble"
              ? { leftTrigger: 1, rightTrigger: 0 }
              : {}),
          };
        const r = await c.play({ effect, parameters });
        assert.equal(r.raw, native);
        assert.equal(r.result, native);
        assert.deepEqual(f.calls[0].parameters, parameters);
        assert.deepEqual(r.request, { effect, parameters });
        parameters.strongMagnitude = 1;
        assert.equal(r.request.parameters.strongMagnitude, 0);
        assert.equal(
          (await c.close()).reset,
          native === "complete" || native === "preempted"
            ? "not-needed"
            : "complete",
        );
      },
    );
test("omitted parameters remain omitted rather than copied native defaults", async () => {
  const f = gamepadFixture(),
    c = connectGamepadHaptics(f.options),
    r = await c.play({ effect: "dual-rumble" });
  assert.equal(Object.hasOwn(r.request, "parameters"), false);
  assert.equal(f.calls[0].parameters, undefined);
  await c.close();
});
test("effect support is exact and unsupported requests do not preempt a valid effect", async () => {
  const p = deferred(),
    f = gamepadFixture({ effects: ["dual-rumble"], play: () => p.promise }),
    c = connectGamepadHaptics(f.options);
  const a = c.play(request);
  await assert.rejects(
    c.play({ effect: "trigger-rumble" }),
    code("unsupported"),
  );
  assert.equal(f.calls.length, 1);
  p.resolve("complete");
  await a;
  await c.close();
});
test("invalid values,ignored fields and duration+delay overflow never reach hardware", async () => {
  const f = gamepadFixture(),
    c = connectGamepadHaptics({ ...f.options, maxEffectMs: 100 });
  for (const parameters of [
    { duration: -1 },
    { duration: 1.1 },
    { duration: NaN },
    { startDelay: Infinity },
    { duration: 70, startDelay: 31 },
    { strongMagnitude: 1.01 },
    { weakMagnitude: -0.1 },
    { strongMagnitude: "1" },
    { leftTrigger: 0.5 },
    { unknown: 0 },
  ])
    await assert.rejects(
      c.play({ effect: "dual-rumble", parameters }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("accessor/prototype/symbol request fields reject without evaluating them", async () => {
  let reads = 0;
  const f = gamepadFixture();
  assert.throws(
    () =>
      gamepadHapticsDevice({
        ...f.options,
        get maxEffectMs() {
          reads++;
          return 1;
        },
      }),
    code("input"),
  );
  const c = connectGamepadHaptics(f.options);
  await assert.rejects(
    c.play({
      get effect() {
        reads++;
        return "dual-rumble";
      },
    }),
    code("input"),
  );
  await assert.rejects(
    c.play({
      effect: "dual-rumble",
      parameters: JSON.parse('{"__proto__":{}}'),
    }),
    code("input"),
  );
  await assert.rejects(
    c.play({ effect: "dual-rumble", [Symbol()]: 1 }),
    code("input"),
  );
  assert.equal(reads, 0);
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("overlapping effects retain native preemption and old settlement cannot clear new ownership", async () => {
  const a = deferred(),
    b = deferred();
  let n = 0;
  const f = gamepadFixture({
      play: () => (++n === 1 ? a.promise : b.promise),
      reset: () => {
        b.resolve("preempted");
        return Promise.resolve("complete");
      },
    }),
    c = connectGamepadHaptics(f.options);
  const first = c.play(request),
    second = c.play(request);
  a.resolve("preempted");
  assert.equal((await first).result, "preempted");
  assert.equal(c.stats().ownedEffectMayBeActive, true);
  const close = c.close();
  await assert.rejects(second, code("closed"));
  assert.equal((await close).reset, "complete");
  assert.equal(f.calls.filter((x) => x.operation === "reset").length, 1);
});
test("bounded native credits reject excess calls without a queue", async () => {
  const p = deferred(),
    f = gamepadFixture({ play: () => p.promise }),
    c = connectGamepadHaptics({ ...f.options, maxPendingEffects: 1 });
  const a = c.play(request);
  await assert.rejects(c.play(request), code("busy"));
  assert.equal(f.calls.length, 1);
  p.resolve("complete");
  await a;
  await c.close();
});
test("concurrent stops share one native reset and raw outcome", async () => {
  const reset = deferred(),
    f = gamepadFixture({ reset: () => reset.promise }),
    c = connectGamepadHaptics(f.options);
  const a = c.stop(),
    b = c.stop();
  assert.equal(f.calls.length, 1);
  await assert.rejects(c.play(request), code("busy"));
  reset.resolve("complete");
  assert.equal((await a).raw, "complete");
  assert.equal((await b).raw, "complete");
  await c.close();
});
test("close is published before synchronous native reentry and clears listeners", async () => {
  const p = deferred();
  let c, reentry;
  const f = gamepadFixture({
    play: () => p.promise,
    reset: () => {
      reentry = c.close();
      p.resolve("preempted");
      return Promise.resolve("complete");
    },
  });
  c = connectGamepadHaptics(f.options);
  const a = c.play(request);
  const close = c.close();
  assert.equal(close, reentry);
  assert.equal(close, c.close());
  await assert.rejects(a, code("closed"));
  assert.equal((await close).forced, false);
  assert.equal(f.events.count + f.document.count, 0);
});
test("cleanup timeout reports unsettled work and keeps the actuator lease until it settles", async () => {
  const play = deferred(),
    reset = deferred(),
    f = gamepadFixture({
      play: () => play.promise,
      reset: () => reset.promise,
    }),
    c = connectGamepadHaptics({ ...f.options, settleTimeoutMs: 10 });
  const a = c.play(request);
  const close = c.close();
  await assert.rejects(a, code("closed"));
  const r = await close;
  assert.equal(r.forced, true);
  assert.equal(r.reset, "deadline");
  assert.equal(r.pendingRequests, 2);
  assert.throws(() => connectGamepadHaptics(f.options), code("busy"));
  play.resolve("preempted");
  reset.resolve("complete");
  await tick();
  const next = connectGamepadHaptics(f.options);
  await next.close();
  assert.equal(c.stats().pendingWaiters, 0);
});
test("aborted startup or play sends no output", async () => {
  const f = gamepadFixture(),
    a = new AbortController();
  a.abort();
  assert.throws(
    () => connectGamepadHaptics(f.options, a.signal),
    code("aborted"),
  );
  const c = connectGamepadHaptics(f.options);
  await assert.rejects(c.play(request, a.signal), code("aborted"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("abort during effect closes ownership and requests a reset", async () => {
  const p = deferred(),
    a = new AbortController(),
    f = gamepadFixture({
      play: () => p.promise,
      reset: () => {
        p.resolve("preempted");
        return Promise.resolve("complete");
      },
    }),
    c = connectGamepadHaptics(f.options);
  const promise = c.play(request, a.signal);
  a.abort();
  await assert.rejects(promise, code("aborted"));
  assert.equal((await c.close()).reset, "complete");
  assert.equal(f.events.count + f.document.count, 0);
});
test("effect deadline closes instead of leaking an unbounded wait or queue", async () => {
  const p = deferred(),
    f = gamepadFixture({ play: () => p.promise }),
    c = connectGamepadHaptics({ ...f.options, settleTimeoutMs: 5 });
  await assert.rejects(c.play({ effect: "dual-rumble" }), code("deadline"));
  assert.equal((await c.close()).forced, true);
  assert.equal(c.stats().pendingWaiters, 0);
  p.resolve("preempted");
});
test("changed actuator or controller ID is fenced before output", async () => {
  for (const change of [
    (f) => {
      f.pad.id = "replacement";
    },
    (f) => {
      f.pad.vibrationActuator = { ...f.actuator };
    },
  ]) {
    const f = gamepadFixture(),
      c = connectGamepadHaptics(f.options);
    change(f);
    await assert.rejects(c.play(request), code("identity"));
    assert.equal(f.calls.length, 0);
    await c.close();
  }
});
test("disconnect event fences same-index reconnection and ignores other controllers", async () => {
  const f = gamepadFixture(),
    c = connectGamepadHaptics(f.options);
  f.disconnect(10);
  assert.equal(c.closed, false);
  f.disconnect();
  assert.equal(c.closed, true);
  await assert.rejects(c.play(request), code("closed"));
  await c.close();
});
test("visibility and pagehide close sessions without starting effects", async () => {
  for (const event of ["visibility", "pagehide"]) {
    const f = gamepadFixture(),
      c = connectGamepadHaptics(f.options);
    if (event === "visibility") f.hide();
    else f.events.dispatchEvent(new Event("pagehide"));
    await c.close();
    assert.equal(c.closed, true);
    assert.equal(f.calls.length, 0);
    assert.equal(f.events.count + f.document.count, 0);
  }
});
test("native rejection retains its cause;unexpected native outcomes are not relabeled complete", async () => {
  for (const outcome of ["failure", "future"]) {
    const cause = new DOMException("native detail", "InvalidStateError"),
      f = gamepadFixture({
        play: () =>
          outcome === "failure"
            ? Promise.reject(cause)
            : Promise.resolve("future-result"),
      }),
      c = connectGamepadHaptics(f.options);
    await assert.rejects(
      c.play(request),
      (e) =>
        e.code === "native" && (outcome !== "failure" || e.cause === cause),
    );
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("same browser slot and actuator cannot be owned by multiple definitions", async () => {
  const f = gamepadFixture(),
    c = connectGamepadHaptics(f.options);
  assert.throws(() => connectGamepadHaptics(f.options), code("busy"));
  const other = gamepadFixture();
  other.pad.vibrationActuator = f.actuator;
  assert.throws(() => connectGamepadHaptics(other.options), code("busy"));
  await c.close();
  const next = connectGamepadHaptics(f.options);
  await next.close();
});
test("common setup guides missing access,profile keeps raw input,and commands use host authorization", async () => {
  const f = gamepadFixture(),
    operations = [];
  let allow = false;
  const api = createHealthApi(
      { controller: gamepadHapticsDevice(f.options) },
      {
        authorize: ({ operation }) => {
          operations.push(operation);
          if (operation === "command:play" && !allow)
            throw Error("host denied");
        },
      },
    ),
    h = api.device("controller");
  await h.start({});
  const profile = await h.getProfile();
  assert.equal(profile.status, "ok");
  assert.equal(profile.raw, f.pad);
  const denied = await h.command("play", request);
  assert.equal(denied.status, "source-error");
  assert.equal(f.calls.length, 0);
  allow = true;
  const r = await h.command("play", request);
  assert.equal(r.status, "ok");
  assert.equal(r.data.raw, "complete");
  assert.ok(operations.includes("command:play"));
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.forced, false);
  const missing = gamepadFixture();
  missing.pads[0] = null;
  const d = gamepadHapticsDevice(missing.options),
    setup = await d.setup({}, { signal: new AbortController().signal });
  assert.equal(setup.status, "action-required");
  assert.equal(missing.calls.length, 0);
});
