import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  NeonError,
  decodeNeonRtp,
  readNeonH264SequenceHeader,
  readNeonH264PictureHeader,
  readNeonH264SliceHeader,
  readNeonH264SlicePictureId,
  neonH264StartsNewPicture,
  createNeonH264AccessUnitAssembler,
  neonH264AnnexB,
} from "../dist/local/neon.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const f = JSON.parse(
  await readFile(
    new URL("./fixtures/neon/h264-pictures.json", import.meta.url),
    "utf8",
  ),
);
const u = (v) => Uint8Array.from(v),
  is = (code) => (e) => e instanceof NeonError && e.code === code;
const source = {
  targetUserId: "owner",
  connectionId: "selected-video",
  deviceId: "synthetic-neon",
  transport: "rtsp-udp",
};
const descriptor = {
  sensor: "world",
  encoding: "H264",
  clockRate: 90000,
  payloadType: 96,
  fmtp: "packetization-mode=1",
  sdp: "synthetic-headers",
};
const s = readNeonH264SequenceHeader(u(f.sps)),
  p = readNeonH264PictureHeader(u(f.pps));
const slice = (v, sequence = s, picture = p) =>
  readNeonH264SliceHeader(u(v), picture, sequence);
function make(options = {}) {
  const desc = options.descriptor ?? descriptor,
    a = createNeonH264AccessUnitAssembler({
      source,
      descriptor: desc,
      ...options,
    });
  let next = 65534;
  function reading(
    payload,
    {
      seq = next++ & 65535,
      timestamp = 3000,
      marker = false,
      utc = 1800000000000000123n,
      ...patch
    } = {},
  ) {
    const bytes = new Uint8Array(12 + payload.length),
      d = new DataView(bytes.buffer);
    bytes[0] = 128;
    bytes[1] = 96 | (marker ? 128 : 0);
    d.setUint16(2, seq);
    d.setUint32(4, timestamp);
    d.setUint32(8, 42);
    bytes.set(payload, 12);
    const packet = decodeNeonRtp(bytes);
    return {
      sensor: "world",
      source,
      descriptor: desc,
      packet,
      data: packet,
      receivedTimeMs: 1,
      timestampUnixNs: utc,
      anchor: undefined,
      sequenceStatus: "first",
      missingSequenceNumbers: 0,
      ...patch,
    };
  }
  return {
    a,
    reading,
    push: (nal, opts) => a.push(reading(nal, opts)),
    start() {
      this.push(f.sps);
      this.push(f.pps);
    },
  };
}
function stap(nals) {
  const b = new Uint8Array(1 + nals.reduce((n, a) => n + a.length + 2, 0)),
    d = new DataView(b.buffer);
  b[0] = 0x78;
  let o = 1;
  for (const a of nals) {
    d.setUint16(o, a.length);
    b.set(a, o + 2);
    o += 2 + a.length;
  }
  return b;
}

