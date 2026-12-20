import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "classic selected ring model metadata and raw/common Oxy data survive separate-worker authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-models-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ring"],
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
      const d = await client.start("ring"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "O2NCI");
      assert.equal(p.sdkModelId, 48);
      assert.equal(p.expectedInfo.SoftwareVer, "test");
      const o = await d.getOxygenSaturation();
      assert.ok(o.data.oxygenSaturation.values instanceof Uint8Array);
      assert.deepEqual([...o.data.oxygenSaturation.values], [97, 97]);
      assert.ok(o.raw.frames[0].raw instanceof Uint8Array);
      assert.equal(o.raw.source.targetUserId, "fixture-owner");
      const h = await d.getHeartRate();
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg[0].values], [10, 156, 246, 20]);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
