import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "OxySmart selected model,correlated live data and raw typed frames survive separate-worker authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxysmart-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["oximeter"],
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
      const d = await client.start("oximeter"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "OxySmart");
      assert.equal(p.profile, "oxysmart-sdk139");
      assert.equal(p.serialResponse.family, "oxysmart");
      const o = await d.getOxygenSaturation();
      assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.ok(o.data.oxygenSaturation.values instanceof Uint8Array);
      assert.ok(o.raw.frame.raw instanceof Uint8Array);
      assert.equal(o.raw.source.targetUserId, "fixture-owner");
      const hr = await d.getHeartRate();
      assert.deepEqual([...hr.data.heartRate.values], [79]);
      assert.ok(hr.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
      assert.deepEqual([...w.data.ppg.highBits], [1, 1, 0, 0, 0]);
      assert.equal(w.data.ppg.cadenceVerified, false);
      const e = await d.getEvents();
      assert.equal(e.raw.kind, "oxysmart-data");
      assert.equal(e.raw.data.mode, "menu");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
