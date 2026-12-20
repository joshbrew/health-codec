import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectGameControllerHaptics as connect,
  discoverGameControllers as discover,
  createWebKitGameControllerHapticsBridge,
  AppleHapticsError as E,
} from "../dist/local/apple-gamecontroller.js";
import { AppleHapticsError as CoreError } from "../dist/local/apple-haptics.js";
import { gameControllerFixture } from "./apple-gamecontroller-fixture.mjs";
import { deferred, nextTurn } from "./apple-haptics-fixture.mjs";
import { proveGameController } from "./apple-gamecontroller-proof.mjs";
const target = { controllerId: "connection-a", localityId: "sdk-left" },
  other = { ...target, localityId: "sdk-right" },
  code = (c) => (e) => e instanceof E && e.code === c;
test("portable common/native/WebKit contract", async () =>
  assert.equal(
    (
      await proveGameController(
        () => import("../dist/local/apple-gamecontroller.js"),
        () => import("../dist/api/index.js"),
        () => import("./apple-gamecontroller-fixture.mjs"),
      )
    ).fixtureOnly,
    true,
  ));
test("canonical error class shared with Core Haptics", () =>
  assert.equal(E, CoreError));
test("discovery preserves connection identity,negative player index,omitted vendor and unknown native IDs", async () => {
  const f = gameControllerFixture(),
    r = await discover(f.bridge);
  assert.equal(r, f.controllers);
  assert.equal(r[0].playerIndex, -1);
  assert.equal(r[0].supportedLocalities[0].id, "sdk-left");
  assert.equal(Object.hasOwn(r[1], "vendorName"), false);
});
test("empty inventory is returned without polling or output", async () => {
  const f = gameControllerFixture();
  f.controllers.length = 0;
  assert.deepEqual(await discover(f.bridge), []);
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ["discover"],
  );
});
test("malformed inventory rejected", async () => {
  for (const row of [
    null,
    {},
    [
      {
        ...gameControllerFixture().controllers[0],
        supportedLocalities: [null],
      },
    ],
    Array(65).fill({}),
  ]) {
    const f = gameControllerFixture();
    f.bridge.request = async () => row;
    await assert.rejects(discover(f.bridge), code("protocol"));
  }
});
test("explicit target required;no first controller fallback", async () => {
  const f = gameControllerFixture();
  for (const t of [
    undefined,
    {},
    { ...target, localityId: "" },
    { ...target, index: 0 },
  ])
    await assert.rejects(
      connect({ bridge: f.bridge, target: t }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
});
test("target accessor never invoked", async () => {
  const f = gameControllerFixture();
  let invoked = 0;
  const t = {
    localityId: "sdk-left",
    get controllerId() {
      invoked++;
      return "connection-a";
    },
  };
  await assert.rejects(connect({ bridge: f.bridge, target: t }), code("input"));
  assert.equal(invoked, 0);
});
test("target snapshots before setup and is not redirected by caller mutations", async () => {
  const f = gameControllerFixture(),
    t = { ...target },
    p = connect({ bridge: f.bridge, target: t });
  t.localityId = "sdk-right";
  const c = await p;
  assert.equal(c.profile().capabilities.localityId, "sdk-left");
  await c.close();
});
test("same exact locality native lease refuses another session until acknowledged close", async () => {
  const f = gameControllerFixture(),
    c = await connect({ bridge: f.bridge, target });
  await assert.rejects(connect({ bridge: f.bridge, target }), code("native"));
  await c.close();
  const n = await connect({ bridge: f.bridge, target });
  await n.close();
});
test("different reported localities coexist without shared host-device capabilities", async () => {
  const f = gameControllerFixture(),
    a = await connect({ bridge: f.bridge, target }),
    b = await connect({ bridge: f.bridge, target: other });
  assert.notEqual(a.api.opened.session, b.api.opened.session);
  assert.equal(b.profile().capabilities.supportsAudio, "unknown");
  await Promise.all([a.close(), b.close()]);
});
test("unsupported locality never substitutes default or index", async () => {
  const f = gameControllerFixture();
  await assert.rejects(
    connect({ bridge: f.bridge, target: { ...target, localityId: "default" } }),
    code("native"),
  );
  assert.equal(f.calls.length, 1);
});
test("native events filtered by exact controller/locality and engine session", async () => {
  const f = gameControllerFixture(),
    events = [],
    a = await connect({
      bridge: f.bridge,
      target,
      onEvent: (e) => events.push(e),
    }),
    b = await connect({ bridge: f.bridge, target: other });
  f.emit(b.api.opened.session, { kind: "completed" });
  f.emit(a.api.opened.session, { kind: "completed" });
  assert.equal(events.length, 1);
  await Promise.all([a.close(), b.close()]);
  assert.equal(f.listeners.size, 0);
});
test("callback errors use canonical owner callback-error hook", async () => {
  const f = gameControllerFixture(),
    errors = [],
    c = await connect({
      bridge: f.bridge,
      target,
      onEvent() {
        throw Error("callback");
      },
      onCallbackError: (e) => errors.push(e),
    });
  f.emit(c.api.opened.session, { kind: "completed" });
  assert.equal(errors.length, 1);
  await c.close();
});
test("malformed selected profile closes acquired session before rejecting", async () => {
  const f = gameControllerFixture(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    if (m === "open")
      return {
        ...v,
        capabilities: {
          ...v.capabilities,
          controller: {
            ...v.capabilities.controller,
            supportedLocalities: [null],
          },
        },
      };
    return v;
  };
  await assert.rejects(connect({ bridge: f.bridge, target }), code("protocol"));
  assert.equal(f.calls.at(-1).method, "close");
  assert.equal(f.listeners.size, 0);
});
test("late open is closed after deadline with its exact returned session", async () => {
  const f = gameControllerFixture(),
    request = f.bridge.request,
    d = deferred();
  f.bridge.request = (m, r) => (m === "open" ? d.promise : request(m, r));
  await assert.rejects(
    connect({ bridge: f.bridge, target, requestTimeoutMs: 10 }),
    code("deadline"),
  );
  d.resolve(await request("open", { target }));
  await nextTurn();
  await nextTurn();
  assert.equal(f.calls.at(-1).method, "close");
  assert.equal(f.listeners.size, 0);
});
test("lifecycle abort closes idle locality and detaches callbacks", async () => {
  const f = gameControllerFixture(),
    a = new AbortController(),
    c = await connect({ bridge: f.bridge, target, signal: a.signal });
  a.abort();
  await c.close();
  assert.equal(f.listeners.size, 0);
  assert.equal(c.closed, true);
});
test("preaborted setup never asks native to create an engine", async () => {
  const f = gameControllerFixture(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connect({ bridge: f.bridge, target, signal: a.signal }),
    code("aborted"),
  );
  assert.equal(f.calls.length, 0);
});
test("raw profile mutation does not change private session ownership", async () => {
  const f = gameControllerFixture(),
    c = await connect({ bridge: f.bridge, target }),
    id = c.api.opened.session;
  c.api.opened.session = "foreign";
  await c.command("snapshot", {});
  assert.equal(f.calls.at(-1).request.session, id);
  await c.close();
});
test("host parameter attributes remain explicitly unavailable", async () => {
  const f = gameControllerFixture(),
    c = await connect({ bridge: f.bridge, target });
  await assert.rejects(
    c.command("parameterAttributes", { id: "HapticIntensityControl" }),
    code("native"),
  );
  await c.close();
});
test("disconnect cannot retarget another controller with the same player index", async () => {
  const f = gameControllerFixture(),
    c = await connect({ bridge: f.bridge, target });
  f.controllers[1].playerIndex = -1;
  f.controllers.shift();
  await assert.rejects(c.command("snapshot", {}), code("native"));
  await c.close();
});
test("WebKit inventory and engine subscriptions detach independently", () => {
  const callbacks = new Set(),
    host = {
      webkit: {
        messageHandlers: {
          healthCodecGameControllerHaptics: {
            postMessage: async () => ({ ok: true, value: [] }),
          },
        },
      },
      addEventListener(_, cb) {
        callbacks.add(cb);
      },
      removeEventListener(_, cb) {
        callbacks.delete(cb);
      },
    };
  const b = createWebKitGameControllerHapticsBridge(host),
    inventory = [],
    engine = [],
    di = b.subscribeControllers((e) => inventory.push(e)),
    de = b.subscribe((e) => engine.push(e));
  for (const cb of callbacks)
    cb({
      detail: {
        kind: "controller-connected",
        controller: gameControllerFixture().controllers[0],
      },
    });
  assert.equal(inventory.length, 1);
  assert.equal(engine.length, 0);
  di();
  di();
  assert.equal(callbacks.size, 1);
  de();
  assert.equal(callbacks.size, 0);
});
test("invalid WebKit response envelopes preserve canonical protocol error", async () => {
  const host = {
    webkit: {
      messageHandlers: {
        healthCodecGameControllerHaptics: { postMessage: async () => null },
      },
    },
    addEventListener() {},
    removeEventListener() {},
  };
  await assert.rejects(
    discover(createWebKitGameControllerHapticsBridge(host)),
    code("protocol"),
  );
});
