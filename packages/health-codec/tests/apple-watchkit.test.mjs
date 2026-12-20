import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectWatchKitFeedback,
  createWebKitWatchKitFeedbackBridge,
  WatchKitFeedbackError as E,
} from "../dist/local/apple-watchkit.js";
import {
  watchKitFixture,
  deferred,
  nextTurn,
  cueTypes,
} from "./apple-watchkit-fixture.mjs";
import { proveWatchKit } from "./apple-watchkit-proof.mjs";
const code = (c) => (e) => e instanceof E && e.code === c;
test("portable common/native/phone-relay fixture", async () =>
  assert.equal(
    (
      await proveWatchKit(
        () => import("../dist/local/apple-watchkit.js"),
        () => import("../dist/api/index.js"),
        () => import("./apple-watchkit-fixture.mjs"),
      )
    ).fixtureOnly,
    true,
  ));
test("all named cues preserve exact native strings and stop remains a cue", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  for (const type of cueTypes) await c.play({ type });
  assert.deepEqual(
    f.calls.filter((c) => c.method === "play").map((c) => c.request.type),
    cueTypes,
  );
  assert.equal("stop" in c, false);
  await c.close();
  assert.equal(
    f.calls.filter((c) => c.method === "play" && c.request.type === "stop")
      .length,
    1,
  );
});
test("receiver expiry uses explicit Unix-ms clock without changing native clocks", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({
      bridge: f.bridge,
      clock: f.clock,
      requestTimeoutMs: 1200,
    });
  const r = await c.play({ type: "click" });
  assert.equal(f.calls.at(-1).request.expiresAtMs, 2200);
  assert.equal(r.nativeTimeMs, 1000);
  assert.equal((await c.snapshot()).uptimeMs, 500);
  await c.close();
});
test("host policy errors preserved;heart-rate block is not hidden", async () => {
  const f = watchKitFixture({ state: { heartRateCollectionActive: true } }),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await assert.rejects(c.play({ type: "click" }), (e) => e.native?.code === 4);
  assert.equal(c.profile().state.heartRateCollectionActive, true);
  await c.close();
});
test("explicit host HR interruption policy retained without pretending collection stopped", async () => {
  const f = watchKitFixture({
      state: {
        heartRateCollectionActive: true,
        heartRateInterruptionAllowed: true,
      },
    }),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  const r = await c.play({ type: "click" });
  assert.equal(r.state.heartRateCollectionActive, true);
  assert.equal(
    c.profile().capabilities.heartRatePolicy,
    "host-allows-interruption",
  );
  await c.close();
});
test("background requires host workout policy;inactive always rejects", async () => {
  for (const applicationState of ["background", "inactive"]) {
    const f = watchKitFixture({ state: { applicationState } }),
      c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
    await assert.rejects(
      c.play({ type: "click" }),
      (e) => e.native?.code === 3,
    );
    f.state.backgroundWorkoutAllowed = true;
    if (applicationState === "background") await c.play({ type: "click" });
    else
      await assert.rejects(
        c.play({ type: "click" }),
        (e) => e.native?.code === 3,
      );
    await c.close();
  }
});
test("pacing errors never cause automatic retry or queueing", async () => {
  const f = watchKitFixture({ capabilities: { minimumIntervalMs: 100 } }),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await c.play({ type: "click" });
  await assert.rejects(c.play({ type: "click" }), (e) => e.native?.code === 6);
  assert.equal(f.calls.filter((c) => c.method === "play").length, 2);
  f.tick(100);
  await c.play({ type: "click" });
  await c.close();
});
test("fractional native pacing policy preserved", async () => {
  const f = watchKitFixture({ capabilities: { minimumIntervalMs: 100.5 } }),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  assert.equal(c.profile().capabilities.minimumIntervalMs, 100.5);
  await c.close();
});
test("expired/skewed clock failures remain native and are not retried", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({
      bridge: f.bridge,
      clock: () => 0,
      requestTimeoutMs: 10,
    });
  await assert.rejects(c.play({ type: "click" }), (e) => e.native?.code === 7);
  assert.equal(f.calls.length, 2);
  await c.close();
});
test("unsupported named cue rejected before dispatch;raw caps cannot expand private set", async () => {
  const f = watchKitFixture({ capabilities: { cueTypes: ["click"] } }),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  f.caps.cueTypes.push("success");
  await assert.rejects(c.play({ type: "success" }), code("unsupported"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("cue snapshot and private owner token survive raw mutation", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  c.api.opened.session = "foreign";
  const cue = { type: "click" },
    p = c.play(cue);
  cue.type = "failure";
  assert.equal((await p).type, "click");
  assert.equal(f.calls.at(-1).request.session, "watch-session");
  await c.close();
});
test("invalid request/accessor/clock errors are rejected promises before dispatch", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  let invoked = 0;
  const r = {};
  Object.defineProperty(r, "type", {
    enumerable: true,
    get() {
      invoked++;
      return "click";
    },
  });
  for (const v of [
    { type: "CLICK" },
    { type: "click", session: "foreign" },
    { type: "click", expiresAtMs: 5 },
    { type: "click", intensity: 1 },
    r,
  ])
    await assert.rejects(c.play(v), code("input"));
  assert.equal(invoked, 0);
  assert.equal(f.calls.length, 1);
  await c.close();
  const bad = await connectWatchKitFeedback({
    bridge: f.bridge,
    clock: () => NaN,
  });
  await assert.rejects(bad.play({ type: "click" }), code("input"));
  await bad.close();
});
test("one bridge owner and idempotent unsupported-stop close", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  assert.equal((await a).native.outputStop, "unsupported");
  const n = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await n.close();
});
test("only one pending cue,no output queue", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock }),
    p = c.play({ type: "click" });
  await assert.rejects(c.play({ type: "failure" }), code("busy"));
  d.resolve({
    session: "watch-session",
    type: "click",
    method: "play",
    accepted: true,
    state: f.state,
    nativeTimeMs: 1000,
  });
  await p;
  await c.close();
});
test("pre-aborted setup and cue have no native output", async () => {
  const f = watchKitFixture(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge, signal: a.signal }),
    code("aborted"),
  );
  const c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await assert.rejects(c.play({ type: "click" }, a.signal), code("aborted"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("abort closes but dispatched native cue is not reported stopped", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock }),
    a = new AbortController(),
    p = c.play({ type: "click" }, a.signal);
  a.abort();
  await assert.rejects(p, code("aborted"));
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.native.outputStop, "unsupported");
  d.resolve({
    session: "watch-session",
    type: "click",
    method: "play",
    accepted: true,
    state: f.state,
    nativeTimeMs: 1000,
  });
  await nextTurn();
});
test("lifecycle abort closes with no polling/replay", async () => {
  const f = watchKitFixture(),
    a = new AbortController(),
    c = await connectWatchKitFeedback({
      bridge: f.bridge,
      clock: f.clock,
      signal: a.signal,
    });
  a.abort();
  await c.close();
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["open", "close"],
  );
});
test("request timeout keeps unresolved native work quarantined", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectWatchKitFeedback({
    bridge: f.bridge,
    clock: f.clock,
    requestTimeoutMs: 10,
  });
  await assert.rejects(c.play({ type: "click" }), code("deadline"));
  await c.close();
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "watch-session",
    type: "click",
    method: "play",
    accepted: true,
    state: f.state,
    nativeTimeMs: 1000,
  });
  await nextTurn();
  const n = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await n.close();
});
test("late open receives one cleanup before bridge reuse", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : base(m, r));
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "watch-session",
    capabilities: f.caps,
    state: f.state,
    nativeTimeMs: 1000,
  });
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 1);
  f.bridge.request = base;
  const n = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await n.close();
});
test("late native release acknowledged after bounded close timeout", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "close" ? d.promise : base(m, r));
  const c = await connectWatchKitFeedback({
    bridge: f.bridge,
    closeTimeoutMs: 10,
  });
  assert.equal((await c.close()).native, "deadline");
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "watch-session",
    released: true,
    outputStop: "unsupported",
  });
  await nextTurn();
  await base("close", { session: "watch-session" });
  f.bridge.request = base;
  const n = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await n.close();
});
test("wrong close receipt retains quarantine", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.resolve({
          session: "other",
          released: true,
          outputStop: "unsupported",
        })
      : base(m, r);
  const c = await connectWatchKitFeedback({ bridge: f.bridge });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
});
test("malformed open with known token cleaned up", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "open"
      ? Promise.resolve({ session: "watch-session", capabilities: {} })
      : base(m, r);
  await assert.rejects(
    connectWatchKitFeedback({ bridge: f.bridge }),
    code("protocol"),
  );
  assert.equal(f.calls.at(-1).method, "close");
});
test("reply cue and native state/clock shape must match contract", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "play"
      ? Promise.resolve({
          session: "watch-session",
          type: "failure",
          method: "play",
          accepted: true,
          state: f.state,
          nativeTimeMs: 1000,
        })
      : base(m, r);
  const c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await assert.rejects(c.play({ type: "click" }), code("protocol"));
  await c.close();
});
test("native snapshot keeps omitted last-cue time and validates monotonic relation", async () => {
  const f = watchKitFixture(),
    base = f.bridge.request,
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  assert.equal(Object.hasOwn(await c.snapshot(), "lastCueUptimeMs"), false);
  f.bridge.request = async (m, r) =>
    m === "snapshot"
      ? {
          session: r.session,
          state: f.state,
          nativeTimeMs: 1000,
          uptimeMs: 5,
          lastCueUptimeMs: 8,
        }
      : base(m, r);
  await assert.rejects(c.snapshot(), code("protocol"));
  await c.close();
});
test("host invalidation can be acknowledged by later close", async () => {
  const f = watchKitFixture(),
    c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  f.invalidate();
  assert.equal((await c.close()).native.released, true);
});
test("phone WebKit bridge preserves raw native errors and rejects malformed envelopes", async () => {
  const error = {
      domain: "WCErrorDomain",
      code: 7007,
      description: "not reachable",
    },
    handler = {
      async postMessage() {
        return { ok: false, error };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecWatchKitFeedback: handler } },
    },
    b = createWebKitWatchKitFeedbackBridge(host);
  assert.equal(b, createWebKitWatchKitFeedbackBridge(host));
  await assert.rejects(b.request("open", {}), (e) => e.native === error);
  handler.postMessage = async () => ({});
  await assert.rejects(b.request("open", {}), code("protocol"));
  assert.throws(
    () => createWebKitWatchKitFeedbackBridge({}),
    code("unavailable"),
  );
});
test("invalid options never reserve native owner", async () => {
  const f = watchKitFixture();
  for (const v of [
    { requestTimeoutMs: 0 },
    { closeTimeoutMs: NaN },
    { signal: {} },
    { clock: 1 },
    { extra: 1 },
  ])
    await assert.rejects(
      connectWatchKitFeedback({ bridge: f.bridge, ...v }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
  const c = await connectWatchKitFeedback({ bridge: f.bridge, clock: f.clock });
  await c.close();
});
