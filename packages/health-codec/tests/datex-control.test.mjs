import test from "node:test";
import assert from "node:assert/strict";
import {
  datexSerialSettings,
  encodeDatexPhysiologyRequest as ph,
  encodeDatexWaveformRequest as wave,
  decodeDatexRequest as decode,
  frameDatexRecord,
  createDatexFramer,
} from "../dist/clinical/datex.js";
import { record, options } from "./fixtures/datex.mjs";
import { openSerialBytePort } from "../dist/local/serial-port.js";
const physiology = {
    ...options,
    driLevel: 9,
    recordType: 1,
    intervalSeconds: 5,
    classMask: 14,
  },
  waveform = { ...options, driLevel: 9, requestType: 0, waveformIds: [1, 8] };
function roundtrip(encoded) {
  const f = createDatexFramer(options),
    frames = f.push(encoded.serial);
  f.finish();
  assert.equal(frames.length, 1);
  assert.deepEqual(frames[0].record.raw, encoded.record);
  assert.equal(frames[0].checksum, encoded.checksum);
  return decode(encoded.record, options);
}
test("documented UART settings are inert and immutable", () => {
  assert.deepEqual(datexSerialSettings, {
    baudRate: 19200,
    dataBits: 8,
    stopBits: 1,
    parity: "even",
    flowControl: "hardware",
  });
  assert.equal(Object.isFrozen(datexSerialSettings), true);
  assert.throws(() => (datexSerialSettings.baudRate = 9600), TypeError);
});

