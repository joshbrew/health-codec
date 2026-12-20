import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "S3 automatic parameters,sleep,paired optical32-bit views and signed XYZ survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-s3-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["s3"],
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
      const d = await client.start("s3"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "BBSM S3");
      assert.equal(p.sdkModelId, 199);
      assert.equal(p.lastAcknowledgedMask, 15);
      assert.equal(p.automaticPolling, false);
      const hr = await d.getHeartRate();
      assert.ok(hr.data.heartRate.values instanceof Uint16Array);
      assert.equal(hr.data.heartRate.values[0], 65535);
      assert.equal(
        hr.data.heartRate.parameters.sleep.startTimestampRaw,
        2147483648,
      );
      assert.equal(hr.raw.source.targetUserId, "fixture-owner");
      const ppg = await d.getPpg();
      assert.ok(ppg.data.ppg.infrared instanceof Uint32Array);
      assert.ok(ppg.data.ppg.redSdkSigned instanceof Int32Array);
      assert.deepEqual([...ppg.data.ppg.infrared], [4294967295, 156]);
      assert.equal(ppg.raw.frame.family, "oxy-s3");
      assert.equal(ppg.raw.clockBasis, "host-receipt");
      assert.equal(ppg.raw.startIndex, 0);
      const acc = await d.getAccelerometer();
      assert.ok(acc.data.accelerometer.x instanceof Int16Array);
      assert.deepEqual([...acc.data.accelerometer.x], [-32768, 0]);
      assert.ok(acc.raw.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
