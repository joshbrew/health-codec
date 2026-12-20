import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { createHealthApi } from "../dist/api/index.js";
import {
  createBrainAliveDecoder,
  brainAliveDevice,
} from "../dist/local/brainalive.js";
import {
  createAavaaV3Decoder,
  decodeAavaaV3Status,
  aavaaV3Device,
} from "../dist/local/aavaa.js";
const vectors = JSON.parse(
    readFileSync(new URL("./fixtures/safe-eeg-vectors.json", import.meta.url)),
  ),
  bytes = (h) => Uint8Array.from(Buffer.from(h, "hex")),
  format = { floatByteOrder: "little", tickByteOrder: "little" };
const source = {
    targetUserId: "synthetic-only",
    connectionId: "notification-test",
    deviceId: "fixture",
    transport: "file",
  },
  tick = () => new Promise((r) => setImmediate(r));
function float(value) {
  return value === "NaN"
    ? NaN
    : value === "+Infinity"
      ? Infinity
      : value === "-Infinity"
        ? -Infinity
        : value === "-0"
          ? -0
          : value;
}
function notification(payload) {
  if (payload.length === 243)
    throw Error("Test fixture length would select different prefix");
  return Uint8Array.of(0x99, ...payload);
}
for (const [index, v] of vectors.brainalive.entries())
  test(`BrainAlive independent signed24/signed16/counter/raw vector${index}`, () => {
    const r = createBrainAliveDecoder().decode(bytes(v.hex));
    assert.equal(r.kind, "signal");
    assert.deepEqual([...r.eeg.counts], v.counts);
    assert.deepEqual([...r.accelerometer.counts], v.accelerometer);
    assert.deepEqual([...r.gyroscope.counts], v.gyroscope);
    assert.deepEqual([...r.counters], v.counters);
    assert.deepEqual([...r.markers], v.markers);
    assert.equal(Buffer.from(r.raw).toString("hex"), v.hex);
    assert.equal(r.eeg.nominalMicrovolts, undefined);
    assert.equal(r.nativeClock, null);
    assert.equal(r.hardwareLossKnown, false);
  });
for (const v of vectors.aavaa)
  test(`AAVAA independent float${v.floatByteOrder}/tick${v.tickByteOrder} raw IEEE words, integer motion/status/wrap`, () => {
    const r = createAavaaV3Decoder(v).decodeFrames(bytes(v.hex));
    assert.equal(r.sampleCount, 6);
    assert.deepEqual([...r.electrical.values], v.values.map(float));
    assert.deepEqual([...r.rotation.words], v.rotation);
    assert.deepEqual([...r.counters], v.counters);
    assert.deepEqual([...r.ticks], v.ticks);
    assert.deepEqual([...r.batteryBytes], v.battery);
    assert.deepEqual([...r.imuStatus], v.status);
    assert.equal(Buffer.from(r.raw).toString("hex"), v.hex);
    assert.equal(r.electrical.nominalMicrovolts, undefined);
    assert.equal(r.hardwareLossKnown, false);
  });
