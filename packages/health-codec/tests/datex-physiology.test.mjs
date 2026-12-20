import test from "node:test";
import assert from "node:assert/strict";
import { decodeDatexRecord } from "../dist/clinical/datex.js";
import {
  options,
  record,
  physiology,
  physiologicalRecord,
} from "./fixtures/datex-feed.mjs";
test("physiological records use278-byte envelopes and their footer class rather than descriptor position", () => {
  const d = decodeDatexRecord(physiologicalRecord([3, 0, 2, 1]), options);
  assert.deepEqual(
    d.subrecords.map((p) => p.class),
    ["ext3", "basic", "ext2", "ext1"],
  );
  for (let i = 0; i < 4; i++) {
    const p = d.subrecords[i];
    assert.equal(p.kind, "physiology");
    assert.equal(p.raw.length, 278);
    assert.equal(p.timeSeconds, 0x87654321 + i);
    assert.equal(p.marker, 0xc3);
    assert.equal(p.reserved, 0x7d);
    assert.equal(p.classWord, 0xa05b | (p.classId << 8));
    assert.equal(p.body.buffer, d.raw.buffer);
    assert.notEqual(p.timeSeconds, d.header.timeSeconds);
  }
});
test("basic native groups retain signed values,unsigned status/labels and exact owned byte ranges", () => {
  const raw = physiologicalRecord(),
    p = decodeDatexRecord(raw, options).subrecords[0];
  assert.equal(p.class, "basic");
  assert.equal(p.data.ecg.values.hr, 72);
  assert.equal(p.data.ecg.raw.length, 16);
  assert.equal(p.data.p1.raw.length, 14);
  assert.equal(p.data.ecgExtra.header, undefined);
  assert.equal(p.data.reserved.length, 2);
  const v = new DataView(p.body.buffer, p.body.byteOffset, p.body.byteLength);
  assert.equal(p.data.ecg.header.status, v.getUint32(0, true));
  assert.equal(p.data.ecg.header.label, v.getUint16(4, true));
  assert.equal(p.data.p6.values.mean, v.getInt16(264, true));
  raw.fill(0);
  assert.equal(p.data.ecg.values.hr, 72);
  assert.equal(p.data.ecg.raw.buffer, p.raw.buffer);
});
test("ext1 arrhythmia native unsigned word,12lead ST words and unassigned bytes remain distinct", () => {
  const p = decodeDatexRecord(physiologicalRecord([1]), options).subrecords[0],
    v = new DataView(p.body.buffer, p.body.byteOffset, p.body.byteLength);
  assert.equal(
    p.data.ecgArrhythmia.values.arrh_reserved,
    v.getUint32(12, true),
  );
  assert.equal(p.data.ecgArrhythmia.reserved.length, 32);
  assert.equal(p.data.ecg12.values.stV6, v.getInt16(76, true));
  assert.equal(p.data.reserved.length, 192);
});
test("ext2 retains four EEG channels,BIS,entropy,montage bytes and legacy reserved regions", () => {
  const p = decodeDatexRecord(physiologicalRecord([2]), options).subrecords[0],
    v = new DataView(p.body.buffer, p.body.byteOffset, p.body.byteLength);
  assert.equal(p.data.eeg.values.channels.length, 4);
  assert.equal(p.data.eeg.values.channels[3].bsr, v.getInt16(94, true));
  assert.equal(p.data.bis.values.bis, v.getInt16(102, true));
  assert.equal(p.data.nmt2.values.reservedWord, v.getInt16(6, true));
  assert.equal(p.data.eeg2.values.common_reference, v.getUint8(204));
  assert.deepEqual(p.data.eeg2.values.montage, [...p.body.subarray(205, 213)]);
  assert.equal(p.data.reserved1.length, 58);
  assert.equal(p.data.reserved.length, 41);
  assert.equal(p.data.entropy.reserved.length, 16);
});
test("ext3 preserves gas,ventilation,tonometry and anesthetic words without physical conversions", () => {
  const p = decodeDatexRecord(physiologicalRecord([3]), options).subrecords[0],
    v = new DataView(p.body.buffer, p.body.byteOffset, p.body.byteLength);
  assert.equal(p.data.flowVolume2.values.raw, v.getInt16(24, true));
  assert.equal(p.data.tonometry.values.cpma, v.getInt16(90, true));
  assert.equal(p.data.aa2.values.mac_age_sum, v.getInt16(98, true));
  assert.equal(p.data.flowVolume2.reserved.length, 14);
  assert.equal(p.data.reserved.length, 154);
  assert.equal("unit" in p.data.flowVolume2, false);
});
test("unknown physiological classes preserve envelopes and raw bodies without guessed structures", () => {
  for (let id = 4; id < 16; id++) {
    const p = decodeDatexRecord(physiologicalRecord([id]), options)
      .subrecords[0];
    assert.equal(p.class, "unknown");
    assert.equal(p.classId, id);
    assert.equal(p.data, undefined);
    assert.equal(p.body.length, 270);
  }
});
test("displayed,10s and60s records have the same envelope;auxiliary/request/alarm/network records stay opaque", () => {
  for (const type of [1, 2, 3])
    assert.equal(
      decodeDatexRecord(physiologicalRecord([0], type), options).subrecords[0]
        .descriptor.type,
      type,
    );
  for (const [mainType, type] of [
    [0, 0],
    [0, 4],
    [4, 1],
    [5, 1],
    [8, 1],
  ])
    assert.equal(
      decodeDatexRecord(
        record([{ type, bytes: Uint8Array.of(3, 4) }], { mainType }),
        options,
      ).subrecords[0].kind,
      "opaque",
    );
});
test("physiological truncation,overlong aggregate reference layouts and invalid extents are rejected", () => {
  for (const size of [0, 1, 4, 270, 274, 277, 279, 1088]) {
    const b = new Uint8Array(size);
    if (size >= 278) b.set(physiology(), 0);
    assert.throws(
      () =>
        decodeDatexRecord(
          record([{ type: 1, bytes: b }], { mainType: 0 }),
          options,
        ),
      { code: "format" },
    );
  }
});
test("unaligned physiological bodies and distinct duplicate classes retain native timestamps", () => {
  const d = decodeDatexRecord(
    record(
      [
        { type: 1, bytes: physiology(0, { time: 11 }) },
        { type: 1, bytes: physiology(0, { time: 22 }) },
      ],
      { mainType: 0, prefix: [9] },
    ),
    options,
  );
  assert.equal(d.subrecords[0].body.byteOffset % 2, 1);
  assert.deepEqual(
    d.subrecords.map((p) => p.timeSeconds),
    [11, 22],
  );
});
