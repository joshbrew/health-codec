import { test } from "node:test";
import assert from "node:assert/strict";
import { hapticsOwnership } from "../dist/local/haptics-lifecycle.js";
import { connectWebVibration } from "../dist/local/web-vibration.js";
import { connectWebXrHaptics } from "../dist/local/webxr.js";
import { connectGamepadHaptics } from "../dist/local/gamepad.js";
import { connectCapacitorHaptics } from "../dist/local/capacitor-haptics.js";
import { connectAppleHaptics } from "../dist/local/apple-haptics.js";
import { connectOpenXrPcm } from "../dist/local/openxr-pcm.js";
import { vibrationFixture } from "./web-vibration-fixture.mjs";
import { webXrFixture } from "./webxr-fixture.mjs";
import { gamepadFixture, deferred } from "./gamepad-fixture.mjs";
import { capacitorHapticsFixture } from "./capacitor-haptics-fixture.mjs";
import { appleHapticsFixture } from "./apple-haptics-fixture.mjs";
import { openXrPcmFixture } from "./openxr-pcm-fixture.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  busy = (e) => e.code === "busy";
test("browser vibration rejected cancellation never releases uncertain ownership", async () => {
  const f = vibrationFixture({ vibrate: (p) => p !== 0 }),
    before = hapticsOwnership().unreleasedLeases,
    c = connectWebVibration(f.options);
  await c.play({ pattern: 10 });
  assert.equal((await c.close()).forced, true);
  assert.equal(hapticsOwnership().unreleasedLeases, before + 1);
  assert.throws(() => connectWebVibration(f.options), busy);
  assert.equal(f.listeners, 0);
});
test("WebXR positive pulse receipt is not mistaken for a successful stop", async () => {
  const f = webXrFixture({ pulse: (value) => Promise.resolve(value > 0) }),
    before = hapticsOwnership().unreleasedLeases,
    c = connectWebXrHaptics("pulse", f.pulseOptions);
  await c.play({ value: 1, duration: 10 });
  assert.equal((await c.close()).reset, false);
  assert.throws(() => connectWebXrHaptics("pulse", f.pulseOptions), busy);
  assert.equal(hapticsOwnership().unreleasedLeases, before + 1);
});
test("Gamepad failed reset keeps both shared actuator and slot lease", async () => {
  const f = gamepadFixture({
      play: () => Promise.resolve("not-supported"),
      reset: () => Promise.resolve("preempted"),
    }),
    c = connectGamepadHaptics(f.options);
  await c.play({ effect: "dual-rumble", parameters: { duration: 1 } });
  assert.equal((await c.close()).reset, "preempted");
  assert.throws(() => connectGamepadHaptics(f.options), busy);
});
test("late successful stop acknowledges cleanup once, without rewriting the timed-out receipt", async () => {
  const stop = deferred(),
    play = deferred(),
    f = webXrFixture({ pulse: (v) => (v ? play.promise : stop.promise) }),
    before = hapticsOwnership().unreleasedLeases,
    c = connectWebXrHaptics("pulse", { ...f.pulseOptions, settleTimeoutMs: 5 });
  const p = c.play({ value: 1, duration: 1 });
  const closing = c.close();
  await assert.rejects(p);
  const receipt = await closing;
  assert.equal(receipt.reset, "deadline");
  play.resolve(true);
  stop.resolve(true);
  await tick();
  assert.equal(hapticsOwnership().unreleasedLeases, before);
  assert.equal(await c.close(), receipt);
  const next = connectWebXrHaptics("pulse", f.pulseOptions);
  await next.close();
  assert.equal(hapticsOwnership().unreleasedLeases, before);
});
test("malformed native open without a token cannot prove resource release", async () => {
  const f = openXrPcmFixture(),
    before = hapticsOwnership().unreleasedLeases;
  f.host.open = async () => ({
    extensionEnabled: true,
    binding: "left",
    state: 5,
  });
  await assert.rejects(
    connectOpenXrPcm({ host: f.host }),
    (e) => e.code === "protocol",
  );
  await assert.rejects(connectOpenXrPcm({ host: f.host }), busy);
  assert.equal(hapticsOwnership().unreleasedLeases, before + 1);
});
test("opaque native open rejection retains uncertain scope instead of guessing no acquisition", async () => {
  const f = openXrPcmFixture();
  f.host.open = async () => {
    throw Error("lost open acknowledgement");
  };
  await assert.rejects(
    connectOpenXrPcm({ host: f.host }),
    (e) => e.code === "native",
  );
  await assert.rejects(connectOpenXrPcm({ host: f.host }), busy);
});
test("shared native close validator failures settle as failed without unhandled rejections", async () => {
  const f = openXrPcmFixture(),
    c = await connectOpenXrPcm({ host: f.host });
  f.host.close = async () =>
    Object.defineProperty({}, "released", {
      enumerable: true,
      get() {
        throw Error("invalid data");
      },
    });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(connectOpenXrPcm({ host: f.host }), busy);
});
test("lifecycle-aborted native setup consistently reports aborted and awaits late cleanup", async () => {
  const f = openXrPcmFixture(),
    opening = deferred(),
    open = f.host.open,
    controller = new AbortController();
  f.host.open = async () => {
    await opening.promise;
    return open();
  };
  const p = connectOpenXrPcm({ host: f.host, signal: controller.signal });
  controller.abort();
  await assert.rejects(p, (e) => e.code === "aborted");
  opening.resolve();
  await tick();
  assert.deepEqual(f.calls, ["open", "close"]);
});
test("Capacitor failed selectionEnd cannot hand the selection generator to another owner", async () => {
  const f = capacitorHapticsFixture({
      run: (m) =>
        m === "selectionEnd"
          ? Promise.reject(Error("selection close failed"))
          : Promise.resolve(),
    }),
    c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  assert.equal((await c.close()).selectionEnd, "failed");
  await assert.rejects(connectCapacitorHaptics(f.options), busy);
});
test("Apple stopped engine with cleanup errors does not certify resource release", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    return m === "close"
      ? { ...v, errors: ["audio resource not released"] }
      : v;
  };
  const c = await connectAppleHaptics({ bridge: f.bridge });
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.native.stopped, true);
  assert.equal(r.native.errors.length, 1);
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), busy);
});
test("Apple malformed open with unknown native identity remains quarantined", async () => {
  const f = appleHapticsFixture();
  f.bridge.request = async () => ({
    generation: 0,
    capabilities: {
      supportsHaptics: true,
      supportsAudio: true,
      scope: "device",
    },
  });
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }));
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), busy);
});
test("ownership snapshots contain only a frozen count and trigger no backend acquisition", () => {
  const v = hapticsOwnership();
  assert.deepEqual(Object.keys(v), ["unreleasedLeases", "unconfirmedLeases"]);
  assert.ok(
    Number.isSafeInteger(v.unreleasedLeases) && v.unreleasedLeases >= 0,
  );
  assert.ok(Object.isFrozen(v));
});
test("Apple audio release counts must reconcile even without a native error message", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    return m === "close" ? { ...v, audioRequested: 1, audioReleased: 0 } : v;
  };
  const c = await connectAppleHaptics({ bridge: f.bridge });
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), busy);
});
test("Apple callback-detach failures remain visible and do not release the native scope", async () => {
  const f = appleHapticsFixture(),
    errors = [];
  f.bridge.subscribe = () => () => {
    throw Error("unsubscribe failed");
  };
  const c = await connectAppleHaptics({
    bridge: f.bridge,
    onCallbackError: (e) => errors.push(e),
  });
  assert.equal((await c.close()).forced, true);
  assert.equal(errors.length, 1);
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), busy);
});
