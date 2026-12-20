import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAndroidViewFeedback as connect,
  androidViewFeedbackConstants as catalog,
  AndroidViewFeedbackError as E,
  createAndroidViewFeedbackBridge,
} from "../dist/local/android-view-feedback.js";
import { androidViewFixture } from "./android-view-fixture.mjs";
import { deferred, nextTurn } from "./apple-haptics-fixture.mjs";
import { proveAndroidView } from "./android-view-proof.mjs";
const make = (opts) => androidViewFixture(catalog, opts),
  code = (c) => (e) => e instanceof E && e.code === c;
test("public SDK catalog and descriptors are immutable", () => {
  assert.ok(Object.isFrozen(catalog));
  assert.ok(catalog.every(Object.isFrozen));
  assert.throws(() => {
    catalog[0].id = 99;
  }, TypeError);
});
test("explicit receiver clock and native clocks retain their units", async () => {
  const f = make({ clock: () => 100000 }),
    c = await connect({
      bridge: f.bridge,
      clock: () => 100000,
      requestTimeoutMs: 123,
    });
  assert.equal((await c.play({ type: "CONFIRM" })).nativeTimeMs, 100000);
  assert.equal(f.calls.at(-1).request.expiresAtMs, 100123);
  const s = await c.snapshot();
  assert.equal(s.nativeTimeMs, 100000);
  assert.equal(s.uptimeMs, 1234);
  await c.close();
});
test("expired or skewed receiver deadline is a native error and is never retried", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge, clock: () => 0 });
  await assert.rejects(
    c.play({ type: "LONG_PRESS" }),
    (e) => e.native.code === 8,
  );
  assert.equal(f.calls.filter((r) => r.method === "play").length, 1);
  await c.close();
});
test("invalid clock output fails before native cue allocation", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge, clock: () => NaN });
  await assert.rejects(c.play({ type: "LONG_PRESS" }), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("malformed native clock is not presented as a valid snapshot", async () => {
  const f = make(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    return m === "snapshot" ? { ...v, uptimeMs: -1 } : v;
  };
  const c = await connect({ bridge: f.bridge });
  await assert.rejects(c.snapshot(), code("protocol"));
  await c.close();
});
test("portable common/native envelope contract", async () =>
  assert.equal(
    (
      await proveAndroidView(
        () => import("../dist/local/android-view-feedback.js"),
        () => import("../dist/api/index.js"),
        () => import("./android-view-fixture.mjs"),
      )
    ).all21PublicCues,
    true,
  ));
test("SDK aliases,negative NO_HAPTICS and zero LONG_PRESS retained", () => {
  assert.equal(catalog.find((x) => x.name === "LONG_PRESS").id, 0);
  assert.equal(catalog.find((x) => x.name === "NO_HAPTICS").id, -1);
  assert.equal(
    catalog.find((x) => x.name === "KEYBOARD_PRESS").id,
    catalog.find((x) => x.name === "KEYBOARD_TAP").id,
  );
});
test("unsupported API-level constant rejected before native play;no substitute", async () => {
  const f = make({ sdkInt: 26 }),
    c = await connect({ bridge: f.bridge });
  await assert.rejects(c.play({ type: "TOGGLE_ON" }), code("unsupported"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("watch form factor is native-reported without inventing OS or certification", async () => {
  const f = make({ watchDevice: true }),
    c = await connect({ bridge: f.bridge });
  assert.equal(c.profile().capabilities.platform, "android");
  assert.equal(c.profile().capabilities.watchDevice, true);
  await c.close();
});
test("all native flag bits preserved,including explicit zero and omission", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  for (const flags of [undefined, 0, 1, 2, 3]) {
    const r = await c.play({
      type: "LONG_PRESS",
      ...(flags === undefined ? {} : { flags }),
    });
    assert.equal(r.flags, flags ?? 0);
    assert.equal(
      Object.hasOwn(f.calls.at(-1).request.cue, "flags"),
      flags !== undefined,
    );
  }
  await c.close();
});
test("SDK false is not converted into exception,completion or physical unsupported", async () => {
  const f = make({ performed: false }),
    c = await connect({ bridge: f.bridge });
  assert.equal((await c.play({ type: "CONFIRM" })).performed, false);
  assert.equal("stop" in c, false);
  await c.close();
});
test("native authorization errors retain identity and queries consume no authorization", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  await c.snapshot();
  assert.equal(f.policyCalls, 0);
  f.setAuthorized(false);
  await assert.rejects(
    c.play({ type: "LONG_PRESS" }),
    (e) =>
      e.code === "native" &&
      e.native.code === 4 &&
      e.native.className === "NativeFault",
  );
  await c.close();
});
test("active view policy remains native and cannot be overridden by cue", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  f.state.windowFocused = false;
  await assert.rejects(
    c.play({ type: "LONG_PRESS" }),
    (e) => e.native.code === 3,
  );
  await assert.rejects(
    c.play({ type: "LONG_PRESS", hostActive: true }),
    code("input"),
  );
  await c.close();
});
test("invalid/undefined flags and extra vibration fields never cross native boundary", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  for (const cue of [
    { type: "LONG_PRESS", flags: undefined },
    { type: "LONG_PRESS", flags: 4 },
    { type: "LONG_PRESS", flags: -1 },
    { type: "LONG_PRESS", flags: 0.5 },
    { type: "LONG_PRESS", flags: true },
    { type: "invented" },
    { type: "LONG_PRESS", duration: 100 },
  ])
    await assert.rejects(c.play(cue), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("cue accessor never executed", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  let read = 0;
  await assert.rejects(
    c.play({
      get type() {
        read++;
        return "LONG_PRESS";
      },
    }),
    code("input"),
  );
  assert.equal(read, 0);
  await c.close();
});
test("raw response mutation cannot expand private capability gate or redirect session", async () => {
  const f = make({ sdkInt: 26 }),
    c = await connect({ bridge: f.bridge });
  c.api.opened.session = "foreign";
  c.api.opened.capabilities.constants.push({
    name: "TOGGLE_ON",
    id: 21,
    minSdk: 34,
  });
  await assert.rejects(c.play({ type: "TOGGLE_ON" }), code("unsupported"));
  await c.play({ type: "LONG_PRESS" });
  assert.equal(f.calls.at(-1).request.session, "view-session");
  await c.close();
});
test("single owner and one idempotent close", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  assert.equal(c.close(), c.close());
  await c.close();
  const n = await connect({ bridge: f.bridge });
  await n.close();
});
test("one pending native cue;no hidden play queue", async () => {
  const f = make(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : request(m, r));
  const c = await connect({ bridge: f.bridge }),
    p = c.play({ type: "LONG_PRESS" });
  await assert.rejects(c.snapshot(), code("busy"));
  d.resolve({
    session: "view-session",
    type: "LONG_PRESS",
    id: 0,
    flags: 0,
    method: "performHapticFeedback",
    performed: true,
    userActionAuthorized: true,
    nativeTimeMs: Date.now(),
  });
  await p;
  await c.close();
});
test("invalid lifecycle signal fails before native ownership", async () => {
  const f = make();
  await assert.rejects(
    connect({ bridge: f.bridge, signal: { aborted: false } }),
    code("input"),
  );
  assert.equal(f.calls.length, 0);
});
test("invalid operation signal fails before native work", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  await assert.rejects(c.snapshot({ aborted: false }), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("pre-aborted setup sends no native open", async () => {
  const f = make(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connect({ bridge: f.bridge, signal: a.signal }),
    code("aborted"),
  );
  assert.equal(f.calls.length, 0);
});
test("lifecycle abort releases only the session;no stop cue or cancel invented", async () => {
  const f = make(),
    a = new AbortController(),
    c = await connect({ bridge: f.bridge, signal: a.signal });
  a.abort();
  assert.equal((await c.close()).native.outputStop, "unsupported");
  assert.deepEqual(
    f.calls.map((x) => x.method),
    ["open", "close"],
  );
});
test("request timeout retains reservation through unsettled work", async () => {
  const f = make(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "snapshot" ? d.promise : request(m, r));
  const c = await connect({ bridge: f.bridge, requestTimeoutMs: 10 });
  await assert.rejects(c.snapshot(), code("deadline"));
  await c.close();
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  d.resolve({ session: "view-session", state: f.state });
  await nextTurn();
  const n = await connect({ bridge: f.bridge });
  await n.close();
});
test("late open is closed exactly once before reuse", async () => {
  const f = make(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : request(m, r));
  await assert.rejects(
    connect({ bridge: f.bridge, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  d.resolve(await request("open", {}));
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((x) => x.method === "close").length, 1);
});
test("malformed acquired profile is cleaned up", async () => {
  const f = make(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    if (m === "open")
      return {
        ...v,
        capabilities: {
          ...v.capabilities,
          constants: [{ name: "invented", id: 0, minSdk: 3 }],
        },
      };
    return v;
  };
  await assert.rejects(connect({ bridge: f.bridge }), code("protocol"));
  assert.equal(f.calls.at(-1).method, "close");
});
test("wrong release receipt quarantines bridge", async () => {
  const f = make(),
    request = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.resolve({
          session: r.session,
          released: false,
          outputStop: "unsupported",
        })
      : request(m, r);
  const c = await connect({ bridge: f.bridge });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
});
test("acknowledgment cannot substitute constant,flags or performed shape", async () => {
  for (const override of [
    { id: 1 },
    { type: "CONFIRM" },
    { flags: 2 },
    { performed: "true" },
    { userActionAuthorized: false },
  ]) {
    const f = make(),
      request = f.bridge.request;
    f.bridge.request = async (m, r) => {
      const v = await request(m, r);
      return m === "play" ? { ...v, ...override } : v;
    };
    const c = await connect({ bridge: f.bridge });
    await assert.rejects(c.play({ type: "LONG_PRESS" }), code("protocol"));
    await c.close();
  }
});
test("host lifecycle release remains idempotent for a later JS close", async () => {
  const f = make(),
    c = await connect({ bridge: f.bridge });
  f.invalidate();
  assert.equal((await c.close()).native.released, true);
});
test("native host envelope errors stay raw and malformed envelopes fail", async () => {
  const error = {
      domain: "SDK",
      code: 4,
      className: "SecurityException",
      description: "policy",
    },
    h = { request: async () => ({ ok: false, error }) },
    b = createAndroidViewFeedbackBridge(h);
  await assert.rejects(connect({ bridge: b }), (e) => e.native === error);
  for (const value of [null, {}, true]) {
    const b = createAndroidViewFeedbackBridge({ request: async () => value });
    await assert.rejects(connect({ bridge: b }), code("protocol"));
  }
});
