import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeIsmrmrdHdf5Record,
  ismrmrdHdf5Values,
  ismrmrdHdf5Trajectory,
  ismrmrdHdf5Text,
  ismrmrdHdf5Device,
  IsmrmrdHdf5Error,
} from "../dist/files/ismrmrd-hdf5.js";
import { createHealthApi } from "../dist/api/index.js";
const { vectors } = JSON.parse(
  await readFile(
    new URL("./fixtures/ismrmrd-vectors.json", import.meta.url),
    "utf8",
  ),
);
function fixture(kind, code) {
  const v = vectors.find(
      (v) =>
        v.little &&
        v.kind === kind &&
        (code === undefined || v.datatype === code),
    ),
    wire = new Uint8Array(Buffer.from(v.wire, "base64"));
  let parts,
    meta = { kind, path: "/dataset/native", index: 0 };
  if (kind === "acquisition") {
    const n = new DataView(wire.buffer).getUint16(178, true) * 3 * 4;
    parts = [
      wire.subarray(2, 342),
      wire.subarray(342, 342 + n),
      wire.subarray(342 + n),
    ];
  } else if (kind === "waveform")
    parts = [wire.subarray(2, 42), wire.subarray(42)];
  else {
    const length = Number(new DataView(wire.buffer).getBigUint64(200, true));
    parts = [
      wire.subarray(2, 200),
      wire.subarray(208, 208 + length),
      wire.subarray(208 + length),
    ];
    meta = { ...meta, dataType: code, shape: [2, 1, 1, 3] };
  }
  meta.partLengths = parts.map((v) => v.length);
  return { v, meta, body: new Uint8Array(Buffer.concat(parts)) };
}
test("all8 image datatypes preserve typed logical values and raw body sharing", () => {
  for (let code = 1; code <= 8; code++) {
    const { v, meta, body } = fixture("image", code),
      r = decodeIsmrmrdHdf5Record(meta, body);
    assert.equal(r.format, "ismrmrd-hdf5");
    assert.equal(r.kind, "image");
    assert.equal(r.header.flags, 1n << 63n);
    assert.deepEqual(Array.from(ismrmrdHdf5Values(r).values), v.values);
    assert.equal(r.data.buffer, r.raw.buffer);
    assert.equal(r.headerBytes.buffer, r.raw.buffer);
    assert.notEqual(r.raw.buffer, body.buffer);
    assert.equal(r.attributes.length, r.header.attribute_string_len);
  }
});
test("acquisition and waveform native fields,exact64bit values and trajectory remain accessible", () => {
  for (const kind of ["acquisition", "waveform"]) {
    const { v, meta, body } = fixture(kind),
      r = decodeIsmrmrdHdf5Record(meta, body);
    assert.deepEqual(Array.from(ismrmrdHdf5Values(r).values), v.values);
    assert.equal(r.header.sample_time_us, kind === "acquisition" ? 2.5 : 2500);
    if (kind === "acquisition")
      assert.deepEqual(Array.from(ismrmrdHdf5Trajectory(r)), v.trajectory);
    else assert.equal(r.header.waveform_id, 1025);
  }
});
test("explicit ownership transfer and Buffer byte offsets do not expand response bytes", () => {
  const { meta, body } = fixture("acquisition"),
    arena = Buffer.alloc(body.length + 17, 22),
    view = arena.subarray(7, 7 + body.length);
  view.set(body);
  const copied = decodeIsmrmrdHdf5Record(meta, view);
  view.fill(0);
  assert.equal(copied.header.version, 1);
  assert.equal(copied.raw[0], 1);
  const owned = decodeIsmrmrdHdf5Record(meta, body, { takeOwnership: true });
  assert.equal(owned.raw, body);
});
test("array shapes and scalar records are native file-order,not assumed image dimensions", () => {
  const b = new Uint8Array(16),
    v = new DataView(b.buffer);
  v.setFloat64(0, -1.5, true);
  v.setFloat64(8, 2.5, true);
  const r = decodeIsmrmrdHdf5Record(
    {
      kind: "array",
      path: "/dataset/a",
      index: 2,
      dataType: 6,
      shape: [2],
      partLengths: [16],
    },
    b,
  );
  assert.equal(r.kind, "array");
  assert.deepEqual(Array.from(ismrmrdHdf5Values(r).values), [-1.5, 2.5]);
});
test("malformed response lengths,shape,type/header mismatches and bad versions fail explicitly", () => {
  const { meta, body } = fixture("image", 1);
  for (const m of [
    { ...meta, partLengths: [198, 1, 12] },
    { ...meta, shape: [1, 1, 1, 6] },
    { ...meta, dataType: 2 },
  ])
    assert.throws(
      () => decodeIsmrmrdHdf5Record(m, body),
      (e) => e.code === "schema",
    );
  body[0] = 2;
  assert.throws(
    () => decodeIsmrmrdHdf5Record(meta, body),
    (e) => e instanceof IsmrmrdHdf5Error && e.code === "version",
  );
});
test("header-only responses retain typed native fields without sample or metadata bytes", () => {
  for (const kind of ["acquisition", "image", "waveform"]) {
    const { meta, body } = fixture(kind, kind === "image" ? 7 : undefined),
      n = meta.partLengths[0],
      record = decodeIsmrmrdHdf5Record(
        { ...meta, kind: kind + "-header", partLengths: [n] },
        body.subarray(0, n),
      );
    assert.equal(record.kind, kind + "-header");
    assert.equal(record.headerBytes.length, n);
    assert.equal("data" in record, false);
    assert.equal(record.header.version, 1);
  }
});
test("strict ASCII/UTF8 text decoding retains fixed padding unless explicitly stripped", () => {
  const b = new TextEncoder().encode("native λ\0"),
    record = decodeIsmrmrdHdf5Record(
      {
        kind: "text",
        path: "/dataset/xml",
        index: 0,
        encoding: "utf-8",
        partLengths: [b.length],
      },
      b,
    );
  assert.equal(ismrmrdHdf5Text(record), "native λ\0");
  assert.equal(ismrmrdHdf5Text(record, { stripFinalNuls: true }), "native λ");
  assert.throws(
    () => ismrmrdHdf5Text({ ...record, encoding: "ascii" }),
    (e) => e.code === "text",
  );
  assert.throws(
    () => ismrmrdHdf5Text({ ...record, data: Uint8Array.from([255]) }),
    (e) => e.code === "text",
  );
});
function fake() {
  const { meta, body } = fixture("acquisition");
  let closed = false,
    reads = 0;
  return {
    manifest: {
      acquisitions: { path: "/dataset/data", count: 3 },
      waveforms: null,
      images: [],
      arrays: [],
    },
    get closed() {
      return closed;
    },
    async readAcquisition(index) {
      reads++;
      return decodeIsmrmrdHdf5Record({ ...meta, index }, body);
    },
    async close() {
      closed = true;
    },
    get reads() {
      return reads;
    },
  };
}
test("common setup/getImaging/finite native-family streams and .api retain concrete results", async () => {
  const record = fake(),
    health = createHealthApi({
      scan: ismrmrdHdf5Device({ open: async () => record }),
    }),
    scan = health.device("scan");
  await scan.setup();
  const r = await scan.getImaging({ kind: "acquisition", index: 0 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.kind, "acquisition");
  assert.equal(r.raw, r.data.imaging.raw);
  const indexes = [];
  for await (const r of scan.stream("imaging", {
    kind: "acquisition",
    start: 1,
  })) {
    assert.equal(r.status, "ok");
    indexes.push(r.data.imaging.index);
  }
  assert.deepEqual(indexes, [1, 2]);
  assert.equal(scan.api.connection(), record);
  await health.close();
  assert.equal(record.closed, true);
});
test("common stream does not prefetch and rejects absent families or invalid ranges", async () => {
  const r = fake(),
    d = ismrmrdHdf5Device({ open: async () => r }),
    signal = new AbortController().signal,
    setup = await d.setup({}, { signal }),
    ctx = { signal, session: setup.session },
    it = d.streams.imaging({ kind: "acquisition" }, ctx);
  assert.equal(r.reads, 0);
  await it.next();
  assert.equal(r.reads, 1);
  await Promise.resolve();
  assert.equal(r.reads, 1);
  await it.return();
  assert.equal(r.closed, false);
  await assert.rejects(
    d.streams.imaging({ kind: "waveform" }, ctx).next(),
    (e) => e.code === "input",
  );
  await assert.rejects(
    d.streams.imaging({ kind: "acquisition", start: 3, count: 1 }, ctx).next(),
    (e) => e.code === "bounds",
  );
  await r.close();
});
