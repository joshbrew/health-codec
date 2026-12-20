import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  createViatom,
  viatomDevice,
  viatomRecordingDevice,
} from "../dist/local/viatom.js";
import {
  decodeViatomRawPpg,
  createViatomOxyModel,
  viatomOxyModelDevice,
} from "../dist/local/viatom/oxy-models.js";
import { rawPpgPayload, rawPpgPeer } from "./fixtures/viatom-raw-ppg.mjs";
import { oxyModelPeer } from "./fixtures/viatom-oxy-models.mjs";
import { fixture, reply, crc } from "./fixtures/viatom.mjs";

test("raw optical rows preserve full unsigned words,SDK signed views,motion and exact detached native payload", () => {
  const b = rawPpgPayload(),
    p = decodeViatomRawPpg(b);
  assert.equal(p.kind, "samples");
  assert.equal(p.count, 2);
  assert.deepEqual([...p.infrared], [4294967295, 156]);
  assert.deepEqual([...p.red], [2147483648, 246]);
  assert.deepEqual([...p.infraredSdkSigned], [-1, 156]);
  assert.deepEqual([...p.redSdkSigned], [-2147483648, 246]);
  assert.deepEqual([...p.motion], [255, 0]);
  assert.deepEqual(p.raw, b);
  b.fill(0);
  assert.equal(p.raw[2], 255);
  assert.strictEqual(p.infraredSdkSigned.buffer, p.infrared.buffer);
  assert.strictEqual(p.redSdkSigned.buffer, p.red.buffer);
  assert.equal(p.unit, "native-count");
  assert.equal(p.nominalSampleRateHz, 150);
  assert.equal(p.cadenceVerified, false);
  assert.equal(p.continuity, "not-established");
});
test("65536 independent full-word/motion patterns survive without clipping,signed conversion loss or marker substitution", () => {
  for (let base = 0; base < 65536; base += 1024) {
    const rows = Array.from({ length: 1024 }, (_, i) => {
      const n = base + i;
      return [n * 65537, 4294967295 - n * 65537, n % 256];
    });
    const d = decodeViatomRawPpg(rawPpgPayload(rows));
    for (let i = 0; i < rows.length; i++) {
      const [a, b, m] = rows[i];
      assert.equal(d.infrared[i], a);
      assert.equal(d.red[i], b);
      assert.equal(d.motion[i], m);
      assert.equal(
        d.infraredSdkSigned[i],
        a >= 2147483648 ? a - 4294967296 : a,
      );
      assert.equal(d.redSdkSigned[i], b >= 2147483648 ? b - 4294967296 : b);
    }
  }
});
test("all short successful reply lengths stay opaque acknowledgements,never fabricated empty or zero-padded data", () => {
  for (let n = 0; n <= 10; n++) {
    const b = Uint8Array.from({ length: n }, (_, i) => 255 - i),
      a = decodeViatomRawPpg(b);
    assert.equal(a.kind, "acknowledgement");
    assert.deepEqual(a.raw, b);
    assert.equal("infrared" in a, false);
    assert.equal("count" in a, false);
  }
});
test("strict exact record-count/byte validation and bounded owned input precede channel allocations", () => {
  for (const b of [
    new Uint8Array(11),
    Uint8Array.of(255, 255, ...new Uint8Array(9)),
    rawPpgPayload().slice(0, -1),
    Uint8Array.of(...rawPpgPayload(), 0),
  ])
    assert.throws(
      () => decodeViatomRawPpg(b),
      (e) => e.code === "format",
    );
  for (const bad of [
    null,
    [],
    new DataView(new ArrayBuffer(11)),
    new Uint8Array(65536),
    new Uint8Array(new SharedArrayBuffer(11)),
  ])
    assert.throws(() => decodeViatomRawPpg(bad));
  const rows = Array.from({ length: 7281 }, () => [
    4294967295, 2147483648, 255,
  ]);
  assert.equal(decodeViatomRawPpg(rawPpgPayload(rows)).count, 7281);
});
test("native classic1C requests use payload00,shared framing and one explicitly requested reply;no auto-enable or timer", async () => {
  const p = rawPpgPeer(),
    c = createViatomOxyModel(p.options);
  await c.ready;
  const r = await c.getRawPpg(),
    wire = p.calls.at(-1);
  assert.equal(r.kind, "raw-ppg");
  assert.equal(r.data.kind, "samples");
  assert.equal(r.source.targetUserId, "fixture-owner");
  assert.equal(r.frame.family, "oxy");
  assert.equal(r.clock.timeMs, r.receivedTimeMs);
  assert.equal(r.clockBasis, "host-receipt");
  assert.deepEqual(wire.slice(0, -1), [170, 28, 227, 0, 0, 1, 0, 0]);
  assert.equal(wire.at(-1), crc(Uint8Array.from(wire.slice(0, -1))));
  assert.deepEqual(
    p.calls.map((r) => r[1]),
    [20, 28],
  );
  assert.deepEqual(r.data.raw, r.frame.payload);
  assert.equal(r.startIndex, 0);
  assert.equal(r.index, 0);
  await c.close();
  assert.equal(p.state.closeCalls, 1);
});
test("delivered-row indexes are cumulative over sample replies only and do not assert native continuity", async () => {
  let n = 0;
  const p = oxyModelPeer({
      respond: ({ command }) =>
        command === 28
          ? n++ === 1
            ? Uint8Array.of(7)
            : rawPpgPayload()
          : undefined,
    }),
    c = createViatomOxyModel(p.options);
  await c.ready;
  const a = await c.getRawPpg(),
    b = await c.getRawPpg(),
    d = await c.getRawPpg();
  assert.deepEqual([a.startIndex, b.startIndex, d.startIndex], [0, 2, 2]);
  assert.deepEqual([a.index, b.index, d.index], [0, 1, 2]);
  assert.equal(b.data.kind, "acknowledgement");
  assert.equal(d.data.continuity, "not-established");
  assert.equal(c.stats().polls, 3);
  await c.close();
});
test("common raw-optical getPpg preserves native words/short replies while other getters keep their own native demand contracts", async () => {
  let n = 0;
  const p = oxyModelPeer({
    respond: ({ command }) =>
      command === 28 ? (n++ ? Uint8Array.of(0) : rawPpgPayload()) : undefined,
  });
  const d = createHealthApi({
    ring: viatomOxyModelDevice(
      { ppg: "raw-optical", heartRate: true, profile: true },
      { ...p.options, waveform: false },
    ),
  }).device("ring");
  assert.equal(p.calls.length, 0);
  await d.start({});
  const a = await d.getPpg();
  assert.equal(a.status, "ok");
  assert.equal(a.data.ppg.kind, "samples");
  assert.equal(a.data.ppg.infrared[0], 4294967295);
  assert.equal(a.raw.kind, "raw-ppg");
  assert.ok(a.raw.frame.raw instanceof Uint8Array);
  const b = await d.getPpg();
  assert.equal(b.data.ppg.kind, "acknowledgement");
  assert.deepEqual([...b.data.ppg.raw], [0]);
  const h = await d.getHeartRate();
  assert.deepEqual([...h.data.heartRate.values], [511]);
  assert.equal((await d.getProfile()).data.profile.model, "SleepU");
  assert.deepEqual(
    p.calls.map((r) => r[1]),
    [20, 28, 28, 23],
  );
  await d.disconnect();
});
test("generic native entries expose family-specific raw methods;finite recordings reject raw selections before I/O", async () => {
  const p = fixture("oxy", {
      respond: ({ command }) => (command === 28 ? rawPpgPayload() : undefined),
    }),
    c = createViatom(p.options);
  await c.ready;
  assert.equal((await c.getRawPpg()).data.count, 2);
  await c.close();
  const q = fixture("oxy2");
  assert.ok(viatomDevice({ ppg: "raw-optical" }, q.options));
  assert.equal(q.calls.length, 0);
  const c2 = createViatom(q.options);
  assert.equal("getRawPpg" in c2, true);
  await c2.ready;
  await c2.close();
  assert.throws(() =>
    viatomRecordingDevice(
      { ppg: "raw-optical" },
      {
        family: "oxy",
        source: p.options.source,
        open: () => {
          throw Error("must not open");
        },
      },
    ),
  );
});
test("all reply chunk widths use canonical framing;bad native count/status/CRC fail closed", async () => {
  const length = reply("oxy", 28, 0, rawPpgPayload()).length;
  for (let fragment = 1; fragment <= length; fragment++) {
    const p = rawPpgPeer({ fragment }),
      c = createViatomOxyModel(p.options);
    await c.ready;
    assert.equal((await c.getRawPpg()).data.count, 2);
    await c.close();
  }
  for (const custom of [
    Uint8Array.of(255, 255, ...new Uint8Array(9)),
    { payload: rawPpgPayload(), status: 1 },
  ]) {
    const p = oxyModelPeer({
        respond: ({ command }) => (command === 28 ? custom : undefined),
      }),
      c = createViatomOxyModel(p.options);
    await c.ready;
    await assert.rejects(c.getRawPpg());
    assert.equal(c.closed, true);
    await c.close();
  }
  const p = oxyModelPeer({
      respond: ({ command }) => {
        if (command === 28)
          queueMicrotask(() => {
            const b = reply("oxy", 28, 0, rawPpgPayload());
            b[b.length - 1] ^= 1;
            p.state.notifications(b);
          });
        return command === 28 ? { noReply: true } : undefined;
      },
    }),
    c = createViatomOxyModel(p.options);
  await c.ready;
  await assert.rejects(c.getRawPpg(), (e) => e.code === "format");
  await c.close();
});
test("raw demand shares native exclusive ownership,deadline and abort cleanup without a second command engine", async () => {
  const p = oxyModelPeer({
      respond: ({ command }) =>
        command === 28 ? { noReply: true } : undefined,
    }),
    c = createViatomOxyModel({ ...p.options, timeoutMs: 25 });
  await c.ready;
  const pending = c.getRawPpg();
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const q = oxyModelPeer({
      respond: ({ command }) =>
        command === 28 ? { noReply: true } : undefined,
    }),
    a = new AbortController(),
    d = createViatomOxyModel({ ...q.options, signal: a.signal });
  await d.ready;
  const wait = d.getRawPpg();
  await new Promise((r) => setTimeout(r, 0));
  a.abort();
  await assert.rejects(wait);
  await d.close();
  assert.equal(q.state.closeCalls, 1);
});
