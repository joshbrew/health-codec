import test from "node:test";
import assert from "node:assert/strict";
import * as pc from "../dist/local/viatom/pc68.js";
import * as all from "../dist/local/viatom.js";
import * as p66 from "../dist/local/viatom/pc66.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  pc68Peer,
  pc68Info,
  pc68Serial,
  pc68Parameters,
  pc68Calendar,
  pc68Config,
  pc68Heartbeat,
  pc68Directory,
  pc68File,
} from "./fixtures/viatom-pc68.mjs";
const decode = (type, id, body) =>
    pc.createViatomPc68Decoder().push(pcFrame(type, id, body))[0],
  data = (type, id, body) => pc.decodeViatomPc68Data(decode(type, id, body)),
  tick = () => new Promise((r) => setTimeout(r, 0)),
  handle = (def) => createHealthApi({ d: def }).device("d");

test("PC68 entry shares aggregate factories/errors and binds one reviewed duplex FFB2 characteristic", () => {
  assert.strictEqual(pc.createViatomPc68, all.createViatomPc68);
  assert.strictEqual(pc.ViatomError, p66.ViatomError);
  assert.equal(
    pc.viatomPc68Gatt.service,
    "0000ffb0-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(pc.viatomPc68Gatt.command, pc.viatomPc68Gatt.response);
  assert.notEqual(
    pc.viatomPc68Gatt.service,
    p66.viatomPc66Profiles["PC-66B"].gatt.service,
  );
});
test("literal finite query,BE16 file-index and read-only seven-zero config vectors match independent CRC", () => {
  for (const [op, value, prefix] of [
    ["info", undefined, [170, 85, 240, 2, 129]],
    ["serial", undefined, [170, 85, 240, 2, 130]],
    ["time", undefined, [170, 85, 15, 2, 134]],
    ["config", undefined, [170, 85, 15, 9, 140, 0, 0, 0, 0, 0, 0, 0]],
    ["heartbeat", 5, [170, 85, 15, 3, 128, 5]],
    ["parameters", true, [170, 85, 15, 3, 132, 1]],
    ["wave", false, [170, 85, 15, 3, 133, 0]],
    ["files", 0x1234, [170, 85, 15, 4, 138, 0x12, 0x34]],
    ["files", 65535, [170, 85, 15, 4, 138, 255, 255]],
  ])
    assert.deepEqual(
      [...pc.encodeViatomPc68Request(op, value)],
      [...prefix, pcCrc(prefix)],
    );
  for (const [op, v] of [
    ["delete"],
    ["setTime"],
    ["setConfig"],
    ["info-f0"],
    ["files"],
    ["files", 65536],
    ["parameters", 1],
    ["heartbeat", -1],
    ["config", 1],
  ])
    assert.throws(() => pc.encodeViatomPc68Request(op, v));
});
test("every frame split,coalescing,capacity and corruption obey the canonical bounded AA55 grammar", () => {
  const packets = [
      pcFrame(240, 1, pc68Info()),
      pcFrame(15, 1, pc68Parameters()),
      pcFrame(15, 2, Uint8Array.of(255, 128, 127, 0, 3)),
    ],
    bytes = Uint8Array.from(packets.flatMap((b) => [...b]));
  for (let i = 0; i <= bytes.length; i++) {
    const d = pc.createViatomPc68Decoder(),
      rows = [...d.push(bytes.slice(0, i)), ...d.push(bytes.slice(i))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "pc68"));
    assert.equal(d.finish().frames, 3);
  }
  const bad = pcFrame(15, 1, pc68Parameters());
  bad[bad.length - 1] ^= 1;
  const d = pc.createViatomPc68Decoder();
  assert.throws(() => d.push(bad));
  assert.throws(() => d.push(new Uint8Array()));
  for (const n of [0, 1])
    assert.throws(() =>
      pc.createViatomPc68Decoder().push(Uint8Array.of(170, 85, 15, n)),
    );
  assert.throws(() =>
    pc.createViatomPc68Decoder().push(new Uint8Array(1048577)),
  );
  const partial = pc.createViatomPc68Decoder();
  partial.push(bytes.slice(0, 3));
  assert.throws(() => partial.finish());
  assert.throws(() =>
    pc.decodeViatomPc68Data({
      ...decode(15, 1, pc68Parameters()),
      family: "pc66",
    }),
  );
});
test("PC68 INFO preserves hexadecimal nibble spelling and exact Java/native name bytes", () => {
  const r = pc.decodeViatomPc68Info(pc68Info());
  assert.equal(r.softwareVersion, "A.B.F.1");
  assert.equal(r.hardwareVersion, "9.2");
  assert.equal(r.versionEncoding, "hex-nibble-text");
  assert.equal(r.deviceName, null);
  assert.equal(r.sdkDeviceName.charCodeAt(r.sdkDeviceName.length - 1), 65535);
  for (let n = 0; n < 256; n++) {
    const v = pc.decodeViatomPc68Info(Uint8Array.of(n, n, n));
    assert.equal(
      v.hardwareVersion,
      `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`,
    );
  }
});
test("all65536 pulse words and256 flag/voltage/PI/wave values retain PC68-specific source fields", () => {
  for (let pulse = 0; pulse < 65536; pulse++) {
    const r = data(15, 1, pc68Parameters(pulse));
    assert.equal(r.pulseRate, pulse);
    assert.equal(r.pulseOutsideDocumentedRange, pulse > 511);
  }
  for (let n = 0; n < 256; n++) {
    const b = pc68Parameters(n, n, n);
    b[3] = n;
    const r = data(15, 1, b),
      w = data(15, 2, Uint8Array.of(n, n, n, n, n, 165));
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.checkProbe, !!(n & 8));
    assert.equal(r.voltageCodeRaw, n & 31);
    assert.equal(r.voltageVolts, (n & 31) / 10);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.highBits[0], n >>> 7);
  }
});
test("complete config,heartbeat and BE16-year clocks retain unknown flags/codes/extensions", () => {
  const c = data(15, 12, pc68Config());
  assert.equal(c.alert, true);
  assert.equal(c.pulseBeep, false);
  assert.equal(c.pulseBeepCodeRaw, 255);
  assert.equal(c.sensorAlert, true);
  assert.equal(c.raw[6], 165);
  for (let n = 0; n < 256; n++) {
    const r = data(15, 0, Uint8Array.of(255, n, n, n, 165));
    assert.equal(r.intervalRaw, 255);
    assert.equal(r.checkProbe, !!(n & 8));
    assert.equal(r.voltageVolts, (n & 31) / 10);
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(r.waveEnabled, !!(n & 32));
    assert.equal(r.parametersEnabled, !!(n & 1));
  }
  const time = data(15, 6, pc68Calendar());
  assert.equal(time.calendar.year, 2024);
  assert.equal(time.calendar.valid, true);
  assert.equal(time.calendar.yearEncoding, "uint16-be");
  assert.equal(pc.decodeViatomPc68Calendar(pc68Calendar(2023)).valid, false);
  for (const [id, n] of [
    [1, 5],
    [2, 4],
    [6, 6],
    [12, 5],
    [0, 3],
  ])
    assert.throws(() => data(15, id, new Uint8Array(n)));
});
test("native setup snapshots full identity replies and sends no SDK time/config/measurement writes", async () => {
  const p = pc68Peer(),
    c = pc.createViatomPc68(p.options);
  p.options.expectedInfoPayload.fill(0);
  p.options.expectedSerialPayload.fill(0);
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => [r[2], r[4]]),
    [
      [240, 130],
      [240, 129],
    ],
  );
  assert.equal(c.metadata().profile, "pc68-sdk139");
  assert.equal(c.metadata().automaticClockSync, false);
  assert.deepEqual(c.metadata().serialResponse.payload, pc68Serial());
  assert.equal(await c.read(), null);
  await c.close();
});
test("wrong link,serial or INFO pins reject before optional stream writes", async () => {
  for (const field of ["link", "serial", "info"]) {
    const p = pc68Peer();
    if (field === "link") p.link.id = "other";
    if (field === "serial") p.options.expectedSerialPayload = Uint8Array.of(1);
    if (field === "info")
      p.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    const c = pc.createViatomPc68({
      ...p.options,
      streams: { parameters: true, wave: true },
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(p.requests.every((r) => r[2] === 240));
    assert.equal((await c.close()).forced, false);
  }
});
test("structural duplex GATT supports notification and command on FFB2;small host writes preserve complete requests", async () => {
  const p = pc68Peer(),
    g = gattFixture("oxy2", pc.viatomPc68Gatt, { peer: p }),
    c = pc.createViatomPc68(g.options);
  await c.ready;
  assert.deepEqual(g.requested, [
    pc.viatomPc68Gatt.service,
    pc.viatomPc68Gatt.command,
    pc.viatomPc68Gatt.response,
  ]);
  assert.equal((await c.getConfig()).data.spo2LowRaw, 85);
  p.emit(15, 1, pc68Parameters());
  assert.equal((await c.read()).data.checkProbe, true);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
  const q = pc68Peer();
  q.link.maxWriteBytes = 2;
  const d = pc.createViatomPc68(q.options);
  await d.ready;
  await d.getConfig();
  assert.ok(q.writes.every((b) => b.length <= 2));
  await d.close();
});
test("explicit stream ACKs and complete native read-only config/time/heartbeat responses remain typed/raw", async () => {
  const p = pc68Peer(),
    c = pc.createViatomPc68({
      ...p.options,
      streams: { parameters: true, wave: false },
    });
  await c.ready;
  assert.deepEqual(
    p.requests.slice(-2).map((r) => [r[4], r[5]]),
    [
      [132, 1],
      [133, 0],
    ],
  );
  assert.equal((await c.getInfo()).data.versionEncoding, "hex-nibble-text");
  assert.equal((await c.getSerial()).data.kind, "serial");
  assert.equal((await c.getTime()).data.calendar.year, 2024);
  assert.equal((await c.getConfig()).data.pulseHighRaw, 100);
  assert.equal((await c.heartbeat()).data.waveEnabled, true);
  assert.equal((await c.setStreaming("wave", true)).data.stream, "wave");
  const n = p.requests.length;
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(p.requests.length, n);
  await c.close();
});
test("directory requires header and complete contiguous indices,retains native calendars and supports explicit empty count", async () => {
  const p = pc68Peer(),
    c = pc.createViatomPc68(p.options);
  await c.ready;
  const r = await c.listFiles();
  assert.equal(r.complete, true);
  assert.equal(r.declaredEntries, 2);
  assert.deepEqual(
    r.entries.map((e) => e.index),
    [0, 1],
  );
  assert.equal(r.entries[0].calendar.year, 2024);
  assert.equal(r.entries[0].calendar.valid, true);
  assert.equal(r.entries[0].frame.payload.at(-1), 165);
  assert.equal(r.integrity, "frame-crc-only");
  assert.equal(r.snapshot, "not-established");
  await c.close();
  const q = pc68Peer({ directory: pc68Directory(0) }),
    d = pc.createViatomPc68(q.options);
  await d.ready;
  assert.deepEqual((await d.listFiles({ maxEntries: 0 })).entries, []);
  await d.close();
});
test("missing directory header,row gaps,duplicate indices,short calendars and missing final rows never succeed partially", async () => {
  const dir = pc68Directory();
  for (const entries of [
    dir.slice(1),
    [dir[0], dir[2]],
    [dir[0], dir[1], dir[1]],
    [dir[0], [10, Uint8Array.of(0, 0, 1, 2)]],
    dir.slice(0, 2),
  ]) {
    const p = pc68Peer({ directory: entries }),
      c = pc.createViatomPc68(p.options);
    await c.ready;
    await assert.rejects(c.listFiles({ timeoutMs: 15 }));
    assert.equal((await c.close()).forced, false);
  }
});
test("directory entry/wire/frame/payload budgets fail without unbounded retention", async () => {
  for (const options of [
    { maxEntries: 1 },
    { maxWireBytes: 10 },
    { maxFrames: 1 },
    { maxBytes: 5 },
  ]) {
    const p = pc68Peer(),
      c = pc.createViatomPc68(p.options);
    await c.ready;
    await assert.rejects(c.listFiles(options), (e) => e.code === "capacity");
    assert.equal((await c.close()).forced, false);
  }
});
test("recording transfer retains opaque metadata,all original chunks and exact declared pair count across odd chunk splits", async () => {
  const p = pc68Peer(),
    c = pc.createViatomPc68(p.options);
  await c.ready;
  const r = await c.readFile(0x1234);
  assert.deepEqual([...r.bytes], [98, 77, 0, 255, 100, 65]);
  assert.equal(r.declaredSamples, 3);
  assert.equal(r.requestedIndex, 0x1234);
  assert.equal(r.header.payload[0], 165);
  assert.equal(r.frames.length, 3);
  assert.equal(r.completion, "declared-byte-count");
  assert.equal(r.association, "caller-selected-directory-index");
  assert.deepEqual([...r.requestRaw.slice(5, -1)], [0x12, 0x34]);
  await c.close();
  const q = pc68Peer({ file: pc68File(new Uint8Array()) }),
    d = pc.createViatomPc68(q.options);
  await d.ready;
  assert.equal((await d.readFile(0)).bytes.length, 0);
  await d.close();
});
test("missing/duplicate file metadata,empty chunks,overshoot,truncation and huge counts fail with bounded clean close", async () => {
  const f = pc68File();
  for (const file of [
    f.slice(1),
    [f[0], f[0]],
    [f[0], [11, new Uint8Array()]],
    [f[0], [11, new Uint8Array(7)]],
    f.slice(0, 2),
    [[10, Uint8Array.of(255, 255, 255, 255)]],
  ]) {
    const p = pc68Peer({ file }),
      c = pc.createViatomPc68(p.options);
    await c.ready;
    await assert.rejects(c.readFile(1, { timeoutMs: 15 }));
    assert.equal((await c.close()).forced, false);
  }
});
test("file body/wire/frame limits and reserved index are checked before allocation or command dispatch", async () => {
  for (const options of [
    { maxBytes: 5 },
    { maxWireBytes: 10 },
    { maxFrames: 1 },
  ]) {
    const p = pc68Peer(),
      c = pc.createViatomPc68(p.options);
    await c.ready;
    await assert.rejects(c.readFile(0, options), (e) => e.code === "capacity");
    await c.close();
  }
  const p = pc68Peer(),
    c = pc.createViatomPc68(p.options);
  await c.ready;
  assert.throws(() => c.readFile(65535));
  assert.equal(p.requests.length, 2);
  for (const invalid of [null, [], "bad"]) {
    assert.throws(
      () => c.listFiles(invalid),
      (e) => e.code === "input",
    );
    assert.throws(
      () => c.readFile(0, invalid),
      (e) => e.code === "input",
    );
  }
  await c.close();
});
test("all65536 stored byte pairs retain unsigned values;reader blocks own raw bytes and share one finite cursor", () => {
  const bytes = new Uint8Array(131072);
  for (let i = 0; i < 65536; i++) {
    bytes[i * 2] = i >>> 8;
    bytes[i * 2 + 1] = i & 255;
  }
  const p = pc68Peer(),
    r = pc.openViatomPc68Recording(bytes, { source: p.options.source });
  bytes.fill(0);
  let seen = 0;
  while (seen < 65536) {
    const b = r.readBlock(4096);
    for (let i = 0; i < b.count; i++) {
      assert.equal(b.oxygenSaturation[i], (seen + i) >>> 8);
      assert.equal(b.pulseRate[i], (seen + i) & 255);
    }
    seen += b.count;
    b.raw.fill(0);
  }
  assert.equal(r.profile().cadence, "not-established");
  assert.equal(r.readBlock().count, 0);
  assert.equal(r.bytes().at(-1), 255);
  r.close();
  assert.throws(() => r.readBlock());
  assert.throws(() => r.bytes());
  const empty = pc.openViatomPc68Recording(new Uint8Array(), {
    source: p.options.source,
  });
  assert.equal(empty.readBlock().done, true);
  empty.close();
});
test("common live getters retain PC68 voltage/probe/raw status and native family-specific API", async () => {
  const p = pc68Peer(),
    d = handle(
      pc.viatomPc68Device(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    );
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.model, "PC-68B");
  p.emit(15, 1, pc68Parameters());
  const s = await d.getOxygenSaturation();
  assert.equal(s.data.oxygenSaturation.parameters.voltageVolts, 3.1);
  assert.equal(s.data.oxygenSaturation.parameters.checkProbe, true);
  assert.equal(s.raw.frame.family, "pc68");
  p.emit(15, 1, pc68Parameters(77));
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [77]);
  p.emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3));
  assert.deepEqual(
    [...(await d.getPpg()).data.ppg.sourceSamples],
    [255, 128, 127, 0, 3],
  );
  p.emit(15, 0, pc68Heartbeat());
  assert.equal((await d.getEvents()).raw.data.parametersEnabled, true);
  assert.equal(
    (await d.api.connection().getTime()).data.calendar.yearEncoding,
    "uint16-be",
  );
  await d.disconnect();
});
test("finite common native acquisition waits for complete bytes and clean close before exposing stored getters", async () => {
  const p = pc68Peer(),
    d = handle(
      pc.viatomPc68RecordingDevice(
        { oxygenSaturation: true, heartRate: true, profile: true },
        {
          native: {
            ...p.options,
            fileIndex: 1,
            streams: { parameters: false, wave: false },
          },
          batchRecords: 1,
        },
      ),
    );
  await d.start({});
  assert.equal(p.link.closed, true);
  assert.equal((await d.getProfile()).data.profile.records, 3);
  const s = await d.getOxygenSaturation();
  assert.deepEqual([...s.data.oxygenSaturation.values], [98]);
  assert.equal(s.raw.block.raw[1], 77);
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [255]);
  const receipt = d.api.connection().acquisition();
  assert.equal(receipt.close.forced, false);
  assert.equal(receipt.download.complete, true);
  assert.equal(receipt.metadata.profile, "pc68-sdk139");
  await d.disconnect();
  const q = pc68Peer();
  q.link.close = async () => ({ forced: true });
  const bad = handle(
    pc.viatomPc68RecordingDevice(
      { heartRate: true },
      { native: { ...q.options, fileIndex: 0 } },
    ),
  );
  await assert.rejects(bad.start({}));
  await bad.disconnect();
});
test("manual byte-file common handles snapshot data and preserve stored clock/validity without guessed live cadence", async () => {
  const p = pc68Peer(),
    bytes = Uint8Array.of(0, 255, 101, 0),
    d = handle(
      pc.viatomPc68RecordingDevice(
        { oxygenSaturation: true, heartRate: true, profile: true },
        { bytes, source: p.options.source, batchRecords: 1 },
      ),
    );
  bytes.fill(0);
  await d.start({});
  const a = await d.getOxygenSaturation();
  assert.equal(a.data.oxygenSaturation.values[0], 0);
  assert.equal(a.data.oxygenSaturation.validity, "not-specified");
  const b = await d.getHeartRate();
  assert.equal(b.data.heartRate.values[0], 0);
  assert.equal(b.data.heartRate.clockBasis, "record-index");
  assert.equal(d.api.connection().acquisition(), null);
  await d.disconnect();
});
test("transfer cancellation,explicit close and CRC faults settle pending history promises without false forced-close quarantine", async () => {
  for (const mode of ["abort", "close", "crc"]) {
    const p = pc68Peer({
        respond: ({ id }) => (id === 10 ? { noReply: true } : undefined),
      }),
      c = pc.createViatomPc68(p.options);
    await c.ready;
    const a = new AbortController(),
      promise = c.readFile(0, { signal: a.signal });
    await tick();
    if (mode === "abort") a.abort();
    else if (mode === "close") void c.close();
    else {
      const b = pcFrame(15, 10, Uint8Array.of(0, 0, 0, 1));
      b[b.length - 1] ^= 1;
      p.emitRaw(b);
    }
    await assert.rejects(promise);
    assert.equal((await c.close()).forced, false);
  }
});
test("bulk transaction is exclusive while live FIFO remains independently readable and ownership is shared across entries", async () => {
  const p = pc68Peer({
      respond: ({ id }) => (id === 10 ? { noReply: true } : undefined),
    }),
    c = pc.createViatomPc68(p.options);
  await c.ready;
  const pending = c.listFiles();
  await tick();
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  p.emit(15, 1, pc68Parameters());
  assert.equal((await c.read()).data.voltageVolts, 3.1);
  for (const [id, b] of pc68Directory(0)) p.emit(15, id, b);
  assert.equal((await pending).complete, true);
  const other = p66.createViatomPc66({
    ...p.options,
    profile: "pc66-sdk139",
    model: "PC-66B",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  await c.close();
});
test("unsolicited history,post-completion extras,live overflow and malformed data fail instead of silently dropping bytes", async () => {
  for (const fault of ["unsolicited", "extra", "overflow", "short"]) {
    const p = pc68Peer({
        file:
          fault === "extra"
            ? [...pc68File(), [11, Uint8Array.of(1)]]
            : undefined,
      }),
      c = pc.createViatomPc68({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "extra") await assert.rejects(c.readFile(0));
    else {
      if (fault === "unsolicited")
        p.emit(15, 10, Uint8Array.of(255, 255, 0, 0));
      if (fault === "overflow") {
        p.emit(15, 1, pc68Parameters());
        p.emit(15, 1, pc68Parameters());
      }
      if (fault === "short") p.emit(15, 0, new Uint8Array(3));
      await tick();
      await assert.rejects(c.read());
    }
    assert.equal((await c.close()).forced, false);
  }
});
test("opt-in owned heartbeat counts busy bulk skips and stops after explicit disconnect", async () => {
  const p = pc68Peer({
      respond: ({ id }) => (id === 10 ? { noReply: true } : undefined),
    }),
    c = pc.createViatomPc68({ ...p.options, heartbeatIntervalMs: 1000 });
  await c.ready;
  const pending = c.listFiles({ timeoutMs: 4000 });
  await new Promise((r) => setTimeout(r, 1080));
  assert.equal(c.stats().skippedHeartbeatTicks, 1);
  for (const [id, b] of pc68Directory(0)) p.emit(15, id, b);
  await pending;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(c.stats().automaticHeartbeats, 1);
  await c.close();
  const n = p.requests.length;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(p.requests.length, n);
});
test("invalid model/options/file structure and shared backing buffers fail before I/O or allocation", () => {
  const p = pc68Peer();
  for (const extra of [
    { model: "PC-66B" },
    { expectedSerialPayload: new Uint8Array() },
    { expectedInfoPayload: new Uint8Array(2) },
    { streams: {} },
    { streams: { wave: 1 } },
    { maxBufferedFrames: 4097 },
    { heartbeatIntervalMs: 999 },
  ])
    assert.throws(() => pc.createViatomPc68({ ...p.options, ...extra }));
  assert.throws(() =>
    pc.openViatomPc68Recording(Uint8Array.of(1), { source: p.options.source }),
  );
  assert.throws(() =>
    pc.openViatomPc68Recording(new Uint8Array(4), {
      source: p.options.source,
      maxBytes: 3,
    }),
  );
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(() =>
      pc.openViatomPc68Recording(new Uint8Array(new SharedArrayBuffer(4)), {
        source: p.options.source,
      }),
    );
  for (const mapping of [{}, { sleep: true }, { ppg: false }])
    assert.throws(() => pc.viatomPc68Device(mapping, p.options));
  assert.throws(() =>
    pc.viatomPc68RecordingDevice(
      { ppg: true },
      { bytes: new Uint8Array(), source: p.options.source },
    ),
  );
});
