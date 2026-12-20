import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  NeonError,
  decodeNeonRtp,
  parseNeonH264Configuration,
  createNeonH264Depacketizer,
  neonH264AnnexB,
} from "../dist/local/neon.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const f = JSON.parse(
  await readFile(
    new URL("./fixtures/neon/h264-reference.json", import.meta.url),
    "utf8",
  ),
);
const source = {
  targetUserId: "owner",
  connectionId: "selected-camera",
  deviceId: "phone",
  transport: "rtsp-udp",
};
const descriptor = {
  sensor: "world",
  encoding: "H264",
  clockRate: 90000,
  payloadType: 96,
  fmtp:
    "packetization-mode=1;profile-level-id=42001F;sprop-parameter-sets=" +
    f.sprop,
  sdp: "synthetic-sdp",
};
const is = (code) => (error) =>
  error instanceof NeonError && error.code === code;
const packet = (
  sequence,
  payload,
  { timestamp = 90000, ssrc = 42, marker = false } = {},
) => {
  const bytes = new Uint8Array(12 + payload.length),
    d = new DataView(bytes.buffer);
  bytes[0] = 128;
  bytes[1] = 96 | (marker ? 128 : 0);
  d.setUint16(2, sequence);
  d.setUint32(4, timestamp);
  d.setUint32(8, ssrc);
  bytes.set(payload, 12);
  return bytes;
};
const reading = (bytes, patch = {}) => {
  const p = decodeNeonRtp(Uint8Array.from(bytes));
  return {
    sensor: "world",
    source,
    descriptor,
    packet: p,
    data: p,
    receivedTimeMs: 123,
    timestampUnixNs: 1800000000000000123n,
    anchor: undefined,
    sequenceStatus: "first",
    missingSequenceNumbers: 0,
    ...patch,
  };
};
const make = (extra = {}) =>
  createNeonH264Depacketizer({ source, descriptor, ...extra });

