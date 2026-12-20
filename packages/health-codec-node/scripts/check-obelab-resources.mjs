import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve, dirname, basename } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createHealthApi } from "health-codec/api";
import { openSnirf } from "health-codec/files/snirf";
import { nirsitSnirfDevice as coreDevice } from "health-codec/files/obelab";
import { nirsitSnirfDevice } from "health-codec-node/obelab/snirf";
import { fixture } from "../../health-codec/tests/fixtures/snirf.mjs";
const rows = 1048576,
  block = 64,
  start = 257,
  count = 161,
  python = process.env.HEALTH_CODEC_PYTHON_PATH;
if (!python)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to a host Python with h5py;HEALTH_CODEC_H5PY_PATH is an optional existing module directory",
  );
const f = fixture();
f.add("/nirs/data1/dataTimeSeries", new Float32Array(0), [rows, 2]);
f.add("/nirs/data1/time", new Float64Array([0, 1]));
const original = f.backend.read;
let calls = 0,
  points = 0,
  maxBytes = 0;
f.backend.read = async (path, request) => {
  if (path !== "/nirs/data1/dataTimeSeries") return original(path, request);
  assert.ok(request && request.count <= block);
  calls++;
  points += request.count;
  maxBytes = Math.max(maxBytes, request.count * 8);
  return Float32Array.from(
    { length: request.count * 2 },
    (_, i) => request.start * 2 + i,
  );
};
const core = createHealthApi({
  head: coreDevice({
    expected: { subjectId: "one" },
    batchRows: block,
    open: async () => openSnirf(f.backend),
  }),
}).device("head");
let controlled;
try {
  await core.start({});
  assert.equal(calls, 0);
  const lengths = [];
  for await (const r of core.stream("nirs", { start, count })) {
    assert.equal(r.raw, r.data.nirs);
    lengths.push(r.raw.samples.shape[0]);
    assert.equal(r.raw.samples.values[0], r.raw.start * 2);
  }
  assert.deepEqual(lengths, [64, 64, 33]);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(calls, 3);
  assert.equal(points, count);
  await core.disconnect();
  assert.equal(f.closed, 1);
  controlled = {
    logicalSensorBytes: rows * 8,
    readinessWaveformReads: 0,
    waveformReads: calls,
    rowsRead: points,
    maxReturnedSampleBytes: maxBytes,
    postEofIdleReads: 0,
    backendCloses: f.closed,
  };
} finally {
  await core.disconnect();
}
const directory = await mkdtemp(
    join(tmpdir(), "health-codec-obelab-resource-"),
  ),
  path = join(directory, "source.snirf");
let device,
  timer,
  ticks = 0;
try {
  const generation = spawnSync(
    python,
    [
      "-B",
      fileURLToPath(
        new URL("../tests/obelab-resource-fixture.py", import.meta.url),
      ),
      path,
      process.env.HEALTH_CODEC_H5PY_PATH ?? "",
    ],
    { encoding: "utf8", windowsHide: true, timeout: 15000 },
  );
  assert.equal(
    generation.status,
    0,
    generation.stderr || generation.error?.message,
  );
  const bytes = (await stat(path)).size,
    hash = async () =>
      createHash("sha256")
        .update(await readFile(path))
        .digest("hex"),
    before = await hash();
  device = createHealthApi({
    head: nirsitSnirfDevice({
      path,
      subject: "/nirs1",
      expected: { subjectId: "synthetic-resource" },
      batchRows: block,
      maxPoints: 256,
      maxBytes: 1024,
      maxMetadataBytes: 8192,
    }),
  }).device("head");
  const begin = performance.now();
  timer = setInterval(() => ticks++, 5);
  await device.start({});
  const native = device.api.connection();
  assert.equal(native.manifest.subjects.length, 1);
  let returned = 0,
    peak = 0;
  const lengths = [];
  for await (const r of device.stream("nirs", { start, count })) {
    assert.equal(r.raw, r.data.nirs);
    assert.equal(r.raw.totalSamples, rows);
    assert.equal(r.raw.samples.values[0], r.raw.start * 2);
    assert.equal(r.raw.time.unit, "ms");
    lengths.push(r.raw.samples.shape[0]);
    returned += r.raw.samples.shape[0];
    peak = Math.max(peak, r.raw.samples.values.byteLength);
  }
  assert.deepEqual(lengths, [64, 64, 33]);
  assert.equal(returned, count);
  await assert.rejects(native.readDataset("/nirs2/data1/dataTimeSeries"), {
    code: "ownership",
  });
  const last = await device.getNirs({ start: rows - 1, count: 1 });
  assert.deepEqual([...last.raw.samples.values], [-17, 23]);
  await device.disconnect();
  assert.equal(native.closed, true);
  assert.equal(await hash(), before);
  clearInterval(timer);
  assert.ok(ticks > 0);
  const report = {
    controlledBackend: controlled,
    actualHdf5Worker: {
      logicalSensorBytesPerSubject: rows * 8,
      subjectsInSource: 2,
      visibleSubjects: 1,
      physicalSparseFileBytes: bytes,
      rangeRows: returned,
      rangeBlocks: lengths,
      extraDistantReadRows: 1,
      maxReturnedSampleBytes: peak,
      maxPoints: 256,
      maxBytes: 1024,
      otherSubjectDenied: true,
      readOnlyHashUnchanged: true,
      closed: true,
      eventLoopHeartbeats: ticks,
      elapsedMs: performance.now() - begin,
    },
    syntheticSparseSource: true,
    denseThroughputOrTotalRamClaim: false,
    vendorRecording: false,
    physicalHardware: false,
  };
  if (process.argv[2])
    await writeFile(
      process.argv[2],
      JSON.stringify(report, null, 2) + "\n",
      "utf8",
    );
  console.log(JSON.stringify(report));
} finally {
  clearInterval(timer);
  await device?.disconnect();
  assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
  assert.ok(basename(directory).startsWith("health-codec-obelab-resource-"));
  await rm(directory, { recursive: true, force: true });
}
