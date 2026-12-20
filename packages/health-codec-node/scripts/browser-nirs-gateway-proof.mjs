import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import {
  createLslOutlet,
  createLslSession,
  resolveLslStreams,
} from "../src/index.mjs";
import { startNativeGateway } from "../src/gateway.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
export async function proveNirsBrowserGateway(family, software) {
  if (!["artinis", "nirx"].includes(family))
    throw Error("Unsupported fixture family");
  const libraryPath =
    process.env.HEALTH_CODEC_LSL_LIBRARY ??
    fileURLToPath(
      new URL(
        "../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll",
        import.meta.url,
      ),
    );
  const source = {
      targetUserId: "synthetic-authorized-person",
      connectionId: "browser-audit",
      deviceId: "host-declared-optical",
      transport: "lsl",
    },
    id = family + "-browser-" + randomUUID();
  const outlet = createLslOutlet({
    libraryPath,
    source,
    outlet: {
      name: "Synthetic browser native audit",
      type: "NIRS",
      sourceId: id,
      format: "double64",
      sampleRateHz: 8,
      channels: [
        { key: "optical", unit: "counts", label: "unmodified-optical" },
        { key: "aux", unit: "code", label: "unmodified-aux" },
      ],
    },
  });
  const stage = await mkdtemp(
      join(tmpdir(), "health-codec-" + family + "-browser-"),
    ),
    runtime = join(stage, "runtime.json");
  let probe,
    gateway,
    inlet,
    pump,
    timestamps,
    closing = false;
  try {
    const ready = await outlet.ready,
      found = await resolveLslStreams({
        libraryPath,
        selector: { property: "source_id", value: id },
        resolveTimeoutMs: 2000,
      });
    assert.equal(found.length, 1);
    const native = () => ({
      libraryPath,
      source,
      selector: { property: "uid", value: found[0].id },
      includeXml: true,
      batchSamples: 16,
      capacitySamples: 256,
      leaseMs: 10000,
    });
    probe = createLslSession(native());
    const observed = (await probe.ready).descriptors[0];
    await probe.close();
    probe = undefined;
    const config = {
      uid: observed.metadata.uid,
      channels: [
        {
          key: observed.channels[0].key,
          quantity: "intensity",
          unit: "counts",
        },
      ],
      publisher: {
        software,
        version: "synthetic-host-declaration",
        descriptor: observed,
      },
    };
    await runBrowserMediaProof({
      title: family + " actual browser to native gateway",
      timeoutMs: 20000,
      resources: { "/runtime.json": runtime },
      prepare: async ({ origin }) => {
        gateway = await startNativeGateway({
          allowedOrigins: [origin],
          streams: {
            approved: {
              name: "Authorized synthetic optical inlet",
              operations: ["read", "clockCorrection"],
              create: () => (inlet = createLslSession(native())),
            },
          },
        });
        await writeFile(
          runtime,
          JSON.stringify({
            family,
            config,
            gateway: {
              url: gateway.url,
              token: gateway.token,
              streamId: "approved",
            },
          }),
          "utf8",
        );
        pump = (async () => {
          for (let i = 0; i < 400 && !closing; i++) {
            if (inlet && !inlet.closed && (await outlet.hasConsumers())) break;
            await delay(25);
          }
          if (closing) return;
          assert.ok(inlet && !inlet.closed);
          await inlet.ready;
          const now = await outlet.clock();
          timestamps = [now, now + 0.125, now + 0.251];
          await outlet.push({
            source,
            streamId: "synthetic-push",
            sequence: 0,
            sampleRateHz: 8,
            clockId: ready.descriptors[0].clockId,
            timestamps: new Float64Array(timestamps),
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
        })();
        void pump.catch(() => {});
      },
      proof: async () => {
        const runtime = await (await fetch("/runtime.json")).json(),
          familyModule = await import("/core/local/" + runtime.family + ".js"),
          { createHealthApi } = await import("/core/api/index.js");
        const d = createHealthApi({
          head: familyModule[runtime.family + "GatewayDevice"](runtime.config, {
            gateway: runtime.gateway,
            emptyPollMs: 2,
            maxEmptyPollMs: 20,
          }),
        }).device("head");
        try {
          await d.start({});
          const before = d.api.stats().pulls,
            r = await d.getNirs();
          if (r.status !== "ok") throw Error("NIRS read failed");
          const offset = (await d.api.connection().clockCorrection())
              .offsetSeconds,
            idle = d.api.stats().pulls;
          await new Promise((r) => setTimeout(r, 30));
          if (d.api.stats().pulls !== idle) throw Error("Idle pull");
          return {
            actualBrowserGateway: true,
            vendor: r.data.nirs.nirs.config.vendor,
            software: r.data.nirs.nirs.config.publisher?.software,
            rawChannels: r.raw.channels.length,
            selectedChannels: r.data.nirs.channels.length,
            values: [...r.raw.channels[0].values],
            timestamps: [...r.raw.timestamps],
            nan: Number.isNaN(r.raw.channels[1].values[0]),
            infinity: r.raw.channels[1].values[2] === Infinity,
            typed: r.raw.channels[0].values instanceof Float64Array,
            sameSelectedArray:
              r.raw.channels[0].values === r.data.nirs.channels[0].values,
            source: r.raw.source.targetUserId,
            xml:
              r.data.nirs.nirs.descriptor.metadata.xml ===
              runtime.config.publisher.descriptor.metadata.xml,
            clockEvidence: Number.isFinite(offset),
            setupWaveformPulls: before,
            idleExtraPulls: d.api.stats().pulls - idle,
            physicalHardware: false,
          };
        } finally {
          await d.disconnect();
        }
      },
      validate: (r) => {
        assert.equal(r.actualBrowserGateway, true);
        assert.equal(r.vendor, family === "nirx" ? "NIRx" : "Artinis");
        assert.equal(r.software, software);
        assert.deepEqual(r.values, [0, 123.25, -1]);
        assert.deepEqual(r.timestamps, timestamps);
        assert.equal(r.rawChannels, 2);
        assert.equal(r.selectedChannels, 1);
        for (const k of [
          "nan",
          "infinity",
          "typed",
          "sameSelectedArray",
          "xml",
          "clockEvidence",
        ])
          assert.equal(r[k], true, k);
        assert.equal(r.setupWaveformPulls, 0);
        assert.equal(r.idleExtraPulls, 0);
        assert.equal(r.source, source.targetUserId);
      },
    });
    await pump;
    await gateway.close();
    gateway = undefined;
    const closed = await inlet.close();
    assert.equal(closed.forced, false);
    console.log(
      JSON.stringify({
        actualNativeCloseAcknowledged: true,
        forced: false,
        optionalBackendsInstalled: 0,
        physicalHardware: false,
      }),
    );
  } finally {
    closing = true;
    await gateway?.close();
    await probe?.close();
    await outlet.close();
    await pump?.catch(() => {});
    await unlink(runtime).catch(() => {});
  }
}
