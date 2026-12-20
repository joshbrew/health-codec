import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAppleHaptics,
  createWebKitCoreHapticsBridge,
  AppleHapticsError as E,
} from "../dist/local/apple-haptics.js";
import {
  appleHapticsFixture,
  deferred,
  nextTurn,
} from "./apple-haptics-fixture.mjs";
import { proveAppleHaptics } from "./apple-haptics-proof.mjs";
const ahap = {
    Version: 1,
    Pattern: [{ Event: { EventType: "HapticTransient", Time: 0 } }],
  },
  player = { player: "p1", generation: 0 };
const code = (c) => (e) => e instanceof E && e.code === c;
test("portable native/common/WebKit contract fixture", async () =>
  assert.equal(
    (
      await proveAppleHaptics(
        () => import("../dist/local/apple-haptics.js"),
        () => import("../dist/api/index.js"),
        () => import("./apple-haptics-fixture.mjs"),
      )
    ).fixtureOnly,
    true,
  ));
test("one bridge owner, idempotent close, reuse only after acknowledgment", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge });
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), code("busy"));
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  await a;
  const n = await connectAppleHaptics({ bridge: f.bridge });
  await n.close();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 2);
});
test("only one outstanding command, no hidden output queue", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : request(m, r));
  const c = await connectAppleHaptics({ bridge: f.bridge });
  const p = c.play(player);
  await assert.rejects(c.stop(player), code("busy"));
  d.resolve({ accepted: true });
  await p;
  await c.close();
});
test("request tree snapshotted, zero/false preserved and session cannot be overridden", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge });
  const req = {
    ...player,
    atTime: 0,
    parameters: [{ id: "HapticIntensityControl", value: 0, relativeTime: 0 }],
  };
  const p = c.command("sendParameters", req);
  req.parameters[0].value = 1;
  await p;
  assert.equal(f.calls.at(-1).request.parameters[0].value, 0);
  await assert.rejects(c.play({ ...player, session: "other" }), code("input"));
  await c.close();
});
test("raw opened response mutation cannot redirect the private owner token", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge });
  c.api.opened.session = "foreign";
  await c.play(player);
  assert.equal(f.calls.at(-1).request.session, "fixture-session");
  await c.close();
  assert.equal(f.calls.at(-1).request.session, "fixture-session");
});
test("invalid AHAP rejected before native allocation", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge });
  await assert.rejects(c.prepare({ ahap: '{"Pattern":[],"Pattern":[]}' }));
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["open"],
  );
  await c.close();
});
test("request accessors, undefined and unsupported commands never cross native boundary", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge });
  let calls = 0;
  const req = { ...player };
  Object.defineProperty(req, "atTime", {
    enumerable: true,
    get() {
      calls++;
      return 0;
    },
  });
  await assert.rejects(c.play(req), code("input"));
  await assert.rejects(c.command("open", {}), code("input"));
  await assert.rejects(c.play({ ...player, atTime: undefined }));
  assert.equal(calls, 0);
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("per-request abort closes the session and detaches callbacks", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : request(m, r));
  const c = await connectAppleHaptics({ bridge: f.bridge }),
    a = new AbortController(),
    p = c.play(player, a.signal);
  a.abort();
  await assert.rejects(p, code("aborted"));
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(f.listeners.size, 0);
  d.resolve({ accepted: true });
  await nextTurn();
  const next = await connectAppleHaptics({ bridge: f.bridge });
  await next.close();
});
test("pre-aborted operation sends no native command", async () => {
  const f = appleHapticsFixture(),
    c = await connectAppleHaptics({ bridge: f.bridge }),
    a = new AbortController();
  a.abort();
  await assert.rejects(c.play(player, a.signal), code("aborted"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("lifecycle abort closes idle session without polling", async () => {
  const f = appleHapticsFixture(),
    a = new AbortController(),
    c = await connectAppleHaptics({ bridge: f.bridge, signal: a.signal });
  a.abort();
  await c.close();
  assert.equal(c.closed, true);
  assert.equal(f.calls.at(-1).method, "close");
});
test("deadline closes and quarantines pending native calls", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "play" ? d.promise : request(m, r));
  const c = await connectAppleHaptics({
    bridge: f.bridge,
    requestTimeoutMs: 10,
  });
  await assert.rejects(c.play(player), code("deadline"));
  await c.close();
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), code("busy"));
  d.resolve({ accepted: true });
  await nextTurn();
  const n = await connectAppleHaptics({ bridge: f.bridge });
  await n.close();
});
test("late open is closed after timeout and keeps the lease until cleanup", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : request(m, r));
  await assert.rejects(
    connectAppleHaptics({ bridge: f.bridge, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), code("busy"));
  d.resolve({
    session: "fixture-session",
    generation: 0,
    capabilities: { supportsHaptics: true, supportsAudio: false },
  });
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 1);
  f.bridge.request = request;
  const n = await connectAppleHaptics({ bridge: f.bridge });
  await n.close();
});
test("late open after lifecycle abort is not orphaned", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred(),
    a = new AbortController();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : request(m, r));
  const p = connectAppleHaptics({ bridge: f.bridge, signal: a.signal });
  a.abort();
  await assert.rejects(p, (e) => e instanceof E);
  d.resolve({
    session: "fixture-session",
    generation: 0,
    capabilities: { supportsHaptics: false, supportsAudio: true },
  });
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.filter((c) => c.method === "close").length, 1);
});
test("close deadline retains reservation until a late stop acknowledgment", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "close" ? d.promise : request(m, r));
  const c = await connectAppleHaptics({ bridge: f.bridge, closeTimeoutMs: 10 }),
    receipt = await c.close();
  assert.equal(receipt.native, "deadline");
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), code("busy"));
  d.resolve({ session: "fixture-session", stopped: true, playersReleased: 0, audioReleased: 0, audioRequested: 0, errors: [] });
  await nextTurn();
  f.bridge.request = request;
  await request("close", { session: "fixture-session" });
  const n = await connectAppleHaptics({ bridge: f.bridge });
  await n.close();
});
test("failed native stop is explicit and does not release ownership", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.resolve({
          session: r.session,
          stopped: false,
          playersReleased: 0,
          audioReleased: 0,
          audioRequested: 0,
          errors: [{ code: 1 }],
        })
      : request(m, r);
  const c = await connectAppleHaptics({ bridge: f.bridge }),
    receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.native.stopped, false);
  await assert.rejects(connectAppleHaptics({ bridge: f.bridge }), code("busy"));
});
test("native rejection retains full NSError data alongside the stable code", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request,
    raw = {
      domain: "CHHapticErrorDomain",
      code: -4805,
      description: "native diagnostic",
    };
  f.bridge.request = (m, r) =>
    m === "play" ? Promise.reject(raw) : request(m, r);
  const c = await connectAppleHaptics({ bridge: f.bridge });
  await assert.rejects(
    c.play(player),
    (e) => e.code === "native" && e.native === raw,
  );
  await c.close();
});
test("reset callback invalidates handles without silently replaying or re-preparing", async () => {
  const f = appleHapticsFixture(),
    events = [],
    c = await connectAppleHaptics({
      bridge: f.bridge,
      onEvent: (e) => events.push(e),
    });
  const p = await c.prepare({ ahap });
  f.emit({ kind: "reset", generation: 1 });
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["open", "prepare"],
  );
  await assert.rejects(c.play(p), code("native"));
  const next = await c.prepare({ ahap });
  assert.equal(next.generation, 1);
  assert.equal(events.length, 1);
  await c.close();
});
test("foreign events ignored, throwing callbacks isolated and removed on close", async () => {
  const f = appleHapticsFixture(),
    errors = [],
    c = await connectAppleHaptics({
      bridge: f.bridge,
      onEvent() {
        throw Error("callback");
      },
      onCallbackError: (e) => errors.push(e),
    });
  f.emit({ kind: "completed", session: "other" });
  assert.equal(errors.length, 0);
  f.emit({ kind: "completed" });
  assert.equal(errors.length, 1);
  await c.close();
  f.emit({ kind: "completed" });
  assert.equal(errors.length, 1);
});
test("malformed open with a valid owner token is still closed", async () => {
  const f = appleHapticsFixture(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) =>
    m === "open"
      ? { session: "fixture-session", generation: 0 }
      : request(m, r);
  await assert.rejects(
    connectAppleHaptics({ bridge: f.bridge }),
    code("protocol"),
  );
  assert.equal(f.calls.at(-1).method, "close");
});
test("input validation happens before bridge reservation", async () => {
  const f = appleHapticsFixture();
  for (const extra of [
    { requestTimeoutMs: 0 },
    { closeTimeoutMs: Infinity },
    { engine: { playsHapticsOnly: true, playsAudioOnly: true } },
    { engine: { autoShutdown: 0 } },
    { onEvent: 2 },
  ])
    await assert.rejects(
      connectAppleHaptics({ bridge: f.bridge, ...extra }),
      code("input"),
    );
  const c = await connectAppleHaptics({ bridge: f.bridge });
  await c.close();
});
test("WebKit returns NSError envelope unedited and validates envelopes", async () => {
  const raw = { domain: "CH", code: 9, description: "detail" },
    listeners = new Set(),
    handler = {
      async postMessage() {
        return { ok: false, error: raw };
      },
    },
    host = {
      webkit: { messageHandlers: { healthCodecCoreHaptics: handler } },
      addEventListener(_, f) {
        listeners.add(f);
      },
      removeEventListener(_, f) {
        listeners.delete(f);
      },
    };
  const b = createWebKitCoreHapticsBridge(host);
  await assert.rejects(b.request("capabilities", {}), (e) => e.native === raw);
  handler.postMessage = async () => ({});
  await assert.rejects(b.request("capabilities", {}), code("protocol"));
  let calls = 0;
  const off = b.subscribe(() => calls++);
  for (const f of listeners) {
    f({ detail: { kind: "unknown" } });
    f({ detail: { kind: "reset", session: "x", generation: 1, sequence: 1 } });
  }
  assert.equal(calls, 1);
  off();
  off();
  assert.equal(listeners.size, 0);
});
test("WebKit missing handler produces actionable unavailable code", () =>
  assert.throws(() => createWebKitCoreHapticsBridge({}), code("unavailable")));
test("host lifecycle closed callback closes the JS owner and releases its lease", async () => {
  const f = appleHapticsFixture(),
    events = [],
    c = await connectAppleHaptics({
      bridge: f.bridge,
      onEvent: (e) => events.push(e),
    });
  f.emit({
    kind: "closed",
    close: { session: "fixture-session", stopped: true, errors: [] },
  });
  await c.close();
  assert.equal(c.closed, true);
  assert.equal(events[0].kind, "closed");
  assert.equal(f.listeners.size, 0);
  const next = await connectAppleHaptics({ bridge: f.bridge });
  await next.close();
});
