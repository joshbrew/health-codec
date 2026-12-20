import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { mentalabDevice } from "../src/mentalab.mjs";
import { config } from "./fixtures/mentalab-source.mjs";
const libraryPath =
  process.env.HEALTH_CODEC_LSL_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
      import.meta.url,
    ),
  );
async function producer(kind, channelCount) {
  const worker = new Worker(
      new URL("./fixtures/mentalab-native-producer.mjs", import.meta.url),
      { workerData: { libraryPath, kind, channelCount } },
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
for (const [kind, channelCount] of [
  ["exg"],
  ["orientation", 9],
  ["orientation", 13],
  ["markers"],
])
  test(
    `real Mentalab-shaped ${kind}/${channelCount ?? "native"} outlet → isolated inlet,metadata,push clock and typed getters`,
    { skip: !existsSync(libraryPath), timeout: 20000 },
    async () => {
      const p = await producer(kind, channelCount),
        board = createHealthApi({
          board: mentalabDevice(
            config(kind, {
              uid: p.uid,
              ...(channelCount ? { channelCount } : {}),
            }),
            {
              libraryPath,
              source: {
                targetUserId: "fixture-owner",
                connectionId: "mentalab-native",
                deviceId: "original-source",
                transport: "lsl",
              },
              batchSamples: 16,
              capacitySamples: 128,
              leaseMs: 60000,
            },
          ),
        }).device("board");
      try {
        await board.start({ uid: "ignored" });
        for (let i = 0; i < 50 && !(await p.call("consumers")); i++)
          await delay(20);
        assert(await p.call("consumers"));
        const bounds = await p.call("push"),
          r =
            await board[
              kind === "exg"
                ? "getEeg"
                : kind === "orientation"
                  ? "getAccelerometer"
                  : "getEvents"
            ]();
        assert.equal(r.status, "ok");
        const times = r.raw.batch.timestamps;
        assert(times.length >= 1);
        assert(
          times.at(-1) >= bounds.before - 1e-9 &&
            times.at(-1) <= bounds.after + 1e-9,
        );
        if (kind === "markers") {
          const values = [...r.raw.batch.channels[0].values];
          while (values.length < 3) {
            const more = await board.getEvents();
            assert.equal(more.status, "ok");
            values.push(...more.raw.batch.channels[0].values);
          }
          assert.deepEqual(values, ["sw_7", "sw_7", "日本語🙂"]);
          assert.equal(r.raw.mentalab.manufacturer, null);
          assert.equal(
            r.raw.mentalab.descriptor.metadata.sourceId,
            "Explore_Test_Markers",
          );
        } else {
          assert.equal(times.length, 3);
          assert(
            Math.abs(times[2] - times[0] - 2 / (kind === "exg" ? 250 : 20)) <
              1e-9,
          );
          assert.equal(
            r.raw.batch.channels[0].label,
            kind === "exg" ? "C3" : "ax",
          );
          assert(Number.isNaN(r.raw.batch.channels[0].values[2]));
          if (kind === "orientation") {
            assert.equal(r.raw.mentalab.channels.length, 13);
            assert.equal(r.raw.batch.channels.length, channelCount);
            assert.equal(
              Boolean(r.data.accelerometer.quaternion),
              channelCount === 13,
            );
            await p.call("push");
            assert.equal(
              (await board.getGyroscope()).data.gyroscope.unit,
              "mdps",
            );
            await p.call("push");
            assert.equal(
              (await board.getMagnetometer()).data.magnetometer.unit,
              "mgauss",
            );
          }
        }
        await board.disconnect();
        assert.equal(board.api.lastCloseResult.forced, false);
      } finally {
        await board.disconnect();
        await p.close();
      }
    },
  );
