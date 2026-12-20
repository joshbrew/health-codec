import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "OxyII automatic model180 parameter/sleep/raw optical/XYZ feeds preserve native data through authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy2-automatic-server.mjs",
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
      assert.equal(m.model, "SHQO2Pro");
      assert.equal(m.sdkModelId, 180);
      assert.equal(m.family, "oxy2");
      assert.equal(m.profile, "oxy2-automatic-sdk139-plaintext");
      assert.equal(m.lastAcknowledgedMask, 15);
      assert.equal(m.info.headerProfile, "oxy2-info38-sdk139");
      const h = await d.getHeartRate();
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      assert.equal(h.data.heartRate.values[0], 65535);
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      assert.equal(h.raw.frame.command, 17);
      assert.equal(h.raw.frame.family, "oxy2");
      const s = await d.getSleep();
      assert.equal(s.data.sleep.startTimestampRaw, 2147483648);
      assert.equal(s.data.sleep.clockBasis, "native-words");
      const p = await d.getPpg();
      assert.ok(p.data.ppg.infrared instanceof Uint32Array);
      assert.ok(p.data.ppg.redSdkSigned instanceof Int32Array);
      assert.deepEqual([...p.data.ppg.redSdkSigned], [-2147483648, 246]);
      assert.equal(p.data.ppg.nominalSampleRateHz, null);
      assert.equal(p.raw.clockBasis, "host-receipt");
      assert.ok(p.raw.frame.raw instanceof Uint8Array);
      const a = await d.getAccelerometer();
      assert.ok(a.data.accelerometer.x instanceof Int16Array);
      assert.deepEqual([...a.data.accelerometer.x], [-32768, 0]);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
