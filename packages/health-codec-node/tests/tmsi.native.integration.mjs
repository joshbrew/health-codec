import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { tmsiDevice } from "../src/tmsi.mjs";
import { config } from "./fixtures/tmsi-source.mjs";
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
      new URL("./fixtures/tmsi-native-producer.mjs", import.meta.url),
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
  "real liblsl chunk-end source → isolated TMSi inlet preserves full rows/metadata and reconstructed sample timestamps",
  { skip: !existsSync(libraryPath), timeout: 20000 },
  async () => {
    const p = await producer(),
      board = createHealthApi({
        board: tmsiDevice(config(p.uid), {
          libraryPath,
          source: {
            targetUserId: "fixture-owner",
            connectionId: "tmsi-native",
            deviceId: "original-source",
            transport: "lsl",
          },
          batchSamples: 16,
          capacitySamples: 128,
          leaseMs: 60000,
        }),
      }).device("board");
    try {
      await board.start({
        sourceId: "tmsi-9",
        source: { targetUserId: "other" },
      });
      for (let n = 0; n < 50 && !(await p.call("consumers")); n++)
        await delay(20);
      assert(await p.call("consumers"));
      const first = await p.call("push"),
        eeg = await board.getEeg();
      assert.equal(eeg.status, "ok");
      assert.deepEqual([...eeg.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
      assert.equal(eeg.raw.batch.channels.length, 6);
      assert.equal(eeg.raw.tmsi.channels[4].type, "COUNTER");
      for (const [i, t] of eeg.raw.batch.timestamps.entries())
        assert(Math.abs(t - (first.end - (2 - i) / 2048)) < 1e-9);
      assert.equal(eeg.raw.tmsi.synchronization.offsetMeanSeconds, 0.0335);
      assert.equal(eeg.raw.batch.source.targetUserId, "fixture-owner");
      await p.call("push");
      const emg = await board.getEmg();
      assert.equal(emg.status, "ok");
      assert.deepEqual([...emg.data.emg.channels[0].values], [2, -4, Infinity]);
      await board.disconnect();
      assert.equal(board.api.lastCloseResult.forced, false);
    } finally {
      await board.disconnect();
      await p.close();
    }
  },
);
