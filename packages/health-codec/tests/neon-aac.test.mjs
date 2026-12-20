import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  readNeonAacAudioSpecificConfig,
  parseNeonAacConfiguration,
  createNeonAacDepacketizer,
  decodeNeonRtp,
  NeonError,
} from "../dist/local/neon.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const f = JSON.parse(
  await readFile(
    new URL("./fixtures/neon/aac-reference.json", import.meta.url),
    "utf8",
  ),
);
const media = JSON.parse(
  await readFile(
    new URL("./fixtures/neon/aac-media.json", import.meta.url),
    "utf8",
  ),
);
const source = {
  targetUserId: "owner",
  connectionId: "selected-microphone",
  deviceId: "synthetic-phone",
  transport: "rtsp-udp",
};
const descriptor = {
  sensor: "audio",
  encoding: "MPEG4-GENERIC",
  clockRate: 8000,
  payloadType: 97,
  channels: 1,
  fmtp: "streamtype=5;profile-level-id=15;mode=AAC-hbr;config=1588;sizeLength=13;indexLength=3;indexDeltaLength=3",
  sdp: "synthetic-aac",
};
const u = (b) => Uint8Array.from(b),
  is = (code) => (e) => e instanceof NeonError && e.code === code;
function reading(bytes, patch = {}) {
  const packet = decodeNeonRtp(u(bytes));
  return {
    sensor: "audio",
    source,
    descriptor,
    packet,
    data: packet,
    receivedTimeMs: 123,
    timestampUnixNs: 1800000000000000123n,
    anchor: undefined,
    sequenceStatus: "first",
    missingSequenceNumbers: 0,
    ...patch,
  };
}
function packet(
  payload,
  { sequence = 5, timestamp = 1000, marker = true, ssrc = 42, pt = 97 } = {},
) {
  const b = new Uint8Array(12 + payload.length),
    d = new DataView(b.buffer);
  b[0] = 128;
  b[1] = pt | (marker ? 128 : 0);
  d.setUint16(2, sequence);
  d.setUint32(4, timestamp);
  d.setUint32(8, ssrc);
  b.set(payload, 12);
  return b;
}
function payload(frames, sizes = frames.map((f) => f.length)) {
  const b = new Uint8Array(
      2 + sizes.length * 2 + frames.reduce((n, a) => n + a.length, 0),
    ),
    d = new DataView(b.buffer);
  d.setUint16(0, sizes.length * 16);
  let offset = 2 + sizes.length * 2;
  sizes.forEach((n, i) => d.setUint16(2 + i * 2, n * 8));
  for (const frame of frames) {
    b.set(frame, offset);
    offset += frame.length;
  }
  return b;
}
const make = (options) =>
  createNeonAacDepacketizer({ source, descriptor, ...options });

