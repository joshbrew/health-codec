import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { neuroelectricsLslDevice } from "health-codec-node/neuroelectrics/lsl";
import { fixture, source } from "./neuroelectrics-lsl-source.mjs";
const libraryPath =
  process.env.HEALTH_CODEC_LSL_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
      import.meta.url,
    ),
  );
async function producer(config) {
  const worker = new Worker(
      new URL("./fixtures/neuroelectrics-lsl-producer.mjs", import.meta.url),
      { workerData: { libraryPath, config } },
    ),
    pending = new Map();
  let id = 0;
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
      const next = ++id;
      pending.set(next, { resolve, reject });
      worker.postMessage({ id: next, op });
    });
  try {
    return {
      uid: await ready,
      call,
      async close() {
        try {
          await call("close");
        } finally {
          await worker.terminate();
        }
      },
    };
  } catch (e) {
    await worker.terminate();
    throw e;
  }
}
for (const kind of ["eeg", "accelerometer", "events", "quality"])
  test(
    `actual liblsl1.17.7 native NIC ${kind} preserves original typed values and source timestamps`,
    { timeout: 25000 },
    async () => {
      assert.ok(
        existsSync(libraryPath),
        "Existing explicit liblsl required;no SDK is downloaded",
      );
      const { config } = fixture(kind);
      config.sourceId = "health-codec-nic-" + randomUUID();
      const p = await producer(config);
      let board;
      try {
        config.uid = p.uid;
        board = createHealthApi({
          board: neuroelectricsLslDevice(config, {
            libraryPath,
            source,
            batchSamples: 16,
            capacitySamples: 128,
            leaseMs: 60000,
          }),
        }).device("board");
        await board.start({});
        for (let i = 0; i < 50 && !(await p.call("consumers")); i++)
          await delay(20);
        assert.equal(await p.call("consumers"), true);
        const pushed = await p.call("push"),
          getter = {
            eeg: "getEeg",
            accelerometer: "getAccelerometer",
            events: "getEvents",
            quality: "getProfile",
          }[kind],
          r = await board[getter]();
        assert.equal(r.status, "ok");
        assert.deepEqual([...r.raw.batch.timestamps], pushed.times);
        if (kind === "events") {
          assert.ok(r.raw.batch.channels[0].values instanceof Int32Array);
          assert.deepEqual(
            r.data.events.map((e) => e.code.value),
            [16777217, 0, -2147483648],
          );
        } else {
          assert.ok(r.raw.batch.channels[0].values instanceof Float32Array);
          assert.deepEqual(
            [...r.raw.batch.channels[0].values],
            [1.25, -2.5, NaN],
          );
        }
        await board.disconnect();
        assert.equal(board.api.lastCloseResult.forced, false);
      } finally {
        await board?.disconnect();
        await p.close();
      }
    },
  );
