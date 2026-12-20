import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { brainAccessDevice } from "../src/brainaccess.mjs";
import { config } from "./fixtures/brainaccess-source.mjs";
const libraryPath =
  process.env.HEALTH_CODEC_LSL_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
      import.meta.url,
    ),
  );
async function producer() {
  const worker = new Worker(
      new URL("./fixtures/brainaccess-native-producer.mjs", import.meta.url),
      { workerData: { libraryPath } },
    ),
    pending = new Map();
  let next = 0;
  const ready = new Promise((resolve, reject) => {
    worker.once("error", reject);
    worker.on("message", (m) => {
      if (m.ready) resolve(m.uid);
      else {
        const p = pending.get(m.id);
        pending.delete(m.id);
        if (p) m.error ? p.reject(Error(m.error)) : p.resolve(m.result);
      }
    });
  });
  const call = (op) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, op });
    });
  return {
    uid: await ready,
    call,
    async close() {
      await call("close");
      await worker.terminate();
    },
  };
}
test(
  "real implicit-push-time LSL outlet → isolated BrainAccess profile retains contact,motion,mode and raw sample timing",
  { skip: !existsSync(libraryPath), timeout: 20000 },
  async () => {
    const p = await producer(),
      board = createHealthApi({
        board: brainAccessDevice(config(p.uid), {
          libraryPath,
          source: {
            targetUserId: "fixture-owner",
            connectionId: "brainaccess-native",
            deviceId: "original-source",
            transport: "lsl",
          },
          batchSamples: 16,
          capacitySamples: 128,
          leaseMs: 60000,
        }),
      }).device("board");
    try {
      await board.start({ outputMode: "test_signal" });
      for (let n = 0; n < 50 && !(await p.call("consumers")); n++)
        await delay(20);
      assert(await p.call("consumers"));
      const bounds = await p.call("push"),
        eeg = await board.getEeg();
      assert.equal(eeg.status, "ok");
      assert.equal(eeg.data.eeg.outputMode, "normal");
      assert.deepEqual([...eeg.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
      assert.deepEqual([...eeg.data.eeg.channels[0].contact], [1, 1, 1]);
      assert.equal(eeg.raw.batch.channels.length, 10);
      const times = eeg.raw.batch.timestamps;
      assert(
        times[2] >= bounds.before - 1e-9 && times[2] <= bounds.after + 1e-9,
      );
      assert(Math.abs(times[2] - times[0] - 2 / 250) < 1e-9);
      await p.call("push");
      const accel = await board.getAccelerometer();
      assert.equal(accel.status, "ok");
      assert.equal(accel.data.accelerometer.x[0], Math.fround(9.81));
      await p.call("push");
      const gyro = await board.getGyroscope();
      assert.equal(gyro.status, "ok");
      assert.equal(gyro.data.gyroscope.z[0], 3);
      await board.disconnect();
      assert.equal(board.api.lastCloseResult.forced, false);
    } finally {
      await board.disconnect();
      await p.close();
    }
  },
);
