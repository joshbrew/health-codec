import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtemp,
  readdir,
  unlink,
  rmdir,
  copyFile,
  readFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import {
  openIsmrmrdHdf5File,
  ismrmrdHdf5Device,
  ismrmrdHdf5Requirements,
} from "../src/ismrmrd-hdf5.mjs";
import {
  ismrmrdHdf5Values,
  ismrmrdHdf5Trajectory,
  ismrmrdHdf5Text,
  IsmrmrdHdf5Error,
} from "health-codec/files/ismrmrd-hdf5";
import { createHealthApi } from "health-codec/api";
const python =
  process.env.HEALTH_CODEC_TEST_PYTHON ??
  (process.platform === "win32" ? "python" : "python3");
let directory;
const { vectors } = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/ismrmrd-vectors.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
before(async () => {
  directory = await mkdtemp(join(tmpdir(), "health-codec-mrd-hdf5-"));
  execFileSync(
    python,
    [
      fileURLToPath(
        new URL("./create-ismrmrd-hdf5-fixtures.py", import.meta.url),
      ),
      directory,
    ],
    { stdio: "pipe" },
  );
});
after(async () => {
  for (const name of await readdir(directory))
    await unlink(join(directory, name));
  await rmdir(directory);
});
const rejects = (promise, code) =>
  assert.rejects(
    promise,
    (e) =>
      e instanceof IsmrmrdHdf5Error &&
      e.code === code &&
      !/[A-Z]:\\|private-missing/.test(e.message),
  );
async function open(t, name = "little", options = {}) {
  const r = await openIsmrmrdHdf5File({
    path: join(directory, name + ".h5"),
    pythonPath: python,
    ...options,
  });
  t.after(() => r.close());
  return r;
}
for (const endian of ["little", "big"])
  test(`actual HDF5 ${endian} acquisitions,waveforms,all8 images and arrays`, async (t) => {
    const r = await open(t, endian),
      m = r.manifest;
    assert.equal(m.images.length, 8);
    assert.equal(m.acquisitions.count, 3);
    assert.equal(m.waveforms.count, 2);
    assert.equal(m.backend.dynamicPlugins, false);
    for (let i = 0; i < 3; i++) {
      const a = await r.readAcquisition(i),
        v = vectors.filter((v) => v.little && v.kind === "acquisition")[i];
      assert.deepEqual(Array.from(ismrmrdHdf5Values(a).values), v.values);
      assert.deepEqual(Array.from(ismrmrdHdf5Trajectory(a)), v.trajectory);
      assert.equal(a.header.channel_mask[15], (1n << 63n) | 15n);
      assert.equal(a.header.idx.user[7], 16);
    }
    const w = await r.readWaveform(1);
    assert.deepEqual(
      Array.from(ismrmrdHdf5Values(w).values),
      [0, 1, 4294967295, 4, 5, 6],
    );
    assert.equal(w.header.flags, 1n << 63n);
    assert.equal(
      w.headerBytes[2],
      0,
      "response padding is canonical,not file memory",
    );
    for (let code = 1; code <= 8; code++) {
      const image = await r.readImage("/dataset/image_" + code, 1),
        v = vectors.find(
          (v) => v.little && v.kind === "image" && v.datatype === code,
        );
      assert.deepEqual(Array.from(ismrmrdHdf5Values(image).values), v.values);
      assert.deepEqual(image.shape, [2, 1, 1, 3]);
      assert.equal(image.data.buffer, image.raw.buffer);
    }
    const array = await r.readArray("/dataset/array_extra", 1);
    assert.deepEqual(array.shape, [2, 3]);
    assert.deepEqual(
      Array.from(ismrmrdHdf5Values(array).values),
      [6, 7, 8, 9, 10, 11],
    );
    const scalar = await r.readArray("/dataset/array_scalar", 1);
    assert.deepEqual(scalar.shape, []);
    assert.equal(ismrmrdHdf5Values(scalar).values[0], 4.5);
    assert.equal(
      ismrmrdHdf5Text(await r.readText("/dataset/xml")),
      "<ismrmrdHeader>synthetic λ</ismrmrdHeader>",
    );
    const config = await r.readText("/dataset/config_file");
    assert.equal(config.data.length, 32);
    assert.equal(
      ismrmrdHdf5Text(config, { stripFinalNuls: true }),
      "../never-open-this.xml",
    );
  });
