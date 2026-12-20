import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeIsmrmrdMessage,
  openIsmrmrd,
  ismrmrdValues,
  ismrmrdTrajectory,
  ismrmrdFlag,
  ismrmrdText,
  ismrmrdBlobSource,
  ismrmrdDevice,
  IsmrmrdError,
  parseIsmrmrdAcquisitionHeader,
  parseIsmrmrdImageHeader,
  parseIsmrmrdWaveformHeader,
  ismrmrdAcquisitionFlags,
  ismrmrdImageFlags,
} from "../dist/clinical/ismrmrd.js";
import { createHealthApi } from "../dist/api/index.js";
const { vectors } = JSON.parse(
  await readFile(
    new URL("./fixtures/ismrmrd-vectors.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (v) => new Uint8Array(Buffer.from(v.wire, "base64")),
  options = (v) => ({
    byteOrder: v.little ? "little" : "big",
    sizeTBytes: v.sizeTBytes ?? 8,
  });
const source = (b, chunk = 65536) => ({
  offset: 0,
  calls: 0,
  closes: 0,
  async read(max) {
    this.calls++;
    if (this.offset === b.length) return null;
    const n = Math.min(chunk, max, b.length - this.offset),
      value = b.subarray(this.offset, this.offset + n);
    this.offset += n;
    return value;
  },
  async close() {
    this.closes++;
  },
});
const rejects = (p, code) =>
    assert.rejects(p, (e) => e instanceof IsmrmrdError && e.code === code),
  throws = (f, code) =>
    assert.throws(f, (e) => e instanceof IsmrmrdError && e.code === code);
for (const little of [true, false])
  test(`all image/NDArray datatypes and both size_t widths ${little ? "LE" : "BE"}`, () => {
    for (const v of vectors.filter(
      (v) => v.little === little && ["image", "ndarray"].includes(v.kind),
    )) {
      const m = decodeIsmrmrdMessage(bytes(v), options(v));
      assert.equal(m.kind, v.kind);
      assert.deepEqual(Array.from(ismrmrdValues(m).values), v.values);
      assert.equal(ismrmrdValues(m).components, v.datatype >= 7 ? 2 : 1);
      if (m.kind === "image") {
        assert.equal(
          m.attributeLength,
          BigInt(Buffer.from(v.attributes, "base64").length),
        );
        assert.deepEqual(
          m.attributes,
          new Uint8Array(Buffer.from(v.attributes, "base64")),
        );
        assert.deepEqual(m.header.matrix_size, [3, 1, 1]);
        assert.equal(m.header.image_series_index, 7);
      } else {
        assert.equal(m.sizeTBytes, v.sizeTBytes);
        assert.equal(m.version, v.version);
        assert.deepEqual(m.dimensions, [2n, 3n]);
      }
    }
  });
for (const little of [true, false])
  test(`acquisition trajectories and all header fields ${little ? "LE" : "BE"}`, () => {
    for (const v of vectors.filter(
      (v) => v.little === little && v.kind === "acquisition",
    )) {
      const m = decodeIsmrmrdMessage(bytes(v), options(v));
      assert.equal(m.kind, "acquisition");
      const h = m.header;
      assert.equal(h.measurement_uid, 0x12345678);
      assert.equal(h.acquisition_time_stamp, 0xf1234567);
      assert.equal(h.sample_time_us, 2.5);
      assert.equal(h.discard_pre, 1);
      assert.equal(h.center_sample, 1);
      assert.equal(h.encoding_space_ref, 2);
      assert.deepEqual(h.position, [10, 20, 30]);
      assert.deepEqual(h.patient_table_position, [4, 5, 6]);
      assert.equal(h.channel_mask[15], (1n << 63n) | 15n);
      assert.deepEqual(
        Object.values(h.idx).slice(0, 9),
        [0, 1, 2, 3, 4, 5, 6, 7, 8],
      );
      assert.deepEqual(h.idx.user, [9, 10, 11, 12, 13, 14, 15, 16]);
      assert.equal(h.user_int[0], -2147483648);
      assert.deepEqual(Array.from(ismrmrdValues(m).values), v.values);
      assert.deepEqual(Array.from(ismrmrdTrajectory(m)), v.trajectory);
      assert.equal(ismrmrdFlag(h.flags, 64), true);
      assert.equal(ismrmrdFlag(h.flags, 19), true);
      assert.equal(ismrmrdFlag(h.flags, 1), false);
    }
  });
test("native waveform alignment/padding and uncalibrated custom waveforms", () => {
  for (const v of vectors.filter((v) => v.kind === "waveform")) {
    const m = decodeIsmrmrdMessage(bytes(v), options(v));
    assert.equal(m.headerRaw.length, 40);
    assert.equal(m.headerRaw[2], 0xa5);
    assert.equal(m.headerRaw[39], 0xa5);
    assert.equal(m.header.flags, 1n << 63n);
    assert.equal(m.header.time_stamp, 0xf1234567);
    assert.equal(m.header.waveform_id, 1025);
    assert.equal(m.header.sample_time_us, 2500);
    assert.deepEqual(Array.from(ismrmrdValues(m).values), v.values);
  }
});
test("all native flag positions include the latest phase stabilization and user64 bits", () => {
  assert.equal(ismrmrdAcquisitionFlags.IS_PHASE_STABILIZATION, 31);
  assert.equal(ismrmrdAcquisitionFlags.USER8, 64);
  assert.equal(ismrmrdImageFlags.USER8, 64);
  for (const position of Object.values(ismrmrdAcquisitionFlags)) {
    assert.equal(ismrmrdFlag(1n << BigInt(position - 1), position), true);
  }
  throws(() => ismrmrdFlag(1n, 0), "input");
  throws(() => ismrmrdFlag(1n, 65), "input");
});
test("NDArray zero dimensions and scalar rank0 retain exact products without C integer overflow", () => {
  const base = new Uint8Array(24),
    d = new DataView(base.buffer);
  d.setUint16(0, 1030, true);
  d.setUint16(2, 5, true);
  d.setUint16(4, 0, true);
  d.setUint16(6, 2, true);
  d.setBigUint64(8, 0n, true);
  d.setBigUint64(16, 0xffffffffffffffffn, true);
  const empty = decodeIsmrmrdMessage(base);
  assert.deepEqual(empty.dimensions, [0n, 0xffffffffffffffffn]);
  assert.equal(empty.data.length, 0);
  const scalar = new Uint8Array(12),
    v = new DataView(scalar.buffer);
  v.setUint16(0, 1030, true);
  v.setUint16(2, 5, true);
  v.setUint16(4, 0, true);
  v.setFloat32(8, 3.25, true);
  const item = decodeIsmrmrdMessage(scalar);
  assert.deepEqual(item.dimensions, []);
  assert.equal(ismrmrdValues(item).values[0], 3.25);
});
test("config filenames/text/XML retained opaque; empty text and trailing NUL decoding explicit", () => {
  for (const v of vectors.filter((v) =>
    ["config-file", "config-text", "header", "text"].includes(v.kind),
  )) {
    const m = decodeIsmrmrdMessage(bytes(v), options(v));
    assert.equal(m.kind, v.kind);
    assert.equal(
      ismrmrdText(m, { stripFinalNuls: true }),
      Buffer.from(v.text, "base64").toString().replace(/\0+$/, ""),
    );
    if (v.kind === "config-file") {
      assert.equal(m.textBytes.length, 1024);
      assert.match(ismrmrdText(m), /\0$/);
    }
    if (v.kind === "config-text") assert.match(ismrmrdText(m), /\0$/);
  }
  const bad = decodeIsmrmrdMessage(Uint8Array.from([5, 0, 1, 0, 0, 0, 255]));
  throws(() => ismrmrdText(bad), "text");
});
test("exact Buffer view ownership and typed-copy endian/NaN bit preservation", () => {
  const v = vectors.find(
      (v) => v.kind === "image" && v.datatype === 5 && !v.little,
    ),
    b = Buffer.from(v.wire, "base64"),
    arena = Buffer.alloc(b.length + 20),
    slice = arena.subarray(7, 7 + b.length);
  slice.set(b);
  const m = decodeIsmrmrdMessage(slice, options(v));
  assert.equal(m.raw.length, b.length);
  slice.fill(0);
  assert.equal(m.id, 1022);
  assert.equal(m.headerRaw.buffer, m.raw.buffer);
  const raw = m.raw.slice();
  m.data.set([0x7f, 0xc1, 0x23, 0x45]);
  const copy = ismrmrdValues(m).values;
  const dv = new DataView(copy.buffer);
  assert.equal(dv.getUint32(0, true), 0x7fc12345);
  m.data.fill(0);
  assert.equal(dv.getUint32(0, true), 0x7fc12345);
  assert.notDeepEqual(m.raw, raw);
});
test("all native header truncations,versions,unknown IDs/datatypes and extra bytes fail", () => {
  for (const [kind, size, fn] of [
    ["acquisition", 340, parseIsmrmrdAcquisitionHeader],
    ["image", 198, parseIsmrmrdImageHeader],
    ["waveform", 40, parseIsmrmrdWaveformHeader],
  ]) {
    const v = vectors.find((v) => v.kind === kind && v.little),
      b = bytes(v).subarray(2, 2 + size);
    for (let n = 0; n < size; n++)
      throws(() => fn(b.subarray(0, n)), "message");
    const bad = b.slice();
    bad[0] = 2;
    throws(() => fn(bad), "version");
  }
  throws(() => decodeIsmrmrdMessage(new Uint8Array([99, 0])), "message");
  throws(() => decodeIsmrmrdMessage(new Uint8Array([4, 0, 0])), "truncated");
  const image = bytes(vectors.find((v) => v.kind === "image" && v.little));
  image[4] = 99;
  throws(() => decodeIsmrmrdMessage(image), "datatype");
});
test("uint64 metadata prefix mismatch/overflow rejected before payload allocation", async () => {
  const b = bytes(vectors.find((v) => v.kind === "image" && v.little)),
    d = new DataView(b.buffer);
  d.setBigUint64(200, 9007199254740993n, true);
  throws(() => decodeIsmrmrdMessage(b), "bounds");
  const s = source(b.subarray(0, 208), 1),
    r = openIsmrmrd(s);
  await rejects(r.messages.next(), "bounds");
  assert.equal(s.offset, 208);
  assert.equal(s.closes, 1);
  const c = bytes(vectors.find((v) => v.kind === "image" && v.little)),
    v = new DataView(c.buffer);
  v.setBigUint64(200, v.getBigUint64(200, true) - 1n, true);
  throws(() => decodeIsmrmrdMessage(c), "message");
});
test("acquisition compression flags preserved by header parser but not falsely decoded as floats", () => {
  const b = bytes(vectors.find((v) => v.kind === "acquisition" && v.little));
  new DataView(b.buffer).setBigUint64(4, 1n << 52n, true);
  assert.equal(
    parseIsmrmrdAcquisitionHeader(b.subarray(2, 342)).flags,
    1n << 52n,
  );
  throws(() => decodeIsmrmrdMessage(b), "unsupported");
});
test("size/rank/product/metadata and source chunk ceilings reject before large allocations", async () => {
  const v = vectors.find(
      (v) => v.kind === "ndarray" && v.little && v.sizeTBytes === 8,
    ),
    b = bytes(v);
  new DataView(b.buffer).setBigUint64(8, 0xffffffffffffffffn, true);
  throws(() => decodeIsmrmrdMessage(b), "bounds");
  const c = bytes(v);
  new DataView(c.buffer).setUint16(6, 65, true);
  throws(() => decodeIsmrmrdMessage(c), "bounds");
  throws(
    () =>
      decodeIsmrmrdMessage(
        bytes(vectors.find((v) => v.kind === "image" && v.little)),
        { maxMetadataBytes: 1 },
      ),
    "bounds",
  );
  const r = openIsmrmrd(
    {
      async read() {
        return new Uint8Array(3);
      },
      async close() {},
    },
    { maxChunkBytes: 2 },
  );
  await rejects(r.messages.next(), "bounds");
});
test("every split boundary of each native packet is read correctly without prefetch", async () => {
  for (const kind of [
    "acquisition",
    "image",
    "waveform",
    "ndarray",
    "config-text",
    "close",
  ]) {
    const v = vectors.find(
        (v) =>
          v.kind === kind &&
          v.little &&
          (v.kind !== "ndarray" || v.sizeTBytes === 8),
      ),
      b = bytes(v);
    for (let split = 1; split < b.length; split++) {
      let at = 0,
        calls = 0;
      const s = {
          async read() {
            calls++;
            const chunk =
              at === 0
                ? b.subarray(0, split)
                : at === split
                  ? b.subarray(split)
                  : null;
            at = at === 0 ? split : b.length;
            return chunk;
          },
          async close() {},
        },
        r = openIsmrmrd(s);
      assert.equal(calls, 0);
      const item = await r.messages.next();
      assert.equal(item.value.kind, kind);
      assert.equal(calls, 2);
      await r.close();
    }
  }
});
test("sequential mixed session respects byte/message order and closes on protocol CLOSE", async () => {
  const chosen = [
      "header",
      "acquisition",
      "waveform",
      "image",
      "ndarray",
      "close",
    ].map((kind) =>
      vectors.find(
        (v) =>
          v.kind === kind &&
          v.little &&
          (kind !== "ndarray" || v.sizeTBytes === 8),
      ),
    ),
    wire = new Uint8Array(
      Buffer.concat(chosen.map((v) => Buffer.from(v.wire, "base64"))),
    ),
    s = source(wire, 11),
    r = openIsmrmrd(s),
    kinds = [];
  for await (const m of r.messages) kinds.push(m.kind);
  assert.deepEqual(
    kinds,
    chosen.map((v) => v.kind),
  );
  assert.equal(r.closed, true);
  assert.equal(s.closes, 1);
  assert.equal(r.stats().messages, 6);
});
test("strict unmarked EOF,truncated ID/header/payload and buffered trailing records fail closed", async () => {
  for (const b of [
    new Uint8Array(),
    new Uint8Array([4]),
    bytes(vectors.find((v) => v.kind === "acquisition" && v.little)).subarray(
      0,
      -1,
    ),
  ]) {
    const s = source(b, 5),
      r = openIsmrmrd(s);
    await rejects(r.messages.next(), "truncated");
    assert.equal(s.closes, 1);
  }
  const r = openIsmrmrd(source(new Uint8Array([4, 0, 4, 0])));
  await rejects(r.messages.next(), "message");
  const eof = openIsmrmrd(source(new Uint8Array()), { allowEof: true });
  assert.equal((await eof.messages.next()).done, true);
});
test("one pending next; abort/close fences late source responses and clears held bytes", async () => {
  let reply;
  const s = {
      closes: 0,
      read() {
        return new Promise((resolve) => (reply = resolve));
      },
      async close() {
        this.closes++;
      },
    },
    a = new AbortController(),
    r = openIsmrmrd(s, { signal: a.signal }),
    pending = r.messages.next();
  await rejects(r.messages.next(), "busy");
  a.abort();
  reply(new Uint8Array([4, 0]));
  await rejects(pending, "aborted");
  assert.equal(s.closes, 1);
  assert.equal(r.stats().bufferedBytes, 0);
  await r.close();
});
test("return() closes source; consumer pauses retain only a bounded tail and do not read ahead", async () => {
  const v = vectors.find((v) => v.kind === "text" && v.little),
    b = new Uint8Array(
      Buffer.concat([
        Buffer.from(v.wire, "base64"),
        Buffer.from(v.wire, "base64"),
        Buffer.from([4, 0]),
      ]),
    ),
    s = source(b),
    r = openIsmrmrd(s);
  await r.messages.next();
  const calls = s.calls;
  await Promise.resolve();
  assert.equal(s.calls, calls);
  assert.ok(r.stats().bufferedBytes <= 65536);
  await r.messages.return();
  assert.equal(s.closes, 1);
  assert.equal(r.stats().bufferedBytes, 0);
});
test("Blob source and common getImaging/stream/.api keep the native mixed data", async () => {
  const chosen = ["header", "acquisition", "waveform", "image", "close"].map(
      (kind) => vectors.find((v) => v.kind === kind && v.little),
    ),
    file = new Blob(chosen.map((v) => Buffer.from(v.wire, "base64"))),
    health = createHealthApi({
      scan: ismrmrdDevice({
        open: async (_input, signal) =>
          openIsmrmrd(ismrmrdBlobSource(file), { signal }),
      }),
    }),
    scan = health.device("scan");
  await scan.setup({});
  const first = await scan.getImaging();
  assert.equal(first.status, "ok");
  assert.equal(first.data.imaging.kind, "header");
  assert.equal(first.data.imaging, first.raw);
  const kinds = [];
  for await (const r of scan.stream("imaging")) {
    assert.equal(r.status, "ok");
    kinds.push(r.data.imaging.kind);
  }
  assert.deepEqual(kinds, ["acquisition", "waveform", "image", "close"]);
  assert.equal(scan.api.connection().closed, true);
  await scan.disconnect();
});