test("explicit RFC mode defaults,signaled codec and owned SDP parameter sets preserve unknown fields", () => {
  const c = parseNeonH264Configuration({
    ...descriptor,
    fmtp: descriptor.fmtp + ";x-vendor=unchanged",
  });
  assert.equal(c.packetizationMode, 1);
  assert.equal(c.profileLevelId, "42001f");
  assert.equal(c.codec, "avc1.42001f");
  assert.equal(c.attributes["x-vendor"], "unchanged");
  assert.deepEqual(
    c.parameterSets.map((n) => [...n]),
    f.parameterSets,
  );
  const empty = parseNeonH264Configuration({ ...descriptor, fmtp: undefined });
  assert.equal(empty.packetizationMode, 0);
  assert.equal(empty.codec, undefined);
  assert.deepEqual(empty.parameterSets, []);
  assert.equal("width" in c, false);
  assert.equal("keyFrame" in c, false);
});
test("mode2,wrong codec/rate/sensor,duplicate fmtp and ambiguous base64 parameter sets reject", () => {
  for (const patch of [
    { encoding: "H265" },
    { clockRate: 1000 },
    { sensor: "gaze" },
    { fmtp: "packetization-mode=2" },
    { fmtp: "packetization-mode=1;Packetization-Mode=0" },
    { fmtp: "profile-level-id=nothex" },
    { fmtp: "sprop-parameter-sets=Z2F=" },
    { fmtp: "sprop-parameter-sets=YQ==" },
    { fmtp: "sprop-parameter-sets=Z0IfAQI" },
    { fmtp: "sprop-parameter-sets=Z2E=," },
  ])
    assert.throws(() =>
      parseNeonH264Configuration({ ...descriptor, ...patch }),
    );
});
test("68 independent Python vectors cover single/STAP/FU,every split,empty FU and sequence wrap", () => {
  for (const vector of f.vectors) {
    const d = make(),
      events = vector.packets.flatMap((raw) => d.push(reading(raw))),
      units = events.flatMap((event) =>
        event.data.kind === "nal-units" ? event.data.units : [],
      );
    assert.deepEqual(
      units.map((n) => [...n.bytes]),
      vector.nals,
      vector.name,
    );
    assert.ok(events.every((e) => e.data.kind === "nal-units"));
    const result = events.at(-1);
    assert.equal(result.raw.readings.length, vector.packets.length);
    assert.equal(result.data.timestampUnixNs, 1800000000000000123n);
    assert.deepEqual(
      result.raw.readings.map((r) => [...r.packet.raw]),
      vector.packets,
    );
    assert.equal(d.stats().pendingPackets, 0);
    d.close();
  }
});
test("FU reserved R bit is ignored as RFC requires and remains visible in raw bytes/counter", () => {
  const vector = f.vectors[4],
    d = make();
  for (const raw of vector.packets) d.push(reading(raw));
  assert.equal(d.stats().ignoredReservedFuBits, 3);
  d.close();
});
test("exact duplicate and older packets are observed without appending or interrupting a pending FU", () => {
  const v = f.vectors[2],
    d = make();
  assert.deepEqual(d.push(reading(v.packets[0])), []);
  assert.deepEqual(d.push(reading(v.packets[1])), []);
  assert.equal(d.push(reading(v.packets[1]))[0].data.reason, "duplicate");
  assert.equal(d.push(reading(v.packets[0]))[0].data.reason, "reordered");
  const end = d.push(reading(v.packets[2]));
  assert.deepEqual([...end[0].data.units[0].bytes], v.nals[0]);
  assert.equal(d.stats().duplicatePackets, 1);
  assert.equal(d.stats().reorderedPackets, 1);
  d.close();
});
test("missing middle fragments emit loss/orphan records and never concatenate a damaged NAL", () => {
  const v = f.vectors[2],
    d = make();
  d.push(reading(v.packets[0]));
  const events = d.push(reading(v.packets[2]));
  assert.deepEqual(
    events.map((e) => e.data.reason),
    ["sequence-gap", "orphan-fragment"],
  );
  assert.equal(d.stats().missingSequenceNumbers, 1);
  assert.equal(d.stats().emittedUnits, 0);
  assert.equal(d.stats().pendingPackets, 0);
  d.close();
});
test("same-sequence changed bytes are terminal instead of being treated as an exact retry", () => {
  const d = make(),
    bytes = packet(1, [0x61, 1, 2]);
  d.push(reading(bytes));
  bytes[13] = 9;
  assert.throws(() => d.push(reading(bytes)), is("format"));
  assert.equal(d.closed, true);
});
test("timestamp/new-start/non-FU boundaries discard old fragments with exact native evidence", () => {
  for (const [next, reason] of [
    [packet(2, [0x7c, 0x45, 3], { timestamp: 90001 }), "timestamp-changed"],
    [packet(2, [0x7c, 0x85, 3]), "fragment-interrupted"],
    [packet(2, [0x61, 3]), "fragment-interrupted"],
  ]) {
    const d = make();
    d.push(reading(packet(1, [0x7c, 0x85, 1, 2])));
    const events = d.push(reading(next));
    assert.equal(events[0].data.reason, reason);
    assert.deepEqual(
      [...events[0].raw.readings[0].packet.payload],
      [0x7c, 0x85, 1, 2],
    );
    d.close();
  }
});
test("RTP marker is retained but does not prematurely end a FU or prove a picture/access unit", () => {
  const d = make();
  assert.deepEqual(
    d.push(reading(packet(1, [0x7c, 0x85, 1], { marker: true }))),
    [],
  );
  const result = d.push(
    reading(packet(2, [0x7c, 0x45, 2], { marker: false })),
  )[0];
  assert.equal(result.data.marker, false);
  assert.deepEqual([...result.data.units[0].bytes], [0x65, 1, 2]);
  assert.equal("frameComplete" in result.data, false);
  d.close();
});
test("forbidden bits and reserved RTP payload types emit explicit discard records", () => {
  for (const payload of [
    [0xe5, 1],
    [0x00],
    [0x1e],
    [0x1f],
    [0x78, 0, 2, 0xe7, 1],
  ]) {
    const d = make(),
      result = d.push(reading(packet(1, payload)))[0];
    assert.equal(result.data.kind, "discard");
    assert.equal(
      result.data.reason,
      payload[0] === 0 || (payload[0] >= 30 && payload[0] <= 31)
        ? "reserved-type"
        : "forbidden-bit",
    );
    assert.equal(d.stats().emittedUnits, 0);
    d.close();
  }
});
test("malformed FU/STAP,nested aggregation,header drift and unsupported packetization fail closed", () => {
  for (const payload of [
    [],
    [0x7c],
    [0x7c, 0xc5, 1],
    [0x7c, 0x98, 1],
    [0x78],
    [0x78, 0, 0],
    [0x78, 0, 3, 0x67],
    [0x78, 0, 1, 0x78],
    [0x79, 0],
    [0x7a, 0],
    [0x7b, 0],
    [0x7d, 0],
  ]) {
    const d = make();
    assert.throws(() => d.push(reading(packet(1, payload))));
    assert.equal(d.closed, true);
  }
  const drift = make();
  drift.push(reading(packet(1, [0x7c, 0x85, 1])));
  assert.throws(
    () => drift.push(reading(packet(2, [0x5c, 0x45, 2]))),
    is("format"),
  );
});
test("single NAL mode rejects FU/STAP rather than silently assuming non-interleaved mode", () => {
  const config = { ...descriptor, fmtp: undefined },
    d = make({ descriptor: config });
  assert.throws(
    () => d.push(reading(packet(1, [0x7c, 0x85, 1]), { descriptor: config })),
    is("unsupported"),
  );
  assert.equal(d.closed, true);
});
test("pinning owner,connection,device,descriptor,PT and SSRC prevents cross-source concatenation", () => {
  for (const patch of [
    { source: { ...source, targetUserId: "other" } },
    { source: { ...source, connectionId: "other" } },
    { descriptor: { ...descriptor, fmtp: "packetization-mode=0" } },
    { sensor: "eyes" },
  ]) {
    const d = make();
    assert.throws(
      () => d.push(reading(packet(1, [0x61, 1]), patch)),
      is("ownership"),
    );
    assert.equal(d.closed, true);
  }
  const d = make();
  d.push(reading(packet(1, [0x61, 1])));
  assert.throws(
    () => d.push(reading(packet(2, [0x61, 1], { ssrc: 43 }))),
    is("ownership"),
  );
  const pinned = make({ expectedSsrc: 43 });
  assert.throws(
    () => pinned.push(reading(packet(1, [0x61, 1]))),
    is("ownership"),
  );
  const bad = packet(1, [0x61, 1]);
  bad[1] = 97;
  assert.throws(() => make().push(reading(bad)), is("ownership"));
});
test("native raw RTP bytes are authoritative;caller mutations cannot change buffered fragments or duplicate fingerprints", () => {
  const d = make(),
    first = reading(packet(1, [0x7c, 0x85, 1, 2]));
  first.packet.sequence = 999;
  d.push(first);
  first.packet.raw.fill(0);
  const end = packet(2, [0x7c, 0x45, 3]),
    result = d.push(reading(end))[0];
  assert.deepEqual([...result.data.units[0].bytes], [0x65, 1, 2, 3]);
  result.raw.readings.at(-1).packet.raw.fill(0);
  assert.equal(d.push(reading(end))[0].data.reason, "duplicate");
  d.close();
});
test("first packet native time stays undefined even when a later contributing packet gains an RTCP anchor", () => {
  const d = make();
  d.push(reading(packet(1, [0x7c, 0x85, 1]), { timestampUnixNs: undefined }));
  const result = d.push(reading(packet(2, [0x7c, 0x45, 2])))[0];
  assert.equal(result.data.timestampUnixNs, undefined);
  assert.equal(result.raw.readings[1].timestampUnixNs, 1800000000000000123n);
  d.close();
});
test("whole fragmented-NAL age is monotonic,not renewed by fragments,and can expire explicitly while idle", () => {
  let time = 0;
  const d = make({ clock: () => time, maxFragmentAgeMs: 10 });
  d.push(reading(packet(1, [0x7c, 0x85, 1])));
  time = 5;
  d.push(reading(packet(2, [0x7c, 0x05, 2])));
  time = 10;
  const events = d.push(reading(packet(3, [0x7c, 0x45, 3])));
  assert.deepEqual(
    events.map((e) => e.data.reason),
    ["fragment-expired", "orphan-fragment"],
  );
  d.close();
  time = 0;
  const idle = make({ clock: () => time, maxFragmentAgeMs: 10 });
  idle.push(reading(packet(1, [0x7c, 0x85, 1])));
  time = 10;
  assert.equal(idle.expire()[0].data.reason, "fragment-expired");
  assert.equal(idle.stats().pendingBytes, 0);
  idle.close();
  time = 1;
  const backwards = make({ clock: () => time });
  backwards.expire();
  time = 0;
  assert.throws(() => backwards.expire(), is("input"));
  assert.equal(backwards.closed, true);
});
test("byte,NAL,fragment and aggregation-member budgets are checked and release pending state", () => {
  const scenarios = [
    { maxNalBytes: 2 },
    { maxRetainedBytes: 14 },
    { maxFragments: 1 },
  ];
  for (const options of scenarios) {
    const d = make(options);
    const run = () => {
      d.push(reading(packet(1, [0x7c, 0x85, 1])));
      d.push(reading(packet(2, [0x7c, 0x45, 2])));
    };
    assert.throws(run, is("capacity"));
    assert.equal(d.closed, true);
    assert.equal(d.stats().pendingBytes, 0);
  }
  const d = make({ maxAggregationUnits: 1 });
  assert.throws(() => d.push(reading(f.vectors[1].packets[0])), is("capacity"));
});
test("finish reports incomplete source packets and close never fabricates a completed unit", () => {
  const d = make();
  d.push(reading(packet(1, [0x7c, 0x85, 1])));
  const events = d.finish();
  assert.equal(events[0].data.reason, "end-of-input");
  assert.equal(events[0].raw.readings.length, 1);
  assert.equal(d.closed, true);
  assert.equal(d.stats().emittedUnits, 0);
  assert.throws(() => d.push(reading(packet(2, [0x61, 1]))), is("closed"));
  const quiet = make();
  quiet.close();
  assert.equal(quiet.stats().pendingPackets, 0);
});
test("AnnexB is explicit bounded byte concatenation without inserting/replacing parameter sets", () => {
  const units = [
      { type: 7, referenceIdc: 3, bytes: Uint8Array.of(0x67, 0, 0, 3, 1) },
      { type: 8, referenceIdc: 3, bytes: Uint8Array.of(0x68, 2) },
    ],
    bytes = neonH264AnnexB(units);
  assert.deepEqual(
    [...bytes],
    [0, 0, 0, 1, 0x67, 0, 0, 3, 1, 0, 0, 0, 1, 0x68, 2],
  );
  assert.throws(() => neonH264AnnexB(units, 14), is("capacity"));
  assert.throws(() => neonH264AnnexB([]), is("input"));
});
test("canonical wire v1 preserves complete NAL bytes,bigint native times and every exact RTP packet", () => {
  const d = make(),
    v = f.vectors[2];
  let result;
  for (const raw of v.packets) {
    const events = d.push(reading(raw));
    if (events.length) result = events.at(-1);
  }
  const copy = decodeHealthWire(encodeHealthWire(result));
  assert.deepEqual([...copy.data.units[0].bytes], v.nals[0]);
  assert.equal(copy.data.timestampUnixNs, 1800000000000000123n);
  assert.deepEqual(
    copy.raw.readings.map((r) => [...r.packet.raw]),
    v.packets,
  );
  d.close();
});
