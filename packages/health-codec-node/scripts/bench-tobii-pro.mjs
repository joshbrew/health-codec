/** Reproducible synthetic maximum-demand benchmark,not a physical/SDK acceptance test. */
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { createTobiiPro, tobiiProDevice } from "health-codec-node/tobii-pro";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
const options = (mode) => ({
  pythonExecutable: process.env.HEALTH_CODEC_TOBII_TEST_PYTHON ?? pythonPath,
  bridgePath: fileURLToPath(
    new URL("../tests/tobii_pro_benchmark.py", import.meta.url),
  ),
  source: {
    targetUserId: "synthetic-owner",
    deviceId: "synthetic-eyes",
    connectionId: mode,
    transport: "native",
  },
  serial: "BENCH-" + mode,
  address: "tet-tcp://synthetic/" + mode,
  timeoutMs: 10000,
});
const batches = 100,
  results = [];
for (const mode of ["native", "common"]) {
  let native, handle;
  try {
    if (mode === "native") {
      native = createTobiiPro(options(mode));
      await native.ready;
    } else {
      handle = createHealthApi({ eyes: tobiiProDevice(options(mode)) }).device(
        "eyes",
      );
      await handle.start({});
      native = handle.api.connection();
    }
    const read = async () =>
      mode === "native"
        ? await native.read("gaze")
        : (await handle.getGaze()).data.gaze;
    for (let i = 0; i < 10; i++) await read();
    globalThis.gc?.();
    const cpu = process.cpuUsage(),
      heap = process.memoryUsage().heapUsed,
      start = performance.now();
    let rows = 0,
      last = -1;
    for (let i = 0; i < batches; i++) {
      const b = await read();
      if (
        !b ||
        b.records.length !== 64 ||
        b.records[0].sequence <= last ||
        b.records[0].data.device_time_stamp !== 9223372036854775807n
      )
        throw Error("Benchmark data/integrity failure");
      rows += b.records.length;
      last = b.records.at(-1).sequence;
    }
    const wallMs = performance.now() - start,
      usage = process.cpuUsage(cpu);
    results.push({
      mode,
      batches,
      records: rows,
      wallMs: Math.round(wallMs * 100) / 100,
      recordsPerSecond: Math.round((rows * 1000) / wallMs),
      nodeCpuMs: Math.round(((usage.user + usage.system) / 1000) * 100) / 100,
      nodeHeapDeltaBytes: process.memoryUsage().heapUsed - heap,
    });
  } finally {
    if (handle) await handle.disconnect();
    else await native?.close();
    if (native && !native.stats().processExited)
      throw Error("Benchmark helper did not exit");
  }
}
console.log(
  JSON.stringify(
    {
      kind: "synthetic-maximum-demand",
      physicalDevice: false,
      vendorSdkExecuted: false,
      pacedDeviceRate: false,
      helperCpuMeasured: false,
      recordShape:
        "independent complete SDK gaze dictionaries,NaN/Infinity/negative-zero/int64 and unknown fields",
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      results,
    },
    null,
    2,
  ),
);
