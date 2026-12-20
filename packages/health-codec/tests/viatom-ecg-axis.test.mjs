import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcgModel,
  viatomEcgModelDevice,
  viatomEcgModelProfiles,
  decodeViatomEr1Axis,
} from "../dist/local/viatom/ecg-models.js";
import {
  decodeViatomEr1Axis as rootDecode,
  createViatomEcg,
  viatomEcgDevice,
  viatomEcgGatt,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  axisPeer,
  axisPayload,
  axisCounts,
} from "./fixtures/viatom-ecg-axis.mjs";
import { ecgModelPeer } from "./fixtures/viatom-ecg-models.mjs";
import { ecgFixture } from "./fixtures/viatom-ecg.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("empty common axis responses use the shared idle backoff before delivering real words", async () => {
  let requests = 0;
  const f = axisPeer("LEPU ER1", {
      respond: (q) =>
        q.command === 9
          ? axisPayload(++requests === 1 ? [] : axisCounts)
          : undefined,
    }),
    d = createHealthApi({
      board: viatomEcgModelDevice({ accelerometer: true }, f.options),
    }).device("board");
  try {
    await d.start({});
    const r = await d.getAccelerometer();
    assert.equal(r.status, "ok");
    assert.deepEqual([...r.data.accelerometer.values], axisCounts);
    assert.equal(requests, 2);
    assert.equal(d.api.stats().emptyPulls, 1);
    assert.equal(r.raw.index, 1);
  } finally {
    await d.disconnect();
  }
});
test("new six model labels use exact pinned SDK IDs and existing dispatcher/GATT selections", async () => {
  for (const [model, id, family] of [
    ["LEPU ER1", 184, "er1"],
    ["CMTouch", 165, "er2"],
    ["LEPU-ER2", 168, "er2"],
    ["EZY-HB-01", 229, "er2"],
    ["M12", 152, "er3"],
    ["M5", 176, "er3"],
  ]) {
    const f = ecgModelPeer(model),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.equal(c.metadata().model, model);
      assert.equal(c.metadata().sdkModelId, id);
      assert.equal(c.metadata().family, family);
      assert.equal((await c.read()).data.family, family);
      assert.deepEqual(
        f.fileState.commands.map((r) => r.command),
        [225, family === "er3" ? 6 : 3],
      );
    } finally {
      await c.close();
    }
  }
  for (const name of ["ER1-SP", "INT ER2", "Station", "ECN"])
    assert.equal(viatomEcgModelProfiles[name], undefined);
});
test("one canonical axis decoder retains signed words,all header bytes and unestablished rate/order/scale", () => {
  assert.equal(rootDecode, decodeViatomEr1Axis);
  const bytes = axisPayload(),
    d = decodeViatomEr1Axis(bytes);
  assert.deepEqual([...d.values], axisCounts);
  assert.equal(d.samplingNum, axisCounts.length);
  assert.equal(d.samplingRateRaw, 255);
  assert.deepEqual(d.header, bytes.slice(0, 18));
  assert.deepEqual(d.reserved, bytes.slice(1, 17));
  assert.deepEqual(d.raw, bytes);
  assert.equal(d.axisOrder, null);
  assert.equal(d.sampleRateHz, null);
  assert.equal(d.unit, "native-count");
  assert.equal(d.validity, "not-specified");
  assert.equal(d.organization, "flat-axis-words");
  bytes.fill(0);
  assert.equal(d.values[0], -32768);
  assert.equal(d.raw[0], 255);
});
test("all65536 signed source words survive bounded u8-count frames with no sentinel substitutions", () => {
  let total = 0;
  for (let start = -32768; start <= 32767; start += 255) {
    const words = Array.from(
        { length: Math.min(255, 32768 - start) },
        (_, i) => start + i,
      ),
      d = decodeViatomEr1Axis(axisPayload(words, 17));
    assert.deepEqual([...d.values], words);
    assert.equal(d.samplingNum, words.length);
    total += words.length;
  }
  assert.equal(total, 65536);
});
test("axis decoder accepts count0 and rejects partial/tail/oversized/wrong-view buffers", () => {
  assert.equal(decodeViatomEr1Axis(axisPayload([])).values.length, 0);
  for (const b of [
    new Uint8Array(17),
    axisPayload().slice(0, -1),
    Uint8Array.from([...axisPayload(), 0]),
    new Uint8Array(529),
    new DataView(new ArrayBuffer(18)),
  ])
    assert.throws(() => decodeViatomEr1Axis(b));
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () => decodeViatomEr1Axis(new Uint8Array(new SharedArrayBuffer(18))),
      code("input"),
    );
});
test("every selected ER1 model exposes09/empty native axis demand only after INFO with source frame and receipt clock", async () => {
  for (const [model, p] of Object.entries(viatomEcgModelProfiles)) {
    if (p.family !== "er1") continue;
    const f = axisPeer(model),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.deepEqual(
        f.fileState.commands.map((r) => r.command),
        [225],
      );
      const r = await c.getAxis();
      assert.equal(r.kind, "ecg-axis");
      assert.equal(r.family, "er1");
      assert.equal(r.index, 0);
      assert.equal(r.clockBasis, "host-receipt");
      assert.equal(r.clock.timeMs, r.frame.receivedTimeMs);
      assert.equal(r.frame.command, 9);
      assert.equal(r.frame.status, 1);
      assert.deepEqual([...r.data.values], axisCounts);
      assert.deepEqual(f.fileState.commands[1].payload, new Uint8Array());
      assert.equal(c.stats().polls, 1);
    } finally {
      await c.close();
    }
  }
});
test("axis and ECG share one monotonically increasing demand index and profile/control reads do not poll", async () => {
  const f = axisPeer(),
    c = createViatomEcgModel(f.options);
  try {
    await c.ready;
    assert.equal((await c.read()).index, 0);
    assert.equal((await c.getAxis()).index, 1);
    c.metadata();
    await c.getInfo();
    assert.equal((await c.getAxis()).index, 2);
    assert.equal((await c.read()).index, 3);
    assert.equal(c.stats().polls, 4);
  } finally {
    await c.close();
  }
});
test("common ER1 accelerometer getter retains native flat words,raw header and targeted owner without implicit sampling", async () => {
  const f = axisPeer(),
    d = createHealthApi({
      board: viatomEcgModelDevice(
        { accelerometer: true, ecg: true, profile: true },
        f.options,
      ),
    }).device("board");
  try {
    await d.start({});
    assert.equal(f.fileState.commands.length, 1);
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 184);
    const r = await d.getAccelerometer();
    assert.deepEqual([...r.data.accelerometer.values], axisCounts);
    assert.equal(r.raw.kind, "ecg-axis");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.frame.command, 9);
    assert.equal(r.data.accelerometer.axisOrder, null);
    assert.equal((await d.getEcg()).raw.index, 1);
    assert.equal((await d.api.connection().getAxis()).index, 2);
  } finally {
    await d.disconnect();
  }
});
test("generic ER1 family factory uses the same axis method/common projection", async () => {
  const f = ecgFixture("er1", {
      respond: (q) => (q.command === 9 ? axisPayload() : undefined),
    }),
    c = createViatomEcg(f.options);
  try {
    await c.ready;
    assert.deepEqual([...(await c.getAxis()).data.values], axisCounts);
  } finally {
    await c.close();
  }
  const g = ecgFixture("er1", {
      respond: (q) => (q.command === 9 ? axisPayload() : undefined),
    }),
    d = createHealthApi({
      board: viatomEcgDevice({ accelerometer: true }, g.options),
    }).device("board");
  try {
    await d.start({});
    assert.equal((await d.getAccelerometer()).raw.frame.command, 9);
  } finally {
    await d.disconnect();
  }
});
test("ER2/ER3/Lepod do not expose axis methods or admit an accelerometer mapping", async () => {
  for (const model of ["CMTouch", "M5", "Lepod Pro"]) {
    const f = ecgModelPeer(model);
    assert.throws(
      () => viatomEcgModelDevice({ accelerometer: true }, f.options),
      code("input"),
    );
    const c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.equal(c.getAxis, undefined);
    } finally {
      await c.close();
    }
  }
});
test("malformed axis responses fail closed and cannot become partial physiological samples", async () => {
  for (const payload of [
    axisPayload().slice(0, -1),
    Uint8Array.from([...axisPayload(), 0]),
  ]) {
    const f = axisPeer("LEPU ER1", { payload }),
      c = createViatomEcgModel(f.options);
    await c.ready;
    await assert.rejects(c.getAxis());
    assert.equal(c.stats().polls, 0);
    await c.close();
    assert.equal(c.closed, true);
  }
});
test("axis data and ECG/control requests share the busy lease and cancellation closes the owned link", async () => {
  const f = axisPeer("LEPU ER1", { hold: true }),
    c = createViatomEcgModel(f.options);
  const started = c.ready;
  await new Promise((r) => setImmediate(r));
  f.state.held();
  await started;
  const pending = c.getAxis();
  void pending.catch(() => {});
  await new Promise((r) => setImmediate(r));
  await assert.rejects(c.read(), code("busy"));
  await assert.rejects(c.getConfig(), code("busy"));
  await c.close();
  await assert.rejects(pending);
  assert.equal(c.closed, true);
});
test("selected ER1 GATT axis path uses canonical browser/Capacitor facade and cleans up", async () => {
  const f = axisPeer("LEPU ER1", {}, viatomEcgGatt),
    c = createViatomEcgModel(f.options);
  try {
    await c.ready;
    await c.getAxis();
    assert.deepEqual(f.requested, [
      viatomEcgGatt.service,
      viatomEcgGatt.command,
      viatomEcgGatt.response,
    ]);
  } finally {
    await c.close();
    assert.equal(f.device.gatt.connected, false);
  }
});
