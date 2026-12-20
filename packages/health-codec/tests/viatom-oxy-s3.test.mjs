import test from "node:test";
import assert from "node:assert/strict";
import * as s3 from "../dist/local/viatom/oxy-s3.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  s3Peer,
  s3Parameters,
  s3Wave,
  s3Accelerometer,
  allS3Streams,
} from "./fixtures/viatom-oxy-s3.mjs";
import { rawPpgPayload } from "./fixtures/viatom-raw-ppg.mjs";
import { info, crc, gattFixture, reply } from "./fixtures/viatom.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
test("isolated S3 factories share canonical identity/error exports and enforce exact A5 request/mask contracts", () => {
  assert.strictEqual(s3.createViatomS3, all.createViatomS3);
  assert.strictEqual(s3.ViatomError, all.ViatomError);
  for (let mask = 0; mask < 16; mask++) {
    const streams = Object.fromEntries(
      Object.keys(allS3Streams()).map((k, i) => [k, !!(mask & (1 << i))]),
    );
    assert.equal(s3.viatomS3StreamMask(streams), mask);
    const b = s3.encodeViatomS3Request(16, 254, Uint8Array.of(mask));
    assert.deepEqual([...b.slice(0, -1)], [165, 16, 239, 0, 254, 1, 0, mask]);
    assert.equal(b.at(-1), crc(b.slice(0, -1)));
  }
  for (const bad of [
    {},
    null,
    { ...allS3Streams(), extra: true },
    { parameters: true, wave: true, ppg: true },
    { ...allS3Streams(), wave: 1 },
    Object.create(allS3Streams()),
  ])
    assert.throws(() => s3.viatomS3StreamMask(bad));
  for (const [cmd, seq, body] of [
    [17, 0, new Uint8Array()],
    [16, 0, new Uint8Array()],
    [16, 0, Uint8Array.of(16)],
    [225, 0, Uint8Array.of(0)],
    [225, 255, new Uint8Array()],
  ])
    assert.throws(() => s3.encodeViatomS3Request(cmd, seq, body));
});
test("parameters retain full source words,all flags and conditional80-byte sleep summary without zero fabrication", () => {
  const p = s3.decodeViatomS3Data(17, s3Parameters());
  assert.equal(p.durationRaw, 4294967295);
  assert.equal(p.durationSdkSigned, -1);
  assert.equal(p.pulseRate, 65535);
  assert.equal(p.flagsRaw, 255);
  assert.equal(p.flagBit0, 1);
  assert.equal(p.perfusionIndexPercent, 1.3);
  assert.deepEqual(
    [p.invalidIvState, p.spo2IvState, p.hrIvState, p.vectorIvState],
    [0, 1, 2, 3],
  );
  assert.equal(p.sleep.startTimestampRaw, 2147483648);
  assert.equal(p.sleep.totalDurationRaw, 2147483653);
  assert.equal(p.sleep.wakeCountRaw, 255);
  assert.equal(p.sleep.quietRaw, 254);
  assert.equal(p.sleep.sleepStateRaw, 253);
  assert.equal(p.raw[79], 249);
  assert.equal(s3.decodeViatomS3Data(17, s3Parameters(false)).sleep, null);
  for (let n = 15; n < 80; n++) {
    const b = new Uint8Array(n);
    assert.equal(s3.decodeViatomS3Data(17, b).sleep, null);
  }
  assert.throws(() => s3.decodeViatomS3Data(17, new Uint8Array(14)));
  for (let value = 0; value < 256; value++) {
    const b = s3Parameters(false);
    b[7] = b[10] = b[14] = value;
    const p = s3.decodeViatomS3Data(17, b);
    assert.equal(p.flagsRaw, value);
    assert.equal(p.perfusionIndexRaw, value);
    assert.equal(p.flagBit0, value & 1);
    assert.equal(p.vectorIvState, value >>> 6);
  }
});
test("S3 waveform preserves offsets/marker bytes and separates exact SDK156-only interpolation and signed inversion", () => {
  const w = s3.decodeViatomS3Data(18, s3Wave());
  assert.equal(w.sourceOffset, 4294967295);
  assert.equal(w.offsetSdkSigned, -1);
  assert.deepEqual([...w.values], [156, 10, 156, 20, 246]);
  assert.deepEqual([...w.marker], [1, 0, 1, 0, 0]);
  assert.deepEqual([...w.sdkDisplayValues], [10, 10, 15, 20, 246]);
  assert.deepEqual([...w.sdkInvertedValues], [117, 117, 112, 107, -119]);
  assert.strictEqual(w.values.buffer, w.raw.buffer);
  for (const [values, expected] of [
    [[156], [156]],
    [
      [156, 156],
      [156, 156],
    ],
    [
      [3, 156],
      [3, 3],
    ],
    [
      [156, 246],
      [246, 246],
    ],
    [
      [1, 156, 2],
      [1, 1, 2],
    ],
  ])
    assert.deepEqual(
      [...s3.decodeViatomS3Data(18, s3Wave(values)).sdkDisplayValues],
      expected,
    );
  assert.equal(s3.decodeViatomS3Data(18, s3Wave([])).count, 0);
});
test("S3 optical rows share the strict canonical9-byte parser;zero-row auto packets are not classic short acknowledgements", () => {
  const p = s3.decodeViatomS3Data(19, rawPpgPayload());
  assert.equal(p.kind, "ppg");
  assert.deepEqual([...p.infrared], [4294967295, 156]);
  assert.deepEqual([...p.redSdkSigned], [-2147483648, 246]);
  assert.strictEqual(p.infrared.buffer, p.infraredSdkSigned.buffer);
  assert.deepEqual([...p.motion], [255, 0]);
  assert.equal(p.nominalSampleRateHz, null);
  const z = s3.decodeViatomS3Data(19, Uint8Array.of(0, 0));
  assert.equal(z.kind, "ppg");
  assert.equal(z.count, 0);
  assert.equal(z.infrared.length, 0);
});
test("all65536 signed accelerometer words and complete pulse words survive exact native encoding", () => {
  for (let base = 0; base < 65536; base += 1024) {
    const rows = Array.from({ length: 1024 }, (_, i) => {
        const n = base + i;
        return [n - 32768, 32767 - n, (n ^ 32768) - 32768];
      }),
      a = s3.decodeViatomS3Data(20, s3Accelerometer(rows));
    for (let i = 0; i < rows.length; i++) {
      assert.equal(a.x[i], rows[i][0]);
      assert.equal(a.y[i], rows[i][1]);
      assert.equal(a.z[i], rows[i][2]);
    }
  }
  const b = s3Parameters(false);
  for (let n = 0; n < 65536; n++) {
    b[8] = n & 255;
    b[9] = n >>> 8;
    assert.equal(s3.decodeViatomS3Data(17, b).pulseRate, n);
  }
});
test("all variable layouts require exact lengths before allocating and retain original snapshots", () => {
  for (const [cmd, b] of [
    [18, s3Wave()],
    [19, rawPpgPayload()],
    [20, s3Accelerometer()],
  ]) {
    const d = s3.decodeViatomS3Data(cmd, b);
    assert.deepEqual(d.raw, b);
    b.fill(0);
    assert.notDeepEqual(d.raw, b);
    for (const wrong of [
      d.raw.slice(0, -1),
      Uint8Array.of(...d.raw, 0),
      new Uint8Array(6).fill(255),
    ])
      assert.throws(() => s3.decodeViatomS3Data(cmd, wrong));
  }
  assert.equal(s3.decodeViatomS3Data(20, Uint8Array.of(0, 0)).count, 0);
  assert.throws(() => s3.decodeViatomS3Data(21, new Uint8Array()));
  assert.throws(() =>
    s3.decodeViatomS3Data(19, new Uint8Array(new SharedArrayBuffer(11))),
  );
  assert.throws(() => s3.decodeViatomS3Data(20, new Uint8Array(65536)));
});
test("S3 setup uses exact selected E8FB GATT,stable INFO pins and explicit optional full feed mask only", async () => {
  const p = s3Peer(),
    g = gattFixture("oxy2", s3.viatomS3Gatt, { peer: p }),
    c = s3.createViatomS3({
      ...p.options,
      openLink: undefined,
      device: g.options.device,
      streams: allS3Streams(),
    });
  await c.ready;
  assert.deepEqual(g.requested, [
    s3.viatomS3Gatt.service,
    s3.viatomS3Gatt.command,
    s3.viatomS3Gatt.response,
  ]);
  assert.deepEqual(
    p.calls.map((r) => r[1]),
    [225, 16],
  );
  assert.equal(p.calls.at(-1)[7], 15);
  assert.equal(c.metadata().sdkModelId, 199);
  assert.equal(c.metadata().lastAcknowledgedMask, 15);
  const mask = {
      parameters: false,
      wave: false,
      ppg: false,
      accelerometer: false,
    },
    pending = c.setStreaming(mask);
  mask.ppg = true;
  const ack = await pending;
  assert.equal(ack.mask, 0);
  assert.equal(ack.streams.ppg, false);
  assert.deepEqual([...ack.frame.payload], [7]);
  assert.equal(c.metadata().lastAcknowledgedMask, 0);
  const closed = await c.close();
  assert.equal(closed.nativeAcquisitionStopped, false);
  assert.equal(closed.forced, false);
});
test("INFO refresh tolerates volatile calendar/packet/reserved fields and enforces all selected stable field groups", async () => {
  const p = s3Peer({
      respond: ({ command }) => {
        if (command === 225) {
          const b = info("oxy2");
          b[24] = 13;
          b[31] = 255;
          b[33] = 99;
          return b;
        }
      },
    }),
    c = s3.createViatomS3(p.options);
  await c.ready;
  await c.getInfo();
  assert.equal(c.metadata().info.raw[33], 99);
  await c.close();
  for (const at of [0, 1, 5, 9, 17, 20, 22, 37, 38]) {
    let n = 0;
    const p = s3Peer({
        respond: ({ command }) => {
          if (command === 225) {
            const b = info("oxy2");
            if (n++) b[at] ^= 1;
            return b;
          }
        },
      }),
      c = s3.createViatomS3(p.options);
    await c.ready;
    await assert.rejects(c.getInfo());
    assert.equal(c.closed, true);
    await c.close();
  }
  const q = s3Peer({
      respond: ({ command }) =>
        command === 225 ? { payload: info("oxy2"), status: 242 } : undefined,
    }),
    d = s3.createViatomS3({ ...q.options, streams: allS3Streams() });
  await assert.rejects(d.ready, (e) => e.code === "access-required");
  assert.deepEqual(
    q.calls.map((r) => r[1]),
    [225],
  );
  await d.close();
});
test("pushes interleave with pending identity/feed ACKs,retain per-feed indexes and raw push status/counter without masquerading as replies", async () => {
  const p = s3Peer({
      respond: ({ command }) => {
        if (command === 16) {
          p.emit(17);
          p.emit(18);
          p.emit(19, undefined, { status: 0 });
          p.emit(20);
        }
      },
    }),
    c = s3.createViatomS3({ ...p.options, streams: allS3Streams() });
  await c.ready;
  assert.equal(c.stats().queuedFrames, 4);
  const batch = [];
  for (let i = 0; i < 4; i++) batch.push(await c.read());
  assert.deepEqual(
    batch.map((r) => r.data.kind),
    ["parameters", "wave", "ppg", "accelerometer"],
  );
  assert.deepEqual(
    batch.map((r) => r.startIndex),
    [0, 0, 0, 0],
  );
  assert.equal(batch[2].frame.status, 0);
  assert.equal(batch[2].frame.sequence, 203);
  assert.equal(batch[2].clockBasis, "host-receipt");
  p.emit(19);
  assert.equal((await c.read()).startIndex, 2);
  assert.equal(await c.read(), null);
  assert.equal(c.stats().retainedBytes, 0);
  await c.close();
});
test("shared command lifecycle enforces counter strategy,exclusive controls,timeout and abort;passive pushes remain usable", async () => {
  const p = s3Peer({
      respond: ({ command }) =>
        command === 16 ? { noReply: true } : undefined,
    }),
    c = s3.createViatomS3({ ...p.options, timeoutMs: 25 });
  await c.ready;
  const waiting = c.setStreaming(allS3Streams());
  await tick();
  p.emit(20);
  assert.equal((await c.read()).data.kind, "accelerometer");
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  await assert.rejects(waiting, (e) => e.code === "deadline");
  await c.close();
  const q = s3Peer(),
    a = new AbortController(),
    d = s3.createViatomS3({ ...q.options, signal: a.signal });
  await d.ready;
  q.emit(19);
  a.abort();
  await tick();
  assert.equal(d.closed, true);
  assert.equal(d.stats().queuedFrames, 0);
  assert.equal(d.stats().retainedBytes, 0);
  await d.close();
  for (const policy of ["echo-request", "preserve"]) {
    const q = s3Peer({
        respond: ({ command }) => {
          if (command === 16) {
            queueMicrotask(() =>
              q.state.notifications(reply("oxy2", 16, 99, Uint8Array.of(7))),
            );
            return { noReply: true };
          }
        },
      }),
      d = s3.createViatomS3({ ...q.options, responseCounter: policy });
    await d.ready;
    if (policy === "preserve")
      assert.equal((await d.setStreaming(allS3Streams())).frame.sequence, 99);
    else
      await assert.rejects(
        d.setStreaming(allS3Streams()),
        (e) => e.code === "ownership",
      );
    await d.close();
  }
});
test("frame and allocation budgets close without silent overwrite and cleanup drops queued allocations", async () => {
  for (const opts of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 1 }]) {
    const p = s3Peer(),
      c = s3.createViatomS3({ ...p.options, ...opts });
    await c.ready;
    p.emit(19);
    p.emit(19);
    await tick();
    assert.equal(c.closed, true);
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().retainedBytes, 0);
    await c.close();
  }
  const p = s3Peer(),
    c = s3.createViatomS3(p.options);
  await c.ready;
  p.emit(19);
  const size = c.stats().retainedBytes;
  assert.equal(size, 20 * 3 + 8 + 2 * 9);
  const r = await c.close();
  assert.equal(r.discardedFrames, 1);
  assert.equal(c.stats().retainedBytes, 0);
});
test("common getters preserve literal raw/wave selections,complete parameters/sleep/XYZ and one cursor", async () => {
  const p = s3Peer(),
    mapping = {
      ppg: "raw-optical",
      accelerometer: true,
      sleep: true,
      heartRate: true,
      oxygenSaturation: true,
      profile: true,
    },
    d = createHealthApi({ s3: s3.viatomS3Device(mapping, p.options) }).device(
      "s3",
    );
  mapping.ppg = true;
  assert.equal(p.calls.length, 0);
  await d.start({});
  p.emit(19);
  assert.equal((await d.getPpg()).data.ppg.infrared[0], 4294967295);
  p.emit(20);
  assert.equal((await d.getAccelerometer()).data.accelerometer.x[0], -32768);
  p.emit(17);
  assert.equal((await d.getSleep()).data.sleep.startTimestampRaw, 2147483648);
  p.emit(17);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
  p.emit(17);
  assert.equal(
    (await d.getOxygenSaturation()).data.oxygenSaturation.parameters
      .batteryPercent,
    85,
  );
  assert.equal((await d.getProfile()).data.profile.model, "BBSM S3");
  assert.equal("specific" in d, false);
  await d.disconnect();
  const q = s3Peer(),
    w = createHealthApi({
      w: s3.viatomS3Device({ ppg: true, events: true }, q.options),
    }).device("w");
  await w.start({});
  q.emit(18);
  assert.deepEqual(
    [...(await w.getPpg()).data.ppg.values],
    [156, 10, 156, 20, 246],
  );
  q.emit(20);
  assert.equal(
    (await w.getEvents()).data.events.data.events[0].channel,
    "accelerometer",
  );
  await w.disconnect();
});
test("all frame chunk widths parse coalesced automatic feeds;corrupt packets and unknown replies fail closed", async () => {
  for (let fragment = 1; fragment <= 28; fragment++) {
    const p = s3Peer(),
      c = s3.createViatomS3(p.options);
    await c.ready;
    for (const cmd of [17, 18, 19, 20]) p.emit(cmd, undefined, { fragment });
    assert.equal(c.stats().queuedFrames, 4);
    for (let i = 0; i < 4; i++) await c.read();
    await c.close();
  }
  for (const bad of ["crc", "unknown", "count"]) {
    const p = s3Peer(),
      c = s3.createViatomS3(p.options);
    await c.ready;
    if (bad === "unknown") p.emit(21);
    else if (bad === "count") p.emit(20, Uint8Array.of(255, 255));
    else {
      const b = reply("oxy2", 20, 0, s3Accelerometer());
      b[b.length - 1] ^= 1;
      p.state.notifications(b);
    }
    await tick();
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("invalid setup,selected model,identity and bounds fail before transport work", () => {
  const p = s3Peer();
  for (const extra of [
    { profile: "oxy2" },
    { model: "SleepU" },
    { expectedInfoPayload: info("oxy2").slice(0, 38) },
    { responseCounter: "guess" },
    { maxPayloadBytes: 37 },
    { maxBufferedFrames: 0 },
    { maxBufferedBytes: 0 },
    { streams: { ppg: true } },
  ])
    assert.throws(() => s3.createViatomS3({ ...p.options, ...extra }));
  assert.equal(p.calls.length, 0);
  assert.throws(() => s3.viatomS3Device({ ppg: "guess" }, p.options));
});
