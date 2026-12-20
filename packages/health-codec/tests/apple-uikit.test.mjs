import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectUIKitFeedback,
  createWebKitUIKitFeedbackBridge,
  UIKitFeedbackError as E,
} from "../dist/local/apple-uikit.js";
import { uikitFixture, deferred, nextTurn } from "./apple-uikit-fixture.mjs";
import { proveUIKit } from "./apple-uikit-proof.mjs";
const code = (c) => (e) => e instanceof E && e.code === c;
test("invalid cue returns a rejected Promise for consistent async error handling", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  const result = c.play({ kind: "selection", intensity: 1 });
  assert.ok(result instanceof Promise);
  await assert.rejects(result, code("input"));
  await c.close();
});
test("portable native/common/WebKit contract fixture", async () =>
  assert.equal(
    (
      await proveUIKit(
        () => import("../dist/local/apple-uikit.js"),
        () => import("../dist/api/index.js"),
        () => import("./apple-uikit-fixture.mjs"),
      )
    ).fixtureOnly,
    true,
  ));
test("one owner and idempotent release without claiming physical stop", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  await c.prepare({ kind: "selection" });
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  assert.equal((await a).native.outputStop, "unsupported");
  assert.equal(f.keys.size, 0);
  const n = await connectUIKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("impact overloads preserve omission,zero intensity and native points", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  for (const extra of [
    {},
    { intensity: 0 },
    { at: { x: 0, y: -2 } },
    { intensity: 1, at: { x: 1.25, y: 4 } },
  ]) {
    await c.play({ kind: "impact", style: "rigid", ...extra });
    const raw = f.calls.at(-1).request.cue;
    assert.equal(
      Object.hasOwn(raw, "intensity"),
      Object.hasOwn(extra, "intensity"),
    );
    assert.deepEqual(raw.at, extra.at);
  }
  await c.close();
});
test("owned cue snapshot and unedited native receipt", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge }),
    r = { kind: "canvas", event: "pathCompleted", at: { x: 2, y: 3 } };
  const p = c.play(r);
  r.at.x = 99;
  const raw = await p;
  assert.equal(f.calls.at(-1).request.cue.at.x, 2);
  assert.ok(Object.isFrozen(f.calls.at(-1).request.cue.at));
  assert.equal(raw.method, "pathCompleted");
  await c.close();
});
test("unavailable location/canvas never silently flattened", async () => {
  const f = uikitFixture({ modern: false }),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  for (const r of [
    { kind: "impact", style: "light", at: { x: 0, y: 0 } },
    { kind: "notification", type: "error", at: { x: 0, y: 0 } },
    { kind: "selection", at: { x: 0, y: 0 } },
    { kind: "canvas", event: "alignment", at: { x: 0, y: 0 } },
  ])
    await assert.rejects(async () => c.play(r), code("unsupported"));
  await assert.rejects(c.prepare({ kind: "canvas" }), code("unsupported"));
  assert.equal(f.calls.length, 1);
  await c.play({ kind: "selection" });
  await c.close();
});
test("invalid data and foreign fields never cross native boundary", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  for (const r of [
    { kind: "impact", style: "LIGHT" },
    { kind: "impact", style: "light", intensity: -1 },
    { kind: "impact", style: "soft", intensity: NaN },
    { kind: "impact", style: "soft", intensity: undefined },
    { kind: "notification", type: "bad" },
    { kind: "selection", intensity: 1 },
    { kind: "canvas", event: "alignment" },
    { kind: "canvas", event: "bad", at: { x: 0, y: 0 } },
    { kind: "selection", at: { x: Infinity, y: 0 } },
    { kind: "selection", at: null },
    { kind: "selection", session: "foreign" },
    { kind: "unknown" },
  ])
    await assert.rejects(async () => c.play(r), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("accessor/symbol fields rejected without invocation", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  let called = 0;
  const r = { kind: "impact", style: "light" };
  Object.defineProperty(r, "intensity", {
    enumerable: true,
    get() {
      called++;
      return 1;
    },
  });
  await assert.rejects(async () => c.play(r), code("input"));
  await assert.rejects(
    async () => c.play({ kind: "selection", [Symbol()]: 1 }),
    code("input"),
  );
  assert.equal(called, 0);
  await c.close();
});
test("prepare/release exact descriptors produce no cue", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  await c.prepare({ kind: "impact", style: "soft" });
  await c.release({ kind: "impact", style: "soft" });
  assert.equal((await c.snapshot()).generators, 0);
  assert.ok(f.calls.every((c) => c.method !== "play"));
  await assert.rejects(
    async () => c.prepare({ kind: "selection", style: "soft" }),
    code("input"),
  );
  await c.close();
});
test("raw response mutation cannot redirect ownership/capability gates", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  c.api.opened.session = "foreign";
  c.api.opened.capabilities.location = false;
  await c.play({ kind: "selection", at: { x: 0, y: 0 } });
  assert.equal(f.calls.at(-1).request.session, "uikit-session");
  await c.close();
  assert.equal(f.calls.at(-1).request.session, "uikit-session");
});
test("concurrent cues rejected without hidden queue", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectUIKitFeedback({ bridge: f.bridge }),
    p = c.play({ kind: "selection" });
  await assert.rejects(c.play({ kind: "selection" }), code("busy"));
  d.resolve({
    session: "uikit-session",
    accepted: true,
    method: "selectionChanged",
    generators: 1,
  });
  await p;
  await c.close();
});
test("pre-aborted setup has no native operation", async () => {
  const f = uikitFixture(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge, signal: a.signal }),
    code("aborted"),
  );
  assert.equal(f.calls.length, 0);
});
test("pre-aborted cue sends nothing", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge }),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    c.play({ kind: "selection" }, a.signal),
    code("aborted"),
  );
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("abort releases cache but cannot stop dispatched output", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectUIKitFeedback({ bridge: f.bridge }),
    a = new AbortController(),
    p = c.play({ kind: "selection" }, a.signal);
  a.abort();
  await assert.rejects(p, code("aborted"));
  const close = await c.close();
  assert.equal(close.forced, true);
  assert.equal(close.native.outputStop, "unsupported");
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "uikit-session",
    accepted: true,
    method: "selectionChanged",
    generators: 0,
  });
  await nextTurn();
  const n = await connectUIKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("lifecycle abort closes idle session without polling", async () => {
  const f = uikitFixture(),
    a = new AbortController(),
    c = await connectUIKitFeedback({ bridge: f.bridge, signal: a.signal });
  a.abort();
  await c.close();
  assert.equal(c.closed, true);
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["open", "close"],
  );
});
test("deadline retains lease through unsettled native cue", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : base(m, r));
  const c = await connectUIKitFeedback({
    bridge: f.bridge,
    requestTimeoutMs: 10,
  });
  await assert.rejects(c.play({ kind: "selection" }), code("deadline"));
  await c.close();
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "uikit-session",
    accepted: true,
    method: "selectionChanged",
    generators: 0,
  });
  await nextTurn();
  const n = await connectUIKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("late open receives one cleanup before lease reuse", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : base(m, r));
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({ session: "uikit-session", capabilities: f.caps });
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 1);
  f.bridge.request = base;
  const n = await connectUIKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("late close ack frees lease;timeout is not physical cancellation", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "close" ? d.promise : base(m, r));
  const c = await connectUIKitFeedback({
      bridge: f.bridge,
      closeTimeoutMs: 10,
    }),
    r = await c.close();
  assert.equal(r.native, "deadline");
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
  d.resolve({
    session: "uikit-session",
    released: true,
    releasedGenerators: 0,
    outputStop: "unsupported",
  });
  await nextTurn();
  await base("close", { session: "uikit-session" });
  f.bridge.request = base;
  const n = await connectUIKitFeedback({ bridge: f.bridge });
  await n.close();
});
test("malformed close is failed and ownership remains quarantined", async () => {
  const f = uikitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.resolve({
          session: r.session,
          released: true,
          outputStop: "cancelled",
          releasedGenerators: 0,
        })
      : base(m, r);
  const c = await connectUIKitFeedback({ bridge: f.bridge }),
    r = await c.close();
  assert.equal(r.native, "failed");
  assert.equal(r.forced, true);
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("busy"),
  );
});
test("invalid open with a usable token gets cleaned up", async () => {
  const f = uikitFixture(),
    base = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "open"
      ? Promise.resolve({ session: "uikit-session", capabilities: {} })
      : base(m, r);
  await assert.rejects(
    connectUIKitFeedback({ bridge: f.bridge }),
    code("protocol"),
  );
  assert.equal(f.calls.at(-1).method, "close");
});
test("native NSError object remains intact", async () => {
  const f = uikitFixture(),
    base = f.bridge.request,
    error = {
      domain: "HealthCodec.UIKitFeedback",
      code: 4,
      description: "inactive",
    };
  f.bridge.request = (m, r) =>
    m === "play" ? Promise.reject(error) : base(m, r);
  const c = await connectUIKitFeedback({ bridge: f.bridge });
  await assert.rejects(
    c.play({ kind: "selection" }),
    (e) => e.code === "native" && e.native === error,
  );
  await c.close();
});
test("receipt method,owner,count validated", async () => {
  for (const bad of [
    {
      session: "other",
      accepted: true,
      method: "selectionChanged",
      generators: 0,
    },
    {
      session: "uikit-session",
      accepted: true,
      method: "impactOccurred",
      generators: 0,
    },
    {
      session: "uikit-session",
      accepted: true,
      method: "selectionChanged",
      generators: 9,
    },
  ]) {
    const f = uikitFixture(),
      base = f.bridge.request;
    f.bridge.request = (m, r) =>
      m === "play" ? Promise.resolve(bad) : base(m, r);
    const c = await connectUIKitFeedback({ bridge: f.bridge });
    await assert.rejects(c.play({ kind: "selection" }), code("protocol"));
    await c.close();
  }
});
test("host lifecycle close can be acknowledged later", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  await c.prepare({ kind: "selection" });
  f.invalidate();
  const r = await c.close();
  assert.equal(r.native.releasedGenerators, 1);
  assert.equal(r.native.outputStop, "unsupported");
});
test("no stop or completion API invented", async () => {
  const f = uikitFixture(),
    c = await connectUIKitFeedback({ bridge: f.bridge });
  assert.equal("stop" in c, false);
  assert.equal("onComplete" in c, false);
  assert.equal(c.profile().capabilities.completion, false);
  await c.close();
});
test("invalid options fail before native operation", async () => {
  const f = uikitFixture();
  for (const extra of [
    { requestTimeoutMs: 0 },
    { closeTimeoutMs: Infinity },
    { signal: {} },
    { extra: 1 },
  ])
    await assert.rejects(
      connectUIKitFeedback({ bridge: f.bridge, ...extra }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
  const c = await connectUIKitFeedback({ bridge: f.bridge });
  await c.close();
});
test("WebKit handler cached;raw envelope verified", async () => {
  const error = { domain: "UIKit", code: 3, description: "unsupported" },
    handler = {
      async postMessage() {
        return { ok: false, error };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecUIKitFeedback: handler } },
    };
  const b = createWebKitUIKitFeedbackBridge(host);
  assert.equal(b, createWebKitUIKitFeedbackBridge(host));
  await assert.rejects(b.request("open", {}), (e) => e.native === error);
  handler.postMessage = async () => ({});
  await assert.rejects(b.request("open", {}), code("protocol"));
  assert.throws(() => createWebKitUIKitFeedbackBridge({}), code("unavailable"));
});
