import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  openNifti,
  parseNiftiHeader,
  niftiValues,
  niftiScaledValues,
  niftiAffine,
  niftiVoxelIndex,
  NiftiError,
  niftiDevice,
  niftiBlobSource,
} from "../dist/files/nifti.js";
import { createHealthApi } from "../dist/api/index.js";
const vectors = JSON.parse(
  await readFile(
    new URL("./fixtures/nifti-vectors.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (v) =>
  new Uint8Array(
    Buffer.concat([
      Buffer.from(v.header, "base64"),
      Buffer.from(v.pixels, "base64"),
    ]),
  );
const source = (b) => ({
  size: b.length,
  calls: [],
  closes: 0,
  async read(o, n) {
    this.calls.push([o, n]);
    return b.subarray(o, o + n);
  },
  async close() {
    this.closes++;
  },
});
const rejected = (promise, code) =>
  assert.rejects(promise, (e) => e instanceof NiftiError && e.code === code);
for (const version of [1, 2])
  for (const little of [true, false])
    test(`all 16 native datatypes NIfTI-${version} ${little ? "LE" : "BE"}`, async () => {
      for (const v of vectors.filter(
        (v) => v.version === version && v.little === little,
      )) {
        const b = bytes(v),
          s = source(b),
          r = await openNifti(s),
          h = r.manifest.header;
        assert.equal(h.version, version);
        assert.equal(h.littleEndian, little);
        assert.equal(h.voxelCount, 8n);
        assert.deepEqual(h.shape, [2n, 2n, 1n, 2n]);
        assert.deepEqual(h.intent.parameters, [1, 2, 3]);
        assert.equal(h.intent.code, 1001);
        assert.equal(h.units, 10);
        assert.equal(h.timeOffset, 5);
        assert.equal(h.pixdim[4], 2.5);
        assert.equal(h.dimInfo, 57);
        assert.equal(h.description, "synthetic");
        assert.equal(r.manifest.extensions.length, 2);
        assert.equal(r.manifest.extensions[1].code, 1234);
        assert.equal(
          Buffer.from(r.manifest.extensions[1].raw).toString(),
          "opaque!!",
        );
        const full = await r.readVoxels({ count: 8 });
        assert.deepEqual(
          full.raw,
          new Uint8Array(Buffer.from(v.pixels, "base64")),
        );
        if ([1536, 2048].includes(v.datatype))
          assert.throws(
            () => niftiValues(full),
            (e) => e.code === "unsupported",
          );
        else {
          const decoded = niftiValues(full);
          assert.equal(decoded.components, v.components);
          assert.deepEqual(
            Array.from(decoded.values, (x) =>
              typeof x === "bigint" ? String(x) : x,
            ),
            v.values,
          );
        }
        const subset = await r.readVoxels({ start: 2n, count: 3 });
        assert.deepEqual(
          subset.raw,
          full.raw.slice((2 * h.bitpix) / 8, (5 * h.bitpix) / 8),
        );
        assert.ok(
          s.calls.slice(0, 3).every(([o, n]) => o + n <= Number(h.dataOffset)),
          "metadata does not read voxels",
        );
        await r.close();
        await r.close();
        assert.equal(s.closes, 1);
        await rejected(r.readVoxels({ count: 1 }), "closed");
      }
    });
test("both versions/endians support explicit paired header and image offsets", async () => {
  for (const v of vectors.filter((v) => v.datatype === 4)) {
    const h = new Uint8Array(Buffer.from(v.header, "base64")),
      d = new DataView(h.buffer),
      size = v.version === 1 ? 348 : 540;
    h[v.version === 1 ? 345 : 5] = 105;
    if (v.version === 1) d.setFloat32(108, 6, v.little);
    else d.setBigInt64(168, 6n, v.little);
    const image = source(
        new Uint8Array(
          Buffer.concat([Buffer.alloc(6, 77), Buffer.from(v.pixels, "base64")]),
        ),
      ),
      header = source(h),
      r = await openNifti(header, { image });
    assert.equal(r.manifest.header.storage, "pair");
    assert.equal(niftiValues(await r.readVoxels({ count: 8 })).values[0], -2);
    await r.close();
    assert.equal(image.closes, 1);
    assert.equal(header.closes, 1);
    await rejected(openNifti(source(h)), "input");
    const bare = source(h.slice(0, size)),
      r2 = await openNifti(bare, {
        image: source(
          new Uint8Array(
            Buffer.concat([Buffer.alloc(6), Buffer.from(v.pixels, "base64")]),
          ),
        ),
      });
    assert.equal(r2.manifest.extensions.length, 0);
    await r2.close();
  }
});
test("explicit qform/sform, qfac and exact x-fastest indices remain distinct", () => {
  for (const v of vectors.filter((v) => v.datatype === 4)) {
    const h = parseNiftiHeader(bytes(v));
    assert.deepEqual(
      niftiAffine(h, "qform").map((x) => (x === 0 ? 0 : x)),
      [2, 0, 0, 10, 0, 3, 0, 20, 0, 0, -4, 30, 0, 0, 0, 1],
    );
    assert.deepEqual(
      niftiAffine(h, "sform"),
      [2, 0, 0, 40, 0, 3, 0, 50, 0, 0, 4, 60, 0, 0, 0, 1],
    );
    assert.equal(niftiVoxelIndex(h, [1n, 1n, 0n, 1n]), 7n);
    assert.throws(
      () => niftiAffine({ ...h, qform: { ...h.qform, code: 0 } }, "qform"),
      (e) => e.code === "geometry",
    );
    assert.throws(
      () => niftiAffine({ ...h, pixdim: [1, -1, 2, 3] }, "qform"),
      (e) => e.code === "geometry",
    );
    assert.throws(
      () => niftiVoxelIndex(h, [2n, 0n, 0n, 0n]),
      (e) => e.code === "bounds",
    );
    const rot = niftiAffine(
      { ...h, qform: { ...h.qform, quaternion: [0, 0, 2] } },
      "qform",
    );
    assert.deepEqual(
      rot.map((x) => (x === 0 ? 0 : x)),
      [-2, 0, 0, 10, 0, -3, 0, 20, 0, 0, -4, 30, 0, 0, 0, 1],
    );
  }
});
test("scaling is explicit, zero disables intercept and invalid coefficients are rejected", async () => {
  for (const code of [4, 32, 1792]) {
    const v = vectors.find((v) => v.datatype === code),
      r = await openNifti(source(bytes(v))),
      b = await r.readVoxels({ count: 8 }),
      h = r.manifest.header;
    const native = niftiValues(b).values;
    assert.deepEqual(
      Array.from(niftiScaledValues(b, h)),
      Array.from(native, (x) => x * 2 + 10),
    );
    assert.deepEqual(
      Array.from(
        niftiScaledValues(b, { ...h, scaling: { slope: 0, intercept: NaN } }),
      ),
      Array.from(native),
    );
    assert.throws(
      () =>
        niftiScaledValues(b, { ...h, scaling: { slope: NaN, intercept: 1 } }),
      (e) => e.code === "scaling",
    );
    await r.close();
  }
  for (const code of [128, 2304, 1024, 1280]) {
    const r = await openNifti(
        source(bytes(vectors.find((v) => v.datatype === code))),
      ),
      block = await r.readVoxels({ count: 8 });
    assert.throws(
      () => niftiScaledValues(block, r.manifest.header),
      (e) => e.code === "unsupported",
    );
    await r.close();
  }
});
test("File/Blob source reads native slices and fences closed/aborted operations", async () => {
  const file = new Blob([bytes(vectors[0])]),
    s = niftiBlobSource(file),
    r = await openNifti(s);
  assert.equal((await r.readVoxels({ start: 7n, count: 1 })).raw[0], 8);
  await r.close();
  await rejected(s.read(0, 1), "closed");
  const a = new AbortController();
  a.abort();
  await rejected(niftiBlobSource(file).read(0, 1, a.signal), "aborted");
});
test("typed copies preserve noncanonical NaN payloads and signed zero across endian swap", () => {
  const raw = Uint8Array.from([0x7f, 0xc1, 0x23, 0x45, 0x80, 0, 0, 0]),
    datatype = parseNiftiHeader(
      bytes(vectors.find((v) => v.datatype === 16)),
    ).datatype;
  const b = {
      format: "nifti",
      start: 0n,
      count: 2,
      datatype,
      littleEndian: false,
      raw,
    },
    copy = niftiValues(b).values,
    view = new DataView(copy.buffer);
  assert.equal(view.getUint32(0, true), 0x7fc12345);
  assert.equal(Object.is(copy[1], -0), true);
  assert.deepEqual(Array.from(raw), [0x7f, 0xc1, 0x23, 0x45, 0x80, 0, 0, 0]);
});
test("raw header and block ownership are independent of caller/source buffers", async () => {
  const b = bytes(vectors[0]),
    s = source(b),
    r = await openNifti(s),
    h = r.manifest.header;
  const block = await r.readVoxels({ count: 1 });
  const original = block.raw[0];
  b[Number(h.dataOffset)] = 99;
  assert.equal(block.raw[0], original);
  r.manifest.headerBytes[0] = 0;
  assert.equal(h.raw[0], 92);
  await r.close();
});
test("Node Buffer slices are copied with their exact byte offset, never aliased or expanded to the arena", async () => {
  const original = bytes(vectors.find((v) => v.datatype === 4)),
    arena = Buffer.alloc(original.length + 17, 91),
    view = arena.subarray(7, 7 + original.length);
  view.set(original);
  const header = parseNiftiHeader(view);
  assert.equal(header.version, 1);
  const r = await openNifti(source(view)),
    b = await r.readVoxels({ count: 8 });
  const wrapped = { ...b, raw: Buffer.from(b.raw) },
    typed = niftiValues(wrapped);
  assert.equal(typed.values.length, 8);
  assert.equal(typed.values[0], -2);
  view[0] = 0;
  wrapped.raw[0] = 0;
  assert.equal(header.raw[0], 92);
  assert.equal(r.manifest.header.raw[0], 92);
  assert.equal(typed.values[0], -2);
  await r.close();
});
test("all truncated headers and wrong magic fail without Analyze guessing", () => {
  for (const version of [1, 2]) {
    const b = bytes(vectors.find((v) => v.version === version));
    for (let n = 0; n < (version === 1 ? 348 : 540); n++)
      assert.throws(
        () => parseNiftiHeader(b.slice(0, n)),
        (e) => e.code === "header",
      );
    b[version === 1 ? 344 : 4] = 0;
    assert.throws(
      () => parseNiftiHeader(b),
      (e) => e.code === "header",
    );
  }
});
test("NIfTI-2 int64 dimensions stay exact; unsafe file positions rejected before voxel I/O", async () => {
  const b = bytes(vectors.find((v) => v.version === 2)),
    d = new DataView(b.buffer);
  d.setBigInt64(24, 9007199254740993n, true);
  assert.equal(parseNiftiHeader(b).shape[0], 9007199254740993n);
  const s = source(b);
  await rejected(openNifti(s), "bounds");
  assert.equal(s.calls.length, 2);
  assert.equal(s.closes, 1);
});
test("invalid dimensions, datatype, bitpix and offsets are rejected", () => {
  const base = bytes(vectors[0]);
  for (const [offset, value, kind] of [
    [40, 0, "h"],
    [42, 0, "h"],
    [70, 1, "h"],
    [72, 99, "h"],
    [108, 1.5, "f"],
    [108, NaN, "f"],
    [108, 348, "f"],
  ]) {
    const b = base.slice(),
      d = new DataView(b.buffer);
    kind === "f"
      ? d.setFloat32(offset, value, true)
      : d.setInt16(offset, value, true);
    assert.throws(
      () => parseNiftiHeader(b),
      (e) => e instanceof NiftiError,
    );
  }
});
test("malformed extensions, strict flags and configured metadata ceilings fail closed", async () => {
  const base = bytes(vectors[0]);
  for (const mutate of [
    (b) => (b[348] = 2),
    (b) => (b[349] = 1),
    (b) => new DataView(b.buffer).setInt32(352, 15, true),
    (b) => new DataView(b.buffer).setInt32(352, 999999, true),
    (b) => new DataView(b.buffer).setInt32(356, -1, true),
  ]) {
    const b = base.slice();
    mutate(b);
    const s = source(b);
    await rejected(openNifti(s), "extensions");
    assert.equal(s.closes, 1);
  }
  await rejected(openNifti(source(base), { maxExtensions: 1 }), "extensions");
  await rejected(openNifti(source(base), { maxHeaderBytes: 350 }), "bounds");
});
test("truncated images and short reads fail; no automatic sibling/image lookup", async () => {
  const base = bytes(vectors[0]);
  await rejected(openNifti(source(base.slice(0, -1))), "bounds");
  const s = source(base);
  s.read = async () => new Uint8Array(0);
  await rejected(openNifti(s), "io");
  assert.equal(s.closes, 1);
  await rejected(openNifti(source(base), { image: source(base) }), "input");
});
test("range limits, zero-length EOF reads and invalid request types", async () => {
  const r = await openNifti(source(bytes(vectors[0])), { maxReadBytes: 2 });
  await rejected(r.readVoxels({ count: 3 }), "bounds");
  await rejected(r.readVoxels({ start: 8n, count: 1 }), "bounds");
  await rejected(r.readVoxels({ start: 1, count: 1 }), "input");
  await rejected(r.readVoxels({ count: -1 }), "input");
  assert.equal((await r.readVoxels({ start: 8n, count: 0 })).raw.length, 0);
  await r.close();
});
test("one pending read, cancellation closes owned source and fences late replies", async () => {
  const s = source(bytes(vectors[0])),
    a = new AbortController(),
    r = await openNifti(s, { signal: a.signal });
  let finish;
  s.read = () => new Promise((resolve) => (finish = resolve));
  const pending = r.readVoxels({ count: 1 });
  await rejected(r.readVoxels({ count: 1 }), "busy");
  a.abort();
  finish(new Uint8Array(1));
  await rejected(pending, "aborted");
  assert.equal(s.closes, 1);
  assert.equal(r.closed, true);
  const pre = new AbortController();
  pre.abort();
  const t = source(bytes(vectors[0]));
  await rejected(openNifti(t, { signal: pre.signal }), "aborted");
  assert.equal(t.calls.length, 0);
  assert.equal(t.closes, 1);
});
test("common typed workflow uses finite demand-driven imaging batches and native .api", async () => {
  const s = source(bytes(vectors[0])),
    health = createHealthApi({
      scan: niftiDevice({
        open: (_input, signal) => openNifti(s, { signal }),
        batchVoxels: 3,
      }),
    }),
    scan = health.device("scan");
  await scan.setup({});
  const r = await scan.getImaging({ count: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging, r.raw);
  assert.equal(scan.api.connection().manifest.header.version, 1);
  let total = 0,
    batches = 0;
  for await (const block of scan.stream("imaging")) {
    assert.equal(block.status, "ok");
    total += block.data.imaging.count;
    batches++;
  }
  assert.equal(total, 8);
  assert.equal(batches, 3);
  await scan.disconnect();
  assert.equal(s.closes, 1);
});
test("a paused common imaging stream does not prefetch and abort closes its recording", async () => {
  const s = source(bytes(vectors[0])),
    controller = new AbortController(),
    definition = niftiDevice({
      open: (_input, signal) => openNifti(s, { signal }),
      batchVoxels: 2,
    });
  const setup = await definition.setup(
      {},
      { signal: new AbortController().signal },
    ),
    context = { session: setup.session, signal: controller.signal },
    iterator = definition.streams.imaging(undefined, context);
  assert.equal((await iterator.next()).value.data.count, 2);
  const reads = s.calls.length;
  await Promise.resolve();
  assert.equal(s.calls.length, reads);
  controller.abort();
  assert.equal(setup.session.closed, true);
  await iterator.return();
  assert.equal(s.closes, 1);
});