test("independent SPS vectors derive coded/cropped shape and actual codec for four progressive profiles", () => {
  for (const [key, profile] of [
    ["sps", 66],
    ["spsMain", 77],
    ["spsExtended", 88],
    ["spsHigh", 100],
  ]) {
    const h = readNeonH264SequenceHeader(u(f[key]));
    assert.equal(h.profileIdc, profile);
    assert.equal(h.codedWidth, 64);
    assert.equal(h.codedHeight, 48);
    assert.deepEqual(h.crop, { left: 0, top: 0, width: 60, height: 46 });
    assert.equal(h.macroblocks, 12);
    assert.equal(h.frameNumBits, 4);
    assert.equal(h.codec, "avc1." + profile.toString(16) + "001f");
    assert.equal(Object.isFrozen(h.crop), true);
  }
});
test("POC0/1/2 and always-zero contexts consume the correct slice prefix", () => {
  assert.equal(slice(f.idr).idrPictureId, 0);
  assert.equal(slice(f.secondSlice).firstMacroblock, 4);
  assert.equal(readNeonH264SlicePictureId(u(f.sliceOther)), 1);
  const h1 = readNeonH264SequenceHeader(u(f.spsPoc1)),
    h2 = readNeonH264SequenceHeader(u(f.spsPoc2)),
    hz = readNeonH264SequenceHeader(u(f.spsAlwaysZero));
  assert.equal(slice(f.slicePoc1, h1).deltaPicOrder0, -3);
  assert.equal(slice(f.slicePoc1, h1).deltaPicOrder1, 4);
  assert.equal(slice(f.sliceLargeOffsets, h1).deltaPicOrder0, -2147483647);
  assert.equal(slice(f.sliceLargeOffsets, h1).deltaPicOrder1, 2147483647);
  assert.equal(slice(f.slicePoc2, h2).picOrderCntLsb, undefined);
  assert.equal(slice(f.sliceAlwaysZero, hz).deltaPicOrder0, 0);
});
test("picture boundaries use frame/PPS/reference-zero/POC/IDR identity,never first_mb alone or nonzero reference changes", () => {
  const first = slice(f.idr);
  for (const key of ["delta", "nextIdr", "pocOnly", "bottomOnly"])
    assert.equal(neonH264StartsNewPicture(first, slice(f[key])), true, key);
  assert.equal(neonH264StartsNewPicture(first, slice(f.secondSlice)), false);
  assert.equal(neonH264StartsNewPicture(first, slice(f.refOne)), false);
  assert.equal(
    neonH264StartsNewPicture(slice(f.delta), slice(f.unreferenced)),
    true,
  );
  assert.equal(
    neonH264StartsNewPicture(
      first,
      slice(f.sliceOther, s, readNeonH264PictureHeader(u(f.ppsOther))),
    ),
    true,
  );
  const h = readNeonH264SequenceHeader(u(f.spsPoc1));
  assert.equal(
    neonH264StartsNewPicture(
      slice(f.slicePoc1, h),
      slice(f.slicePoc1Changed, h),
    ),
    true,
  );
});
test("unsupported profiles,field coding,chroma/depth,FMO/redundancy and malformed prefixes reject explicitly", () => {
  for (const key of ["spsInterlace", "spsChroma", "spsDepth"])
    assert.throws(
      () => readNeonH264SequenceHeader(u(f[key])),
      is("unsupported"),
    );
  for (const key of ["ppsGroups", "ppsRedundant"])
    assert.throws(
      () => readNeonH264PictureHeader(u(f[key])),
      is("unsupported"),
    );
  const profile = u(f.sps);
  profile[1] = 110;
  assert.throws(() => readNeonH264SequenceHeader(profile), is("unsupported"));
  const reserved = u(f.sps);
  reserved[2] |= 1;
  assert.throws(() => readNeonH264SequenceHeader(reserved), is("format"));
  assert.throws(
    () => readNeonH264SequenceHeader(u([0x67, 0, 0, 0])),
    is("format"),
  );
  assert.throws(
    () => readNeonH264SequenceHeader(u([0x67, 0, 0, 3, 4])),
    is("format"),
  );
  assert.throws(
    () => readNeonH264SequenceHeader(u(f.sps).subarray(0, 4)),
    is("format"),
  );
  assert.throws(() => slice(f.idr, { ...s, frameNumBits: NaN }), is("input"));
  assert.throws(() => slice(f.idr, s, { ...p, id: 1 }), is("ownership"));
});
test("multi-slice IDR ignores misleading markers and waits for actual next-picture header;native clocks/raw survive wire", () => {
  const m = make();
  m.start();
  assert.deepEqual(m.push(f.idr, { marker: true, utc: undefined }), []);
  assert.deepEqual(m.push(f.secondSlice, { marker: true }), []);
  const [e] = m.push(f.delta, { timestamp: 6000 });
  assert.equal(e.data.kind, "access-unit");
  assert.equal(e.data.boundary.kind, "next-picture");
  assert.equal(e.data.idr, true);
  assert.equal(e.data.firstSlice.firstMacroblock, 0);
  assert.equal(e.data.lastSlice.firstMacroblock, 4);
  assert.equal(e.data.rtpTimestamp, 3000);
  // An explicitly absent native timestamp must not be replaced by later evidence.
  assert.equal(e.data.timestampUnixNs, 1800000000000000123n);
  assert.deepEqual(
    e.data.units.map((n) => [...n.bytes]),
    [f.sps, f.pps, f.idr, f.secondSlice],
  );
  assert.equal(e.raw.readings.length, 4);
  assert.equal(e.raw.boundaryReadings.length, 1);
  assert.equal(e.raw.boundaryReadings[0].packet.timestamp, 6000);
  assert.deepEqual(decodeHealthWire(encodeHealthWire(e)), e);
  assert.equal(
    neonH264AnnexB(e.data.units).length,
    e.data.units.reduce((n, a) => n + 4 + a.bytes.length, 0),
  );
  assert.equal(m.a.stats().pendingNals, 1);
  m.a.close();
});
test("absent first VCL UTC stays absent and initial prefix timestamps do not become video clocks", () => {
  const m = make();
  m.start();
  const r = m.reading(f.idr);
  r.timestampUnixNs = undefined;
  m.a.push(r);
  const [e] = m.push(f.delta, { timestamp: 6000 });
  assert.equal(e.data.timestampUnixNs, undefined);
  assert.equal(e.raw.readings[0].timestampUnixNs, 1800000000000000123n);
  m.a.close();
});
test("non-VCL prefixes start the following AU and SPS/PPS replacement cannot mutate emitted parameter sets", () => {
  const m = make();
  m.start();
  m.push(f.idr);
  const [e] = m.push(f.sei, { timestamp: 6000 });
  assert.equal(e.data.boundary.kind, "non-vcl");
  assert.equal(e.data.units.length, 3);
  m.push(f.delta, { timestamp: 6000 });
  const [next] = m.push(f.aud, { timestamp: 9000 });
  assert.deepEqual(
    next.data.units.map((n) => n.type),
    [6, 1],
  );
  e.data.parameterSets.sequence.fill(0);
  e.raw.readings[0].packet.raw.fill(0);
  m.push(f.nextDelta, { timestamp: 9000 });
  const [third] = m.push(f.eos, { timestamp: 9000 });
  assert.equal(third, undefined);
  const [done] = m.a.finish();
  assert.equal(done.data.kind, "access-unit");
  assert.deepEqual([...done.data.parameterSets.sequence], f.sps);
  assert.equal(done.data.boundary.kind, "end-sequence");
});
test("one STAP may cross pictures;mutating a returned raw packet never changes the buffered following picture", () => {
  const m = make();
  const [one] = m.push(stap([f.sps, f.pps, f.idr, f.delta]));
  assert.equal(one.data.kind, "access-unit");
  assert.equal(one.raw.readings.length, 1);
  assert.equal(m.a.stats().pendingPackets, 1);
  one.raw.readings[0].packet.raw.fill(0);
  one.raw.boundaryReadings[0].packet.raw.fill(0);
  one.data.units[0].bytes.fill(0);
  const [two] = m.push(f.nextDelta, { timestamp: 6000 });
  assert.equal(two.raw.readings[0].packet.raw[0], 128);
  assert.deepEqual([...two.data.units[0].bytes], f.delta);
  m.a.close();
});
test("SDP parameter sets are explicit context only;they are not injected into native units", () => {
  const sprop = [f.sps, f.pps]
      .map((b) => Buffer.from(b).toString("base64"))
      .join(","),
    m = make({
      descriptor: {
        ...descriptor,
        fmtp: descriptor.fmtp + ";sprop-parameter-sets=" + sprop,
      },
    });
  m.push(f.idr);
  const [e] = m.push(f.delta, { timestamp: 6000 });
  assert.deepEqual(
    e.data.units.map((n) => n.type),
    [5],
  );
  assert.deepEqual([...e.data.parameterSets.sequence], f.sps);
  m.a.close();
});
test("join in the middle or on a delta discards until an IDR first slice", () => {
  const m = make();
  m.start();
  assert.equal(m.push(f.delta)[0].data.reason, "waiting-for-idr");
  assert.equal(m.push(f.secondSlice)[0].data.reason, "incomplete-access-unit");
  m.push(f.idr);
  assert.equal(
    m.push(f.delta, { timestamp: 6000 })[0].data.kind,
    "access-unit",
  );
  m.a.close();
});
test("sequence gaps drop the pending picture and clear stale SDP/in-band parameter sets before IDR recovery", () => {
  const m = make();
  m.start();
  m.push(f.idr);
  const out = m.push(f.delta, { seq: 2, timestamp: 6000 });
  assert.deepEqual(
    out.map((e) => e.data.reason),
    ["sequence-gap", "missing-parameter-set"],
  );
  assert.equal(m.a.stats().parameterSetBytes, 0);
  assert.equal(m.a.stats().waitingForIdr, true);
  // Continue exact transport sequence after the explicit gap.
  m.push(f.sps, { seq: 3 });
  m.push(f.pps, { seq: 4 });
  assert.equal(m.push(f.delta, { seq: 5 })[0].data.reason, "waiting-for-idr");
  m.push(f.idr, { seq: 6 });
  assert.equal(
    m.push(f.nextIdr, { seq: 7, timestamp: 9000 })[0].data.kind,
    "access-unit",
  );
  m.a.close();
});
test("duplicate/reordered transport copies are observable and leave the in-order pending picture intact", () => {
  const m = make();
  m.start();
  const r = m.reading(f.idr);
  m.a.push(r);
  assert.equal(m.a.push(r)[0].data.reason, "duplicate");
  assert.equal(m.push(f.pps, { seq: 65535 })[0].data.reason, "reordered");
  assert.equal(m.a.stats().pendingNals, 3);
  assert.equal(
    m.push(f.delta, { timestamp: 6000 })[0].data.kind,
    "access-unit",
  );
  m.a.close();
});
test("whole-AU expiry releases raw/parameter state and requires in-band recovery;no background timer", () => {
  let time = 0;
  const m = make({ clock: () => time, maxAccessUnitAgeMs: 10 });
  m.start();
  m.push(f.idr);
  time = 9;
  assert.deepEqual(m.a.expire(), []);
  time = 10;
  assert.equal(m.a.expire()[0].data.reason, "access-unit-expired");
  assert.equal(m.a.stats().pendingBytes, 0);
  assert.equal(m.a.stats().parameterSetBytes, 0);
  assert.equal(m.a.stats().waitingForIdr, true);
  time = 1;
  assert.throws(() => m.a.expire(), is("input"));
  assert.equal(m.a.closed, true);
});
test("live finish does not turn the final marker into a completed picture;EOS/EOSTREAM are explicit boundaries", () => {
  const m = make();
  m.start();
  m.push(f.idr, { marker: true });
  assert.equal(m.a.finish()[0].data.reason, "incomplete-access-unit");
  assert.equal(m.a.closed, true);
  const n = make();
  n.start();
  n.push(f.idr);
  n.push(f.eos);
  const [e] = n.push(f.endStream);
  assert.equal(e.data.kind, "access-unit");
  assert.equal(e.data.boundary.kind, "end-stream");
  assert.deepEqual(
    e.data.units.slice(-2).map((n) => n.type),
    [10, 11],
  );
  assert.deepEqual(n.a.finish(), []);
});
test("prefix-only finish journals native bytes;close releases quietly;closed lifetime rejects reuse", () => {
  const m = make();
  m.start();
  assert.equal(m.a.finish()[0].data.reason, "no-picture");
  assert.equal(m.a.stats().pendingBytes, 0);
  assert.throws(() => m.push(f.idr), is("closed"));
  const n = make();
  n.start();
  n.a.close();
  assert.equal(n.a.stats().parameterSetBytes, 0);
  assert.equal(n.a.stats().pendingNals, 0);
});
test("unsupported ASO/partition/extension,conflicting timestamp and malformed delimiter are terminal", () => {
  for (const action of [
    (m) => m.push(f.idr),
    (m) => m.push([0x62, 128]),
    (m) => m.push([0x6e, 128]),
    (m) => m.push(f.secondSlice, { timestamp: 6000 }),
    (m) => m.push([9, 0]),
    (m) => m.push([0x69, 0x10]),
  ]) {
    const m = make();
    m.start();
    m.push(f.idr);
    assert.throws(
      () => action(m),
      (e) => e instanceof NeonError,
    );
    assert.equal(m.a.closed, true);
    assert.equal(m.a.stats().pendingBytes, 0);
  }
});
test("header work is bounded and SharedArrayBuffer prefixes are rejected", () => {
  assert.throws(
    () =>
      readNeonH264SlicePictureId(new Uint8Array([0x65, ...new Uint8Array(50)])),
    is("format"),
  );
  const bad = new Uint8Array(f.sps.length);
  bad.set(f.sps);
  bad[0] |= 128;
  assert.throws(() => readNeonH264SequenceHeader(bad), is("format"));
  if (typeof SharedArrayBuffer === "function")
    assert.throws(
      () =>
        readNeonH264SequenceHeader(new Uint8Array(new SharedArrayBuffer(16))),
      is("input"),
    );
});
test("source drift and packet/NAL/byte/parameter cache budgets close both layers without partial results", () => {
  const m = make();
  m.start();
  assert.throws(
    () => m.push(f.idr, { source: { ...source, targetUserId: "other" } }),
    is("ownership"),
  );
  assert.equal(m.a.closed, true);
  for (const options of [
    { maxAccessUnitNals: 2 },
    { maxAccessUnitPackets: 2 },
    { maxAccessUnitBytes: 64 },
  ]) {
    const n = make(options);
    n.start();
    assert.throws(() => n.push(f.idr), is("capacity"));
    assert.equal(n.a.closed, true);
    assert.equal(n.a.stats().pendingBytes, 0);
  }
  const n = make({ maxParameterSetBytes: f.sps.length });
  n.push(f.sps);
  assert.throws(() => n.push(f.pps), is("capacity"));
  assert.equal(n.a.closed, true);
});
test("fragmented slice loss never emits an access unit and finish preserves unfinished fragment evidence", () => {
  const m = make();
  m.start();
  m.push([0x7c, 0x85, ...f.idr.slice(1, 2)]);
  const [e] = m.a.finish();
  assert.equal(e.data.reason, "end-of-input");
  assert.equal(e.raw.readings.length, 3);
  assert.equal(e.raw.readings.at(-1).packet.payload[1], 0x85);
  assert.equal(m.a.closed, true);
});
