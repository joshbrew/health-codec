/** Synthetic reused native-buffer callback/canonical-wire/common path;no camera or vendor SDK. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { writeFile, readFile } from "node:fs/promises";
import { createOrbbec, orbbecDevice } from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
const frameBytes = (1920 * 2 + 64) * 1080,
  iterations = 12,
  measurements = [];
for (const sdk of ["v1", "v2"])
  for (const mode of ["native", "common"]) {
    const options = {
      sdk,
      pythonExecutable: pythonPath,
      bridgePath: fileURLToPath(
        new URL("../tests/orbbec_resources_fixture.py", import.meta.url),
      ),
      ...(sdk === "v1"
        ? { binding: { path: pythonPath, sha256: "0".repeat(64) } }
        : {}),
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
          format: "Y16",
          width: 1920,
          height: 1080,
          fps: 30,
        },
      ],
      timeoutMs: 10000,
    };
    const d =
      mode === "common"
        ? createHealthApi({ camera: orbbecDevice(options) }).device("camera")
        : null;
    const c = d
      ? (await d.start({}), d.api.connection())
      : createOrbbec(options);
    try {
      await c.ready;
      const read = async () => {
        if (d) {
          const r = await d.getImaging();
          assert.equal(r.status, "ok");
          assert.equal(r.data.imaging.records[0].bytes, r.raw.records[0].bytes);
          return r.data.imaging.records[0];
        }
        for (let i = 0; i < 3; i++) {
          const b = await c.read(),
            f = b?.records.find((r) => r.kind === "video");
          if (f) return f;
        }
        throw new Error("Missing demanded frame");
      };
      const warm = await read();
      assert.equal(warm.bytes.length, frameBytes);
      const digest = createHash("sha256").update(warm.bytes).digest("hex");
      const before = process.memoryUsage(),
        start = performance.now();
      let last;
      for (let i = 0; i < iterations; i++) {
        last = await read();
        assert.equal(last.sequence, i + 2);
        assert.equal(last.bytes.length, frameBytes);
      }
      const elapsedMs = performance.now() - start,
        after = process.memoryUsage();
      assert.equal(
        createHash("sha256").update(last.bytes).digest("hex"),
        digest,
      );
      assert.equal(c.stats().records, iterations + 2);
      measurements.push({
        sdk,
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
  kind: "synthetic-orbbec-padded-frame-path",
  nodeVersion: process.version,
  platform: process.platform,
  arch: process.arch,
  includes:
    "Original simulated SDK reuses one native frame and one callback producer thread;production named-capsule copy,canonical-wire IPC,validation and optional common projection",
  notMeasured:
    "Actual cameras,USB/network,SDK decoding/driver queues,recording,HTTP,sustained timing;parent RSS samples exclude helper/native memory and are not a heap bound",
  measurements,
};
if (process.argv[3]) {
  const before = JSON.parse(await readFile(process.argv[3], "utf8"));
  report.comparison = {
    basis:
      "Two short observed12-frame runs on the same host;not a controlled sustained hardware benchmark",
    baselineMeasurements: before.measurements,
    observedPayloadRatios: report.measurements.map((a) => {
      const b = before.measurements.find(
        (b) => b.sdk === a.sdk && b.mode === a.mode,
      );
      return {
        sdk: a.sdk,
        mode: a.mode,
        ratio: +(a.payloadMiBPerSecond / b.payloadMiBPerSecond).toFixed(3),
      };
    }),
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
