import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { Worker } from "node:worker_threads";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { nirsGatewayDevice } from "health-codec/local/nirs";
import { nirsDevice } from "../src/nirs.mjs";
import {
  createLslOutlet,
  createLslSession,
  resolveLslStreams,
} from "../src/index.mjs";
import { startNativeGateway } from "../src/gateway.mjs";
const libraryPath =
    process.env.HEALTH_CODEC_LSL_LIBRARY ??
    fileURLToPath(
      new URL(
        "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
        import.meta.url,
      ),
    ),
  source = {
    targetUserId: "synthetic-optical-participant",
    connectionId: "nirs-native-test",
    deviceId: "synthetic-optical-source",
    transport: "lsl",
  };
async function outletFixture() {
  const sourceId = "health-codec-nirs-" + randomUUID(),
    outlet = createLslOutlet({
      libraryPath,
      source,
      outlet: {
        name: "Synthetic NIRS acquisition",
        type: "NIRS",
        sourceId,
        format: "double64",
        sampleRateHz: 10,
        channels: [
          { key: "s1d1-760", label: "S1_D1_760", unit: "counts" },
          { key: "s1d1-850", label: "S1_D1_850", unit: "counts" },
        ],
      },
    });
  try {
    const ready = await outlet.ready,
      found = await resolveLslStreams({
        libraryPath,
        selector: { property: "source_id", value: sourceId },
        resolveTimeoutMs: 2000,
      });
    assert.equal(found.length, 1);
    return { outlet, ready, uid: found[0].id };
  } catch (e) {
    await outlet.close();
    throw e;
  }
}
const configuration = (uid) => ({
  uid,
  vendor: "synthetic-only",
  channels: [
    {
      key: "channel:0",
      unit: "counts",
      quantity: "intensity",
      wavelengthNm: 760,
      sourceId: "S1",
      detectorId: "D1",
    },
    {
      key: "channel:1",
      unit: "counts",
      quantity: "intensity",
      wavelengthNm: 850,
      sourceId: "S1",
      detectorId: "D1",
    },
  ],
  probe: {
    lengthUnit: "mm",
    sources: [{ id: "S1", position: [0, 0, 0] }],
    detectors: [{ id: "D1", position: [30, 0, 0] }],
  },
});
async function push(f) {
  for (let n = 0; n < 40 && !(await f.outlet.hasConsumers()); n++)
    await delay(25);
  assert.equal(await f.outlet.hasConsumers(), true);
  const time = await f.outlet.clock(),
    timestamps = new Float64Array([time, time + 0.101, time + 0.207]),
    channels = [
      {
        key: "s1d1-760",
        unit: "counts",
        values: new Float64Array([0, 123.5, 456]),
      },
      { key: "s1d1-850", unit: "counts", values: new Float64Array([5, 6, 7]) },
    ];
  await f.outlet.push({
    source,
    streamId: "synthetic-push",
    sequence: 0,
    sampleRateHz: 10,
    clockId: f.ready.descriptors[0].clockId,
    timestamps,
    channels,
    native: {
      bufferedSamples: 0,
      capacitySamples: 256,
      atCapacity: false,
      droppedSamples: null,
    },
  });
  return { timestamps, channels };
}
test(
  "real liblsl NIRS outlet/discovery/native inlet preserves original source clocks,geometry and zero-copy semantic projection",
  { skip: !existsSync(libraryPath), timeout: 20000 },
  async () => {
    const f = await outletFixture(),
      c = configuration(f.uid),
      device = createHealthApi({
        head: nirsDevice(c, { emptyPollMs: 2, maxEmptyPollMs: 20 }),
      }).device("head");
    try {
      c.uid = "caller-mutation-after-construction";
      assert.equal(
        (
          await device.setup({
            libraryPath,
            source,
            batchSamples: 16,
            capacitySamples: 256,
            leaseMs: 10000,
          })
        ).status,
        "ready",
      );
      const values = await push(f),
        r = await device.getNirs();
      assert.equal(r.status, "ok");
      assert.deepEqual([...r.raw.timestamps], [...values.timestamps]);
      assert.strictEqual(
        r.data.nirs.channels[0].values,
        r.raw.channels[0].values,
      );
      assert.equal(r.data.nirs.nirs.config.uid, f.uid);
      assert.equal(r.data.nirs.nirs.config.probe.lengthUnit, "mm");
      assert.match(
        r.data.nirs.nirs.descriptor.metadata.xml,
        /<label>S1_D1_760<\/label>/,
      );
      assert.equal(r.raw.source.targetUserId, source.targetUserId);
      const clock = await device.api.connection().clockCorrection();
      assert.ok(Number.isFinite(clock.offsetSeconds));
      assert.ok(clock.uncertaintySeconds >= 0);
      assert.equal(device.api.stats().pulls >= 1, true);
    } finally {
      await device.disconnect();
      await f.outlet.close();
    }
    assert.deepEqual(device.api.lastCloseResult, { forced: false });
  },
);
test(
  "NIRS browser path runs the shipped worker and authenticated gateway against a real liblsl inlet",
  { skip: !existsSync(libraryPath), timeout: 25000 },
  async () => {
    const f = await outletFixture(),
      workers = [],
      original = globalThis.Worker;
    let native, gateway, device;
    globalThis.Worker = class {
      constructor(url) {
        this.worker = new Worker(url);
        workers.push(this);
        this.worker.on("message", (data) => this.onmessage?.({ data }));
        this.worker.on("error", (e) => this.onerror?.(e));
      }
      postMessage(message) {
        this.worker.postMessage(message);
      }
      terminate() {
        this.terminated ??= this.worker.terminate();
        return this.terminated;
      }
    };
    try {
      gateway = await startNativeGateway({
        allowedOrigins: ["http://127.0.0.1:4174"],
        streams: {
          approved: {
            name: "Authorized synthetic optical inlet",
            operations: ["read", "clockCorrection"],
            create: () =>
              (native = createLslSession({
                libraryPath,
                source,
                selector: { property: "uid", value: f.uid },
                includeXml: true,
                batchSamples: 16,
                capacitySamples: 256,
                leaseMs: 10000,
              })),
          },
        },
      });
      device = createHealthApi({
        head: nirsGatewayDevice(configuration(f.uid), {
          emptyPollMs: 2,
          maxEmptyPollMs: 20,
        }),
      }).device("head");
      assert.equal(
        (
          await device.setup({
            url: gateway.url,
            token: gateway.token,
            streamId: "approved",
            workerUrl: new URL(
              "./fixtures/browser-gateway-worker.mjs",
              import.meta.url,
            ),
          })
        ).status,
        "ready",
      );
      const values = await push(f),
        r = await device.getNirs();
      assert.equal(r.status, "ok");
      assert.deepEqual([...r.raw.timestamps], [...values.timestamps]);
      assert.strictEqual(
        r.data.nirs.channels[0].values,
        r.raw.channels[0].values,
      );
      assert.equal(r.data.nirs.nirs.descriptor.metadata.uid, f.uid);
      const before = device.api.stats().pulls;
      await delay(30);
      assert.equal(device.api.stats().pulls, before);
      const clock = await device.api.connection().clockCorrection();
      assert.ok(Number.isFinite(clock.offsetSeconds));
      await device.disconnect();
      await Promise.all(workers.map((w) => w.terminated));
      assert.equal(native.closed, true);
    } finally {
      await device?.disconnect();
      await gateway?.close();
      await f.outlet.close();
      await Promise.all(workers.map((w) => w.terminate()));
      globalThis.Worker = original;
    }
  },
);
