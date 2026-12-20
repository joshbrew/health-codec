import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "common Oxy A5 model/body/identity metadata and native optical values survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-a5-server.mjs",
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
      const ring = await client.start("ring"),
        m = (await ring.getProfile()).data.profile;
      assert.equal(m.model, "O2R WAVE");
      assert.equal(m.sdkModelId, 222);
      assert.equal(m.family, "oxy2");
      assert.equal(m.productFamily, "common-oxy");
      assert.equal(m.storedOximetryFamily, "oxy");
      assert.equal(m.info.serial, "SYNTHETIC");
      const p = await ring.getPpg();
      assert.ok(p.data.ppg.infrared instanceof Uint32Array);
      assert.ok(p.data.ppg.redSdkSigned instanceof Int32Array);
      assert.deepEqual([...p.data.ppg.redSdkSigned], [-2147483648, 246]);
      assert.equal(p.raw.frame.command, 5);
      assert.equal(p.raw.source.targetUserId, "fixture-owner");
      assert.equal(p.raw.clockBasis, "host-receipt");
      assert.deepEqual(
        [...(await ring.getHeartRate()).data.heartRate.values],
        [65],
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