test("BrainAlive configuration remains raw; explicit scale is snapshotted and observed gain/reference drift is rejected", () => {
  const raw = Uint8Array.of(0x0a, 0x77, 7, 12, 2, 0x11, 0x94, 0x0d),
    scale = {
      referenceVolts: 4.5,
      referenceRaw: 4500,
      internalGain: 12,
      externalGain: 2,
    },
    decoder = createBrainAliveDecoder({ scale });
  scale.referenceVolts = 99;
  const c = decoder.decode(raw);
  assert.equal(c.referenceRaw, 4500);
  assert.equal(c.internalGain, 12);
  assert.equal(c.raw[1], 0x77);
  const r = decoder.decode(bytes(vectors.brainalive[0].hex));
  assert.equal(
    r.eeg.nominalMicrovolts[0],
    (r.eeg.counts[0] * 4.5e6) / (24 * 8388607),
  );
  for (const offset of [3, 4, 5, 6]) {
    const changed = raw.slice();
    changed[offset] ^= 1;
    assert.throws(
      () => decoder.decode(changed),
      (e) => e.code === "configuration",
    );
  }
  // Raw zero values remain available without silently enabling an infinite/invalid calibration.
  const zero = raw.slice();
  zero[3] = zero[4] = zero[5] = zero[6] = 0;
  assert.equal(createBrainAliveDecoder().decode(zero).internalGain, 0);
});
test("BrainAlive rejects unsupported lengths, fragmented GATT packets, malformed config and invalid scales", () => {
  const d = createBrainAliveDecoder();
  for (const n of [0, 1, 7, 9, 44, 219, 221, 4096])
    assert.throws(() => d.decode(new Uint8Array(n)));
  assert.throws(() => d.decode(new Uint8Array(8)));
  assert.throws(() => d.decode(new DataView(new ArrayBuffer(220))));
  for (const scale of [
    {},
    {
      referenceVolts: 0,
      referenceRaw: 4500,
      internalGain: 12,
      externalGain: 2,
    },
    {
      referenceVolts: 4.5,
      referenceRaw: 4500,
      internalGain: 0,
      externalGain: 2,
    },
    {
      referenceVolts: 4.5,
      referenceRaw: 4500.5,
      internalGain: 12,
      externalGain: 2,
    },
  ])
    assert.throws(() => createBrainAliveDecoder({ scale }));
});
test("all raw inputs including Node Buffer slices are copied by visible range and cannot retain unrelated mutable backing bytes", () => {
  for (const [input, decode] of [
    [
      bytes(vectors.brainalive[0].hex),
      (b) => createBrainAliveDecoder().decode(b),
    ],
    [
      bytes(vectors.aavaa[0].hex),
      (b) => createAavaaV3Decoder(format).decodeFrames(b),
    ],
  ]) {
    const slab = Buffer.alloc(1024 * 1024, 0xee),
      offset = 129;
    slab.set(input, offset);
    const r = decode(slab.subarray(offset, offset + input.length));
    assert.equal(r.raw.buffer.byteLength, input.length);
    slab.fill(0);
    assert.deepEqual(r.raw, input);
  }
});
test("AAVAA records reassemble across every split point and preserve exact floats rather than scanning payload sync bytes", () => {
  const wire = bytes(vectors.aavaa[0].hex).subarray(0, 94);
  for (let split = 1; split < wire.length; split++) {
    const d = createAavaaV3Decoder(format),
      a = d.decode(notification(wire.subarray(0, split))),
      b = d.decode(notification(wire.subarray(split)));
    const raws = [a.batch?.raw, b.batch?.raw].filter(Boolean);
    assert.deepEqual(Uint8Array.from(raws.flatMap((x) => [...x])), wire);
    assert.equal(b.pendingBytes, 0);
    assert.ok(a.pendingBytes <= 46);
    d.finish();
  }
});
test("AAVAA exact244-byte envelope strips three unknown prefix bytes and keeps bounded carry across a full notification", () => {
  const wire = bytes(vectors.aavaa[0].hex),
    d = createAavaaV3Decoder(format),
    packet = Uint8Array.of(0x7a, 0x7b, 0x7c, ...wire.subarray(0, 241));
  assert.equal(packet.length, 244);
  const a = d.decode(packet);
  assert.equal(a.prefixBytes, 3);
  assert.equal(a.batch.sampleCount, 5);
  assert.equal(a.pendingBytes, 6);
  assert.deepEqual(a.raw, packet);
  const b = d.decode(notification(wire.subarray(241)));
  assert.equal(b.batch.sampleCount, 1);
  assert.equal(b.pendingBytes, 0);
  assert.deepEqual(b.batch.raw, wire.subarray(235));
  d.finish();
});
test("AAVAA malformed aligned frames fail terminally and explicit reset is required; no guessed resynchronization hides corruption", () => {
  const frame = bytes(vectors.aavaa[0].hex).subarray(0, 47);
  for (const offset of [0, 46]) {
    const broken = frame.slice();
    broken[offset] ^= 1;
    const d = createAavaaV3Decoder(format);
    assert.throws(
      () => d.decode(notification(broken)),
      (e) => e.code === "format",
    );
    assert.equal(d.stats().failed, true);
    assert.throws(
      () => d.decode(notification(frame)),
      (e) => e.code === "failed",
    );
    d.reset();
    assert.equal(d.decode(notification(frame)).batch.sampleCount, 1);
  }
});
test("AAVAA finite captures expose truncation, complete captures finish cleanly, and oversized/short notifications fail safely", () => {
  const d = createAavaaV3Decoder(format),
    frame = bytes(vectors.aavaa[0].hex).subarray(0, 47);
  d.decode(notification(frame.subarray(0, 46)));
  assert.equal(d.stats().pendingBytes, 46);
  assert.throws(
    () => d.finish(),
    (e) => e.code === "truncated",
  );
  assert.equal(d.stats().pendingBytes, 0);
  d.reset();
  d.decode(notification(frame));
  d.finish();
  for (const n of [0, 1, 245, 65536])
    assert.throws(() => createAavaaV3Decoder(format).decode(new Uint8Array(n)));
  assert.throws(() => d.decodeFrames(new Uint8Array(47 * 257)));
  assert.throws(() => d.decodeFrames(new Uint8Array(48)));
  assert.throws(() => createAavaaV3Decoder({}));
});
test("AAVAA optional nominal scaling stays explicit and does not clamp nonfinite IEEE values or reinterpret rotation as motion", () => {
  const scale = { referenceVolts: 4.5, gain: 12 },
    d = createAavaaV3Decoder({ ...format, scale });
  scale.gain = 1;
  const r = d.decodeFrames(bytes(vectors.aavaa[0].hex));
  assert.equal(r.scale.gain, 12);
  assert.equal(r.electrical.nominalMicrovolts[2], 4.5e6 / (8388607 * 12));
  assert.equal(r.electrical.nominalMicrovolts[4], Infinity);
  assert.ok(Number.isNaN(r.electrical.nominalMicrovolts[6]));
  assert.equal(r.rotation.unit, "unknown");
  for (const scale of [
    { referenceVolts: 0, gain: 12 },
    { referenceVolts: 4.5, gain: 0 },
    { referenceVolts: Infinity, gain: 12 },
  ])
    assert.throws(() => createAavaaV3Decoder({ ...format, scale }));
});
test("AAVAA non-streaming status has its own bounded raw path and no unchecked short-byte access or invented encoding", () => {
  for (const b of [
    new Uint8Array(0),
    new Uint8Array(1),
    Uint8Array.of(0, 1),
    new Uint8Array(245),
  ])
    assert.throws(() => decodeAavaaV3Status(b));
  const input = Buffer.from([0xff, 0x40, 0, 0xfe]),
    r = decodeAavaaV3Status(input);
  input.fill(0);
  assert.deepEqual([...r.body], [0x40, 0, 0xfe]);
  assert.equal(r.raw.buffer.byteLength, 4);
});
function host(factory, packets = []) {
  let callbacks,
    closed = false,
    starts = 0,
    stops = 0,
    closes = 0;
  const errors = [];
  const connection = {
    get closed() {
      return closed;
    },
    async readFirmware() {
      return { version: "fixture" };
    },
    async start() {
      starts++;
      queueMicrotask(() => {
        for (const packet of packets)
          callbacks.push(packet).catch((e) => errors.push(e));
      });
    },
    async stop() {
      stops++;
      return { writeCompleted: true };
    },
    async close() {
      closed = true;
      closes++;
    },
  };
  const definition = factory({
      async connect(_input, c) {
        callbacks = c;
        return connection;
      },
    }),
    head = createHealthApi({ head: definition }).device("head");
  return {
    head,
    errors,
    get callbacks() {
      return callbacks;
    },
    get starts() {
      return starts;
    },
    get stops() {
      return stops;
    },
    get closes() {
      return closes;
    },
  };
}
test("BrainAlive common EEG getter preserves all raw motion/counters and concrete native methods; only reading starts acquisition", async () => {
  const h = host(
    (o) => brainAliveDevice(o),
    [bytes(vectors.brainalive[0].hex)],
  );
  assert.equal((await h.head.setup({ source })).status, "ready");
  assert.equal(h.starts, 0);
  assert.deepEqual(await h.head.api.connection().readFirmware(), {
    version: "fixture",
  });
  const r = await h.head.getEeg();
  assert.equal(r.status, "ok");
  assert.strictEqual(r.data.eeg, r.raw.eeg);
  assert.equal(r.raw.gyroscope.counts.length, 15);
  assert.equal(h.starts, 1);
  assert.equal(h.stops, 1);
  await h.head.disconnect();
  assert.equal(h.closes, 1);
});
test("BrainAlive events retain the full configuration response and idle pushes do no decoding work", async () => {
  const c = Uint8Array.of(0x0a, 0, 7, 12, 2, 0, 1, 0x0d),
    h = host((o) => brainAliveDevice(o), [c]);
  await h.head.setup({ source });
  await h.callbacks.push(new Uint8Array(1000000));
  const r = await h.head.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.kind, "configuration");
  assert.equal(r.data.events.referenceRaw, 1);
  await h.head.disconnect();
});
test("AAVAA common role selection keeps raw rotation/status/ticks and reports incomplete trailing records on stop", async () => {
  const wire = bytes(vectors.aavaa[0].hex),
    h = host(
      (o) => aavaaV3Device("emg", { ...format, ...o }),
      [notification(wire.subarray(0, 48))],
    );
  await h.head.setup({ source });
  const r = await h.head.getEmg();
  assert.equal(r.status, "ok");
  assert.strictEqual(r.data.emg, r.raw.batch.electrical);
  assert.equal(r.raw.batch.rotation.words.length, 3);
  assert.equal(r.raw.batch.ticks.length, 1);
  assert.equal(h.head.api.lastStopResult.decoder.pendingBytes, 1);
  assert.deepEqual(h.head.api.lastStopResult.native, { writeCompleted: true });
  await h.head.disconnect();
  assert.throws(() =>
    aavaaV3Device("ppg", {
      ...format,
      connect: async () => ({ closed: false, close() {} }),
    }),
  );
});
test("AAVAA common events expose partial notifications and stream cancellation releases producer credit and stops the source", async () => {
  const frame = bytes(vectors.aavaa[0].hex).subarray(0, 47),
    h = host((o) => aavaaV3Device("eeg", { ...format, ...o }));
  await h.head.setup({ source });
  const stream = h.head.stream("events"),
    next = stream.next();
  await tick();
  let credited = false;
  const credit = h.callbacks
    .push(notification(frame.subarray(0, 5)))
    .then(() => {
      credited = true;
    });
  const r = await next;
  assert.equal(r.value.data.events.batch, null);
  assert.equal(r.value.data.events.pendingBytes, 5);
  assert.equal(credited, false);
  await stream.return();
  await credit;
  assert.equal(credited, true);
  assert.equal(h.stops, 1);
  await h.head.disconnect();
});
test("active malformed notifications and bounded-source overflow fail visibly and close the owned host", async () => {
  for (const malformed of [true, false]) {
    const h = host((o) => brainAliveDevice({ ...o, maxBufferedReadings: 1 }));
    await h.head.setup({ source });
    const stream = h.head.stream("eeg"),
      next = stream.next();
    await tick();
    if (malformed) {
      await assert.rejects(h.callbacks.push(new Uint8Array(1)));
    } else {
      const p = h.callbacks.push(bytes(vectors.brainalive[0].hex));
      p.catch(() => {});
      await next;
      await assert.rejects(h.callbacks.push(bytes(vectors.brainalive[0].hex)));
    }
    await next;
    await tick();
    assert.equal(h.closes, 1);
    await stream.return();
    await h.head.disconnect();
  }
});
for (const kind of ["brainalive", "aavaa"])
  test(`${kind} public decoder runs in an actual worker and returns transferred typed buffers`, async () => {
    const v = kind === "brainalive" ? vectors.brainalive[0] : vectors.aavaa[0],
      input = bytes(v.hex),
      worker = new Worker(
        new URL("./fixtures/safe-eeg-worker.mjs", import.meta.url),
        { workerData: { kind, bytes: input, format } },
      );
    try {
      const r = await new Promise((resolve, reject) => {
        worker.once("message", resolve);
        worker.once("error", reject);
      });
      assert.deepEqual(r.raw, input);
      if (kind === "brainalive") assert.deepEqual([...r.counts], v.counts);
      else assert.deepEqual([...r.values], v.values.map(float));
    } finally {
      await worker.terminate();
    }
  });
