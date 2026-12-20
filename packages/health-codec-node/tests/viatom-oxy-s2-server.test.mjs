import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "S2 own model65/family identity and all automatic getters survive separate-worker authenticated HTTP after shared-engine extraction",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-s2-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["s2"],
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
      const d = await client.start("s2"),
        profile = (await d.getProfile()).data.profile;
      assert.equal(profile.model, "BBSM S2");
      assert.equal(profile.sdkModelId, 65);
      assert.equal(profile.family, "oxy-s2");
      assert.equal(profile.info.headerProfile, "oxy-s2-info38-sdk139");
      assert.equal(profile.lastAcknowledgedMask, 15);
      const hr = await d.getHeartRate();
      assert.ok(hr.data.heartRate.values instanceof Uint16Array);
      assert.equal(hr.data.heartRate.values[0], 65535);
      assert.equal(hr.raw.frame.family, "oxy-s2");
      assert.equal(hr.raw.source.targetUserId, "fixture-owner");
      assert.equal(
        (await d.getSleep()).data.sleep.startTimestampRaw,
        2147483648,
      );
      const ppg = await d.getPpg();
      assert.ok(ppg.data.ppg.infrared instanceof Uint32Array);
      assert.ok(ppg.data.ppg.redSdkSigned instanceof Int32Array);
      assert.equal(ppg.data.ppg.infrared[0], 4294967295);
      assert.equal(ppg.raw.kind, "oxy-s2");
      assert.equal(ppg.raw.clockBasis, "host-receipt");
      const acc = await d.getAccelerometer();
      assert.ok(acc.data.accelerometer.x instanceof Int16Array);
      assert.equal(acc.data.accelerometer.x[0], -32768);
      assert.ok(acc.raw.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
