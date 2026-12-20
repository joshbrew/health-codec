/** Synthetic direct callback/bulk copy/canonical wire/common projection benchmark. No SDK or camera. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { createRealSense, realSenseDevice } from "health-codec-node/realsense";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
const frameBytes = (1920 * 2 + 64) * 1080,
  iterations = 12;
const options = {
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(
    new URL("../tests/realsense_fixture.py", import.meta.url),
  ),
  serial: "FIX-large-benchmark",
  source: {
    targetUserId: "owner",
    deviceId: "synthetic",
    connectionId: "benchmark",
    transport: "native",
  },
  streams: [
    {
      sensorIndex: 0,
      stream: "depth",
      index: 0,
      format: "z16",
      width: 1920,
      height: 1080,
      fps: 30,
    },
  ],
  timeoutMs: 10000,
};
const measurements = [];
for (const mode of ["native", "common"]) {
  const d =
    mode === "common"
      ? createHealthApi({ camera: realSenseDevice(options) }).device("camera")
      : null;
  const c = d
    ? (await d.start({}), d.api.connection())
    : createRealSense(options);
  try {
    await c.ready;
    const read = async () => {
      if (!d) return c.read();
      const r = await d.getImaging();
      assert.equal(r.status, "ok");
      assert.equal(r.data.imaging.records[0].bytes, r.raw.records[0].bytes);
      return r.raw;
    };
    const warm = await read();
    assert.equal(warm.records[0].bytes.length, frameBytes);
    const digest = createHash("sha256")
      .update(warm.records[0].bytes)
      .digest("hex");
    const before = process.memoryUsage(),
      start = performance.now();
    let last;
    for (let i = 0; i < iterations; i++) {
      last = await read();
      assert.equal(last.records[0].sequence, i + 1);
      assert.equal(last.records[0].bytes.length, frameBytes);
    }
    const elapsedMs = performance.now() - start,
      after = process.memoryUsage();
    assert.equal(
      createHash("sha256").update(last.records[0].bytes).digest("hex"),
      digest,
    );
    assert.equal(c.stats().records, iterations + 1);
    measurements.push({
      mode,
      frames: iterations,
      frameBytes,
      elapsedMs: +elapsedMs.toFixed(2),
      framesPerSecond: +((iterations * 1000) / elapsedMs).toFixed(2),
      payloadMiBPerSecond: +(
        (((iterations * frameBytes) / 1048576) * 1000) /
        elapsedMs
      ).toFixed(2),
      parentRssBefore: before.rss,
      parentRssAfter: after.rss,
      parentArrayBuffersAfter: after.arrayBuffers,
      payloadSha256: digest,
      commonByteCopy: false,
    });
  } finally {
    if (d) await d.disconnect();
    else await c.close();
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
}
const report = {
  schemaVersion: 1,
  kind: "synthetic-realSense-padded-frame-path",
  nodeVersion: process.version,
  platform: process.platform,
  arch: process.arch,
  includes:
    "Original simulated SDK uses one reused native frame and one callback producer thread;production Py_buffer copy,health-wire IPC,validation and optional common projection",
  notMeasured:
    "Actual camera,USB/DDS,SDK decoding,recorder,HTTP,sustained timing;parent RSS samples are not a heap bound and exclude helper/native SDK memory",
  measurements,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
