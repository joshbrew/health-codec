import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Worker } from "node:worker_threads";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { nirsitGatewayDevice } from "health-codec/local/obelab";
import { nirsitDevice } from "health-codec-node/obelab";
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
  );
const source = {
  targetUserId: "synthetic-authorized-owner",
  connectionId: "observed-optical-proof",
  deviceId: "logical-optical-source",
  transport: "lsl",
};
const config = (uid) => ({
  uid,
  model: "nirsit-lite-kids",
  channels: [
    {
      key: "channel:0",
      quantity: "intensity",
      unit: "counts",
      physicalChannel: 1,
      wavelengthNm: 780,
    },
    {
      key: "channel:1",
      quantity: "intensity",
      unit: "counts",
      physicalChannel: 16,
      wavelengthNm: 850,
    },
  ],
});
async function fixture() {
  const id = "health-codec-obelab-" + randomUUID(),
    outlet = createLslOutlet({
      libraryPath,
      source,
      outlet: {
        name: "Original synthetic optical publisher",
        type: "NIRS",
        sourceId: id,
        format: "double64",
        sampleRateHz: 8,
        channels: [
          { key: "optical-a", unit: "counts", label: "native-a" },
          { key: "optical-b", unit: "counts", label: "native-b" },
          { key: "marker", unit: "code", label: "native-marker" },
        ],
      },
    });
  try {
    const ready = await outlet.ready;
    const found = await resolveLslStreams({
      libraryPath,
      selector: { property: "source_id", value: id },
      resolveTimeoutMs: 2000,
    });
    assert.equal(found.length, 1);
    return { outlet, uid: found[0].id, ready };
  } catch (e) {
    await outlet.close();
    throw e;
  }
}
async function push(f) {
  for (let n = 0; n < 80 && !(await f.outlet.hasConsumers()); n++)
    await delay(25);
  assert.equal(await f.outlet.hasConsumers(), true);
  const now = await f.outlet.clock(),
    timestamps = new Float64Array([now, now + 0.125, now + 0.251]),
    channels = [
      new Float64Array([0, 123.25, -1]),
      new Float64Array([NaN, 65535, 2]),
      new Float64Array([0, 7, 0]),
    ];
  await f.outlet.push({
    source,
    streamId: "synthetic-push",
    sequence: 0,
    sampleRateHz: 8,
    clockId: f.ready.descriptors[0].clockId,
    timestamps,
    channels: channels.map((values, i) => ({
      key: ["optical-a", "optical-b", "marker"][i],
      unit: i === 2 ? "code" : "counts",
      values,
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 256,
      atCapacity: false,
      droppedSamples: null,
    },
  });
  return { timestamps, channels };
}
function check(r, f, v) {
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.equal(r.raw.channels.length, 3);
  assert.equal(r.data.nirs.channels.length, 2);
  assert.deepEqual([...r.raw.timestamps], [...v.timestamps]);
  assert.deepEqual([...r.raw.channels[0].values], [0, 123.25, -1]);
  assert.ok(Number.isNaN(r.raw.channels[1].values[0]));
  assert.strictEqual(r.raw.channels[0].values, r.data.nirs.channels[0].values);
  assert.equal(r.data.nirs.nirs.config.model, "nirsit-lite-kids");
  assert.equal(r.data.nirs.nirs.config.channels[0].nirsit.separationMm, 25);
  assert.equal(r.data.nirs.nirs.config.channels[1].nirsit.separationMm, 8);
  assert.equal(r.data.nirs.nirs.descriptor.metadata.uid, f.uid);
  assert.match(
    r.data.nirs.nirs.descriptor.metadata.xml,
    /<label>native-a<\/label>/,
  );
}
test(
  "NIRSIT observed profile reads a real isolated liblsl inlet without vendor SDK or transforming native data",
  { timeout: 20000 },
  async () => {
    const f = await fixture(),
      d = createHealthApi({
        head: nirsitDevice(config(f.uid), {
          emptyPollMs: 2,
          maxEmptyPollMs: 20,
        }),
      }).device("head");
    try {
      await d.start({
        libraryPath,
        source,
        batchSamples: 16,
        capacitySamples: 256,
        leaseMs: 10000,
      });
      const values = await push(f);
      check(await d.getNirs(), f, values);
      const before = d.api.stats().pulls;
      await delay(30);
      assert.equal(d.api.stats().pulls, before);
      assert.ok(
        Number.isFinite(
          (await d.api.connection().clockCorrection()).offsetSeconds,
        ),
      );
      await d.disconnect();
      assert.equal(d.api.lastCloseResult.forced, false);
    } finally {
      await d.disconnect();
      await f.outlet.close();
    }
  },
);
test(
  "NIRSIT browser gateway code runs in an owned Node worker through authenticated HTTP to a real liblsl inlet",
  { timeout: 25000 },
  async () => {
    const f = await fixture(),
      workers = [],
      original = globalThis.Worker;
    let gateway, native, d;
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
        return (this.terminated ??= this.worker.terminate());
      }
    };
    try {
      gateway = await startNativeGateway({
        allowedOrigins: ["http://127.0.0.1:4174"],
        streams: {
          approved: {
            name: "Trusted synthetic inlet",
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
      d = createHealthApi({
        head: nirsitGatewayDevice(config(f.uid), {
          emptyPollMs: 2,
          maxEmptyPollMs: 20,
        }),
      }).device("head");
      await d.start({
        url: gateway.url,
        token: gateway.token,
        streamId: "approved",
        workerUrl: new URL(
          "./fixtures/browser-gateway-worker.mjs",
          import.meta.url,
        ),
      });
      const values = await push(f);
      check(await d.getNirs(), f, values);
      const before = d.api.stats().pulls;
      await delay(30);
      assert.equal(d.api.stats().pulls, before);
      assert.ok(
        Number.isFinite(
          (await d.api.connection().clockCorrection()).offsetSeconds,
        ),
      );
      await d.disconnect();
      await Promise.all(workers.map((w) => w.terminated));
      assert.equal(native.closed, true);
    } finally {
      await d?.disconnect();
      await gateway?.close();
      await f.outlet.close();
      await Promise.all(workers.map((w) => w.terminate()));
      globalThis.Worker = original;
    }
  },
);