test("the existing Web Serial adapter receives exact DRI settings and writes only the explicitly supplied packet", async () => {
  let settings, controller;
  const writes = [];
  const native = {
    readable: null,
    writable: null,
    async open(value) {
      settings = value;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
        },
      });
      this.writable = new WritableStream({
        write(bytes) {
          writes.push(bytes.slice());
        },
      });
    },
    async close() {
      this.readable = null;
      this.writable = null;
    },
  };
  const port = openSerialBytePort(native, {
    ...datexSerialSettings,
    timeoutMs: 1000,
    closeTimeoutMs: 100,
  });
  try {
    await port.ready;
    assert.deepEqual(settings, datexSerialSettings);
    assert.equal(writes.length, 0);
    const e = ph(physiology);
    await port.write(e.serial);
    assert.deepEqual(writes, [e.serial]);
    controller.enqueue(e.serial);
    assert.deepEqual((await port.read()).bytes, e.serial);
  } finally {
    assert.deepEqual(await port.close(), { forced: false });
  }
  assert.equal(writes.length, 1);
});
test("physiology request has49native bytes,one command descriptor and zero reserved header/body fields", () => {
  const e = ph(physiology),
    d = roundtrip(e),
    r = d.record;
  assert.equal(e.record.length, 49);
  assert.equal(d.kind, "physiology-request");
  assert.equal(d.recordType, 1);
  assert.equal(d.intervalSeconds, 5);
  assert.equal(d.classMask, 14);
  assert.equal(d.reserved, 0);
  assert.equal(r.header.mainType, 0);
  assert.equal(r.header.driLevel, 9);
  assert.equal(r.header.recordNumber, 0);
  assert.equal(r.header.timeSeconds, 0);
  assert.equal(r.header.plugId, 0);
  assert.deepEqual(r.header.reserved, [0, 0, 0]);
  assert.equal(r.header.descriptors[0].type, 0);
  assert.equal(r.header.descriptors[1].type, 255);
  assert.equal(r.subrecords[0].kind, "opaque");
  assert.equal(d.raw.buffer, r.raw.buffer);
});
test("native signed intervals and full unsigned class words are represented without control-policy inference", () => {
  for (const intervalSeconds of [-32768, -1, 0, 1, 5, 32767])
    for (const classMask of [0, 1, 2, 4, 8, 14, 15, 0x80000000, 0xffffffff]) {
      const d = roundtrip(ph({ ...physiology, intervalSeconds, classMask }));
      assert.equal(d.intervalSeconds, intervalSeconds);
      assert.equal(d.classMask, classMask);
    }
});
test("four physiological record types keep sr_type zero and do not invent prerequisite requests", () => {
  for (const recordType of [1, 2, 3, 4]) {
    const d = roundtrip(ph({ ...physiology, recordType }));
    assert.equal(d.recordType, recordType);
    assert.equal(d.record.subrecords.length, 1);
    assert.equal(d.record.subrecords[0].descriptor.type, 0);
  }
});
test("waveform request has72native bytes,all native slots and exact32-byte reserved/control body", () => {
  const e = wave(waveform),
    d = roundtrip(e);
  assert.equal(e.record.length, 72);
  assert.equal(d.kind, "waveform-request");
  assert.equal(d.requestType, 0);
  assert.deepEqual(d.typeCodes, [1, 8, 255, 0, 0, 0, 0, 0]);
  assert.equal(d.reservedWord, 0);
  assert.equal(d.reserved.length, 20);
  assert.ok(d.reserved.every((b) => b === 0));
  assert.equal(d.record.header.mainType, 1);
  assert.equal(d.raw.buffer, d.record.raw.buffer);
});
test("waveform types0/1/2 and lists of0through8slots remain explicit,ordered and freshly terminated", () => {
  for (const requestType of [0, 1, 2])
    for (let n = 0; n <= 8; n++) {
      const ids = Array.from({ length: n }, (_, i) => i * 31),
        d = roundtrip(wave({ ...waveform, requestType, waveformIds: ids }));
      assert.equal(d.requestType, requestType);
      assert.deepEqual(d.typeCodes.slice(0, n), ids);
      if (n < 8) {
        assert.equal(d.typeCodes[n], 255);
        assert.ok(d.typeCodes.slice(n + 1).every((x) => x === 0));
      }
    }
});
test("encoding snapshots caller lists and keeps native/serial output arrays independent", () => {
  const waveformIds = [1, 8],
    e = wave({ ...waveform, waveformIds });
  waveformIds[0] = 35;
  assert.equal(decode(e.record, options).typeCodes[0], 1);
  const serial = e.serial.slice();
  e.record.fill(0);
  assert.deepEqual(e.serial, serial);
  const raw = record(),
    framed = frameDatexRecord(raw, options);
  raw.fill(0);
  assert.equal(
    framed.record.length,
    new DataView(framed.record.buffer).getUint16(0, true),
  );
  assert.notEqual(framed.record.buffer, framed.serial.buffer);
});
test("framing computes all256checksums before escaping,including checksum7d/7e", () => {
  for (let checksum = 0; checksum < 256; checksum++) {
    const raw = record(),
      old = raw.reduce((a, b) => (a + b) & 255, 0);
    raw[10] = (raw[10] + checksum - old + 256) & 255;
    const e = frameDatexRecord(raw, options),
      f = createDatexFramer(options);
    assert.equal(e.checksum, checksum);
    assert.equal(f.push(e.serial)[0].checksum, checksum);
    if (checksum === 125 || checksum === 126)
      assert.deepEqual([...e.serial.slice(-3)], [125, checksum ^ 32, 126]);
    f.finish();
  }
});
test("worst-case escaping remains bounded at the1490-byte record limit", () => {
  const raw = record([{ type: 241, bytes: new Uint8Array(1450).fill(126) }], {
      mainType: 65535,
    }),
    e = frameDatexRecord(raw, options),
    f = createDatexFramer(options);
  assert.equal(e.record.length, 1490);
  assert.ok(e.serial.length <= 2984);
  assert.deepEqual(f.push(e.serial)[0].record.raw, raw);
  f.finish();
  assert.throws(
    () => frameDatexRecord(raw, { ...options, maxRecordBytes: 1489 }),
    { code: "capacity" },
  );
});
test("request decode preserves unknown/native values and nonzero reserved fields for inspection", () => {
  const p = ph(physiology).record;
  const pv = new DataView(p.buffer);
  p[40] = 254;
  pv.setUint16(47, 0x7d7e, true);
  assert.equal(decode(p, options).recordType, 254);
  assert.equal(decode(p, options).reserved, 0x7d7e);
  const w = wave(waveform).record;
  const wv = new DataView(w.buffer);
  wv.setInt16(40, -32768, true);
  wv.setUint16(42, 0xabcd, true);
  w[49] = 127;
  w[56] = 243;
  const d = decode(w, options);
  assert.equal(d.requestType, -32768);
  assert.equal(d.reservedWord, 0xabcd);
  assert.equal(d.typeCodes[5], 127);
  assert.equal(d.reserved[4], 243);
});
test("request decoder rejects observation records,wrong lengths and multiple native subrecords", () => {
  for (const raw of [
    record(),
    record([{ type: 0, bytes: new Uint8Array(8) }], { mainType: 0 }),
    record(
      [
        { type: 0, bytes: new Uint8Array(9) },
        { type: 0, bytes: new Uint8Array(9) },
      ],
      { mainType: 0 },
    ),
    record([{ type: 0, bytes: new Uint8Array(32) }], { mainType: 5 }),
  ])
    assert.throws(() => decode(raw, options), { code: "format" });
});
test("request fields and waveform slots reject accessors,extra keys,sparse/duplicate lists before execution", () => {
  let calls = 0;
  assert.throws(
    () =>
      ph({
        ...physiology,
        get classMask() {
          calls++;
          return 14;
        },
      }),
    { code: "input" },
  );
  const ids = [1];
  Object.defineProperty(ids, "0", {
    get() {
      calls++;
      return 1;
    },
  });
  for (const waveformIds of [
    ids,
    [1, 1],
    new Array(2),
    Array.from({ length: 9 }, (_, i) => i),
    [255],
    [-1],
    [1.1],
  ])
    assert.throws(() => wave({ ...waveform, waveformIds }), { code: "input" });
  assert.equal(calls, 0);
  assert.throws(() => ph({ ...physiology, send: true }), { code: "input" });
  assert.throws(() => wave({ ...waveform, unknown: true }), { code: "input" });
});
test("native width,profile and framing input bounds are enforced without clamping", () => {
  for (const field of [
    "driLevel",
    "recordType",
    "intervalSeconds",
    "classMask",
  ])
    for (const bad of [NaN, Infinity, 1.5])
      assert.throws(() => ph({ ...physiology, [field]: bad }), {
        code: "input",
      });
  for (const o of [
    { driLevel: 256 },
    { recordType: 0 },
    { recordType: 5 },
    { intervalSeconds: 32768 },
    { intervalSeconds: -32769 },
    { classMask: -1 },
    { classMask: 0x100000000 },
    { profile: "guess" },
  ])
    assert.throws(() => ph({ ...physiology, ...o }), { code: "input" });
  for (const requestType of [-1, 3, 1.1])
    assert.throws(() => wave({ ...waveform, requestType }), { code: "input" });
  assert.throws(
    () => frameDatexRecord(new DataView(record().buffer), options),
    { code: "input" },
  );
  assert.throws(
    () => frameDatexRecord(new Uint8Array(new SharedArrayBuffer(40)), options),
    { code: "input" },
  );
  assert.throws(() => frameDatexRecord(new Uint8Array(39), options), {
    code: "format",
  });
  assert.throws(() => frameDatexRecord(new Uint8Array(40), options), {
    code: "format",
  });
  assert.throws(
    () => frameDatexRecord(record(), { ...options, maxSubrecords: 1 }),
    { code: "input" },
  );
});
