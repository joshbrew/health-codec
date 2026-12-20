import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAndroidVibrator as connect,
  createAndroidVibratorBridge,
  AndroidVibratorError as E,
} from "../dist/local/android-vibrator.js";
import { vibratorFixture as fixture } from "./android-vibrator-fixture.mjs";
import { proveAndroidVibrator } from "./android-vibrator-proof.mjs";
const code = (c) => (e) => e instanceof E && e.code === c;
const one = { effect: { kind: "one-shot", durationMs: 12, amplitude: -1 } };
const later = () => new Promise((r) => setTimeout(r, 0));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
test("portable full common-device contract", async () => {
  const r = await proveAndroidVibrator(
    () => import("../dist/local/android-vibrator.js"),
    () => import("../dist/api/index.js"),
    () => import("./android-vibrator-fixture.mjs"),
  );
  assert.equal(r.allSelectedEffectShapes, true);
});
for (const [name, effect] of [
  ["zero duration", { kind: "one-shot", durationMs: 0, amplitude: -1 }],
  [
    "zero one-shot amplitude",
    { kind: "one-shot", durationMs: 1, amplitude: 0 },
  ],
  ["negative amplitude", { kind: "one-shot", durationMs: 1, amplitude: -2 }],
  ["amplitude overflow", { kind: "one-shot", durationMs: 1, amplitude: 256 }],
  ["fractional duration", { kind: "one-shot", durationMs: 1.5, amplitude: 1 }],
  ["empty waveform", { kind: "waveform", timingsMs: [] }],
  ["zero waveform", { kind: "waveform", timingsMs: [0, 0] }],
  ["zero repeat tail", { kind: "waveform", timingsMs: [10, 0], repeat: 1 }],
  ["repeat past end", { kind: "waveform", timingsMs: [10], repeat: 1 }],
  ["array holes", { kind: "waveform", timingsMs: [, 10] }],
  ["unsafe sum", { kind: "waveform", timingsMs: [Number.MAX_SAFE_INTEGER, 1] }],
  ["length mismatch", { kind: "waveform", timingsMs: [10], amplitudes: [] }],
  [
    "explicit undefined",
    { kind: "waveform", timingsMs: [10], amplitudes: undefined },
  ],
  ["unknown effect", { kind: "predefined", id: 4 }],
  ["empty composition", { kind: "composition", primitives: [] }],
  ["unknown primitive", { kind: "composition", primitives: [{ id: 9 }] }],
  ["NaN scale", { kind: "composition", primitives: [{ id: 1, scale: NaN }] }],
  [
    "negative delay",
    { kind: "composition", primitives: [{ id: 1, delayMs: -1 }] },
  ],
  [
    "invalid delay type",
    { kind: "composition", primitives: [{ id: 1, delayType: 2 }] },
  ],
  [
    "infinite repeating input",
    {
      kind: "repeating",
      effect: { kind: "waveform", timingsMs: [10], repeat: 0 },
    },
  ],
  [
    "nested repeating",
    { kind: "repeating", effect: { kind: "repeating", effect: one.effect } },
  ],
  ["unexpected field", { ...one.effect, type: "legacy" }],
])
  test("rejects " + name + " without native output", async () => {
    const f = fixture(),
      c = await connect({ bridge: f.bridge });
    await assert.rejects(c.play({ effect }), code("input"));
    assert.equal(f.calls.length, 1);
    await c.close();
  });
for (const [sdk, effect, attributes] of [
  [28, { kind: "predefined", id: 0 }],
  [29, { kind: "composition", primitives: [{ id: 1 }] }],
  [30, { kind: "composition", primitives: [{ id: 8 }] }],
  [35, { kind: "composition", primitives: [{ id: 1, delayType: 0 }] }],
  [35, { kind: "repeating", effect: one.effect }],
  [32, one.effect, { kind: "vibration", usage: 18 }],
])
  test(
    "SDK gate " + sdk + " " + effect.kind + (attributes ? " attributes" : ""),
    async () => {
      const f = fixture({ sdk }),
        c = await connect({ bridge: f.bridge });
      await assert.rejects(
        c.play({ effect, ...(attributes ? { attributes } : {}) }),
        code("unsupported"),
      );
      assert.equal(f.calls.length, 1);
      await c.close();
    },
  );
