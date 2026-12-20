import { test } from "node:test";
import assert from "node:assert/strict";
import * as X from "../dist/local/openxr-pcm.js";
import * as M from "../dist/local/meta-haptics.js";
import { createHealthApi } from "../dist/api/index.js";
import { openXrPcmFixture } from "./openxr-pcm-fixture.mjs";
import { setup, render, effect, settings } from "./meta-haptics-fixture.mjs";
const block = () => ({
    samples: new Float32Array([-0.5, 0, 0.5]),
    sampleRate: 2000,
    append: false,
  }),
  rejected = (p, code) =>
    assert.rejects(p, (e) => e instanceof X.OpenXrPcmError && e.code === code);
test("explicit setup is inert, preserves concrete native API and common profile", async () => {
  const f = openXrPcmFixture(),
    def = X.openXrPcmDevice({ host: f.host }),
    api = createHealthApi({ left: def });
  const d = api.device("left");
  await d.start({});
  assert.deepEqual(f.calls, ["open"]);
  assert.equal(
    d.api.connection().api.host.nativeExtension(),
    "native-extension",
  );
  assert.equal((await d.getProfile()).raw.binding, "/user/hand/left");
  await d.command("play", block());
  assert.equal(
    (await d.command("getDeviceSampleRate", {})).data.sampleRate,
    2000,
  );
  await d.command("stop", {});
  await d.disconnect();
  assert.equal(def.api.lastCloseResult.native.released, true);
});
test("exclusive owner and idempotent close without output replay", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  await rejected(X.connectOpenXrPcm({ host: f.host }), "busy");
  const a = await c.close(),
    b = await c.close();
  assert.equal(a, b);
  assert.deepEqual(f.calls, ["open", "close"]);
  const again = await X.connectOpenXrPcm({ host: f.host });
  await again.close();
});
test("one ordinary operation, close remains available while request is pending", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  f.setWaiting(true);
  const playing = c.submit(block());
  await Promise.resolve();
  await rejected(c.getDeviceSampleRate(), "busy");
  const result = await c.close();
  assert.equal(result.pendingRequests, 1);
  await rejected(playing, "closed");
  f.resolveSubmit();
  await Promise.resolve();
});
test("float32 block is snapshotted before asynchronous native work", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host }),
    b = block();
  const p = c.submit(b);
  b.samples.fill(1);
  await p;
  assert.deepEqual([...f.blocks[0].samples], [-0.5, 0, 0.5]);
  await c.close();
});
test("invalid samples, zero/overflow rates, hidden options and shared memory reject without host I/O", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  for (const b of [
    { ...block(), samples: new Float32Array(0) },
    { ...block(), samples: new Float32Array(4001) },
    { ...block(), samples: new Float32Array([NaN]) },
    { ...block(), samples: new Float32Array([1.1]) },
    { ...block(), samples: new Float32Array([-1.1]) },
    { ...block(), samples: [1] },
    { ...block(), sampleRate: 1e-100 },
    { ...block(), sampleRate: Infinity },
    { ...block(), append: undefined },
    { ...block(), samples: new Float32Array(new SharedArrayBuffer(4)) },
  ])
    await assert.rejects(async () => c.submit(b), X.OpenXrPcmError);
  const b = block();
  Object.defineProperty(b, "extra", { value: true });
  await assert.rejects(async () => c.submit(b), X.OpenXrPcmError);
  assert.deepEqual(f.calls, ["open"]);
  await c.close();
});
test("maximum signed PCM block and zero/partial receipts are preserved", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  f.setCounts([0, 1]);
  assert.equal((await c.submit(block())).samplesConsumed, 0);
  assert.equal((await c.submit(block())).samplesConsumed, 1);
  assert.equal(
    (await c.submit({ ...block(), samples: new Float32Array(4000) }))
      .samplesConsumed,
    4000,
  );
  await c.close();
});
test("native positive/negative results, zero device rate and fractional rates remain raw", async () => {
  const f = openXrPcmFixture();
  f.host.getDeviceSampleRate = async () => ({ xrResult: 8, sampleRate: 0 });
  f.host.submit = async () => ({ xrResult: -2, samplesConsumed: 0 });
  f.host.stop = async () => ({ xrResult: 8 });
  const c = await X.connectOpenXrPcm({ host: f.host });
  assert.deepEqual(await c.getDeviceSampleRate(), {
    xrResult: 8,
    sampleRate: 0,
  });
  assert.deepEqual(await c.submit({ ...block(), sampleRate: 1999.5 }), {
    xrResult: -2,
    samplesConsumed: 0,
  });
  assert.deepEqual(await c.stop(), { xrResult: 8 });
  await c.close();
});
test("malformed native consumption closes owner rather than retrying output", async () => {
  const f = openXrPcmFixture();
  f.host.submit = async () => ({ xrResult: 0, samplesConsumed: 4 });
  const c = await X.connectOpenXrPcm({ host: f.host });
  await rejected(c.submit(block()), "protocol");
  assert.equal(c.closed, true);
  assert.equal((await c.close()).native.released, true);
});
test("failed stop/close quarantines ownership and raw result survives", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  f.setRelease(false);
  const r = await c.close();
  assert.equal(r.native, "failed");
  await rejected(X.connectOpenXrPcm({ host: f.host }), "busy");
});
test("malformed open with a native token still triggers close", async () => {
  const f = openXrPcmFixture(),
    open = f.host.open;
  f.host.open = async () => ({ ...(await open()), extensionEnabled: false });
  await rejected(X.connectOpenXrPcm({ host: f.host }), "protocol");
  assert.deepEqual(f.calls, ["open", "close"]);
});
test("aborted and timed-out setup clean up a late native open before lease reuse", async () => {
  for (const abort of [false, true]) {
    const f = openXrPcmFixture(),
      controller = new AbortController(),
      open = f.host.open;
    let finish;
    f.host.open = async () => {
      await new Promise((r) => (finish = r));
      return open();
    };
    const p = X.connectOpenXrPcm({
      host: f.host,
      requestTimeoutMs: 15,
      signal: controller.signal,
    });
    if (abort) controller.abort();
    await rejected(p, abort ? "aborted" : "deadline");
    await rejected(X.connectOpenXrPcm({ host: f.host }), "busy");
    finish();
    await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual(f.calls, ["open", "close"]);
  }
});
test("native lifecycle abort closes connection and forbids new commands", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  f.controller.abort();
  await c.close();
  assert.ok(c.closed);
  await rejected(c.stop(), "closed");
});
test("request deadline initiates cleanup and cannot silently retry", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host, requestTimeoutMs: 10 });
  f.setWaiting(true);
  await rejected(c.submit(block()), "deadline");
  assert.ok(c.closed);
  assert.equal((await c.close()).native.released, true);
  f.resolveSubmit();
});
test("RPC adapter maps one typed dispatcher and retains native RPC extensions", async () => {
  const f = openXrPcmFixture(),
    rpc = {
      extra: () => 42,
      async request(method, r) {
        if (method === "open") return f.host.open();
        if (method === "submit")
          return f.host.submit(r.session, r.block, r.expiresAtMs);
        return f.host[method](r.session);
      },
    },
    host = X.createOpenXrPcmHost(rpc),
    c = await X.connectOpenXrPcm({ host });
  assert.equal(c.api.host.rpc.extra(), 42);
  await c.getDeviceSampleRate();
  await c.submit(block());
  await c.stop();
  await c.close();
  assert.deepEqual(f.calls, ["open", "rate", "submit", "stop", "close"]);
});
test("demand pump retains unsent tails across partial and zero writes with exact ordering", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host }),
    r = setup(M),
    expected = render(setup(M)),
    p = await X.createOpenXrPcmPump(c, r, {
      bufferSamples: 37,
      rangePolicy: "clip",
    });
  f.setCounts([0, 2, 3]);
  assert.equal(f.blocks.length, 0);
  await p.tick();
  assert.equal(p.pendingSamples, 37);
  await p.tick();
  assert.equal(p.pendingSamples, 35);
  await p.tick();
  assert.equal(p.pendingSamples, 32);
  while (!p.done) await p.tick();
  assert.deepEqual(
    f.accepted,
    [...expected].map((v) => Math.max(-1, Math.min(1, v))),
  );
  assert.equal(f.blocks[0].append, false);
  assert.equal(f.blocks[1].append, true);
  assert.equal(await p.tick(), null);
  p.close();
  await rejected(p.tick(), "closed");
  await c.close();
});
test("pump requires explicit range policy and matching native rate before any submission", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  await rejected(
    X.createOpenXrPcmPump(c, setup(M), { rangePolicy: "auto" }),
    "input",
  );
  f.host.getDeviceSampleRate = async () => ({ xrResult: 0, sampleRate: 0 });
  await rejected(
    X.createOpenXrPcmPump(c, setup(M), { rangePolicy: "clip" }),
    "unsupported",
  );
  assert.equal(f.blocks.length, 0);
  await c.close();
});
test("reject range policy faults locally before native output, clip is explicit", async () => {
  const e = effect();
  e.signals.continuous.envelopes.amplitude = [
    { time: 0, amplitude: 1, emphasis: { amplitude: 1, frequency: 1 } },
    { time: 0.01, amplitude: 1 },
  ];
  e.signals.continuous.envelopes.frequency = [];
  const a = settings();
  a.continuous.emphasis_ducking = 1;
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host }),
    p = await X.createOpenXrPcmPump(c, setup(M, { clip: e, acf: a }), {
      rangePolicy: "reject",
    });
  await rejected(p.tick(), "input");
  assert.equal(f.blocks.length, 0);
  await rejected(p.tick(), "closed");
  await c.close();
});
test("nonzero SDK result faults pump with no replay or hidden polling", async () => {
  const f = openXrPcmFixture();
  f.host.submit = async () => ({ xrResult: 8, samplesConsumed: 0 });
  const c = await X.connectOpenXrPcm({ host: f.host }),
    p = await X.createOpenXrPcmPump(c, setup(M), { rangePolicy: "clip" });
  assert.equal((await p.tick()).xrResult, 8);
  await rejected(p.tick(), "closed");
  await c.close();
});
test("typed-array shadow getters cannot expand the allocation budget or run user behavior", async () => {
  const f = openXrPcmFixture(),
    c = await X.connectOpenXrPcm({ host: f.host });
  let calls = 0;
  const samples = new Float32Array([0, 0.5]);
  Object.defineProperty(samples, "length", {
    get() {
      calls++;
      throw Error("shadow length");
    },
  });
  Object.defineProperty(samples, "buffer", {
    get() {
      calls++;
      throw Error("shadow buffer");
    },
  });
  await c.submit({ samples, sampleRate: 2000, append: false });
  assert.equal(calls, 0);
  assert.equal(f.blocks[0].samples.length, 2);
  await c.close();
});
test("uncertain transport failure initiates cleanup without replay", async () => {
  const f = openXrPcmFixture();
  f.host.submit = async () => {
    throw Error("lost acknowledgement");
  };
  const c = await X.connectOpenXrPcm({ host: f.host });
  await rejected(c.submit(block()), "native");
  assert.equal(c.closed, true);
  await c.close();
});
