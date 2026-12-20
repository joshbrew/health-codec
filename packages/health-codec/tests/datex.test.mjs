import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeDatexRecord,
  createDatexFramer,
  datexSpecialValue,
  DatexError,
} from "../dist/clinical/datex.js";
import { options, record, waveform, serial, join } from "./fixtures/datex.mjs";
const error = (code) => (e) => e instanceof DatexError && e.code === code;
test("native header,unknown descriptors,prefix and opaque payload preserve exact owned bytes", () => {
  const b = record([{ type: 241, bytes: Uint8Array.of(1, 2, 3) }], {
      mainType: 65535,
      prefix: [9, 8],
    }),
    d = decodeDatexRecord(b, options);
  assert.equal(d.header.timeSeconds, 0xfedcba98);
  assert.equal(d.header.recordNumber, 243);
  assert.equal(d.header.driLevel, 10);
  assert.equal(d.header.plugId, 0x8123);
  assert.deepEqual(d.header.reserved, [126, 125, 0xabcd]);
  assert.deepEqual([...d.prefix], [9, 8]);
  assert.equal(d.header.descriptors.length, 8);
  assert.equal(d.header.descriptors[1].active, false);
  assert.equal(d.subrecords[0].kind, "opaque");
  assert.equal(d.subrecords[0].raw.buffer, d.raw.buffer);
  b.fill(0);
  assert.deepEqual([...d.subrecords[0].raw], [1, 2, 3]);
});
test("waveforms retain signed native words,status,reserved,trailing and unaligned sample bytes", () => {
  const d = decodeDatexRecord(
      record(
        [
          {
            type: 8,
            bytes: waveform(
              [-32768, -32767, -32766, -32001, -32000, -1, 0, 32767],
              { trailing: [3] },
            ),
          },
        ],
        { prefix: [4] },
      ),
      options,
    ),
    w = d.subrecords[0];
  assert.equal(w.kind, "waveform");
  assert.equal(w.name, "PLETH");
  assert.equal(w.status, 0x8001);
  assert.equal(w.gap, true);
  assert.equal(w.reserved, 0x1234);
  assert.deepEqual(
    [...w.samples],
    [-32768, -32767, -32766, -32001, -32000, -1, 0, 32767],
  );
  assert.equal(w.sampleBytes.byteOffset % 2, 1);
  assert.equal(w.sampleBytes.buffer, d.raw.buffer);
  assert.deepEqual([...w.trailing], [3]);
});
test("all26 pinned waveform identifiers and empty waveforms are decoded without sample-rate guesses", () => {
  for (const type of [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
    23, 24, 29, 32, 35,
  ]) {
    const w = decodeDatexRecord(
      record([{ type, bytes: waveform([]) }]),
      options,
    ).subrecords[0];
    assert.equal(w.kind, "waveform");
    assert.equal(w.sampleCount, 0);
    assert.equal("sampleRate" in w, false);
  }
  for (const type of [0, 22, 36, 254])
    assert.equal(
      decodeDatexRecord(record([{ type, bytes: Uint8Array.of(99) }]), options)
        .subrecords[0].kind,
      "opaque",
    );
});
test("all8 descriptors are supported and unsorted descriptor order does not change wire identity", () => {
  const b = record(
      Array.from({ length: 8 }, (_, i) => ({
        type: i + 1,
        bytes: waveform([i]),
      })),
    ),
    v = new DataView(b.buffer),
    first = b.slice(16, 19);
  b.copyWithin(16, 19, 22);
  b.set(first, 19);
  const d = decodeDatexRecord(b, options);
  assert.equal(d.subrecords.length, 8);
  assert.equal(d.subrecords[0].descriptor.type, 2);
  assert.equal(d.subrecords[0].samples[0], 1);
  assert.equal(d.subrecords[1].samples[0], 0);
  v.setUint16(19, v.getUint16(16, true), true);
  assert.throws(() => decodeDatexRecord(b, options), error("format"));
});
test("six special words are named;unclassified words never acquire a validity assertion", () => {
  const names = [
    "invalid",
    "not-updated",
    "discontinuity",
    "under-range",
    "over-range",
    "not-calibrated",
  ];
  names.forEach((n, i) => assert.equal(datexSpecialValue(-32767 + i), n));
  for (const n of [-32768, -32001, -32000, 0, 32767])
    assert.equal(datexSpecialValue(n), undefined);
  for (const n of [-32769, 32768, NaN, 1.2])
    assert.throws(() => datexSpecialValue(n), error("input"));
});
test("record length,truncation,sample count and offset violations fail with public format errors", () => {
  const good = record();
  for (let n = 0; n < good.length; n++)
    assert.throws(
      () => decodeDatexRecord(good.slice(0, n), options),
      error("format"),
    );
  for (const mutate of [
    (b) => new DataView(b.buffer).setUint16(0, b.length - 1, true),
    (b) => new DataView(b.buffer).setInt16(40, -1, true),
    (b) => new DataView(b.buffer).setInt16(40, 32767, true),
    (b) => new DataView(b.buffer).setUint16(16, b.length - 40, true),
  ]) {
    const b = good.slice();
    mutate(b);
    assert.throws(() => decodeDatexRecord(b, options), error("format"));
  }
});
test("limits and inert explicit options reject invalid inputs before getters execute", () => {
  let calls = 0;
  const getter = {
    get profile() {
      calls++;
      return options.profile;
    },
  };
  assert.throws(() => decodeDatexRecord(record(), getter), error("input"));
  assert.equal(calls, 0);
  for (const o of [
    {},
    { profile: "guess" },
    { ...options, maxRecordBytes: 1491 },
    { ...options, maxSubrecords: 9 },
    { ...options, unexpected: true },
  ])
    assert.throws(() => decodeDatexRecord(record(), o), error("input"));
  assert.throws(
    () => decodeDatexRecord(record(), { ...options, maxRecordBytes: 40 }),
    error("capacity"),
  );
  assert.throws(
    () => decodeDatexRecord(record(), { ...options, maxSubrecords: 0 }),
    error("capacity"),
  );
  assert.throws(
    () => decodeDatexRecord(new DataView(record().buffer), options),
    error("input"),
  );
});
test("shared buffers are rejected so records cannot race a concurrent writer", () => {
  const b = new Uint8Array(new SharedArrayBuffer(40));
  assert.throws(() => decodeDatexRecord(b, options), error("input"));
  assert.throws(() => createDatexFramer(options).push(b), error("input"));
});
test("serial flags,escaped bytes and checksum survive every split including an escape boundary", () => {
  const b = record(),
    frame = serial(b);
  for (let split = 0; split <= frame.length; split++) {
    const f = createDatexFramer(options),
      out = [
        ...f.push(frame.subarray(0, split)),
        ...f.push(frame.subarray(split)),
      ];
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].record.raw, b);
    assert.equal(out[0].encodedByteLength, frame.length);
    f.finish();
    assert.equal(f.stats().bufferedBytes, 0);
  }
});
test("all256 checksum octets including escaped7d/7e are verified", () => {
  for (let sum = 0; sum < 256; sum++) {
    const b = record(),
      old = b.reduce((a, b) => (a + b) & 255, 0);
    b[10] = (b[10] + sum - old + 256) & 255;
    const f = createDatexFramer(options),
      r = f.push(serial(b));
    assert.equal(r[0].checksum, sum);
    f.finish();
  }
});
test("shared/repeated delimiters and many records retain no history", () => {
  const b = serial(record()),
    f = createDatexFramer(options);
  assert.equal(
    f.push(join(Uint8Array.of(126, 126), b, b.subarray(1))).length,
    2,
  );
  for (let i = 0; i < 1000; i++) {
    assert.equal(f.push(b).length, 1);
    assert.equal(f.stats().bufferedBytes, 0);
  }
  f.finish();
});
test("bad checksums,invalid escapes,noise and malformed framed records fail closed", () => {
  const bad = serial(record());
  bad[3] ^= 1;
  const cases = [
    [bad, "checksum"],
    [Uint8Array.of(126, 125, 1), "format"],
    [Uint8Array.of(126, 125, 126), "format"],
    [Uint8Array.of(1), "format"],
    [Uint8Array.of(126, 0, 126), "format"],
  ];
  for (const [b, code] of cases) {
    const f = createDatexFramer(options);
    assert.throws(() => f.push(b), error(code));
    assert.equal(f.stats().closed, true);
    assert.equal(f.stats().bufferedBytes, 0);
    assert.throws(() => f.push(new Uint8Array()), error("closed"));
  }
});
test("truncated final frames and dangling escapes surface at finish;explicit close is repeatable", () => {
  for (const b of [Uint8Array.of(126, 1), Uint8Array.of(126, 125)]) {
    const f = createDatexFramer(options);
    f.push(b);
    assert.throws(() => f.finish(), error("format"));
    assert.equal(f.stats().bufferedBytes, 0);
    f.close();
    f.close();
  }
  const f = createDatexFramer(options);
  f.finish();
  assert.throws(() => f.finish(), error("closed"));
});
test("chunk,frame count and retained-byte bounds reject work without silent loss", () => {
  const b = serial(record());
  for (const [o, input] of [
    [{ maxChunkBytes: 1 }, b],
    [{ maxFramesPerPush: 1 }, join(b, b)],
    [{ maxRecordBytes: 40 }, b],
  ]) {
    const f = createDatexFramer({ ...options, ...o });
    assert.throws(() => f.push(input), error("capacity"));
    assert.equal(f.stats().bufferedBytes, 0);
    assert.equal(f.stats().closed, true);
  }
});
test("descriptors after terminator remain opaque metadata without activating stale offsets", () => {
  const b = record([], { prefix: [1, 2, 3] });
  new DataView(b.buffer).setUint16(19, 65535, true);
  b[21] = 8;
  const d = decodeDatexRecord(b, options);
  assert.equal(d.subrecords.length, 0);
  assert.equal(d.header.descriptors[1].active, false);
  assert.equal(d.header.descriptors[1].offset, 65535);
  assert.deepEqual([...d.prefix], [1, 2, 3]);
});
