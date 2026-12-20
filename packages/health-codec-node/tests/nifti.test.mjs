import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readFile,
  mkdtemp,
  writeFile,
  unlink,
  rmdir,
  open,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { openNiftiFile, niftiDevice } from "../src/nifti.mjs";
import { niftiValues } from "health-codec/files/nifti";
import { createHealthApi } from "health-codec/api";
const vectors = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/nifti-vectors.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
async function fixture(
  t,
  v = vectors.find((v) => v.version === 2 && !v.little && v.datatype === 1024),
) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-nifti-")),
    paths = [],
    put = async (name, b) => {
      const p = join(dir, name);
      paths.push(p);
      await writeFile(p, b);
      return p;
    };
  t.after(async () => {
    for (const p of paths) await unlink(p).catch(() => {});
    await rmdir(dir);
  });
  return {
    v,
    dir,
    put,
    wire: Buffer.concat([
      Buffer.from(v.header, "base64"),
      Buffer.from(v.pixels, "base64"),
    ]),
  };
}
async function recording(t, input) {
  const r = await openNiftiFile(input);
  t.after(() => r.close());
  return r;
}
const rejects = (p, code) =>
  assert.rejects(p, (e) => e.code === code && !/[A-Z]:\\/.test(e.message));
test("real owned worker reads both versions/endians; exact bigint arrays and transferred blocks", async (t) => {
  const f = await fixture(t);
  for (const v of vectors.filter((v) => v.datatype === 1024)) {
    const path = await f.put(
        v.id.replace(/[<>]/g, "_") + ".nii",
        Buffer.concat([
          Buffer.from(v.header, "base64"),
          Buffer.from(v.pixels, "base64"),
        ]),
      ),
      r = await recording(t, { path });
    const b = await r.readVoxels({ count: 8 });
    assert.deepEqual(Array.from(niftiValues(b).values, String), v.values);
    assert.equal(r.manifest.header.storage, "single");
    await r.close();
    assert.equal(r.closed, true);
    await rejects(r.readVoxels({ count: 1 }), "closed");
  }
});
test("explicit gzip produces the same native data and rejects bad/truncated streams", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii.gz", gzipSync(f.wire)),
    r = await recording(t, { path, compression: "gzip" });
  assert.deepEqual(
    (await r.readVoxels({ count: 8 })).raw,
    new Uint8Array(Buffer.from(f.v.pixels, "base64")),
  );
  await r.close();
  await rejects(
    openNiftiFile({
      path,
      compression: "gzip",
      maxInflatedBytes: f.wire.length - 1,
    }),
    "bounds",
  );
  const bad = await f.put("bad.gz", Buffer.from("bad gzip"));
  await rejects(
    openNiftiFile({ path: bad, compression: "gzip" }),
    "compression",
  );
  const trunc = await f.put("truncated.gz", gzipSync(f.wire).subarray(0, -5));
  await rejects(
    openNiftiFile({ path: trunc, compression: "gzip" }),
    "compression",
  );
  await rejects(openNiftiFile({ path }), "header");
});
test("paired files require explicit authorized image path; compressed pair supported independently", async (t) => {
  const f = await fixture(
      t,
      vectors.find((v) => v.version === 1 && v.little && v.datatype === 4),
    ),
    h = Buffer.from(f.v.header, "base64");
  h[345] = 105;
  h.writeFloatLE(0, 108);
  const path = await f.put("scan.hdr", h),
    imagePath = await f.put(
      "scan.img.gz",
      gzipSync(Buffer.from(f.v.pixels, "base64")),
    );
  await rejects(openNiftiFile({ path }), "input");
  const r = await recording(t, { path, imagePath, imageCompression: "gzip" });
  assert.equal(niftiValues(await r.readVoxels({ count: 8 })).values[0], -2);
  await r.close();
});
test("regular-file, file-size, metadata and block ceilings are enforced before reads", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire);
  await rejects(openNiftiFile({ path, maxFileBytes: 10 }), "bounds");
  await rejects(openNiftiFile({ path, maxHeaderBytes: 540 }), "bounds");
  await rejects(openNiftiFile({ path: f.dir }), "bounds");
  const r = await recording(t, { path, maxReadBytes: 8 });
  await rejects(r.readVoxels({ count: 2 }), "bounds");
  assert.equal((await r.readVoxels({ count: 1 })).raw.length, 8);
});
test("one pending worker read; close fences pending reply and releases file", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire),
    r = await recording(t, { path });
  const p = r.readVoxels({ count: 8 });
  const guarded = rejects(p, "closed");
  await rejects(r.readVoxels({ count: 1 }), "busy");
  await r.close();
  await guarded;
  await r.close();
  const file = await open(path, "r+");
  await file.close();
});
test("abort during initialization, active read and paused recording releases worker", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire),
    pre = new AbortController();
  pre.abort();
  await rejects(openNiftiFile({ path, signal: pre.signal }), "aborted");
  const init = new AbortController(),
    p = openNiftiFile({ path, signal: init.signal });
  init.abort();
  await rejects(p, "aborted");
  const a = new AbortController(),
    r = await recording(t, { path, signal: a.signal }),
    read = r.readVoxels({ count: 1 });
  const done = rejects(read, "aborted");
  a.abort();
  await done;
  assert.equal(r.closed, true);
  await r.close();
  const b = new AbortController(),
    paused = await recording(t, { path, signal: b.signal });
  b.abort();
  await paused.close();
  assert.equal(paused.closed, true);
});
test("initialization deadline terminates worker; missing paths expose only sanitized code", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire);
  await rejects(openNiftiFile({ path, timeoutMs: 1 }), "timeout");
  await rejects(
    openNiftiFile({ path: join(f.dir, "missing-private-path.nii") }),
    "io",
  );
});
test("plain sparse volume reads tail range without whole-file buffering", async (t) => {
  const f = await fixture(
      t,
      vectors.find((v) => v.version === 2 && v.little && v.datatype === 2),
    ),
    h = Buffer.from(f.v.header, "base64"),
    n = 268435456;
  h.writeBigInt64LE(BigInt(n), 24);
  h.writeBigInt64LE(1n, 32);
  h.writeBigInt64LE(1n, 48);
  const path = await f.put("large.nii", h),
    file = await open(path, "r+");
  await file.truncate(h.length + n);
  await file.write(Buffer.from([19, 23]), 0, 2, h.length + n - 2);
  await file.close();
  const r = await recording(t, { path, maxReadBytes: 2 });
  assert.equal(r.manifest.header.voxelCount, BigInt(n));
  assert.deepEqual(
    Array.from((await r.readVoxels({ start: BigInt(n - 2), count: 2 })).raw),
    [19, 23],
  );
  await r.close();
});
test("common worker-backed setup/getImaging/stream/.api workflow", async (t) => {
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire),
    health = createHealthApi({ mri: niftiDevice({ batchVoxels: 3 }) }),
    mri = health.device("mri");
  t.after(() => mri.disconnect());
  await mri.setup({ path });
  const r = await mri.getImaging({ count: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.count, 2);
  assert.equal(r.raw, r.data.imaging);
  let sum = 0;
  for await (const b of mri.stream("imaging")) {
    assert.equal(b.status, "ok");
    sum += b.data.imaging.count;
  }
  assert.equal(sum, 8);
  assert.equal(mri.api.connection().manifest.header.version, 2);
  await mri.disconnect();
});
test("path, options and request validation does not clone caller extras", async (t) => {
  for (const input of [
    { path: "relative.nii" },
    { path: "https://example.invalid/scan.nii" },
    { path: "C:/bad\0.nii" },
    { path: "C:/scan.nii", compression: "zip" },
    { path: "C:/scan.nii", imageCompression: "gzip" },
  ])
    await rejects(openNiftiFile(input), "input");
  const f = await fixture(t),
    path = await f.put("scan.nii", f.wire),
    r = await recording(t, { path });
  await rejects(r.readVoxels({ count: 1, start: 0 }), "input");
  const b = await r.readVoxels({
    count: 1,
    ignored: () => {
      throw Error("never cloned");
    },
  });
  assert.equal(b.count, 1);
});