test("older SDK supports audio attributes without namespace conversion", async () => {
  const f = fixture({ sdk: 26 }),
    c = await connect({ bridge: f.bridge });
  await c.play({
    ...one,
    attributes: { kind: "audio", usage: 13, flags: 0, contentType: 4 },
  });
  assert.deepEqual(f.calls[1].request.attributes, {
    kind: "audio",
    usage: 13,
    flags: 0,
    contentType: 4,
  });
  await c.close();
});
test("native zero/omission/defaults and request snapshots are preserved", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    timingsMs = [0, 12],
    amplitudes = [0, -1];
  const p = c.play({
    effect: { kind: "waveform", timingsMs, amplitudes, repeat: 0 },
    attributes: { kind: "vibration", usage: 0, flags: 0 },
  });
  timingsMs[1] = 999;
  amplitudes[1] = 99;
  await p;
  assert.deepEqual(f.calls[1].request.effect, {
    kind: "waveform",
    timingsMs: [0, 12],
    amplitudes: [0, -1],
    repeat: 0,
  });
  assert.ok(Object.isFrozen(f.calls[1].request.effect.timingsMs));
  await c.close();
});
test("accessors are rejected without executing caller code", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  let count = 0;
  const e = { kind: "waveform", timingsMs: [10] };
  Object.defineProperty(e.timingsMs, "0", {
    enumerable: true,
    get() {
      count++;
      return 10;
    },
  });
  await assert.rejects(c.play({ effect: e }), code("input"));
  assert.equal(count, 0);
  await c.close();
});
test("array custom properties and oversized DTOs are rejected", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    a = [10];
  a.vendor = 1;
  for (const timingsMs of [a, Array(4097).fill(1)])
    await assert.rejects(
      c.play({ effect: { kind: "waveform", timingsMs } }),
      code("input"),
    );
  await assert.rejects(c.getEffectSupport(Array(65).fill(0)), code("input"));
  await c.close();
});
test("support queries preserve order,duplicates,empty arrays and native uncertainty", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  assert.deepEqual(
    (await c.getEffectSupport([5, 0, 1, 5])).support,
    [2, 0, 1, 2],
  );
  assert.deepEqual((await c.getEffectSupport([])).support, []);
  assert.equal((await c.getPrimitiveSupport([8])).supported[0], false);
  assert.equal((await c.getPrimitiveDurations([8])).durationsMs[0], 0);
  await c.close();
});
test("Android30 primitive reliability is retained and duration query gated", async () => {
  const f = fixture({ sdk: 30 }),
    c = await connect({ bridge: f.bridge });
  assert.equal(
    (await c.getPrimitiveSupport([1])).individualResultsReliable,
    false,
  );
  await assert.rejects(c.getPrimitiveDurations([1]), code("unsupported"));
  await c.close();
});
test("mutating public capability metadata cannot bypass SDK gates", async () => {
  const f = fixture({ sdk: 26 }),
    c = await connect({ bridge: f.bridge });
  c.api.opened.capabilities.sdkInt = 37;
  await assert.rejects(
    c.play({ effect: { kind: "predefined", id: 0 } }),
    code("unsupported"),
  );
  await c.close();
});
test("host identity is canonical and native error payload retained", async () => {
  const raw = { domain: "vendor", code: 123, description: "denied" },
    host = {
      async request() {
        return { ok: false, error: raw };
      },
    };
  const b = createAndroidVibratorBridge(host);
  assert.equal(createAndroidVibratorBridge(host), b);
  await assert.rejects(connect({ bridge: b }), (e) => e.native === raw);
});
test("invalid clock prevents dispatch and receiver expiry is not retried", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge, clock: () => NaN });
  await assert.rejects(c.play(one), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
  const g = fixture(),
    d = await connect({ bridge: g.bridge, clock: () => 0 });
  await assert.rejects(d.play(one), (e) => e.native.code === 8);
  assert.equal(g.calls.filter((x) => x.method === "play").length, 1);
  await d.close();
});
test("native Unix and monotonic timestamps remain separate", async () => {
  const f = fixture({ clock: () => 100000 }),
    c = await connect({
      bridge: f.bridge,
      clock: () => 100000,
      requestTimeoutMs: 123,
    });
  assert.equal((await c.play(one)).nativeTimeMs, 100000);
  assert.equal(f.calls[1].request.expiresAtMs, 100123);
  assert.equal((await c.snapshot()).uptimeMs, 1234);
  await c.close();
});
test("one pending operation; close can cancel an unsettled play", async () => {
  const f = fixture(),
    request = f.bridge.request,
    p = deferred();
  f.bridge.request = (m, r) => (m === "play" ? p.promise : request(m, r));
  const c = await connect({ bridge: f.bridge }),
    playing = c.play(one);
  await assert.rejects(c.stop(), code("busy"));
  const reject = assert.rejects(playing, code("closed"));
  const result = await c.close();
  assert.equal(result.native.cancelRequested, true);
  await reject;
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
  p.resolve({});
  await later();
  const next = await connect({ bridge: f.bridge });
  await next.close();
});
test("late open after timeout is exactly cancelled before lease reuse", async () => {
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
test("cancellation failure quarantines the owner", async () => {
  const f = fixture(),
    request = f.bridge.request;
  f.bridge.request = (m, r) =>
    m === "close"
      ? Promise.reject(Error("native cancel failed"))
      : request(m, r);
  const c = await connect({ bridge: f.bridge });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
});
test("malformed cancellation acknowledgement cannot release ownership", async () => {
  const f = fixture(),
    request = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await request(m, r);
    return m === "close" ? { ...v, cancelRequested: false } : v;
  };
  const c = await connect({ bridge: f.bridge });
  assert.equal((await c.close()).native, "failed");
  await assert.rejects(connect({ bridge: f.bridge }), code("busy"));
});
test("malformed support/completion receipts trigger cancellation", async () => {
  for (const [method, replacement] of [
    ["play", { completion: "complete" }],
    ["effectSupport", { support: [true] }],
    ["effectSupport", { support: Array(1) }],
    ["effectSupport", { ids: Array(1) }],
    ["primitiveSupport", { supported: Array(1) }],
    ["primitiveDurations", { durationsMs: Array(1) }],
  ]) {
    const f = fixture(),
      request = f.bridge.request;
    f.bridge.request = async (m, r) => {
      const v = await request(m, r);
      return m === method
        ? {
            ...v,
            ...replacement,
          }
        : v;
    };
    const c = await connect({ bridge: f.bridge });
    await assert.rejects(
      method === "play"
        ? c.play(one)
        : method === "primitiveSupport"
          ? c.getPrimitiveSupport([1])
          : method === "primitiveDurations"
            ? c.getPrimitiveDurations([1])
            : c.getEffectSupport([0]),
      code("protocol"),
    );
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("native transport lifetime aborts the owner without replay", async () => {
  const f = fixture(),
    a = new AbortController();
  f.bridge.signal = a.signal;
  const c = await connect({ bridge: f.bridge });
  a.abort();
  await later();
  assert.equal(c.closed, true);
  assert.equal(f.calls.filter((x) => x.method === "close").length, 1);
  await c.close();
});
test("invalid signals and options are rejected before native setup", async () => {
  const f = fixture();
  for (const o of [{ signal: {} }, { requestTimeoutMs: 0 }, { clock: 1 }])
    await assert.rejects(connect({ bridge: f.bridge, ...o }), code("input"));
  assert.equal(f.calls.length, 0);
});