test("93 independent ASC configurations cover all13 indexed rates,channels1–7,960-frame and explicit frequency", () => {
  assert.equal(f.configs.length, 93);
  for (const v of f.configs) {
    const c = readNeonAacAudioSpecificConfig(u(v.description));
    assert.equal(c.sampleRate, v.rate, v.name);
    assert.equal(c.channels, v.channels, v.name);
    assert.equal(c.frameSamples, v.samples, v.name);
    assert.equal(c.audioObjectType, 2);
    assert.equal(c.codec, "mp4a.40.2");
    assert.deepEqual([...c.description], v.description);
  }
});
test("negotiated configuration keeps attributes,signaled profile,exact ASC and no fixed rate/channel defaults", () => {
  const c = parseNeonAacConfiguration({
    ...descriptor,
    encoding: "mpeg4-generic",
    fmtp:
      descriptor.fmtp +
      ";X-vendor=exact;constantDuration=1024;maxDisplacement=0;objectType=64",
  });
  assert.equal(c.sampleRate, 8000);
  assert.equal(c.channels, 1);
  assert.equal(c.durationTicks, 1024);
  assert.equal(c.profileLevelId, 15);
  assert.equal(c.attributes["x-vendor"], "exact");
  assert.deepEqual([...c.description], f.mono8000);
  const d = {
    ...descriptor,
    channels: undefined,
    clockRate: 44100,
    fmtp: descriptor.fmtp.replace("1588", "1210"),
  };
  assert.equal(parseNeonAacConfiguration(d).channels, 2);
  const bytes = u(f.mono8000),
    original = readNeonAacAudioSpecificConfig(bytes);
  bytes.fill(0);
  assert.deepEqual([...original.description], f.mono8000);
});
test("HE/SBR/PCE/core/extensions,truncated/reserved/zero frequency and hidden extension tails reject explicitly", () => {
  for (const b of Object.values(f.unsupported))
    assert.throws(
      () => readNeonAacAudioSpecificConfig(u(b)),
      is("unsupported"),
    );
  for (const b of [[], [0x15], [0x16, 0x88], [0x17, 0x80, 0, 0, 8]])
    assert.throws(
      () => readNeonAacAudioSpecificConfig(u(b)),
      (e) => e instanceof NeonError,
    );
  assert.throws(
    () => readNeonAacAudioSpecificConfig(u([...f.mono8000, 0, 0])),
    is("unsupported"),
  );
});
test("missing/duplicate/bad fmtp,non-audio/rate/channel conflict and unsupported transport fields fail before input", () => {
  for (const fmtp of [
    descriptor.fmtp + ";CONFIG=1588",
    descriptor.fmtp.replace("1588", "abc"),
    descriptor.fmtp.replace("profile-level-id=15;", ""),
    descriptor.fmtp.replace("sizeLength=13", "sizeLength=12"),
    descriptor.fmtp + ";CTSDeltaLength=16",
    descriptor.fmtp + ";maxDisplacement=5",
    descriptor.fmtp + ";constantSize=0",
    descriptor.fmtp + ";constantDuration=960",
  ])
    assert.throws(
      () => make({ descriptor: { ...descriptor, fmtp } }),
      (e) => e instanceof NeonError,
    );
  assert.throws(
    () => make({ descriptor: { ...descriptor, sensor: "world" } }),
    is("unsupported"),
  );
  assert.throws(
    () => make({ descriptor: { ...descriptor, clockRate: 44100 } }),
    is("unsupported"),
  );
  assert.throws(
    () => make({ descriptor: { ...descriptor, channels: 2 } }),
    is("format"),
  );
});
test("33 independent RTP vectors reconstruct complete/aggregate/every fragmented cut,sequence wrap and1byte chunks exactly", () => {
  assert.equal(f.vectors.length, 33);
  for (const vector of f.vectors) {
    const a = make(),
      out = vector.packets.flatMap((p) => a.push(reading(p)));
    assert.equal(out.length, 1, vector.name);
    const e = out[0];
    assert.equal(e.data.kind, "access-units");
    assert.deepEqual(
      e.data.units.map((n) => [...n.bytes]),
      vector.frames,
      vector.name,
    );
    assert.deepEqual(
      e.raw.readings.map((r) => [...r.packet.raw]),
      vector.packets,
    );
    assert.equal(e.data.timestampUnixNs, 1800000000000000123n);
    assert.equal(a.stats().pendingBytes, 0);
    assert.deepEqual(a.finish(), []);
  }
});
test("aggregation reports exact RTP offsets across rollover while UTC stays the first native evidence", () => {
  const a = make(),
    [e] = a.push(reading(f.vectors[1].packets[0]));
  assert.deepEqual(
    e.data.units.map((n) => n.offsetTicks),
    [0, 1024],
  );
  assert.deepEqual(
    e.data.units.map((n) => n.rtpTimestamp),
    [0xfffffc00, 0],
  );
  assert.deepEqual(
    e.data.units.map((n) => n.durationTicks),
    [1024, 1024],
  );
  assert.deepEqual(
    e.data.units.map((n) => n.header),
    [
      { index: 0, indexDelta: undefined },
      { index: undefined, indexDelta: 0 },
    ],
  );
  assert.equal(e.data.timestampUnixNs, 1800000000000000123n);
  assert.equal("timestampUnixNs" in e.data.units[1], false);
  assert.deepEqual(decodeHealthWire(encodeHealthWire(e)), e);
  a.close();
});
test("native first-fragment undefined UTC remains undefined even when a later packet gains a timestamp/anchor", () => {
  const a = make(),
    vector = f.vectors[2];
  a.push(reading(vector.packets[0], { timestampUnixNs: undefined }));
  const [e] = a.push(
    reading(vector.packets[1], {
      anchor: {
        ssrc: 42,
        rtpTimestamp: 1000,
        ntpSeconds: 4000000000,
        ntpFraction: 0,
        ntpEra: 0,
        receivedTimeMs: 123,
      },
    }),
  );
  assert.equal(e.data.timestampUnixNs, undefined);
  assert.equal(e.raw.readings[1].timestampUnixNs, 1800000000000000123n);
  assert.equal(e.raw.readings[1].anchor.ssrc, 42);
  a.close();
});
test("duplicate and older packets are visible but cannot append to or destroy an in-order fragmented AU", () => {
  const a = make(),
    v = f.vectors[2],
    first = reading(v.packets[0]);
  assert.deepEqual(a.push(first), []);
  assert.equal(a.push(first)[0].data.reason, "duplicate");
  const older = u(v.packets[0]);
  new DataView(older.buffer).setUint16(2, 65534);
  assert.equal(a.push(reading(older))[0].data.reason, "reordered");
  assert.equal(a.push(reading(v.packets[1]))[0].data.kind, "access-units");
  assert.equal(a.stats().duplicatePackets, 1);
  assert.equal(a.stats().reorderedPackets, 1);
  a.close();
});
test("observed loss poisons that AU timestamp so later fragments never form a damaged frame;new timestamps recover", () => {
  const v = f.vectors.at(-1),
    a = make();
  a.push(reading(v.packets[0]));
  const out = v.packets.slice(2).flatMap((p) => a.push(reading(p)));
  assert.equal(out[0].data.reason, "sequence-gap");
  assert.ok(out.slice(1).every((e) => e.data.reason === "orphan-fragment"));
  assert.equal(a.stats().emittedAccessUnits, 0);
  assert.equal(a.stats().missingSequenceNumbers, 1);
  const b = packet(payload([f.frames[1]]), {
    sequence: (65534 + v.packets.length) & 65535,
    timestamp: 1024,
  });
  assert.equal(a.push(reading(b))[0].data.kind, "access-units");
  a.close();
});
test("changed timestamp and full-frame interruption journal old fragments without mixing bytes", () => {
  const a = make(),
    first = packet(payload([[1]], [5]), { sequence: 10, marker: false });
  a.push(reading(first));
  const out = a.push(
    reading(packet(payload([[7, 8]]), { sequence: 11, timestamp: 3000 })),
  );
  assert.deepEqual(
    out.map((e) => (e.data.kind === "discard" ? e.data.reason : e.data.kind)),
    ["timestamp-changed", "access-units"],
  );
  assert.deepEqual([...out[1].data.units[0].bytes], [7, 8]);
  a.close();
  const b = make();
  b.push(reading(first));
  const result = b.push(reading(packet(payload([[7, 8]]), { sequence: 11 })));
  assert.equal(result[0].data.reason, "fragment-interrupted");
  assert.equal(result[1].data.kind, "access-units");
  b.close();
});
test("join on a last fragment and truncated final fragments are explicit discards,never partial AU output", () => {
  const a = make();
  assert.equal(
    a.push(reading(packet(payload([[1]], [5]))))[0].data.reason,
    "orphan-fragment",
  );
  assert.equal(a.stats().emittedAccessUnits, 0);
  a.close();
  const b = make();
  b.push(reading(packet(payload([[1]], [5]), { sequence: 10, marker: false })));
  assert.equal(
    b.push(reading(packet(payload([[2]], [5]), { sequence: 11 })))[0].data
      .reason,
    "incomplete-fragment",
  );
  b.close();
});
test("whole fragment age never renews;idle expire and finish release state with exact affected packets", () => {
  let time = 0;
  const a = make({ clock: () => time, maxFragmentAgeMs: 10 }),
    v = f.vectors.at(-1);
  a.push(reading(v.packets[0]));
  time = 9;
  a.push(reading(v.packets[1]));
  time = 10;
  const [e] = a.expire();
  assert.equal(e.data.reason, "fragment-expired");
  assert.equal(e.raw.readings.length, 2);
  assert.equal(a.stats().pendingBytes, 0);
  a.close();
  const b = make();
  b.push(reading(v.packets[0]));
  assert.equal(b.finish()[0].data.reason, "end-of-input");
  assert.equal(b.closed, true);
  assert.throws(() => b.expire(), is("closed"));
});
test("malformed AU lengths,size drift,interleaved index deltas,markers and surplus bytes are terminal", () => {
  const invalid = [
    Uint8Array.of(0, 0, 1),
    Uint8Array.of(0, 15, 0, 8, 1),
    Uint8Array.of(0, 16, 0, 0, 1),
    Uint8Array.of(0, 32, 0, 8, 0, 8, 1),
    Uint8Array.of(0, 16, 0, 8, 1, 2),
    u(f.interleavePayload),
  ];
  for (const bytes of invalid) {
    const a = make();
    assert.throws(
      () => a.push(reading(packet(bytes))),
      (e) => e instanceof NeonError,
    );
    assert.equal(a.closed, true);
  }
  for (const bytes of [
    packet(payload([[1]]), { marker: false }),
    packet(payload([[1]], [1]), { marker: false }),
  ]) {
    const a = make();
    assert.throws(() => a.push(reading(bytes)), is("format"));
    assert.equal(a.closed, true);
  }
  const a = make();
  a.push(reading(packet(payload([[1]], [5]), { sequence: 10, marker: false })));
  assert.throws(
    () => a.push(reading(packet(payload([[2]], [6]), { sequence: 11 }))),
    is("format"),
  );
  assert.equal(a.stats().pendingBytes, 0);
});
test("owner/connection/device/transport/descriptor/PT/SSRC drift is terminal and cannot concatenate sources", () => {
  const v = f.vectors[2];
  for (const patch of [
    { source: { ...source, targetUserId: "other" } },
    { source: { ...source, connectionId: "other" } },
    { source: { ...source, deviceId: "other" } },
    { source: { ...source, transport: "other" } },
    { descriptor: { ...descriptor, sdp: "other" } },
    { sensor: "world" },
  ]) {
    const a = make();
    a.push(reading(v.packets[0]));
    assert.throws(() => a.push(reading(v.packets[1], patch)), is("ownership"));
    assert.equal(a.stats().pendingBytes, 0);
  }
  for (const field of ["pt", "ssrc"]) {
    const a = make();
    a.push(
      reading(packet(payload([[1]], [5]), { sequence: 1, marker: false })),
    );
    assert.throws(
      () =>
        a.push(
          reading(
            packet(payload([[2]], [5]), {
              sequence: 2,
              [field]: field === "pt" ? 98 : 43,
            }),
          ),
        ),
      is("ownership"),
    );
  }
});
test("native raw RTP bytes are authoritative and caller/result mutations cannot change private assembly/config/fingerprint", () => {
  const a = make(),
    v = f.vectors[2],
    first = reading(v.packets[0]);
  a.push(first);
  first.packet.raw.fill(0);
  first.data = {};
  const [e] = a.push(reading(v.packets[1]));
  assert.deepEqual([...e.data.units[0].bytes], f.frames[0]);
  e.data.configuration.description.fill(0);
  const next = packet(payload([f.frames[1]]), { sequence: 1, timestamp: 1024 }),
    r = reading(next),
    [after] = a.push(r);
  assert.deepEqual([...after.data.configuration.description], f.mono8000);
  after.raw.readings[0].packet.raw.fill(0);
  assert.equal(a.push(r)[0].data.reason, "duplicate");
  a.close();
});
test("same sequence with changed bytes,backwards AU timestamps and a regressing host clock fail closed", () => {
  const first = packet(payload([[1]])),
    a = make();
  a.push(reading(first));
  const changed = u(first);
  changed[changed.length - 1] = 2;
  assert.throws(() => a.push(reading(changed)), is("format"));
  assert.equal(a.closed, true);
  const b = make();
  b.push(reading(first));
  assert.throws(
    () =>
      b.push(reading(packet(payload([[2]]), { sequence: 6, timestamp: 999 }))),
    is("unsupported"),
  );
  let time = 5;
  const c = make({ clock: () => time });
  c.push(reading(first));
  time = 4;
  assert.throws(() => c.expire(), is("input"));
  assert.equal(c.closed, true);
});
test("AU/aggregation/raw/fragment budgets reject before unbounded accumulation and close clears state", () => {
  for (const options of [
    { maxAccessUnitBytes: 1 },
    { maxAggregationUnits: 1 },
  ]) {
    const a = make(options);
    assert.throws(
      () => a.push(reading(f.vectors[1].packets[0])),
      is("capacity"),
    );
    assert.equal(a.closed, true);
  }
  for (const options of [{ maxRetainedBytes: 16 }, { maxFragments: 1 }]) {
    const a = make(options),
      v = f.vectors.at(-1);
    assert.throws(() => {
      for (const p of v.packets) a.push(reading(p));
    }, is("capacity"));
    assert.equal(a.stats().pendingBytes, 0);
  }
  const a = make();
  a.push(reading(f.vectors[2].packets[0]));
  a.close();
  assert.equal(a.stats().pendingAccessUnitBytes, 0);
  assert.throws(() => a.push(reading(f.vectors[2].packets[1])), is("closed"));
});
test("960-sample ASC duration is explicit and unsupported shared input/config sizes reject", () => {
  const d = {
      ...descriptor,
      fmtp: descriptor.fmtp.replace(
        "1588",
        Buffer.from(f.short).toString("hex"),
      ),
    },
    a = make({ descriptor: d }),
    [e] = a.push(reading(f.vectors[1].packets[0], { descriptor: d }));
  assert.equal(e.data.configuration.frameSamples, 960);
  assert.equal(e.data.units[1].offsetTicks, 960);
  a.close();
  assert.throws(
    () => readNeonAacAudioSpecificConfig(new Uint8Array(65)),
    is("capacity"),
  );
  if (typeof SharedArrayBuffer === "function")
    assert.throws(
      () =>
        readNeonAacAudioSpecificConfig(
          new Uint8Array(new SharedArrayBuffer(2)),
        ),
      is("input"),
    );
});
test("real independent PyAV AAC fixture accepts its explicit SBR-disabled ASC and preserves all encoded frames", () => {
  const desc = {
      ...descriptor,
      fmtp: descriptor.fmtp.replace(
        "1588",
        Buffer.from(media.description).toString("hex"),
      ),
    },
    config = parseNeonAacConfiguration(desc);
  assert.equal(config.signaledSbr, false);
  assert.equal(config.sampleRate, 8000);
  assert.equal(media.pyavVersion, "18.1.0");
  const a = make({ descriptor: desc });
  for (let i = 0; i < media.frames.length; i++) {
    const [e] = a.push(
      reading(
        packet(payload([media.frames[i]]), {
          sequence: i,
          timestamp: 1000 + i * 1024,
        }),
        { descriptor: desc },
      ),
    );
    assert.deepEqual([...e.data.units[0].bytes], media.frames[i]);
  }
  a.close();
  const enabled = u(media.description);
  enabled[4] |= 128;
  assert.throws(
    () => readNeonAacAudioSpecificConfig(enabled),
    is("unsupported"),
  );
});
