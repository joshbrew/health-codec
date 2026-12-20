import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "OxyII concrete model/binary identity and unsigned/signed raw PPG survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy2-models-server.mjs",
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
        m = (await d.getProfile()).data.profile;
      assert.equal(m.model, "O2RMed S");
      assert.equal(m.sdkModelId, 227);
      assert.equal(m.radio, "e8fb");
      assert.equal(m.info.serial, "SYNTHETIC");
      const r = await d.getPpg();
      assert.equal(r.data.ppg.command, 5);
      assert.ok(r.data.ppg.infrared instanceof Uint32Array);
      assert.ok(r.data.ppg.redSdkSigned instanceof Int32Array);
      assert.deepEqual([...r.data.ppg.redSdkSigned], [-2147483648, 246]);
      assert.equal(r.data.ppg.nominalSampleRateHz, null);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.frame.family, "oxy2");
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal(r.raw.clockBasis, "host-receipt");
      assert.deepEqual(
        [...(await d.getHeartRate()).data.heartRate.values],
        [65],
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
