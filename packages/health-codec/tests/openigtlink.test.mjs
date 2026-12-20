import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import {
  decodeOpenIgtLink,
  createOpenIgtLinkDecoder,
  openIgtPixelValues,
  openIgtCrc64,
  OpenIgtLinkError,
} from "../dist/clinical/openigtlink.js";
const fixtures = JSON.parse(
    await readFile(
      new URL("./fixtures/openigtlink-vectors.json", import.meta.url),
      "utf8",
    ),
  ),
  wire = (v) => Uint8Array.from(Buffer.from(v.wire, "base64")),
  images = fixtures.vectors.filter((v) => v.kind === "image"),
  sample = wire(images[0]),
  sample2 = wire(images.find((v) => v.version === 2));
const recheck = (bytes) => {
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setBigUint64(
    50,
    openIgtCrc64(bytes.subarray(58)),
  );
  return bytes;
};
const join = (...arrays) => {
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of arrays) {
    out.set(a, at);
    at += a.length;
  }
  return out;
};

test("two-lane CRC matches ECMA known vector,empty data and an independent Python bitwise64KiB vector", () => {
  assert.equal(
    openIgtCrc64(new TextEncoder().encode("123456789")).toString(16),
    fixtures.crcCheck,
  );
  assert.equal(openIgtCrc64(new Uint8Array()), 0n);
  const pattern = Uint8Array.from(
    { length: 65536 },
    (_, i) => (i * 73 + 11) & 255,
  );
  assert.equal(
    openIgtCrc64(pattern).toString(16).padStart(16, "0"),
    fixtures.patternCrc,
  );
});
test("all eight scalar types,both pixel endians and both header versions match independent wire fixtures", () => {
  for (const f of images) {
    const m = decodeOpenIgtLink(wire(f));
    assert.equal(m.kind, "image");
    assert.equal(m.scalarType, f.scalar);
    assert.equal(m.header.version, f.version);
    assert.equal(m.endian, f.endian === 1 ? "big" : "little");
    assert.deepEqual([...openIgtPixelValues(m)], f.expected);
    assert.equal(m.coordinateSystem, "LPS");
  }
});
test("partial volumes retain full size,exact offsets and scaled wire matrix without allocating or reconstructing the whole volume", () => {
  const m = decodeOpenIgtLink(sample);
  assert.deepEqual(m.size, [4, 3, 2]);
  assert.deepEqual(m.subvolume, { offset: [1, 1, 0], size: [2, 2, 1] });
  assert.equal(m.valueCount, 4);
  assert.deepEqual(
    [...m.matrixColumnTriplets],
    [0.5, 0, 0, 0, 0.75, 0, 0, 0, 1.25, 10, 20, 30],
  );
  assert.ok(Object.isFrozen(m));
});
test("native64-bit timestamp preserves seconds,fraction and unused zero without host-clock conversion", () => {
  const m = decodeOpenIgtLink(sample);
  assert.deepEqual(m.header.timestamp, {
    raw: (1700000000n << 32n) | 0x80000001n,
    seconds: 1700000000,
    fraction: 0x80000001,
    used: true,
  });
  const zero = sample.slice();
  zero.fill(0, 34, 42);
  assert.equal(decodeOpenIgtLink(zero).header.timestamp.used, false);
});
test("protocol3 metadata preserves duplicates,unknown encodings and extended-header bytes as exact owned views", () => {
  const m = decodeOpenIgtLink(sample2);
  assert.equal(m.extended.messageId, 0x12345678);
  assert.deepEqual([...m.extended.raw.subarray(12)], [0xde, 0xad, 0xbe, 0xef]);
  assert.deepEqual(
    m.extended.metadata.map((v) => v.key),
    ["image_type", "image_type"],
  );
  assert.equal(m.extended.metadata[1].encoding, 65000);
  assert.deepEqual([...m.extended.metadata[1].valueBytes], [255, 0]);
  assert.strictEqual(m.extended.metadata[0].keyBytes.buffer, m.raw.buffer);

  const metadataHeader = m.extended.metadataHeader;
  const encoding = new DataView(metadataHeader.buffer, metadataHeader.byteOffset);
  encoding.setUint16(12, 106); // Second entry's MIBenum for UTF-8.
  m.extended.metadata[1].valueBytes.set(Uint8Array.of(0xc2, 0xb5));
  const utf8 = decodeOpenIgtLink(recheck(m.raw)).extended.metadata[1];
  assert.equal(utf8.encoding, 106);
  assert.deepEqual(utf8.valueBytes, Uint8Array.of(0xc2, 0xb5));
});
test("metadata payload sizes remain uint32 above64KiB instead of inheriting reference utility narrowing", () => {
  const m = decodeOpenIgtLink(
      wire(fixtures.vectors.find((v) => v.kind === "large-metadata")),
    ),
    entry = m.extended.metadata[0];
  assert.equal(m.extended.metadataBytes, 70005);
  assert.equal(entry.valueBytes.length, 70000);
  assert.equal(entry.valueBytes[69999], 69999 & 255);
  assert.equal(entry.encoding, 65000);
});
test("all transform floats stay in native column-triplet order,without an invented coordinate flag", () => {
  for (const f of fixtures.vectors.filter((v) => v.kind === "transform")) {
    const m = decodeOpenIgtLink(wire(f));
    assert.equal(m.kind, "transform");
    assert.deepEqual([...m.matrixColumnTriplets], f.expected);
    assert.equal(m.coordinateSystem, undefined);
  }
});
test("unknown message content and empty control envelopes are retained without executing any command", () => {
  for (const f of fixtures.vectors.filter((v) =>
    ["unknown", "empty"].includes(v.kind),
  )) {
    const m = decodeOpenIgtLink(wire(f));
    assert.equal(m.kind, "unknown");
    assert.equal(m.content.length, f.kind === "empty" ? 0 : 4);
    if (f.kind === "unknown")
      assert.deepEqual([...m.content], [0, 255, 1, 128]);
  }
});
test("CRC mismatch is fatal before image interpretation,with fixed data-free errors", () => {
  const damaged = sample.slice();
  damaged[damaged.length - 1] ^= 1;
  assert.throws(
    () => decodeOpenIgtLink(damaged),
    (e) =>
      e instanceof OpenIgtLinkError &&
      e.code === "checksum" &&
      e.message === "OpenIGTLink checksum",
  );
});
test("header uint64 sizes and unsupported versions fail before body allocation or Number precision loss", () => {
  for (const version of [0, 3, 65535]) {
    const b = sample.slice(0, 58);
    new DataView(b.buffer).setUint16(0, version);
    assert.throws(() => decodeOpenIgtLink(b), { code: "unsupported" });
  }
  const b = sample.slice(0, 58);
  new DataView(b.buffer).setBigUint64(42, 1n << 60n);
  const decoder = createOpenIgtLinkDecoder(),
    r = decoder.push(b);
  assert.equal(r.error, "capacity");
  assert.equal(decoder.stats().capacityBytes, 58);
});
test("strict ASCII/padding and exact wire length reject hidden fields,wrong body sizes or trailing frames", () => {
  const b = sample.slice();
  b[4] = 0;
  b[5] = 65;
  assert.throws(() => decodeOpenIgtLink(b), { code: "format" });
  assert.throws(
    () => decodeOpenIgtLink(sample.subarray(0, sample.length - 1)),
    { code: "truncated" },
  );
  assert.throws(() => decodeOpenIgtLink(join(sample, sample)), {
    code: "format",
  });
});
test("IMAGE body version,scalar,endian,coordinate,subvolume and payload shape are not guessed", () => {
  for (const [offset, width, value, code] of [
    [58, 2, 2, "unsupported"],
    [60, 1, 0, "format"],
    [61, 1, 9, "unsupported"],
    [62, 1, 0, "format"],
    [63, 1, 0, "format"],
    [64, 2, 0, "format"],
    [118, 2, 4, "format"],
    [124, 2, 5, "format"],
  ]) {
    const b = sample.slice(),
      v = new DataView(b.buffer);
    width === 2 ? v.setUint16(offset, value) : v.setUint8(offset, value);
    recheck(b);
    assert.throws(() => decodeOpenIgtLink(b), { code });
  }
});
test("vector components remain fully interleaved without RGB or complex magnitude interpretation", () => {
  const b = wire(images.find((v) => v.scalar === 5 && v.version === 1));
  const v = new DataView(b.buffer);
  v.setUint8(60, 2);
  v.setUint16(124, 1);
  recheck(b);
  const m = decodeOpenIgtLink(b);
  assert.equal(m.components, 2);
  assert.equal(m.valueCount, 4);
  assert.deepEqual([...openIgtPixelValues(m)], [0, 65535, 1, 32768]);
});
test("explicit pixel conversion owns its output and preserves special floating-point values and raw bits", () => {
  const b = wire(
      images.find((v) => v.scalar === 10 && v.endian === 1 && v.version === 1),
    ),
    v = new DataView(b.buffer);
  v.setUint32(130, 0x7fc00001);
  v.setFloat32(134, Infinity);
  v.setFloat32(138, -Infinity);
  recheck(b);
  const m = decodeOpenIgtLink(b),
    values = openIgtPixelValues(m);
  assert.ok(Number.isNaN(values[0]));
  assert.equal(values[1], Infinity);
  assert.equal(values[2], -Infinity);
  const raw = m.pixelBytes.slice();
  values.fill(0);
  assert.deepEqual(m.pixelBytes, raw);
});
test("nonfinite native geometry survives without pretending it is calibrated or a valid registration", () => {
  const b = sample.slice();
  new DataView(b.buffer).setFloat32(70, NaN);
  recheck(b);
  assert.ok(Number.isNaN(decodeOpenIgtLink(b).matrixColumnTriplets[0]));
});
test("v2 overlapping/short extended blocks,inconsistent metadata counts/sizes and metadata budgets fail explicitly", () => {
  for (const [offset, width, value] of [
    [58, 2, 11],
    [60, 2, 1],
    [62, 4, 0xffffffff],
  ]) {
    const b = sample2.slice(),
      v = new DataView(b.buffer);
    width === 2 ? v.setUint16(offset, value) : v.setUint32(offset, value);
    recheck(b);
    assert.throws(() => decodeOpenIgtLink(b), { code: "format" });
  }
  assert.throws(() => decodeOpenIgtLink(sample2, { maxMetadataEntries: 1 }), {
    code: "capacity",
  });
  assert.throws(() => decodeOpenIgtLink(sample2, { maxMetadataBytes: 1 }), {
    code: "capacity",
  });
});
test("every two-part split and single-byte chunks preserve exact v1/v2 packets without concatenating previous chunks", () => {
  for (const raw of [sample, sample2]) {
    for (let split = 0; split <= raw.length; split++) {
      const d = createOpenIgtLinkDecoder(),
        a = d.push(raw.subarray(0, split)),
        b = d.push(raw.subarray(split)),
        messages = [...a.messages, ...b.messages];
      assert.equal(a.status, "ok");
      assert.equal(b.status, "ok");
      assert.equal(messages.length, 1);
      assert.deepEqual(messages[0].raw, raw);
      assert.equal(d.finish().status, "ok");
    }
    const d = createOpenIgtLinkDecoder(),
      messages = [];
    for (const byte of raw)
      messages.push(...d.push(Uint8Array.of(byte)).messages);
    assert.equal(messages.length, 1);
    assert.deepEqual(messages[0].raw, raw);
  }
});
test("coalesced frames have distinct owned storage,including zero-body messages and mixed types", () => {
  const frames = [
      sample,
      wire(fixtures.vectors.find((v) => v.kind === "empty")),
      wire(fixtures.vectors.find((v) => v.kind === "transform")),
    ],
    input = join(...frames),
    d = createOpenIgtLinkDecoder(),
    r = d.push(input);
  assert.equal(r.messages.length, 3);
  input.fill(0);
  r.messages[0].raw.fill(0);
  assert.deepEqual(r.messages[1].raw, frames[1]);
  assert.deepEqual(r.messages[2].raw, frames[2]);
});
test("earlier complete messages precede a later checksum failure,and damage latches until an explicit reset", () => {
  const b = sample.slice();
  b[b.length - 1] ^= 1;
  const d = createOpenIgtLinkDecoder(),
    r = d.push(join(sample, b));
  assert.equal(r.messages.length, 1);
  assert.equal(r.error, "checksum");
  assert.equal(d.push(sample).error, "failed");
  assert.equal(d.stats().capacityBytes, 58);
  d.reset();
  assert.equal(d.push(sample).status, "ok");
});
test("chunk/body/message budgets and EOF truncation reject visibly without unbounded queues or resynchronization", () => {
  assert.equal(
    createOpenIgtLinkDecoder({ maxChunkBytes: 1 }).push(sample).error,
    "capacity",
  );
  assert.equal(
    createOpenIgtLinkDecoder({ maxBodyBytes: 1 }).push(sample.subarray(0, 58))
      .error,
    "capacity",
  );
  const r = createOpenIgtLinkDecoder({ maxMessagesPerPush: 1 }).push(
    join(sample, sample),
  );
  assert.equal(r.error, "capacity");
  assert.equal(r.messages.length, 1);
  for (const end of [1, 57, 58, sample.length - 1]) {
    const d = createOpenIgtLinkDecoder();
    d.push(sample.subarray(0, end));
    assert.equal(d.finish().error, "truncated");
    assert.equal(d.stats().capacityBytes, 58);
  }
});
test("Node Buffer slab and byte-array ownership exclude adjacent data;shared memory is rejected", () => {
  const slab = Buffer.alloc(8192, 0xaa);
  slab.set(sample, 123);
  const m = decodeOpenIgtLink(slab.subarray(123, 123 + sample.length));
  assert.equal(m.raw.buffer.byteLength, sample.length);
  slab.fill(0);
  assert.deepEqual(m.raw, sample);
  assert.throws(
    () => decodeOpenIgtLink(new Uint8Array(new SharedArrayBuffer(58))),
    { code: "input" },
  );
});
test("actual worker can decode,convert and transfer raw image/pixel buffers without imaging SDKs or network", async () => {
  const worker = new Worker(
    new URL("./fixtures/openigtlink-worker.mjs", import.meta.url),
    { workerData: sample },
  );
  try {
    const r = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
    });
    assert.deepEqual(r.raw, sample);
    assert.deepEqual([...r.pixels], images[0].expected);
    assert.ok(r.threadId > 0);
  } finally {
    await worker.terminate();
  }
});
