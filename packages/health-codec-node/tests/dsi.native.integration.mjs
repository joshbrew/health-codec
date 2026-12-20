import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { dsiDevice } from "../src/dsi.mjs";
const libraryPath =
  process.env.HEALTH_CODEC_LSL_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
      import.meta.url,
    ),
  );
const source = {
  targetUserId: "fixture-owner",
  connectionId: "dsi-native",
  deviceId: "original-source",
  transport: "lsl",
};
async function producer() {
  const worker = new Worker(
      new URL("./fixtures/dsi-native-producer.mjs", import.meta.url),
      {
        workerData: {
          libraryPath,
          sourceId: "health-codec-dsi-" + randomUUID(),
        },
      },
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
const config = (uid) => ({
  uid,
  eeg: [
    { key: "channel:0", label: "C3" },
    { key: "channel:1", label: "C4" },
  ],
  triggers: [{ key: "channel:2", label: "TRG", bits: 8 }],
});
test(
  "actual liblsl source → isolated native inlet → DSI common EEG/events preserves XML, native values and source clocks",
  { skip: !existsSync(libraryPath), timeout: 20000 },
  async () => {
    const p = await producer(),
      board = createHealthApi({
        board: dsiDevice(config(p.uid), {
          libraryPath,
          source,
          batchSamples: 16,
          capacitySamples: 128,
          leaseMs: 60000,
        }),
      }).device("board");
    try {
      await board.start({
        source: { targetUserId: "other" },
        selector: { property: "name", value: "other" },
      });
      for (let n = 0; n < 50 && !(await p.call("consumers")); n++)
        await delay(20);
      assert(await p.call("consumers"));
      const pushed = await p.call("push"),
        r = await board.getEeg();
      assert.equal(r.status, "ok");
      assert.deepEqual([...r.raw.batch.timestamps], pushed.times);
      assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
      assert.equal(r.raw.batch.channels.length, 4);
      assert.equal(r.raw.dsi.reference, "A1/2+A2/2");
      assert.equal(r.raw.batch.source.targetUserId, "fixture-owner");
      assert(
        r.raw.dsi.descriptor.metadata.xml.includes(
          "<manufacturer>WearableSensing</manufacturer>",
        ),
      );
      const second = await p.call("push"),
        events = await board.getEvents();
      assert.equal(events.status, "ok");
      assert.deepEqual(
        events.data.events.map((e) => e.code.value),
        [7, 7],
      );
      assert.deepEqual(
        events.data.events.map((e) => e.clock.value),
        second.times.slice(1),
      );
      await board.disconnect();
      assert.equal(board.api.lastCloseResult.forced, false);
    } finally {
      await board.disconnect();
      await p.close();
    }
  },
);
