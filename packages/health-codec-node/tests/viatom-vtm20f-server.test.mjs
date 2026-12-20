import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "VTM20F SDK15 SpO2/fullBE16 pulse/PI/full8bit PPG,source identity and opaque reports cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-vtm20f-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["meter"],
        allowedOrigins: [],
        sockets: false,
      });
      assert.equal(
        (
          await fetch(host.url, {
            method: "POST",
            body: encodeHealthWire({ operation: "describe" }),
          })
        ).status,
        401,
      );
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("meter"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.sdkModelId, 15);
      assert.equal(p.model, "VTM 20F");
      assert.equal(p.mode, "passive-zero-write");
      assert.equal(p.identity, "selected-link-no-native-identity");
      const o = await d.getOxygenSaturation();
      assert.deepEqual(o.data.oxygenSaturation.values, Uint8Array.of(98));
      assert.equal(o.data.oxygenSaturation.parameters.pulseRateRaw, 65535);
      assert.equal(
        o.data.oxygenSaturation.parameters.perfusionIndexPercent,
        12.345,
      );
      assert.equal(
        o.data.oxygenSaturation.parameters.sdkPerfusionIndexPercent,
        Math.fround(12.345),
      );
      assert.equal(o.raw.source.targetUserId, "fixture-owner");
      assert.equal(o.raw.source.connectionId, "vtm20f-fixture");
      assert.deepEqual(o.raw.frame.trailerRaw, Uint8Array.of(165));
      const w = (await d.getPpg()).data.ppg;
      assert.deepEqual(w.values, Uint8Array.of(255));
      assert.equal(w.startIndex, 0);
      assert.equal(w.flagsRaw, 255);
      assert.equal(w.unknownFlagsRaw, 240);
      assert.equal(w.sequenceRaw, 255);
      assert.equal(w.continuity, "not-established");
      const h = (await d.getHeartRate()).data.heartRate;
      assert.deepEqual(h.values, Uint16Array.of(0));
      assert.deepEqual(h.invalid, Uint8Array.of(1));
      assert.equal((await d.getPpg()).data.ppg.startIndex, 1);
      assert.equal((await d.getEvents()).raw.data.reason, "unknown-command");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
