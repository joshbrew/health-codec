import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAndroidVibratorManager as connect,
  createAndroidVibratorManagerBridge,
  AndroidVibratorError as E,
} from "../dist/local/android-vibrator-manager.js";
import { managerFixture as fixture } from "./android-manager-fixture.mjs";
import { proveAndroidManager } from "./android-manager-proof.mjs";
const code = (c) => (e) => e instanceof E && e.code === c,
  one = { kind: "one-shot", durationMs: 12, amplitude: -1 },
  play = { combination: { kind: "all", effect: one } },
  later = () => new Promise((r) => setTimeout(r, 0));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
test("portable manager/common/native contract and canonical error identity", async () => {
  assert.equal(
    (
      await proveAndroidManager(
        () => import("../dist/local/android-vibrator-manager.js"),
        () => import("../dist/api/index.js"),
        () => import("./android-manager-fixture.mjs"),
        () => import("../dist/local/android-vibrator.js"),
      )
    ).managerAttributesSdk31,
    true,
  );
});
for (const [name, request, expected = "input"] of [
  ["empty combination", { combination: { kind: "parallel", effects: [] } }],
  [
    "duplicate IDs",
    {
      combination: {
        kind: "parallel",
        effects: [
          { vibratorId: 0, effect: one },
          { vibratorId: 0, effect: one },
        ],
      },
    },
  ],
  [
    "unknown target",
    {
      combination: {
        kind: "parallel",
        effects: [{ vibratorId: 5, effect: one }],
      },
    },
    "unavailable",
  ],
  [
    "default output target",
    {
      combination: {
        kind: "parallel",
        effects: [{ vibratorId: "default", effect: one }],
      },
    },
  ],
  [
    "negative target",
    {
      combination: {
        kind: "parallel",
        effects: [{ vibratorId: -1, effect: one }],
      },
    },
  ],
  [
    "extra all field",
    { combination: { kind: "all", effect: one, effects: [] } },
  ],
  ["audio attributes", { ...play, attributes: { kind: "audio", usage: 13 } }],
  [
    "audio fields in vibration attributes",
    { ...play, attributes: { kind: "vibration", usage: 18, contentType: 4 } },
  ],
  ["explicit undefined attributes", { ...play, attributes: undefined }],
  [
    "waveform hole",
    {
      combination: {
        kind: "all",
        effect: { kind: "waveform", timingsMs: [, 10] },
      },
    },
  ],
  [
    "invalid amplitude",
    { combination: { kind: "all", effect: { ...one, amplitude: 0 } } },
  ],
  [
    "too many entries",
    {
      combination: {
        kind: "parallel",
        effects: [0, 7, 9].map((vibratorId) => ({
          vibratorId,
          effect: { kind: "waveform", timingsMs: Array(4096).fill(1) },
        })),
      },
    },
  ],
])
  test("rejects " + name + " before native output", async () => {
    const f = fixture({ ids: [0, 7, 9] }),
      c = await connect({ bridge: f.bridge });
    await assert.rejects(c.play(request), code(expected));
    assert.equal(f.calls.length, 1);
    await c.close();
  });
