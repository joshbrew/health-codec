import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Worker } from "node:worker_threads";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { artinisGatewayDevice } from "health-codec/local/artinis";
import { nirxGatewayDevice } from "health-codec/local/nirx";
import { artinisDevice } from "health-codec-node/artinis";
import { nirxDevice } from "health-codec-node/nirx";
import {
  createLslOutlet,
  createLslSession,
  resolveLslStreams,
} from "../src/index.mjs";
import { startNativeGateway } from "../src/gateway.mjs";
export function registerNirsNativeTests(family, software) {
  const nativeDevice = family === "nirx" ? nirxDevice : artinisDevice,
    gatewayDevice =
      family === "nirx" ? nirxGatewayDevice : artinisGatewayDevice;
  const libraryPath =
    process.env.HEALTH_CODEC_LSL_LIBRARY ??
    fileURLToPath(
      new URL(
        "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
        import.meta.url,
      ),
    );
  const source = {
    targetUserId: "authorized-synthetic-person",
    connectionId: "nirs-proof",
    deviceId: "host-declared-optical",
    transport: "lsl",
  };
  const native = (uid) => ({
    libraryPath,
    source,
    selector: { property: "uid", value: uid },
    includeXml: true,
    batchSamples: 16,
    capacitySamples: 256,
    leaseMs: 10000,
  });
  async function fixture() {
    const id = "health-codec-nirs-" + randomUUID(),
      outlet = createLslOutlet({
        libraryPath,
        source,
        outlet: {
          name: "Synthetic observed NIRS route proof",
          type: "NIRS",
          sourceId: id,
          format: "double64",
          sampleRateHz: 8,
          channels: [
            { key: "optical", unit: "counts", label: "original-optical" },
            { key: "aux", unit: "code", label: "original-aux" },
          ],
        },
      });
    let probe;
    try {
      const ready = await outlet.ready,
        found = await resolveLslStreams({
          libraryPath,
          selector: { property: "source_id", value: id },
          resolveTimeoutMs: 2000,
        });
      assert.equal(found.length, 1);
      probe = createLslSession(native(found[0].id));
      const observed = (await probe.ready).descriptors[0];
      await probe.close();
      probe = undefined;
      return {
        outlet,
        ready,
        observed,
        config: {
          uid: observed.metadata.uid,
          channels: [
            {
              key: observed.channels[0].key,
              unit: "counts",
              quantity: "intensity",
            },
          ],
          publisher: {
            software,
            version: "synthetic-host-version",
            descriptor: observed,
          },
        },
      };
    } catch (e) {
      await probe?.close();
      await outlet.close();
      throw e;
    }
  }
  async function push(f) {
    for (let i = 0; i < 80 && !(await f.outlet.hasConsumers()); i++)
      await delay(25);
    assert.equal(await f.outlet.hasConsumers(), true);
    const now = await f.outlet.clock(),
      timestamps = new Float64Array([now, now + 0.125, now + 0.251]);
    await f.outlet.push({
      source,
      streamId: "synthetic-push",
      sequence: 0,
      sampleRateHz: 8,
      clockId: f.ready.descriptors[0].clockId,
      timestamps,
      channels: [
        {
          key: "optical",
          unit: "counts",
          values: new Float64Array([0, 123.25, -1]),
        },
        {
          key: "aux",
          unit: "code",
          values: new Float64Array([NaN, 7, Infinity]),
        },
      ],
      native: {
        bufferedSamples: 0,
        capacitySamples: 256,
        atCapacity: false,
        droppedSamples: null,
      },
    });
    return timestamps;
  }
  function check(r, times) {
    assert.equal(r.status, "ok");
    assert.equal(r.raw.channels.length, 2);
    assert.equal(r.data.nirs.channels.length, 1);
    assert.equal(r.raw.source.targetUserId, source.targetUserId);
    assert.deepEqual([...r.raw.timestamps], [...times]);
    assert.deepEqual([...r.raw.channels[0].values], [0, 123.25, -1]);
    assert.ok(Number.isNaN(r.raw.channels[1].values[0]));
    assert.equal(r.raw.channels[1].values[2], Infinity);
    assert.equal(r.data.nirs.nirs.config.publisher.software, software);
    assert.equal(r.data.nirs.channels[0].values, r.raw.channels[0].values);
  }
  test("host-pinned native setup is inert and cannot be replaced before library loading", async () => {
    const c = {
        uid: "observed",
        channels: [{ key: "channel:0", unit: "counts", quantity: "intensity" }],
      },
      d = createHealthApi({
        head: nativeDevice(c, { native: { libraryPath, source } }),
      }).device("head");
    for (const setup of [
      { libraryPath: "replacement" },
      { source: { ...source, targetUserId: "other" } },
      { selector: { property: "name", value: "other" } },
    ])
      await assert.rejects(d.start(setup));
    assert.throws(() =>
      nativeDevice(c, { native: { libraryPath: "relative.dll", source } }),
    );
    assert.throws(() =>
      nativeDevice(c, { native: { libraryPath, source, includeXml: false } }),
    );
  });
  test(
    "actual isolated liblsl preserves observed publisher pins/raw data with empty setup",
    { timeout: 25000 },
    async () => {
      const f = await fixture(),
        options = {
          libraryPath,
          source: { ...source },
          batchSamples: 16,
          capacitySamples: 256,
          leaseMs: 10000,
        },
        d = createHealthApi({
          head: nativeDevice(f.config, {
            native: options,
            emptyPollMs: 2,
            maxEmptyPollMs: 20,
          }),
        }).device("head");
      options.source.targetUserId = "mutated";
      try {
        await d.start({});
        const times = await push(f);
        check(await d.getNirs(), times);
        assert.ok(
          Number.isFinite(
            (await d.api.connection().clockCorrection()).offsetSeconds,
          ),
        );
        const before = d.api.stats().pulls;
        await delay(25);
        assert.equal(d.api.stats().pulls, before);
        await d.disconnect();
        assert.equal(d.api.lastCloseResult.forced, false);
      } finally {
        await d.disconnect();
        await f.outlet.close();
      }
    },
  );
  test(
    "actual authenticated gateway and owned JS worker preserve all observed publisher pins",
    { timeout: 30000 },
    async () => {
      const f = await fixture(),
        previous = globalThis.Worker,
        workers = [];
      let gateway, inlet, d;
      globalThis.Worker = class {
        constructor(url) {
          this.worker = new Worker(url);
          workers.push(this);
          this.worker.on("message", (data) => this.onmessage?.({ data }));
          this.worker.on("error", (e) => this.onerror?.(e));
        }
        postMessage(m) {
          this.worker.postMessage(m);
        }
        terminate() {
          return (this.terminated ??= this.worker.terminate());
        }
      };
      try {
        gateway = await startNativeGateway({
          allowedOrigins: ["http://127.0.0.1:4174"],
          streams: {
            allowed: {
              name: "Synthetic approved inlet",
              operations: ["read", "clockCorrection"],
              create: () => (inlet = createLslSession(native(f.config.uid))),
            },
          },
        });
        d = createHealthApi({
          head: gatewayDevice(f.config, {
            gateway: {
              url: gateway.url,
              token: gateway.token,
              streamId: "allowed",
              workerUrl: new URL(
                "./fixtures/browser-gateway-worker.mjs",
                import.meta.url,
              ),
            },
            emptyPollMs: 2,
            maxEmptyPollMs: 20,
          }),
        }).device("head");
        await d.start({});
        const times = await push(f);
        check(await d.getNirs(), times);
        assert.ok(
          Number.isFinite(
            (await d.api.connection().clockCorrection()).offsetSeconds,
          ),
        );
        const before = d.api.stats().pulls;
        await delay(25);
        assert.equal(d.api.stats().pulls, before);
        await d.disconnect();
        await Promise.all(workers.map((w) => w.terminated));
        assert.equal(inlet.closed, true);
      } finally {
        await d?.disconnect();
        await gateway?.close();
        await f.outlet.close();
        await Promise.all(workers.map((w) => w.terminate()));
        globalThis.Worker = previous;
      }
      assert.equal(inlet.closed, true);
    },
  );
}
