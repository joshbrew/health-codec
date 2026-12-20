import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAppKitFeedback,
  createWebKitAppKitFeedbackBridge,
  AppKitFeedbackError as E,
} from "../dist/local/apple-appkit.js";
import { appKitFixture, deferred, nextTurn } from "./apple-appkit-fixture.mjs";
import { proveAppKit } from "./apple-appkit-proof.mjs";
const cue = { pattern: "alignment", performanceTime: "now" },
  code = (c) => (e) => e instanceof E && e.code === c;
test("portable common/native/WebKit contract fixture", async () =>
  assert.equal(
    (
      await proveAppKit(
        () => import("../dist/local/apple-appkit.js"),
        () => import("../dist/api/index.js"),
        () => import("./apple-appkit-fixture.mjs"),
      )
    ).fixtureOnly,
    true,
  ));
test("native patterns/timing stay distinct;no artificial defaults", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  for (const performanceTime of ["default", "now", "drawCompleted"])
    assert.equal(
      (await c.play({ ...cue, performanceTime })).performanceTime,
      performanceTime,
    );
  await assert.rejects(c.play({ pattern: "generic" }), code("input"));
  await c.close();
});
test("owned request snapshot and private native owner", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  c.api.opened.session = "foreign";
  const r = { ...cue },
    p = c.play(r);
  r.performanceTime = "default";
  assert.equal((await p).performanceTime, "now");
  assert.equal(f.calls.at(-1).request.session, "mac-session");
  assert.ok(Object.isFrozen(f.calls.at(-1).request.cue));
  await c.close();
});
test("invalid options and non-native vibration parameters never dispatched", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  for (const r of [
    { pattern: "Generic", performanceTime: "now" },
    { pattern: "generic", performanceTime: "immediate" },
    { ...cue, intensity: 1 },
    { ...cue, duration: 10 },
    { ...cue, userInitiated: true },
    { ...cue, session: "other" },
  ])
    await assert.rejects(c.play(r), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("accessors/symbols rejected without invoking code", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  let n = 0;
  const r = { pattern: "generic" };
  Object.defineProperty(r, "performanceTime", {
    enumerable: true,
    get() {
      n++;
      return "now";
    },
  });
  await assert.rejects(c.play(r), code("input"));
  await assert.rejects(c.play({ ...cue, [Symbol()]: 1 }), code("input"));
  assert.equal(n, 0);
  await c.close();
});
test("native user-action policy is not client-overridable", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  f.setAuthorized(false);
  await assert.rejects(c.play(cue), (e) => e.native?.code === 4);
  await c.close();
});
test("inactive/unattached native state rejected without claiming hardware unavailable", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  f.state.applicationActive = false;
  await assert.rejects(c.play(cue), (e) => e.native?.code === 3);
  assert.equal(c.profile().capabilities.physicalOutput, "unknown");
  await c.close();
});
test("profile/snapshot do not consume a host authorization", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  c.profile();
  await c.snapshot();
  assert.equal(f.policyCalls, 0);
  await c.play(cue);
  assert.equal(f.policyCalls, 1);
  await c.close();
});
test("single owner,idempotent close and raw unsupported-stop receipt", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  assert.equal((await a).native.outputStop, "unsupported");
  const n = await connectAppKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("only one native cue pending,no hidden queue", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectAppKitFeedback({ bridge: f.bridge }),
    p = c.play(cue);
  await assert.rejects(c.play(cue), code("busy"));
  d.resolve({
    session: "mac-session",
    ...cue,
    method: "perform",
    accepted: true,
    userActionAuthorized: true,
  });
  await p;
  await c.close();
});
test("pre-aborted setup and operation send no output", async () => {
  const f = appKitFixture(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge, signal: a.signal }),
    code("aborted"),
  );
  const c = await connectAppKitFeedback({ bridge: f.bridge });
  await assert.rejects(c.play(cue, a.signal), code("aborted"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("lifecycle abort releases session without scheduling feedback", async () => {
  const f = appKitFixture(),
    a = new AbortController(),
    c = await connectAppKitFeedback({ bridge: f.bridge, signal: a.signal });
  a.abort();
  await c.close();
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["open", "close"],
  );
});
test("dispatched cue abort cannot claim physical cancellation", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectAppKitFeedback({ bridge: f.bridge }),
    a = new AbortController(),
    p = c.play(cue, a.signal);
  a.abort();
  await assert.rejects(p, code("aborted"));
  const r = await c.close();
  assert.equal(r.native.outputStop, "unsupported");
  assert.equal(r.forced, true);
  d.resolve({
    session: "mac-session",
    ...cue,
    method: "perform",
    accepted: true,
    userActionAuthorized: true,
  });
  await nextTurn();
});
test("deadline retains lease through unsettled native work", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectAppKitFeedback({
    bridge: f.bridge,
    requestTimeoutMs: 10,
  });
  await assert.rejects(c.play(cue), code("deadline"));
  await c.close();
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "mac-session",
    ...cue,
    method: "perform",
    accepted: true,
    userActionAuthorized: true,
  });
  await nextTurn();
  const n = await connectAppKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("late setup closed exactly once before lease reuse", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : base(m, r));
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  d.resolve({ session: "mac-session", capabilities: f.caps, state: f.state });
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 1);
  f.bridge.request = base;
  const n = await connectAppKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("late close acknowledgment releases a quarantined lease", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "close" ? d.promise : base(m, r));
  const c = await connectAppKitFeedback({
    bridge: f.bridge,
    closeTimeoutMs: 10,
  });
  assert.equal((await c.close()).native, "deadline");
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "mac-session",
    released: true,
    releasedAlignmentFilter: false,
    outputStop: "unsupported",
  });
  await nextTurn();
  await base("close", { session: "mac-session" });
  f.bridge.request = base;
  const n = await connectAppKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("invalid native close remains failed/reserved", async () => {
  const f = appKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.resolve({
          session: "mac-session",
          released: true,
          releasedAlignmentFilter: false,
          outputStop: "cancelled",
        })
      : base(m, r);
  const c = await connectAppKitFeedback({ bridge: f.bridge });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
});
test("malformed open with owner token cleaned up", async () => {
  const f = appKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "open"
      ? Promise.resolve({ session: "mac-session", capabilities: {} })
      : base(m, r);
  await assert.rejects(
    connectAppKitFeedback({ bridge: f.bridge }),
    code("protocol"),
  );
  assert.equal(f.calls.at(-1).method, "close");
});
test("acknowledgment cannot silently substitute timing/pattern or authorization", async () => {
  const f = appKitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "play"
      ? Promise.resolve({
          session: "mac-session",
          ...cue,
          performanceTime: "default",
          method: "perform",
          accepted: true,
          userActionAuthorized: true,
        })
      : base(m, r);
  const c = await connectAppKitFeedback({ bridge: f.bridge });
  await assert.rejects(c.play(cue), code("protocol"));
  await c.close();
});
test("snapshot validates native filter state;no native tokens fabricated in JSON", async () => {
  const f = appKitFixture(),
    base = f.bridge.request,
    c = await connectAppKitFeedback({ bridge: f.bridge });
  assert.equal((await c.snapshot()).alignmentFilterAllocated, false);
  f.bridge.request = (m, r) =>
    m === "snapshot"
      ? Promise.resolve({
          session: "mac-session",
          state: f.state,
          alignmentFilterAllocated: "yes",
        })
      : base(m, r);
  await assert.rejects(c.snapshot(), code("protocol"));
  await c.close();
});
test("late close after host invalidation stays idempotent", async () => {
  const f = appKitFixture(),
    c = await connectAppKitFeedback({ bridge: f.bridge });
  f.invalidate();
  assert.equal((await c.close()).native.released, true);
});
test("native NSError and WebKit envelopes retained without invented output results", async () => {
  const error = { domain: "AppKit", code: 4, description: "policy" },
    handler = {
      async postMessage() {
        return { ok: false, error };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecAppKitFeedback: handler } },
    },
    b = createWebKitAppKitFeedbackBridge(host);
  assert.equal(b, createWebKitAppKitFeedbackBridge(host));
  await assert.rejects(b.request("open", {}), (e) => e.native === error);
  handler.postMessage = async () => ({});
  await assert.rejects(b.request("open", {}), code("protocol"));
  assert.throws(
    () => createWebKitAppKitFeedbackBridge({}),
    code("unavailable"),
  );
});
test("invalid options do not reserve owner;stop/prepare APIs not invented", async () => {
  const f = appKitFixture();
  for (const r of [
    { requestTimeoutMs: 0 },
    { closeTimeoutMs: Infinity },
    { signal: {} },
    { extra: 1 },
  ])
    await assert.rejects(
      connectAppKitFeedback({ bridge: f.bridge, ...r }),
      code("input"),
    );
  const c = await connectAppKitFeedback({ bridge: f.bridge });
  assert.equal("stop" in c, false);
  assert.equal("prepare" in c, false);
  assert.equal("onComplete" in c, false);
  await c.close();
});
