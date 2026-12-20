import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import {
  smartingLslDevice,
  smartingLslMarkerDevice,
} from "health-codec-node/smarting";
import {
  fixture,
  source,
  markerFixture,
  markerStrings,
  markerIntegers,
} from "./smarting-source.mjs";
const libraryPath =
    process.env.HEALTH_CODEC_LSL_LIBRARY ??
    fileURLToPath(
      new URL(
        "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
        import.meta.url,
      ),
    ),
  evidence = {};
async function producer(config) {
  const worker = new Worker(
      new URL("./fixtures/smarting-lsl-producer.mjs", import.meta.url),
      { workerData: { libraryPath, config, channelNameField: "name" } },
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
        m.error ? p?.reject(Error(m.error)) : p?.resolve(m.result);
      }
    });
  });
  const call = (op) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      worker.postMessage({ id: n, op });
    });
  try {
    return {
      uid: await ready,
      call,
      close: async () => {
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
for (const format of ["float32", "double64", "string", "int32"])
  test(
    `actual liblsl1.17.7 ${format} mixed outlet preserves original values,timestamps and checked row mapping`,
    { timeout: 25000 },
    async () => {
      assert.ok(
        existsSync(libraryPath),
        "Explicit existing liblsl required;no download",
      );
      const markers = format === "string" || format === "int32";
      const { config } = markers ? markerFixture(format) : fixture(format);
      config.sourceId = "health-codec-smarting-" + randomUUID();
      const p = await producer(config);
      let board;
      try {
        config.uid = p.uid;
        board = createHealthApi({
          board: (markers ? smartingLslMarkerDevice : smartingLslDevice)(
            config,
            {
              libraryPath,
              source,
              batchSamples: 16,
              capacitySamples: 128,
              leaseMs: 60000,
            },
          ),
        }).device("board");
        await board.start({});
        for (let i = 0; i < 50 && !(await p.call("consumers")); i++)
          await delay(20);
        assert.equal(await p.call("consumers"), true);
        const pushed = await p.call("push"),
          r = await (markers ? board.getEvents() : board.getEeg());
        assert.equal(r.status, "ok");
        assert.deepEqual([...r.raw.batch.timestamps], pushed.times);
        if (markers) {
          assert.deepEqual(
            r.data.events.map((e) => e.code.value),
            format === "string" ? markerStrings : markerIntegers,
          );
          assert.ok(
            format === "string"
              ? Array.isArray(r.raw.batch.channels[0].values)
              : r.raw.batch.channels[0].values instanceof Int32Array,
          );
        } else {
          assert.equal(
            r.raw.batch.channels[0].values[0],
            format === "double64" ? 16777217 : 16777216,
          );
          assert.ok(
            r.raw.batch.channels[0].values instanceof
              (format === "double64" ? Float64Array : Float32Array),
          );
          assert.equal(r.raw.batch.channels.length, 12);
          assert.equal(
            r.data.eeg.channels[0].values,
            r.raw.batch.channels[1].values,
          );
        }
        assert.ok(
          r.raw.smarting.descriptor.metadata.xml.includes(
            "health-codec-fixture-not-vendor-capture",
          ),
        );
        assert.ok(r.raw.smarting.descriptor.metadata.xml.includes(`<name>${config.channels[0].label}</name>`));
        await board.disconnect();
        assert.equal(board.api.lastCloseResult.forced, false);
        evidence[format] = {
          originalFirst: r.raw.batch.channels[0].values[0],
          sampleCount: r.raw.batch.timestamps.length,
          nativeRows: r.raw.batch.channels.length,
          originalTimestamps: true,
          ownedCleanup: true,
          nativeChannelNameVerified: true,
        };
      } finally {
        await board?.disconnect();
        await p.close();
      }
    },
  );
test.after(async () => {
  if (process.env.HEALTH_CODEC_SMARTING_NATIVE_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_SMARTING_NATIVE_EVIDENCE,
      JSON.stringify(
        {
          actualLiblsl: "1.17.7",
          profiles: evidence,
          physicalHardware: false,
          vendorSdkLoaded: false,
        },
        null,
        2,
      ) + "\n",
    );
});
