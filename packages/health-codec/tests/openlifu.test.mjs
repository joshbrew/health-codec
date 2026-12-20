import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeOpenLifuPacket as packet,
  createOpenLifuDecoder,
  decodeOpenLifuObservation as observation,
  openLifuCrc16,
  OpenLifuError,
} from "../dist/local/openlifu.js";
// Original test-only encoder. The package exposes no command sender/encoder.
const frame = (command, payload = new Uint8Array(), more = {}) => {
  const p = { id: 0xaadd, type: 0xe3, address: 2, reserved: 0, ...more },
    b = new Uint8Array(payload.length + 12),
    v = new DataView(b.buffer);
  b[0] = 0xaa;
  v.setUint16(1, p.id);
  b[3] = p.type;
  b[4] = command;
  b[5] = p.address;
  b[6] = p.reserved;
  v.setUint16(7, payload.length);
  b.set(payload, 9);
  v.setUint16(
    payload.length + 9,
    openLifuCrc16(b.subarray(1, payload.length + 9)),
  );
  b[b.length - 1] = 0xdd;
  return b;
};
const view = (c, d, component = "transmitter", more = {}) =>
  observation(packet(frame(c, d, more)), { component });
const f32 = (bits) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, bits, true);
  return b;
};
test("standard CCITT-FALSE check and every byte retain exact native framing/header widths", () => {
  assert.equal(openLifuCrc16(new TextEncoder().encode("123456789")), 0x29b1);
  const payload = Uint8Array.from({ length: 256 }, (_, i) => i),
    b = frame(255, payload, {
      id: 65535,
      type: 0x99,
      address: 255,
      reserved: 254,
    }),
    p = packet(b);
  assert.equal(p.id, 65535);
  assert.equal(p.command, 255);
  assert.equal(p.packetType, 0x99);
  assert.equal(p.address, 255);
  assert.equal(p.reserved, 254);
  assert.deepEqual(p.payload, payload);
  assert.deepEqual(p.raw, b);
});
test("direct Node Buffer and typed-array callers cannot mutate the decoder-owned packet snapshot", () => {
  for (const input of [
    frame(2, Uint8Array.of(1, 2, 3)),
    Buffer.from(frame(2, Uint8Array.of(1, 2, 3))),
  ]) {
    const p = packet(input);
    input.fill(0);
    assert.deepEqual(p.payload, Uint8Array.of(1, 2, 3));
    assert.equal(p.raw[0], 0xaa);
    assert.equal(Buffer.isBuffer(p.raw), false);
  }
});
test("fragmented and coalesced packets with embedded AA/DD obey lengths and callback backpressure", () => {
  const one = frame(6, Uint8Array.of(0xaa, 0xdd, 0xaa, 0xdd)),
    two = frame(3, Uint8Array.of(0xdd, 0xaa)),
    d = createOpenLifuDecoder();
  const all = Uint8Array.of(...one, ...two),
    out = [];
  let at = 0;
  while (at < one.length - 1) {
    const end = Math.min(at + 3, one.length - 1);
    at += d.feed(all.subarray(at, end), (p) => out.push(p));
  }
  const n = d.feed(all.subarray(at), (p) => {
    out.push(p);
    return false;
  });
  at += n;
  assert.equal(at, one.length);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].payload, one.subarray(9, 13));
  d.feed(all.subarray(at), (p) => out.push(p));
  assert.equal(out.length, 2);
  assert.equal(d.stats().wireBytes, all.length);
  assert.equal(d.stats().pendingBytes, 0);
  d.close();
  assert.equal(d.stats().capacityBytes, 0);
});
test("exact length,markers,CRC,trailing bytes and header truncation are independently rejected", () => {
  const original = frame(2, Uint8Array.of(1, 2, 3));
  for (const b of [
    original.subarray(0, 11),
    Uint8Array.of(...original, 0xdd),
    original.map((x, i) => (i === 0 ? 0 : x)),
    original.map((x, i) => (i === original.length - 1 ? 0 : x)),
    original.map((x, i) => (i === 8 ? 2 : x)),
    original.map((x, i) => (i === 9 ? x ^ 1 : x)),
  ])
    assert.throws(() => packet(b), OpenLifuError);
  const d = createOpenLifuDecoder();
  assert.throws(
    () =>
      d.feed(
        original.map((x, i) => (i === 9 ? x ^ 1 : x)),
        () => {},
      ),
    (e) => e.code === "crc" && e.raw.length === original.length,
  );
  assert.equal(d.stats().closed, true);
  assert.equal(d.stats().capacityBytes, 0);
  assert.throws(
    () => d.feed(original, () => {}),
    (e) => e.code === "closed",
  );
});
test("4096-byte ceiling,narrowed limits and malformed diagnostic copies stay bounded", () => {
  const b = frame(0x99, new Uint8Array(4096));
  assert.equal(packet(b).payload.length, 4096);
  assert.equal(packet(frame(0), { maxPayloadBytes: 0 }).dataLength, 0);
  assert.throws(
    () => packet(b, { maxPayloadBytes: 2 }),
    (e) => e.code === "capacity" && e.raw.length <= 14,
  );
  assert.throws(
    () => packet(new Uint8Array(1000000)),
    (e) => e.code === "capacity" && e.raw.length <= 4108,
  );
  for (const limits of [
    null,
    [],
    { maxPayloadBytes: 4097 },
    { maxPayloadBytes: -1 },
    { maxChunkBytes: 0 },
    {
      get maxPayloadBytes() {
        throw Error("getter invoked");
      },
    },
  ])
    assert.throws(
      () => createOpenLifuDecoder(limits),
      (e) => e.code === "input",
    );
  const d = createOpenLifuDecoder({ maxChunkBytes: 4 });
  assert.throws(
    () => d.feed(new Uint8Array(5), () => {}),
    (e) => e.code === "capacity",
  );
  assert.equal(d.stats().wireBytes, 0);
  d.close();
});
test("reentrant feed is rejected and callback close leaves the remaining chunk unconsumed", () => {
  const b = frame(0),
    d = createOpenLifuDecoder(),
    all = Uint8Array.of(...b, ...b);
  const consumed = d.feed(all, () => {
    assert.throws(
      () => d.feed(b, () => {}),
      (e) => e.code === "busy",
    );
    d.close();
  });
  assert.equal(consumed, b.length);
  assert.equal(d.stats().capacityBytes, 0);
});
test("unrounded floats preserve all special states,signed zero and native bit patterns", () => {
  for (const bits of [
    0, 0x80000000, 0x7f800000, 0xff800000, 0x7fc12345, 0x3f800001, 1,
    0x7f7fffff,
  ]) {
    const o = view(6, f32(bits));
    assert.equal(o.kind, "temperature");
    assert.equal(o.bits, bits);
    assert.ok(
      Object.is(o.value, new DataView(f32(bits).buffer).getFloat32(0, true)),
    );
  }
  assert.equal(view(0x37, f32(0x41200000), "console").sensor, "primary");
  assert.equal(view(0x38, f32(0x41200000), "console").sensor, "secondary");
  assert.equal(view(7, f32(0)).sensor, "ambient");
  assert.equal(view(0x32, f32(0x3f800001), "console").kind, "voltage");
});
test("component-specific float lengths reject malformed views without losing valid packet bytes", () => {
  assert.equal(view(6, Uint8Array.of(1, 2, 3)).kind, "malformed");
  const extended = Uint8Array.of(...f32(0x3f800000), 99);
  assert.equal(view(6, extended).extra[0], 99);
  const bad = view(0x37, extended, "console");
  assert.equal(bad.kind, "malformed");
  assert.deepEqual(bad.packet.payload, extended);
});
test("version triplets,text padding,NULs,empty payloads and invalid UTF8 are not fabricated or normalized", () => {
  assert.deepEqual(view(2, Uint8Array.of(1, 255, 0)).triplet, [1, 255, 0]);
  const text = " v1.2\0 ";
  assert.equal(view(2, new TextEncoder().encode(text)).text, text);
  assert.equal(view(2, new Uint8Array()).encoding, "empty");
  assert.equal(view(2, Uint8Array.of(0xff, 0xff)).encoding, "invalid-utf8");
  assert.equal(view(5, new Uint8Array(11)).kind, "malformed");
  assert.equal(view(5, new Uint8Array(13)).extra.length, 1);
});
test("trigger JSON retains native fields and extensions without reciprocal/boolean normalization", () => {
  const native = {
      TriggerFrequencyHz: 0,
      TriggerPulseCount: 4,
      TriggerPulseWidthUsec: 123,
      TriggerPulseTrainInterval: 2,
      TriggerPulseTrainCount: 3,
      TriggerMode: 99,
      ProfileIndex: 16,
      ProfileIncrement: 2,
      TrainCount: 7,
      TriggerStatus: "NEW",
      extra: { native: [1, 2] },
    },
    text = JSON.stringify(native),
    o = view(0x14, new TextEncoder().encode(text));
  assert.equal(o.kind, "trigger");
  assert.deepEqual(o.native, native);
  assert.equal(o.text, text);
  for (const text of ["", "[]", "null", "{bad", '{"TriggerMode":"1"}'])
    assert.equal(view(0x14, new TextEncoder().encode(text)).kind, "malformed");
});
test("all five byte-valued transmitter read forms retain unexpected native values/extensions", () => {
  for (const [code, kind] of [
    [0x1a, "module-count"],
    [0x2c, "module-count"],
    [0x1b, "module-mode"],
    [0x1e, "delay-profile"],
    [0x29, "pattern-profile"],
  ]) {
    const o = view(code, Uint8Array.of(255, 77));
    assert.equal(o.kind, kind);
    assert.equal(o.value, 255);
    assert.equal(o.extra[0], 77);
    assert.equal(view(code, new Uint8Array()).kind, "malformed");
  }
});
test("rail and RGB state preserve reserved values and fan duty is not silently clamped", () => {
  for (const flag of [0, 1, 2, 255]) {
    const o = view(0x3d, new Uint8Array(), "console", { reserved: flag });
    assert.equal(o.nativeFlag, flag);
    assert.equal(o.state, flag === 0 ? "off" : flag === 1 ? "on" : "unknown");
    assert.equal(
      view(0x3c, new Uint8Array(), "console", { reserved: flag }).value,
      flag,
    );
  }
  assert.equal(view(0x3e, new Uint8Array(), "console").rail, "12v");
  assert.equal(view(0x3a, Uint8Array.of(255, 8), "console").dutyPercent, 255);
});
test("VMON preserves eight raw ADC words and both unrounded float arrays with explicit offsets", () => {
  const b = new Uint8Array(80),
    v = new DataView(b.buffer);
  for (let i = 0; i < 8; i++) {
    v.setUint16(i * 2, 65535 - i, true);
    v.setFloat32(16 + i * 4, i + 0.123456, true);
    v.setFloat32(48 + i * 4, 100 - i + 0.123456, true);
  }
  const o = view(0x40, b, "console");
  assert.equal(o.kind, "voltage-monitor");
  assert.equal(o.channels.length, 8);
  for (let i = 0; i < 8; i++) {
    assert.equal(o.channels[i].rawAdc, 65535 - i);
    assert.equal(o.channels[i].voltage, v.getFloat32(16 + i * 4, true));
    assert.equal(
      o.channels[i].convertedVoltage,
      v.getFloat32(48 + i * 4, true),
    );
  }
  assert.equal(view(0x40, b.subarray(1), "console").kind, "malformed");
});
test("transmitter presets retain CRC fields,raw ID,old/new suffixes and signed thermal counts", () => {
  const b = new Uint8Array(35),
    v = new DataView(b.buffer);
  b.set([3, 1, 2, 4]);
  v.setUint32(4, 0xfedcba98, true);
  v.setUint32(8, 123, true);
  v.setUint32(12, 124, true);
  b[16] = 2;
  b.set([65, 66], 17);
  b[19] = 2;
  v.setUint32(20, 1234, true);
  v.setUint32(24, 0xffffffff, true);
  v.setInt16(28, -300, true);
  v.setInt16(30, 456, true);
  b.set([0xa5, 2, 99], 32);
  const o = view(0x50, b);
  assert.equal(o.kind, "transmitter-preset");
  assert.equal(o.idText, "AB");
  assert.equal(o.settingsCrc, 0xfedcba98);
  assert.deepEqual(o.trainCounts, [1234, 0xffffffff]);
  assert.deepEqual(o.thermal, {
    startRaw: -300,
    shutoffRaw: 456,
    countsPerDegC: 10,
  });
  assert.equal(o.modules, 2);
  assert.deepEqual(Array.from(o.extra), [0xa5, 2, 99]);
  assert.equal(view(0x50, b.subarray(0, 19)).trainCounts, undefined);
  assert.equal(view(0x50, b.subarray(0, 22)).kind, "malformed");
  const badId = b.slice();
  badId[16] = 255;
  assert.equal(view(0x50, badId).kind, "malformed");
});
test("console preset and capacity formats preserve native sizes,empty table and selected sentinel", () => {
  const b = new Uint8Array(31),
    v = new DataView(b.buffer);
  b.set([4, 2, 255]);
  v.setUint32(3, 0xffffffff, true);
  for (let i = 0; i < 5; i++) v.setFloat32(7 + i * 4, i + 0.123456, true);
  b[27] = 2;
  b.set([65, 66, 99], 28);
  const o = view(0x44, b, "console");
  assert.equal(o.kind, "console-preset");
  assert.equal(o.entry.selectedIndex, null);
  assert.equal(o.entry.appliedVoltage, v.getFloat32(15, true));
  assert.equal(o.entry.extra[0], 99);
  assert.equal(view(0x44, new Uint8Array(), "console").entry, null);
  assert.equal(view(0x44, b.subarray(0, 29), "console").kind, "malformed");
  const cap = Uint8Array.of(8, 2, 0x00, 0x10, 0x34, 0x12, 99),
    c = view(0x55, cap);
  assert.equal(c.kind, "preset-capacity");
  assert.equal(c.slotSize, 4096);
  assert.equal(c.blobMax, 0x1234);
  assert.equal(c.extra[0], 99);
});
test("request,unsolicited,unknown and device-error packets stay native and component assertions do not cross-map", () => {
  for (const type of [0xe2, 0xe4, 0xea, 0xeb, 0x99])
    assert.equal(view(6, f32(0), "transmitter", { type }).kind, "opaque");
  assert.equal(view(6, f32(0), "console").kind, "opaque");
  assert.equal(view(0x37, f32(0), "transmitter").kind, "opaque");
  assert.equal(view(0xff, Uint8Array.of(1, 2)).kind, "opaque");
  const error = view(0x50, Uint8Array.of(255), "transmitter", {
    type: 0xef,
    reserved: 0xf8,
  });
  assert.equal(error.kind, "device-error");
  assert.equal(error.code, 0xf8);
  assert.equal(error.packet.payload[0], 255);
  assert.equal(
    view(0, new Uint8Array(), "console", { type: 0xe1 }).positive,
    false,
  );
  assert.throws(
    () => observation(packet(frame(0)), { component: "auto" }),
    (e) => e.code === "input",
  );
});
test("65537 streaming packets cross native ID wrap with bounded scratch and no retained history", () => {
  const d = createOpenLifuDecoder({ maxPayloadBytes: 4 }),
    b = frame(6, f32(0x3f800001));
  let last;
  for (let i = 0; i < 65537; i++) {
    new DataView(b.buffer).setUint16(1, i & 65535);
    new DataView(b.buffer).setUint16(13, openLifuCrc16(b.subarray(1, 13)));
    d.feed(b, (p) => {
      last = p;
    });
    assert.equal(d.stats().pendingBytes, 0);
    assert.equal(d.stats().capacityBytes, 16);
  }
  assert.equal(last.id, 0);
  assert.equal(d.stats().packets, 65537);
  d.close();
  assert.equal(d.stats().capacityBytes, 0);
  assert.equal(last.payload.length, 4);
});