test("native VLEN allocator rejects actual oversized records before allocating beyond budget and recovers", async (t) => {
  const r = await open(t, "vlen-large", { maxReadBytes: 80 });
  for (let i = 0; i < 8; i++) await rejects(r.readAcquisition(0), "bounds");
  const stats = await r.stats();
  assert.ok(stats.deniedVlenAllocations >= 8);
  assert.ok(stats.peakVlenBytes <= 80);
  const good = await r.readAcquisition(1);
  assert.equal(good.data.length, 48);
  assert.equal(r.closed, false);
});
test("short actual VLEN data and mismatched native image header fail schema without losing the child", async (t) => {
  const r = await open(t, "vlen-short");
  await rejects(r.readAcquisition(0), "schema");
  assert.equal((await r.readAcquisition(1)).kind, "acquisition");
  const bad = await open(t, "image-shape");
  await rejects(bad.readImage("/dataset/image_1", 0), "schema");
});
test("metadata VLEN allocations have their own byte ceiling", async (t) => {
  const r = await open(t, "large-text", { maxMetadataBytes: 32 });
  await rejects(r.readText("/dataset/xml"), "bounds");
  assert.ok((await r.stats()).deniedVlenAllocations >= 1);
  assert.equal((await r.readAcquisition(0)).data.length, 48);
});
test("symbolic/external links,external raw storage and virtual datasets are rejected", async () => {
  for (const name of ["soft", "external", "raw-external", "virtual"])
    await rejects(
      openIsmrmrdHdf5File({
        path: join(directory, name + ".h5"),
        pythonPath: python,
      }),
      "unsupported",
    );
});
test("group ambiguity requires explicit selection;file/catalog/chunk budgets apply before data reads", async (t) => {
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "ambiguous.h5"),
      pythonPath: python,
    }),
    "ambiguous-group",
  );
  const selected = await open(t, "ambiguous", { group: "/dataset" });
  assert.equal(selected.manifest.availableGroups.length, 2);
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
      maxFileBytes: 1,
    }),
    "bounds",
  );
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
      maxEntries: 2,
    }),
    "bounds",
  );
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
      maxChunkBytes: 8,
    }),
    "bounds",
  );
});
test("unknown versions,compression profiles and invalid record selectors fail explicitly", async (t) => {
  const version = await open(t, "version");
  await rejects(version.readAcquisition(0), "version");
  const compressed = await open(t, "compressed");
  await rejects(compressed.readAcquisition(0), "unsupported");
  const r = await open(t);
  await rejects(r.readAcquisition(-1), "input");
  await rejects(r.readAcquisition(3), "bounds");
  await rejects(r.readImage("/other/image", 0), "input");
  await rejects(r.readText("/dataset/../secret"), "input");
});
test("one pending request;close fences late payloads and completes child/file cleanup", async (t) => {
  const path = join(directory, "owned-copy.h5");
  await copyFile(join(directory, "little.h5"), path);
  const r = await openIsmrmrdHdf5File({ path, pythonPath: python }),
    p = r.readAcquisition(0),
    guard = rejects(p, "closed");
  await rejects(r.readAcquisition(1), "busy");
  await r.close();
  await guard;
  await r.close();
  await unlink(path);
  await rejects(r.stats(), "closed");
});
test("abort before/during initialization and active/paused requests closes the process", async (t) => {
  const pre = new AbortController();
  pre.abort();
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      signal: pre.signal,
    }),
    "aborted",
  );
  const init = new AbortController(),
    pending = openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
      signal: init.signal,
    });
  init.abort();
  await rejects(pending, "aborted");
  const a = new AbortController(),
    r = await open(t, "little", { signal: a.signal }),
    read = r.readAcquisition(0),
    guard = rejects(read, "aborted");
  a.abort();
  await guard;
  await r.close();
  const b = new AbortController(),
    paused = await open(t, "little", { signal: b.signal });
  b.abort();
  await paused.close();
  assert.equal(paused.closed, true);
});
test("initialization and per-request deadlines terminate the optional backend", async (t) => {
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
      timeoutMs: 1,
    }),
    "timeout",
  );
  const r = await open(t, "large-array", {
    maxReadBytes: 33554432,
    readTimeoutMs: 1,
  });
  await rejects(r.readArray("/dataset/large_array", 0), "timeout");
  await r.close();
});
test("metadata-only setup and consumer pauses do not read native samples", async (t) => {
  const r = await open(t);
  assert.equal((await r.stats()).peakVlenBytes, 0);
  await delay(30);
  assert.equal((await r.stats()).peakVlenBytes, 0);
  await r.readAcquisition(0);
  const stats = await r.stats();
  await delay(30);
  assert.deepEqual(await r.stats(), stats);
});
test("fixed-header readers allocate no VLEN payload and expose compression flags without decoding samples", async (t) => {
  const r = await open(t, "compressed");
  const a = await r.readAcquisitionHeader(0),
    w = await r.readWaveformHeader(0),
    i = await r.readImageHeader("/dataset/image_7", 0);
  assert.equal(a.kind, "acquisition-header");
  assert.equal(a.header.flags, 1n << 52n);
  assert.equal(w.header.waveform_id, 1025);
  assert.equal(i.header.data_type, 7);
  assert.equal((await r.stats()).peakVlenBytes, 0);
  await rejects(r.readAcquisition(0), "unsupported");
});
test("common getters and family streams preserve .api and require no implicit family selection", async (t) => {
  const health = createHealthApi({ scan: ismrmrdHdf5Device() }),
    scan = health.device("scan");
  t.after(() => health.close());
  await scan.setup({ path: join(directory, "little.h5"), pythonPath: python });
  const r = await scan.getImaging({
    kind: "image",
    path: "/dataset/image_7",
    index: 0,
  });
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.kind, "image");
  assert.equal(r.data.imaging.raw, r.raw);
  let n = 0;
  for await (const item of scan.stream("imaging", { kind: "acquisition" })) {
    assert.equal(item.status, "ok");
    n++;
  }
  assert.equal(n, 3);
  assert.equal(scan.api.connection().manifest.group, "/dataset");
  await scan.disconnect();
});
test("missing runtime is actionable and never triggers an installation", async () => {
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "private-missing.h5"),
      pythonPath: python,
    }),
    "io",
  );
  assert.equal(ismrmrdHdf5Requirements.implicitDownloads, false);
  assert.match(ismrmrdHdf5Requirements.install, /h5py==3\.15\.1/);
  await rejects(
    openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: join(directory, "python-not-installed.exe"),
    }),
    "backend-missing",
  );
  for (const input of [
    { path: "relative.h5" },
    { path: "C:/bad\0.h5" },
    { path: "C:/ok.h5", group: "relative" },
    { path: "C:/ok.h5", maxReadBytes: Infinity },
  ])
    await rejects(openIsmrmrdHdf5File(input), "input");
});
