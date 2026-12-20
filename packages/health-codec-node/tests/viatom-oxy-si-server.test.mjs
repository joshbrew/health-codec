import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Si hybrid INFO association and automatic typed HR/sleep/optical/XYZ provenance survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-si-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["si"],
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
      const d = await client.start("si"),
        m = (await d.getProfile()).data.profile;
      assert.equal(m.model, "Si PO2");
      assert.equal(m.sdkModelId, 130);
      assert.equal(m.family, "oxy-si");
      assert.equal(m.infoResponse.transportChannel, "classic");
      assert.equal(
        m.infoResponse.commandAssociation,
        "sole-classic-info-request",
      );
      assert.equal(m.infoResponse.raw[0], 85);
      const h = await d.getHeartRate();
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      assert.equal(h.data.heartRate.values[0], 65535);
      assert.equal(h.raw.frame.transportChannel, "automatic");
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      assert.equal(
        (await d.getSleep()).data.sleep.startTimestampRaw,
        2147483648,
      );
      const p = await d.getPpg();
      assert.ok(p.data.ppg.infrared instanceof Uint32Array);
      assert.ok(p.data.ppg.redSdkSigned instanceof Int32Array);
      assert.equal(p.data.ppg.infrared[0], 4294967295);
      assert.equal(p.raw.frame.commandAssociation, "native-command");
      assert.equal(p.raw.receivedTimeMs, 1234567890000);
      const a = await d.getAccelerometer();
      assert.ok(a.data.accelerometer.x instanceof Int16Array);
      assert.equal(a.data.accelerometer.x[0], -32768);
      assert.ok(a.raw.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