test("SDK31 manager vibration attributes do not require direct-vibrator SDK33 overload", async () => {
  const f = fixture({ sdk: 31 }),
    c = await connect({ bridge: f.bridge });
  await c.play({
    ...play,
    attributes: { kind: "vibration", usage: 0, flags: 0 },
  });
  assert.deepEqual(f.calls[1].request.attributes, {
    kind: "vibration",
    usage: 0,
    flags: 0,
  });
  await c.close();
});
test("effects reuse SDK gates and primitive support results", async () => {
  const f = fixture({ sdk: 31 }),
    c = await connect({ bridge: f.bridge });
  await c.play({
    combination: {
      kind: "all",
      effect: { kind: "composition", primitives: [{ id: 8, scale: 0.5 }] },
    },
  });
  await assert.rejects(
    c.play({
      combination: { kind: "all", effect: { kind: "repeating", effect: one } },
    }),
    code("unsupported"),
  );
  assert.equal((await c.getPrimitiveSupport(0, [8])).supported[0], false);
  await c.close();
});
test("empty motor enumeration is informative, not invented IDs or output", async () => {
  const f = fixture({ ids: [] }),
    c = await connect({ bridge: f.bridge });
  assert.deepEqual(c.profile().capabilities.vibratorIds, []);
  assert.equal(
    (await c.getVibratorProfile("default")).capabilities.vibratorId,
    -1,
  );
  await assert.rejects(c.play(play), code("unavailable"));
  await c.close();
});
test("snapshots preserve native changes without rebasing opened target set", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  f.setIds([7, 9]);
  assert.deepEqual((await c.snapshot()).capabilities.vibratorIds, [7, 9]);
  await assert.rejects(c.getVibratorProfile(9), code("unavailable"));
  await assert.rejects(c.play(play), (e) => e.native.code === 2);
  await c.close();
});
test("reordered native IDs do not retarget explicit or all requests", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  f.setIds([7, 0]);
  assert.deepEqual((await c.play(play)).vibratorIds, [0, 7]);
  await c.close();
});
test("public metadata mutation cannot expand IDs or SDK levels", async () => {
  const f = fixture({ sdk: 31 }),
    c = await connect({ bridge: f.bridge });
  c.api.opened.capabilities.vibratorIds.push(9);
  c.api.opened.capabilities.sdkInt = 37;
  await assert.rejects(c.getVibratorProfile(9), code("unavailable"));
  await assert.rejects(
    c.play({
      combination: { kind: "all", effect: { kind: "repeating", effect: one } },
    }),
    code("unsupported"),
  );
  await c.close();
});
test("target support responses retain IDs,order,duplicates,unknown and zero", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  assert.deepEqual(
    (await c.getEffectSupport(0, [5, 0, 1, 5])).support,
    [2, 0, 1, 2],
  );
  assert.deepEqual((await c.getEffectSupport("default", [])).support, []);
  assert.equal((await c.getPrimitiveDurations(7, [8])).durationsMs[0], 0);
  await c.close();
});
test("nested caller data is captured before awaiting native work", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    timingsMs = [0, 12],
    request = {
      combination: {
        kind: "parallel",
        effects: [
          { vibratorId: 0, effect: { kind: "waveform", timingsMs, repeat: 1 } },
        ],
      },
    };
  const p = c.play(request);
  timingsMs[1] = 999;
  request.combination.effects[0].vibratorId = 7;
  await p;
  assert.equal(f.calls[1].request.combination.effects[0].vibratorId, 0);
  assert.deepEqual(
    f.calls[1].request.combination.effects[0].effect.timingsMs,
    [0, 12],
  );
  await c.close();
});
test("getters and extra array properties cannot cross output boundary", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  let reads = 0;
  const r = { kind: "parallel", effects: [] };
  Object.defineProperty(r.effects, "0", {
    enumerable: true,
    get() {
      reads++;
      return { vibratorId: 0, effect: one };
    },
  });
  await assert.rejects(c.play({ combination: r }), code("input"));
  assert.equal(reads, 0);
  await c.close();
});
test("expiry uses receiver clock and is never automatically retried", async () => {
  const f = fixture({ clock: () => 100000 }),
    c = await connect({
      bridge: f.bridge,
      clock: () => 100000,
      requestTimeoutMs: 123,
    });
  assert.equal((await c.play(play)).nativeTimeMs, 100000);
  assert.equal(f.calls[1].request.expiresAtMs, 100123);
  assert.equal((await c.snapshot()).uptimeMs, 1234);
  await c.close();
  const g = fixture(),
    d = await connect({ bridge: g.bridge, clock: () => 0 });
  await assert.rejects(d.play(play), (e) => e.native.code === 8);
  assert.equal(g.calls.filter((x) => x.method === "play").length, 1);
  await d.close();
});
test("bad clock and signals fail without output", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge, clock: () => NaN });
  await assert.rejects(c.play(play), code("input"));
  await assert.rejects(c.stop({}), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("one operation at a time, but close cancels unsettled work", async () => {
  const f = fixture(),
    request = f.bridge.request,
    p = deferred();
  f.bridge.request = (m, r) => (m === "play" ? p.promise : request(m, r));
  const c = await connect({ bridge: f.bridge }),
    running = c.play(play),
    rejected = assert.rejects(running, code("closed"));
  await assert.rejects(c.stop(), code("busy"));
  const result = await c.close();
  assert.equal(result.native.cancelRequested, true);
  await rejected;
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  p.resolve({});
  await later();
  const next = await connect({ bridge: f.bridge });
  await next.close();
});
test("late native open is cleaned before another manager session can use transport", async () => {
  const f = fixture(),
    request = f.bridge.request,
    p = deferred();
  f.bridge.request = (m, r) => (m === "open" ? p.promise : request(m, r));
  await assert.rejects(
    connect({ bridge: f.bridge, requestTimeoutMs: 5 }),
    code("deadline"),
  );
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  p.resolve(await request("open", {}));
  await later();
  assert.equal(f.calls.at(-1).method, "close");
  f.bridge.request = request;
  const next = await connect({ bridge: f.bridge });
  await next.close();
});
test("failed and malformed cancellation receipts retain quarantine", async () => {
  for (const mode of ["throw", "malformed"]) {
    const f = fixture(),
      request = f.bridge.request;
    f.bridge.request = async (m, r) => {
      if (m === "close" && mode === "throw") throw Error("cancel failed");
      const v = await request(m, r);
      return m === "close" ? { ...v, cancelRequested: false } : v;
    };
    const c = await connect({ bridge: f.bridge });
    assert.equal((await c.close()).native, "failed");
    await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  }
});
test("malformed profile gets exact-session cleanup", async () => {
  for (const field of ["sdk", "duplicate", "sparse", "descriptor"]) {
    const f = fixture(),
      request = f.bridge.request;
    f.bridge.request = async (m, r) => {
      const v = await request(m, r);
      if (m === "open") {
        if (field === "sdk") v.capabilities.sdkInt = 30;
        if (field === "duplicate") v.capabilities.vibratorIds = [0, 0];
        if (field === "sparse") v.capabilities.vibratorIds = Array(2);
        if (field === "descriptor") v.capabilities.vibrators.reverse();
      }
      return v;
    };
    await assert.rejects(connect({ bridge: f.bridge }), code("protocol"));
    assert.equal(f.calls.at(-1).method, "close");
  }
});
test("malformed targeted support and receipt substitutions cancel session", async () => {
  for (const [method, replacement] of [
    ["effectSupport", { vibratorId: 7 }],
    ["effectSupport", { support: Array(1) }],
    ["primitiveSupport", { individualResultsReliable: false }],
    ["primitiveDurations", { durationsMs: Array(1) }],
    ["targetProfile", { vibratorId: 7 }],
    ["play", { vibratorIds: [7, 0] }],
    ["play", { completion: "complete" }],
  ]) {
    const f = fixture(),
      request = f.bridge.request;
    f.bridge.request = async (m, r) => {
      const v = await request(m, r);
      return m === method ? { ...v, ...replacement } : v;
    };
    const c = await connect({ bridge: f.bridge });
    const p =
      method === "play"
        ? c.play(play)
        : method === "effectSupport"
          ? c.getEffectSupport(0, [0])
          : method === "primitiveSupport"
            ? c.getPrimitiveSupport(0, [1])
            : method === "primitiveDurations"
              ? c.getPrimitiveDurations(0, [1])
              : c.getVibratorProfile(0);
    await assert.rejects(p, code("protocol"));
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("transport lifetime abort cancels once, with no replay", async () => {
  const f = fixture(),
    a = new AbortController();
  f.bridge.signal = a.signal;
  const c = await connect({ bridge: f.bridge });
  a.abort();
  await later();
  await c.close();
  assert.equal(f.calls.filter((x) => x.method === "close").length, 1);
  assert.equal(f.calls.filter((x) => x.method === "play").length, 0);
});
test("envelope retains native error and host identity", async () => {
  const raw = { domain: "vendor", code: 12 },
    host = {
      async request() {
        return { ok: false, error: raw };
      },
    },
    bridge = createAndroidVibratorManagerBridge(host);
  assert.equal(createAndroidVibratorManagerBridge(host), bridge);
  await assert.rejects(connect({ bridge }), (e) => e.native === raw);
});
