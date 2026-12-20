import test from "node:test";
import assert from "node:assert/strict";
import {
  mindrayAseriesCrc as crc,
  encodeMindrayAseriesSerial as encode,
  decodeMindrayAseriesSerial as decode,
  createMindrayAseriesSerialDecoder as decoder,
} from "../dist/clinical/mindray-a-series.js";
import { encodeMllp, createMllpDecoder } from "../dist/clinical/hl7-v2.js";
const options = { profile: "a-series-dsp-03.03.00" },
  bytes = (s) => new TextEncoder().encode(s),
  body = bytes("MSH|^~\\&|SYNTHETIC|||70||2.6\rPID|SYNTHETIC\r");
const join = (...parts) => {
  const r = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    r.set(p, at);
    at += p.length;
  }
  return r;
};
test("guide CRC is zero-seeded uncomplemented reflected1021,not PPP defaults", () => {
  assert.equal(crc(new Uint8Array()), 0);
  assert.equal(crc(bytes("123456789")), 0x2189);
  assert.notEqual(crc(bytes("123456789")), 0x906e);
});
test("serial encoder appends four uppercase ASCII CRC characters before MLLP terminators", () => {
  const f = encode(body, options);
  assert.equal(f.raw[0], 11);
  assert.deepEqual([...f.raw.slice(-2)], [28, 13]);
  assert.deepEqual(f.payload, body);
  assert.equal(f.raw.length, body.length + 7);
  assert.equal(f.checksum, crc(body));
  assert.equal(
    f.checksumText,
    f.checksum.toString(16).toUpperCase().padStart(4, "0"),
  );
  assert.equal(f.transport, "serial-crc");
  assert.ok(Object.isFrozen(f));
});
test("encoder owns input once and its payload is an exact view into its owned frame", () => {
  const input = body.slice(),
    f = encode(input, options);
  input.fill(0);
  assert.deepEqual(f.payload, body);
  assert.equal(f.payload.buffer, f.raw.buffer);
  assert.equal(f.payload.byteOffset, f.raw.byteOffset + 1);
  f.raw[1] = 88;
  assert.equal(f.payload[0], 88);
});
test("complete decoder copies only the visible caller bytes and preserves opaque optimized payload", () => {
  const f = encode(body, options),
    slab = Buffer.concat([Buffer.of(255), f.raw, Buffer.of(255)]),
    d = decode(slab.subarray(1, -1), options);
  slab.fill(0);
  assert.deepEqual(d.raw, f.raw);
  assert.deepEqual(d.payload, body);
  assert.equal(d.payload.buffer, d.raw.buffer);
  assert.equal(d.profile, options.profile);
  assert.equal(d.heartRate, undefined);
});
test("wire checksum text retains lowercase without normalizing original bytes", () => {
  let f;
  for (let n = 32; n < 127; n++) {
    f = encode(Uint8Array.of(n), options);
    if (/[A-F]/.test(f.checksumText)) break;
  }
  const raw = f.raw.slice(),
    text = f.checksumText.toLowerCase();
  raw.set(bytes(text), raw.length - 6);
  const d = decode(raw, options);
  assert.equal(d.checksumText, text);
  assert.deepEqual(d.raw, raw);
});
test("CRC covers every native payload byte including its final CR and excludes boundaries", () => {
  const f = encode(body, options);
  assert.notEqual(crc(f.raw), f.checksum);
  assert.notEqual(crc(body.subarray(0, -1)), f.checksum);
  const raw = f.raw.slice();
  raw[2] ^= 1;
  assert.throws(() => decode(raw, options), { code: "checksum" });
});
test("wrong-seed/FCS and malformed CRC characters are rejected explicitly", () => {
  const f = encode(bytes("123456789"), options),
    bad = f.raw.slice();
  bad.set(bytes("906E"), bad.length - 6);
  assert.throws(() => decode(bad, options), { code: "checksum" });
  for (const value of ["ZZZZ", " 189", "218\r"]) {
    const b = f.raw.slice();
    b.set(bytes(value), b.length - 6);
    assert.throws(() => decode(b, options), { code: "format" });
  }
});
test("all chunk split points and one-byte chunks produce exactly one verified frame", () => {
  const f = encode(body, options);
  for (let i = 0; i <= f.raw.length; i++) {
    const d = decoder(options),
      frames = [
        ...d.push(f.raw.subarray(0, i)).frames,
        ...d.push(f.raw.subarray(i)).frames,
      ];
    assert.equal(frames.length, 1);
    assert.deepEqual(frames[0].raw, f.raw);
    assert.equal(d.finish().status, "ok");
  }
  const d = decoder(options),
    frames = [];
  for (const b of f.raw) frames.push(...d.push(Uint8Array.of(b)).frames);
  assert.equal(frames.length, 1);
  assert.deepEqual(frames[0].payload, body);
});
test("coalesced verified frames survive a later checksum error;failure latches until reset", () => {
  const f = encode(body, options),
    bad = f.raw.slice();
  bad[1] ^= 1;
  const d = decoder(options),
    batch = d.push(join(f.raw, bad, f.raw));
  assert.equal(batch.status, "error");
  assert.equal(batch.error, "checksum");
  assert.equal(batch.frames.length, 1);
  assert.equal(batch.pendingBytes, 0);
  assert.equal(d.stats().failed, true);
  assert.equal(d.push(f.raw).error, "failed");
  assert.equal(d.finish().error, "failed");
  d.reset();
  assert.equal(d.stats().failed, false);
  assert.equal(d.push(f.raw).frames.length, 1);
});
test("earlier frames remain available when canonical MLLP framing fails afterward", () => {
  const f = encode(body, options),
    d = decoder(options),
    r = d.push(join(f.raw, Uint8Array.of(99)));
  assert.equal(r.status, "error");
  assert.equal(r.error, "format");
  assert.equal(r.frames.length, 1);
  assert.equal(d.stats().pendingBytes, 0);
});
test("every unfinished boundary/body/CRC suffix fails finalization without emitting a partial frame", () => {
  const f = encode(body, options);
  for (let i = 1; i < f.raw.length; i++) {
    const d = decoder(options),
      r = d.push(f.raw.subarray(0, i));
    assert.equal(r.frames.length, 0);
    assert.equal(d.finish().error, "truncated");
    assert.equal(d.stats().pendingBytes, 0);
  }
});
test("per-message,chunk and burst budgets fail closed while preserving allowed earlier frames", () => {
  const f = encode(bytes("123456789"), options);
  assert.throws(
    () => encode(bytes("123456789"), { ...options, maxMessageBytes: 8 }),
    { code: "capacity" },
  );
  assert.throws(() => decode(f.raw, { ...options, maxMessageBytes: 8 }), {
    code: "capacity",
  });
  assert.equal(
    decoder({ ...options, maxMessageBytes: 8 }).push(f.raw).error,
    "capacity",
  );
  assert.equal(
    decoder({ ...options, maxChunkBytes: 1 }).push(f.raw).error,
    "capacity",
  );
  const r = decoder({ ...options, maxFramesPerChunk: 1 }).push(
    join(f.raw, f.raw),
  );
  assert.equal(r.error, "capacity");
  assert.equal(r.frames.length, 1);
});
test("serial framing and ordinary Ethernet MLLP remain distinct without auto-detection", () => {
  const network = encodeMllp(body);
  assert.throws(() => decode(network, options));
  const f = encode(body, options),
    native = createMllpDecoder().push(f.raw).frames[0];
  assert.equal(native.payload.length, body.length + 4);
  assert.deepEqual(native.payload.subarray(0, -4), body);
});
test("empty payloads and embedded MLLP boundary controls cannot be encoded or disguised as a complete frame", () => {
  for (const b of [new Uint8Array(), Uint8Array.of(11), Uint8Array.of(28)])
    assert.throws(() => encode(b, options), { code: "format" });
  assert.throws(
    () => decode(Uint8Array.of(11, 48, 48, 48, 48, 28, 13), options),
    { code: "format" },
  );
});
test("binary CRC input is separate from serial body restrictions and sliced views retain exact range", () => {
  const b = Uint8Array.from({ length: 256 }, (_, i) => i),
    slab = join(Uint8Array.of(9), b, Uint8Array.of(9));
  assert.equal(crc(slab.subarray(1, -1)), crc(b));
  assert.throws(() => encode(b, options), { code: "format" });
  assert.throws(() => crc(new Uint8Array(new SharedArrayBuffer(4))), {
    code: "input",
  });
  assert.throws(() => decode(new DataView(new ArrayBuffer(8)), options), {
    code: "input",
  });
});
test("profile,bounds,unknown fields and accessors reject before executing host code", () => {
  let calls = 0;
  for (const o of [
    {},
    { profile: "03.01-and-later" },
    { ...options, maxMessageBytes: 16777213 },
    { ...options, maxChunkBytes: 0 },
    { ...options, maxFramesPerChunk: 4097 },
    { ...options, openPort: () => calls++ },
    {
      get profile() {
        calls++;
        return options.profile;
      },
    },
  ])
    assert.throws(() => decoder(o), { code: "input" });
  assert.equal(calls, 0);
  assert.throws(() => encode(body, { ...options, maxChunkBytes: 10 }), {
    code: "input",
  });
});
