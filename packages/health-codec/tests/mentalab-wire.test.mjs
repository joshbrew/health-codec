import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeMentalabPacket,
  createMentalabPacketDecoder,
  mentalabWireConfig,
  connectMentalabWire,
  openMentalabRecording,
  mentalabRecordingDevice,
  mentalabWireDevice,
  validateMentalabWireSelection,
} from "../dist/local/mentalab-wire.js";
import { connectMasimoAscii1 } from "../dist/local/masimo.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  config,
  frame,
  exg,
  join,
  port,
} from "./fixtures/mentalab-wire.mjs";
const code = (c) => (e) => e.code === c;
const reference = JSON.parse(
  await readFile(
    new URL("./fixtures/mentalab-wire-reference.json", import.meta.url),
    "utf8",
  ),
);
const close = (a, b) =>
  assert.ok(
    Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-12),
    `${a} != ${b}`,
  );
test("all29 native packet IDs/two header widths match124 executions of public packet classes on synthetic bytes", () => {
  assert.equal(Object.keys(reference.facts.packetIds).length, 29);
  assert.equal(reference.cases.length, 124);
  for (const c of reference.cases) {
    const p = decodeMentalabPacket(Uint8Array.from(Buffer.from(c.hex, "hex")), {
        ...config,
        timestampBytes: c.timestampBytes,
      }),
      e = c.expected;
    assert.equal(p.id, c.id);
    assert.equal(p.clock.ticks, BigInt(c.ticks));
    assert.equal(p.counter, 255);
    assert.equal(p.raw.byteLength, p.declaredPayloadBytes + 4);
    assert.equal(p.integrity, "constant-trailer-only");
    if (p.kind === "exg") {
      for (let ch = 0; ch < p.data.channelCount; ch++)
        for (let i = 0; i < p.data.sampleCount; i++)
          assert.ok(
            Math.abs(p.data.microvolts[ch][i] - e.roundedMicrovolts[ch][i]) <=
              0.005001,
          );
      if (e.status) {
        assert.deepEqual([...p.data.status.ads], e.status.ads);
        assert.deepEqual([...p.data.status.reserved], e.status.empty);
        for (let i = 0; i < p.data.sampleCount; i++)
          if (p.data.status.rateExponent[i] < 63)
            assert.equal(p.data.status.sampleRateHz[i], e.status.sr[i]);
          else assert.equal(p.data.status.sampleRateHz[i], 0);
      }
    } else if (p.kind === "orientation") {
      p.data.accelerometer.values.forEach((v, i) => close(v, e.acc[i]));
      p.data.gyroscope.values.forEach((v, i) => close(v, e.gyro[i]));
      p.data.magnetometer.values.forEach((v, i) => close(v, e.mag[i]));
      assert.deepEqual(
        p.data.quaternion ? [...p.data.quaternion] : null,
        e.quaternion,
      );
    } else if (p.kind === "environment") {
      assert.equal(p.data.temperature, e.temperature);
      close(p.data.lightLux, e.lightLux);
      close(p.data.batteryVolts, e.batteryVolts);
      assert.equal(p.data.estimatedBatteryPercent, e.estimatedBatteryPercent);
    } else if (p.kind === "timestamp")
      assert.equal(p.data.hostTimestampWord, BigInt(e.hostTimestampWord));
    else if (p.kind === "info") {
      assert.equal(p.data.firmwareVersionText, e.firmware_version);
      assert.equal(p.data.sampleRateHz, e.sampling_rate);
      assert.deepEqual(p.data.adcMaskMsbFirst, e.adc_mask);
      assert.equal(p.data.impedanceMode, e.is_imp_mode);
      if (e.board_id) assert.equal(p.data.boardId, e.board_id);
      if (e.max_online_sps) {
        assert.equal(p.data.maxOnlineSampleRateHz, e.max_online_sps);
        assert.equal(p.data.maxOfflineSampleRateHz, e.max_offline_sps);
      }
    } else if (p.kind === "calibration") {
      assert.deepEqual([...p.data.sourceFourChannelExpansion.slopes], e.slope);
      assert.deepEqual(
        [...p.data.sourceFourChannelExpansion.offsets],
        e.offset,
      );
    } else if (p.kind === "ack" || p.kind === "command-status") {
      assert.equal(p.data.opcode, e.opcode);
      if (p.kind === "command-status") assert.equal(p.data.status, e.status);
    } else if (p.kind === "button" || p.kind === "trigger") {
      assert.equal(p.data.code, e.code);
      if (p.kind === "trigger") assert.equal(p.data.addressWord, e.addressWord);
    } else if (p.kind === "version") assert.equal(p.data.text, e.text);
  }
});
test("signed24 extrema and random values preserve both endian wire counts and explicit BLE block-of8 channel order", () => {
  let seed = 123456789;
  for (const id of [144, 146, 148, 150, 151, 152, 153, 62, 208, 210])
    for (let n = 0; n < 8; n++) {
      const values = Array.from({ length: 32 }, () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return (seed & 0xffffff) - 0x800000;
        }),
        p = decodeMentalabPacket(exg(id, values), config);
      for (let ch = 0; ch < p.data.channelCount; ch++) {
        const expected =
          p.data.byteOrder === "big"
            ? values[(ch & ~7) + 7 - (ch & 7)]
            : values[ch];
        assert.equal(p.data.counts[ch][0], expected);
        close(
          p.data.microvolts[ch][0],
          ((expected * p.data.referenceVolts) / (8388607 * 6)) * 1e6,
        );
      }
    }
  const p = decodeMentalabPacket(exg(), config);
  assert.deepEqual(
    [...p.data.wireCounts],
    [-8388608, -1, 0, 1, 8388607, 2, 3, 4],
  );
  assert.deepEqual(
    p.data.counts.map((c) => c[0]),
    [4, 3, 2, 8388607, 1, 0, -1, -8388608],
  );
});
test("every packet survives fragmented and concatenated feeds with fixed bounded pending bytes and owned stable output", () => {
  for (const width of [4, 8]) {
    const cases = reference.cases.filter((c) => c.timestampBytes === width),
      bytes = join(
        ...cases.map((c) => Uint8Array.from(Buffer.from(c.hex, "hex"))),
      );
    for (const size of [1, 2, 3, 7, 31, 1024]) {
      const d = createMentalabPacketDecoder({
          ...config,
          timestampBytes: width,
        }),
        out = [];
      for (let i = 0; i < bytes.length; i += size) {
        d.feed(bytes.subarray(i, i + size), (p) => {
          out.push(p);
        });
        assert.ok(d.stats().pendingBytes <= 554);
      }
      d.finish();
      assert.equal(out.length, cases.length);
      assert.equal(d.stats().pendingBytes, 0);
      assert.deepEqual(
        out.map((p) => p.id),
        cases.map((c) => c.id),
      );
      const keep = out[0].raw.slice();
      bytes.fill(0, 0, 1);
      assert.deepEqual(out[0].raw, keep);
      bytes[0] = cases[0].id;
    }
  }
});
test("stream stop boundary,reentrancy,async callbacks,corruption and partial EOF are explicit with no resynchronization", () => {
  const bytes = join(exg(), exg()),
    d = createMentalabPacketDecoder(config);
  assert.equal(
    d.feed(bytes, () => false),
    exg().length,
  );
  assert.equal(d.stats().acceptedPackets, 1);
  assert.equal(
    d.feed(bytes.subarray(exg().length), () => {}),
    exg().length,
  );
  d.finish();
  assert.throws(() => d.feed(new Uint8Array(), () => {}), code("closed"));
  const partial = createMentalabPacketDecoder(config);
  partial.feed(exg().subarray(0, 5), () => {});
  assert.throws(() => partial.finish(), code("format"));
  assert.equal(partial.stats().failed, true);
  const re = createMentalabPacketDecoder(config);
  re.feed(exg(), () => {
    assert.throws(() => re.feed(exg(), () => {}), code("busy"));
    assert.throws(() => re.finish(), code("busy"));
  });
  const async = createMentalabPacketDecoder(config);
  assert.throws(() => async.feed(exg(), async () => {}), code("input"));
  assert.equal(async.stats().failed, true);
  const bad = exg();
  bad[bad.length - 1] ^= 1;
  const corrupt = createMentalabPacketDecoder(config);
  assert.throws(() => corrupt.feed(bad, () => {}), code("format"));
  assert.throws(() => corrupt.feed(exg(), () => {}), code("format"));
});
test("header widths,lengths,signal geometry,constant trailers and opaque extensions never imply checksum or UTC", () => {
  const raw = frame(240, Uint8Array.of(9, 8, 7), 8, 18446744073709551615n),
    p = decodeMentalabPacket(raw, config);
  assert.equal(p.kind, "opaque");
  assert.equal(p.clock.ticks, 18446744073709551615n);
  assert.equal(p.clock.mapping, "unresolved-device-clock");
  assert.deepEqual([...p.data.bytes], [9, 8, 7]);
  assert.equal(p.body.buffer, p.raw.buffer);
  assert.notEqual(p.raw.buffer, raw.buffer);
  for (const b of [
    raw.subarray(0, 4),
    join(raw, Uint8Array.of(0)),
    frame(151, new Uint8Array(3)),
    frame(13, new Uint8Array(19)),
    frame(111, Uint8Array.of(1)),
  ])
    assert.throws(() => decodeMentalabPacket(b, config));
  assert.throws(
    () => decodeMentalabPacket(exg(), { ...config, timestampBytes: 4 }),
    code("format"),
  );
  const ts = frame(27, new Uint8Array(8));
  ts.set([175, 190, 173, 222], ts.length - 4);
  assert.throws(() => decodeMentalabPacket(ts, config), code("format"));
});
test("unknown INFO/version bytes,calibration source expansion and nonfinite quaternion words remain available without guessing", () => {
  const info = new Uint8Array(25);
  info.fill(255, 0, 15);
  info[15] = 0x99;
  info[16] = 0xd2;
  info[17] = 4;
  info[18] = 6;
  info[19] = 0x81;
  info[20] = 3;
  info[21] = 0x21;
  info.set([7, 8, 9], 22);
  const p = decodeMentalabPacket(frame(100, info), config);
  assert.equal(p.data.boardId, null);
  assert.equal(p.data.boardIdUtf8, "invalid");
  assert.equal(p.data.timeCommand, true);
  assert.equal(p.data.hypersync, true);
  assert.deepEqual([...p.data.extension], [7, 8, 9]);
  assert.equal(p.data.reservedByte, 0x99);
  const invalid = decodeMentalabPacket(
    frame(199, Uint8Array.of(255, 0)),
    config,
  );
  assert.equal(invalid.data.text, null);
  assert.deepEqual([...invalid.data.bytes], [255, 0]);
  const pair = decodeMentalabPacket(
    frame(195, Uint8Array.of(1, 0, 2, 0)),
    config,
  );
  assert.deepEqual(
    [...pair.data.sourceFourChannelExpansion.slopes],
    [10, 10, 10, 10],
  );
  assert.equal(pair.data.offsetMultiplier, 0.001);
  const orn = new Uint8Array(34),
    v = new DataView(orn.buffer);
  v.setFloat32(18, NaN, true);
  v.setFloat32(22, Infinity, true);
  const q = decodeMentalabPacket(frame(14, orn), config);
  assert.ok(Number.isNaN(q.data.quaternion[0]));
  assert.equal(q.data.quaternion[1], Infinity);
  assert.deepEqual(q.body, orn);
});
test("strict options and buffer boundaries reject accessors,symbols,hidden fields and shared memory before parsing", () => {
  for (const o of [
    { ...config, timestampBytes: 6 },
    { ...config, profile: "automatic" },
    { ...config, maxPayloadBytes: 551 },
    { ...config, guess: true },
  ])
    assert.throws(() => mentalabWireConfig(o), code("input"));
  let gets = 0;
  const o = { ...config };
  Object.defineProperty(o, "maxPayloadBytes", {
    get() {
      gets++;
      return550;
    },
    enumerable: true,
  });
  assert.throws(() => mentalabWireConfig(o));
  const b = exg();
  Object.defineProperty(b, "buffer", {
    get() {
      gets++;
      return new ArrayBuffer(1);
    },
  });
  assert.throws(() => decodeMentalabPacket(b, config));
  assert.equal(gets, 0);
  const shared = new Uint8Array(new SharedArrayBuffer(exg().length));
  shared.set(exg());
  assert.throws(() => decodeMentalabPacket(shared, config));
  const detached = exg();
  structuredClone(detached.buffer, { transfer: [detached.buffer] });
  assert.throws(() => decodeMentalabPacket(detached, config), code("input"));
  // Native Node Buffer/subviews are accepted through intrinsic typed-array fields;
  // pooled bytes outside the selected span never enter a packet.
  const pool = Buffer.alloc(128, 0x55),
    span = pool.subarray(13, 13 + exg().length);
  span.set(exg());
  const owned = decodeMentalabPacket(span, config);
  assert.equal(owned.raw.length, exg().length);
  assert.equal(Object.getPrototypeOf(owned.raw), Uint8Array.prototype);
  assert.equal(owned.raw.buffer.byteLength, exg().length);
  const hidden = { ...config };
  Object.defineProperty(hidden, "hidden", { value: 1 });
  assert.throws(() => mentalabWireConfig(hidden));
  assert.throws(() => mentalabWireConfig({ ...config, [Symbol("extra")]: 1 }));
});
test("recording is finite,demand decoded,source-clock exact and independent of caller input mutation", async () => {
  const bytes = join(frame(194, Uint8Array.of(1, 0)), exg()),
    c = openMentalabRecording({ ...config, source, bytes });
  bytes.fill(0);
  assert.equal(c.stats().acceptedPackets, 0);
  assert.equal(c.metadata().acquisition, "recording");
  const a = await c.read();
  assert.equal(a.packet.kind, "button");
  assert.equal(a.done, false);
  assert.equal(a.receivedTimeMs, null);
  const b = await c.read();
  assert.equal(b.packet.kind, "exg");
  assert.equal(b.done, true);
  assert.equal(b.receivedPacketIndex, 1);
  assert.equal((await c.read()).packet, null);
  assert.equal((await c.close()).forced, false);
  await assert.rejects(c.read(), code("closed"));
});
test("recording preflight rejects truncation/trailer/cardinality/size without eager signal decode;bad semantic packets fail closed on read", async () => {
  for (const bytes of [
    new Uint8Array(),
    exg().subarray(0, -1),
    join(exg(), Uint8Array.of(0)),
  ])
    assert.throws(() => openMentalabRecording({ ...config, source, bytes }));
  assert.throws(
    () =>
      openMentalabRecording({
        ...config,
        source,
        bytes: exg(),
        maxRecordingBytes: 1,
      }),
    code("capacity"),
  );
  assert.throws(
    () =>
      openMentalabRecording({
        ...config,
        source,
        bytes: join(exg(), exg()),
        maxPackets: 1,
      }),
    code("capacity"),
  );
  const c = openMentalabRecording({
    ...config,
    source,
    bytes: frame(151, Uint8Array.of(0, 0, 0)),
  });
  assert.equal(c.stats().acceptedPackets, 0);
  await assert.rejects(c.read(), code("format"));
  assert.equal(c.closed, true);
  assert.equal(c.stats().failed, true);
});
test("common waveform selection shares owned raw arrays,offers only requested getters,and preserves exact packet clocks", async () => {
  const d = mentalabRecordingDevice(
      { exgPacketId: 151, eeg: [0, 7] },
      {
        ...config,
        source,
        bytes: join(frame(194, Uint8Array.of(1, 0)), exg()),
      },
    ),
    board = createHealthApi({ board: d }).device("board");
  await board.start({});
  assert.equal(d.getHeartRate, undefined);
  assert.equal(d.getEmg, undefined);
  assert.equal(d.specific, undefined);
  await board.getProfile();
  assert.equal(board.api.stats().pulls, 1);
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0], r.raw.packet.data.microvolts[0]);
  assert.equal(r.data.eeg.counts[1], r.raw.packet.data.counts[7]);
  assert.equal(r.data.eeg.clock.ticks, 100000n);
  assert.equal(board.api.stats().ignored, 1);
  assert.equal(r.raw.done, true);
  await board.disconnect();
});
test("common motion/environment/native-temperature and canonical button/trigger events retain source-specific data", async () => {
  const motion = reference.cases.find(
      (c) => c.id === 14 && c.timestampBytes === 8,
    ),
    env = frame(19, Uint8Array.of(255, 255, 15, 0, 0)),
    trigger = frame(178, Uint8Array.of(9, 8, 7, 6, 255, 255, 205, 171));
  const motionDef = mentalabRecordingDevice(
      { motion: true },
      {
        ...config,
        source,
        bytes: Uint8Array.from(Buffer.from(motion.hex, "hex")),
      },
    ),
    m = createHealthApi({ m: motionDef }).device("m");
  await m.start({});
  const a = await m.getAccelerometer();
  assert.equal(a.data.accelerometer.motion, a.raw.packet.data);
  assert.equal(a.data.accelerometer.axis, "accelerometer");
  await m.disconnect();
  const e = createHealthApi({
    e: mentalabRecordingDevice(
      { environment: true },
      { ...config, source, bytes: env },
    ),
  }).device("e");
  await e.start({});
  const t = await e.getTemperature();
  assert.deepEqual(t.data.temperature, {
    value: 255,
    unit: "device-native",
    clock: t.raw.packet.clock,
  });
  await e.disconnect();
  const events = createHealthApi({
    events: mentalabRecordingDevice(
      { events: true },
      { ...config, source, bytes: trigger },
    ),
  }).device("events");
  await events.start({});
  const r = await events.getEvents();
  assert.equal(r.data.events.data.events[0].clock.value, 100000n);
  assert.equal(
    r.data.events.data.events[0].code.system,
    "mentalab-wire:trigger-in",
  );
  assert.equal(r.data.events.raw[0], r.raw.packet);
  assert.equal(r.data.events.done, true);
  await events.disconnect();
});
test("finite common streams stop on checked EOF even when the final packet is unrelated;no endless empty polling", async () => {
  const d = createHealthApi({
    d: mentalabRecordingDevice(
      { exgPacketId: 151, eeg: [0] },
      { ...config, source, bytes: join(exg(), frame(240, Uint8Array.of(1))) },
    ),
  }).device("d");
  await d.start({});
  const it = d.stream("eeg");
  assert.equal((await it.next()).value.status, "ok");
  assert.equal((await it.next()).done, true);
  assert.equal(d.api.connection().closed, false);
  await d.disconnect();
  const empty = createHealthApi({
    d: mentalabRecordingDevice(
      { events: true },
      { ...config, source, bytes: exg() },
    ),
  }).device("d");
  await empty.start({});
  const events = empty.stream("events");
  assert.equal((await events.next()).done, true);
  await empty.disconnect();
});
test("selection validates exact packet IDs/rows and snapshots them;setup cannot replace pinned source or input", async () => {
  for (const selection of [
    { eeg: [0] },
    { exgPacketId: "151", eeg: [0] },
    { exgPacketId: 151, eeg: [8] },
    { exgPacketId: 151, eeg: [0, 0] },
    { motion: false },
    { events: true, other: 1 },
  ])
    assert.throws(
      () => validateMentalabWireSelection(selection),
      code("input"),
    );
  let called = 0;
  const selection = { exgPacketId: 151, eeg: [0] };
  Object.defineProperty(selection.eeg, "0", {
    get() {
      called++;
      return0;
    },
    enumerable: true,
  });
  assert.throws(() => validateMentalabWireSelection(selection));
  assert.equal(called, 0);
  const selected = { exgPacketId: 151, eeg: [0] },
    def = mentalabRecordingDevice(selected, {
      ...config,
      source,
      bytes: exg(),
    });
  selected.eeg[0] = 7;
  await assert.rejects(
    def.setup({ bytes: exg() }, { signal: new AbortController().signal }),
    code("ownership"),
  );
  const d = createHealthApi({ d: def }).device("d");
  await d.start({});
  assert.deepEqual((await d.getEeg()).data.eeg.channelIndices, [0]);
  await d.disconnect();
});
test("passive host acquisition reads only on demand,keeps chunk completion receipts/remainders and closes only its owned port", async () => {
  const p = port([join(exg(), exg())]);
  let opens = 0;
  const c = await connectMentalabWire({
    ...config,
    source,
    openPort: () => {
      opens++;
      return p;
    },
  });
  assert.equal(opens, 1);
  assert.equal(p.reads, 0);
  const a = await c.read(),
    b = await c.read();
  assert.equal(p.reads, 1);
  assert.equal(a.receivedTimeMs, 123.5);
  assert.equal(b.receivedPacketIndex, 1);
  assert.equal(c.stats().acceptedPackets, 2);
  const report = await c.close();
  assert.equal(report.nativeAcquisitionStopped, false);
  assert.equal(report.portClosed, true);
  assert.equal(report.forced, false);
});
test("shared byte ownership excludes other integrations without closing the already-owned port", async () => {
  const p = port(),
    c = await connectMentalabWire({ ...config, source, openPort: () => p });
  await assert.rejects(
    connectMasimoAscii1({
      source,
      openPort: () => p,
      profile: "radical7-service-4649a",
      lineEnding: "crlf",
      closeTimeoutMs: 20,
    }),
    code("ownership"),
  );
  assert.equal(p.closed, false);
  assert.equal(c.closed, false);
  await c.close();
});
test("native busy,abort,deadline,partial close and late acquisition release remain bounded and explicit", async () => {
  const controller = new AbortController(),
    p = port([exg().subarray(0, 5)]),
    c = await connectMentalabWire({
      ...config,
      source,
      signal: controller.signal,
      openPort: () => p,
      timeoutMs: 1000,
      closeTimeoutMs: 50,
    }),
    read = c.read();
  const fail = assert.rejects(read, code("aborted"));
  await assert.rejects(c.read(), code("busy"));
  await new Promise((r) => setTimeout(r, 5));
  controller.abort();
  await fail;
  const report = await c.close();
  assert.equal(report.partialBytes, 5);
  assert.equal(report.forced, false);
  const slow = port(),
    deadline = await connectMentalabWire({
      ...config,
      source,
      openPort: () => slow,
      timeoutMs: 10,
      closeTimeoutMs: 50,
    });
  await assert.rejects(deadline.read(), code("deadline"));
  assert.equal(slow.closed, true);
  let grant;
  const late = port(),
    pending = connectMentalabWire({
      ...config,
      source,
      openPort: () => new Promise((r) => (grant = r)),
      timeoutMs: 10,
      closeTimeoutMs: 10,
    });
  await assert.rejects(pending, code("deadline"));
  grant(late);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(late.closed, true);
});
test("metadata snapshots cannot be changed through an earlier raw packet and recording abort releases its owned allocation", async () => {
  const info = frame(96, Uint8Array.of(210, 4, 6, 255)),
    c = openMentalabRecording({ ...config, source, bytes: info });
  const r = await c.read();
  r.packet.data.adcMaskMsbFirst[0] = 0;
  assert.equal(c.metadata().latestInfo.adcMaskMsbFirst[0], 1);
  const meta = c.metadata();
  meta.latestInfo.adcMaskMsbFirst[0] = 0;
  assert.equal(c.metadata().latestInfo.adcMaskMsbFirst[0], 1);
  await c.close();
  const controller = new AbortController(),
    f = openMentalabRecording({
      ...config,
      source,
      bytes: exg(),
      signal: controller.signal,
    });
  controller.abort();
  assert.equal(f.closed, true);
  await assert.rejects(f.read(), code("aborted"));
});
