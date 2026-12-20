/** Original synthetic actual-SQLite demand/finite-stream proof;not a hardware or RAM benchmark. */
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { createHealthApi } from "health-codec/api";
import { emWaveDatabaseDevice } from "health-codec-node/heartmath/emdb";
import { database } from "../tests/heartmath-emdb-fixture.mjs";
const python = process.env.HEALTH_CODEC_PYTHON_PATH;
if (!python)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to a host Python with signed64 incremental SQLite support",
  );
const bytes = 8 * 1024 ** 2,
  elements = 8192,
  f = await database(python, { bigBlob: bytes }),
  d = createHealthApi({
    d: emWaveDatabaseDevice({
      path: f.path,
      pythonExecutable: python,
      source: f.source,
      parser: { expected: f.f.expected, blockElements: elements },
      ibiUnit: null,
      sampledIbiRateHz: null,
    }),
  }).device("d");
let timer,
  ticks = 0,
  blocks = 0,
  points = 0,
  peakRawBytes = 0,
  peakDecodedBytes = 0;
try {
  await d.start({});
  const ready = await d.api.database().stats();
  assert.equal(ready.blobBytesRead, 0);
  await new Promise((r) => setTimeout(r, 50));
  const idle = await d.api.database().stats();
  assert.equal(idle.rangeCalls, 0);
  assert.equal(idle.blobBytesRead, 0);
  const begin = performance.now();
  timer = setInterval(() => ticks++, 5);
  for (;;) {
    const r = await d.getHrv();
    assert.equal(r.status, "ok");
    const track = r.raw.tracks.LiveIBI;
    assert.equal(track.firstIndex, points);
    assert.ok(track.values.length <= elements);
    assert.equal(track.values[0], 0);
    assert.equal(track.values.at(-1), 0);
    points += track.values.length;
    blocks++;
    let raw = 0,
      decoded = 0;
    for (const t of Object.values(r.raw.tracks))
      if (t) {
        raw += t.bytes?.byteLength ?? 0;
        decoded += t.values?.byteLength ?? 0;
      }
    peakRawBytes = Math.max(peakRawBytes, raw);
    peakDecodedBytes = Math.max(peakDecodedBytes, decoded);
    if (r.raw.done) break;
    assert.ok(blocks <= bytes / 4 / elements);
  }
  const elapsedMs = performance.now() - begin;
  clearInterval(timer);
  assert.equal(points, bytes / 4);
  assert.equal(blocks, 256);
  const end = await d.api.database().stats();
  assert.equal(end.rangeCalls, blocks);
  assert.equal(end.transport.pendingOperations, 0);
  assert.equal(end.clientReadAttempts, 0);
  assert.ok(peakRawBytes < 33000);
  assert.ok(peakDecodedBytes < 33000);
  // The final block is terminal;the established finite cursor rejects further pulls.
  await new Promise((r) => setTimeout(r, 50));
  assert.equal((await d.api.database().stats()).rangeCalls, blocks);
  await d.disconnect();
  const receipt = d.api.database().lastCloseReceipt;
  assert.equal(receipt.forced, false);
  assert.equal(receipt.databaseClosed, true);
  assert.equal(receipt.blobHandlesClosed, 9);
  assert.equal(receipt.processExited, true);
  const report = {
    syntheticActualDatabase: true,
    blobBytes: bytes,
    readinessSensorBytes: ready.blobBytesRead,
    idleSensorBytes: idle.blobBytesRead,
    decodedLiveIbiPoints: points,
    blocks,
    rangeCalls: end.rangeCalls,
    peakRawBytes,
    peakDecodedBytes,
    timerHeartbeats: ticks,
    elapsedMs,
    pendingOperations: end.transport.pendingOperations,
    finiteEof: true,
    postEofIdleAdditionalRangeCalls: 0,
    clientReadAttempts: end.clientReadAttempts,
    nativeCloseReceipt: receipt,
    totalProcessRamBoundClaim: false,
    physicalHardware: false,
    externalPythonRequired: true,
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
  await d.disconnect();
  await f.close();
}
